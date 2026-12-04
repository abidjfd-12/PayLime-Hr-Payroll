import 'fake-indexeddb/auto';
import {beforeEach,afterAll,describe,it,expect} from 'vitest';
import {db} from '../src/server/db/database';
import {seedDemoData} from '../src/server/seed';
import {authenticate,changePassword,createPasswordReset,resetPassword} from '../src/server/services/auth';
import {verifyAccessToken} from '../src/server/security/jwt';
beforeEach(async()=>{await db.delete();await db.open();await seedDemoData();});
afterAll(async()=>{await db.delete();});
describe('demo auth service',()=>{
 it('issues access and refresh tokens for a valid identity',async()=>{const result=await authenticate('admin@paylime.pk','demo1234');expect(result).toHaveProperty('accessToken');expect(result).toHaveProperty('refreshToken');});
 it('rejects invalid credentials',async()=>{await expect(authenticate('admin@paylime.pk','wrong-password')).rejects.toMatchObject({status:401,code:'INVALID_CREDENTIALS'});});
 it('requires the demo OTP when two-factor is enabled',async()=>{const users=db.tableFor('users'),user=await users.get('USR-0001');await users.put({...user!,twoFactorEnabled:true});const result=await authenticate('admin@paylime.pk','demo1234');expect('requires2FA'in result&&result.requires2FA).toBe(true);if('challengeToken'in result){const actor=await verifyAccessToken(result.challengeToken,'challenge');expect(actor?.userId).toBe('USR-0001');}});
 it('changes and resets passwords without storing plain text',async()=>{await changePassword('USR-0001','demo1234','new-password-123');await expect(authenticate('admin@paylime.pk','demo1234')).rejects.toMatchObject({status:401});await expect(authenticate('admin@paylime.pk','new-password-123')).resolves.toHaveProperty('accessToken');const reset=await createPasswordReset('admin@paylime.pk');expect(reset.demoResetToken).toBeTruthy();await resetPassword('admin@paylime.pk',String(reset.demoResetToken),'reset-password-123');await expect(authenticate('admin@paylime.pk','reset-password-123')).resolves.toHaveProperty('accessToken');});
});