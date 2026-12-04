import 'fake-indexeddb/auto';
import {beforeAll,beforeEach,afterAll,describe,it,expect} from 'vitest';
import {setupServer} from 'msw/node';
import {db} from '../src/server/db/database';
import {seedDemoData} from '../src/server/seed';
import {handlers} from '../src/server/msw/handlers';
const server=setupServer(...handlers);
beforeAll(()=>server.listen({onUnhandledRequest:'error'}));
beforeEach(async()=>{await db.delete();await db.open();await seedDemoData();});
afterAll(async()=>{server.close();await db.delete();});
async function token(email:string){const response=await fetch('http://localhost/api/v1/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'demo1234'})});const body=await response.json();expect(response.status).toBe(200);return body.data.accessToken as string;}
describe('MSW REST integration',()=>{
 it('returns employee pagination and enforces employee self-scope',async()=>{const admin=await token('admin@paylime.pk');const all=await fetch('http://localhost/api/v1/employees',{headers:{Authorization:'Bearer '+admin}});const list=await all.json();expect(list.meta.total).toBe(45);const employee=await token('employee@paylime.pk');const own=await fetch('http://localhost/api/v1/employees',{headers:{Authorization:'Bearer '+employee}});const ownList=await own.json();expect(ownList.meta.total).toBe(1);expect(ownList.data[0].id).toBe('EMP-0001');});
 it('completes leave request approval through REST controllers',async()=>{const employee=await token('employee@paylime.pk');const created=await fetch('http://localhost/api/v1/leave_requests',{method:'POST',headers:{Authorization:'Bearer '+employee,'Content-Type':'application/json'},body:JSON.stringify({employeeId:'EMP-0001',leaveTypeId:'LT-01',startDate:'2026-12-07',endDate:'2026-12-08',reason:'Family event'})});expect(created.status).toBe(201);const request=(await created.json()).data;const hr=await token('hr@paylime.pk');const approved=await fetch('http://localhost/api/v1/leave_requests/'+request.id+'/approve',{method:'POST',headers:{Authorization:'Bearer '+hr,'Content-Type':'application/json'},body:JSON.stringify({comment:'Approved'})});expect(approved.status).toBe(200);expect((await approved.json()).data.status).toBe('Approved');});
 it('returns a uniform 401 error when authorization is missing',async()=>{const response=await fetch('http://localhost/api/v1/employees');const body=await response.json();expect(response.status).toBe(401);expect(body.error).toHaveProperty('requestId');});
});