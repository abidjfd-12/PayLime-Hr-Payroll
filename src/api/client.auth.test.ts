import 'fake-indexeddb/auto';
import {beforeEach,afterEach,describe,expect,it,vi} from 'vitest';
import {api,setSession} from './client';
import {db} from '../server/db/database';
import {seedDemoData} from '../server/seed';
import {clearLoginFailures} from '../server/middleware/pipeline';

const email='admin@paylime.pk';
const wrongPassword='not-the-demo-password';

beforeEach(async()=>{
  vi.stubEnv('VITE_MOCK_LATENCY_MIN','0');
  vi.stubEnv('VITE_MOCK_LATENCY_MAX','0');
  vi.stubEnv('VITE_MOCK_FAILURES','false');
  vi.stubEnv('VITE_MOCK_OFFLINE','false');
  setSession(null);
  clearLoginFailures(email);
  db.close();
  await db.delete();
  await db.open();
  await seedDemoData();
});

afterEach(()=>{
  setSession(null);
  db.close();
  vi.unstubAllEnvs();
});

describe('direct demo authentication security',()=>{
  it('locks a normalized email after five failed password attempts',async()=>{
    for(let attempt=0;attempt<5;attempt++){
      await expect(api.post('/auth/login',{email:email.toUpperCase(),password:wrongPassword}))
        .rejects.toMatchObject({status:401,code:'INVALID_CREDENTIALS'});
    }
    await expect(api.post('/auth/login',{email,password:wrongPassword}))
      .rejects.toMatchObject({status:429,code:'ACCOUNT_LOCKED'});
  });

  it('clears the failed-attempt counter after a successful login',async()=>{
    for(let attempt=0;attempt<4;attempt++){
      await expect(api.post('/auth/login',{email,password:wrongPassword}))
        .rejects.toMatchObject({status:401,code:'INVALID_CREDENTIALS'});
    }
    const login=await api.post<{data:{accessToken:string;refreshToken:string}}>('/auth/login',{email,password:'demo1234'});
    expect(login.data.accessToken).toBeTruthy();
    expect(login.data.refreshToken).toBeTruthy();
    await expect(api.post('/auth/login',{email,password:wrongPassword}))
      .rejects.toMatchObject({status:401,code:'INVALID_CREDENTIALS'});
  });

  it('completes the two-factor challenge through the direct API',async()=>{
    const users=db.tableFor('users');
    const admin=await users.get('USR-0001');
    await users.put({...admin!,twoFactorEnabled:true});
    const challenge=await api.post<{data:{requires2FA:true;challengeToken:string}}>('/auth/login',{email,password:'demo1234'});
    expect(challenge.data.requires2FA).toBe(true);
    const verified=await api.post<{data:{accessToken:string;refreshToken:string}}>('/auth/2fa/verify',{otp:'123456',challengeToken:challenge.data.challengeToken});
    expect(verified.data.accessToken).toBeTruthy();
    expect(verified.data.refreshToken).toBeTruthy();
  });
});
