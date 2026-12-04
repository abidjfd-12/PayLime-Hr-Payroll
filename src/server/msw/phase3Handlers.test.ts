import 'fake-indexeddb/auto';
import{afterAll,afterEach,beforeAll,beforeEach,describe,expect,it}from'vitest';
import{setupServer}from'msw/node';
import{handlers}from'./handlers';
import{db}from'../db/database';
import{seedDemoData}from'../seed';
const server=setupServer(...handlers);
beforeAll(()=>server.listen({onUnhandledRequest:'error'}));
afterEach(()=>server.resetHandlers());
afterAll(()=>server.close());
beforeEach(async()=>{await db.delete();await db.open();await seedDemoData();});
async function token(email:string){const response=await fetch('http://localhost/api/v1/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'demo1234'})});expect(response.status).toBe(200);return(await response.json()).data.accessToken as string;}
const auth=(value:string)=>({Authorization:'Bearer '+value,'Content-Type':'application/json'});
describe('Phase 3 payroll and system API',()=>{
 it('denies payroll endpoints to HR despite a valid session',async()=>{const value=await token('hr@paylime.pk');const response=await fetch('http://localhost/api/v1/payroll/runs',{headers:auth(value)});expect(response.status).toBe(403);});
 it('creates a payroll preview and requires every employee approval before run approval',async()=>{const value=await token('accounts@paylime.pk');const response=await fetch('http://localhost/api/v1/payroll/runs',{method:'POST',headers:{...auth(value),'Idempotency-Key':'api-preview-2027-01'},body:JSON.stringify({period:'2027-01'})});expect(response.status).toBe(201);const run=(await response.json()).data;expect(run.items).toHaveLength(45);const denied=await fetch('http://localhost/api/v1/payroll/runs/'+run.id+'/approve',{method:'POST',headers:auth(value),body:'{}'});expect(denied.status).toBe(409);});
 it('returns manager reports restricted to the manager department',async()=>{const value=await token('manager@paylime.pk');const response=await fetch('http://localhost/api/v1/reports/headcount?period=2026-11',{headers:auth(value)});expect(response.status).toBe(200);const data=(await response.json()).data;expect(data.departmentId).toBe('DEP-002');expect((data.rows as any[]).every(row=>row.departmentId==='DEP-002')).toBe(true);});
 it('restricts employee record creation to the authenticated employee',async()=>{const value=await token('employee@paylime.pk');const denied=await fetch('http://localhost/api/v1/employee_records',{method:'POST',headers:auth(value),body:JSON.stringify({employeeId:'EMP-0002',title:'Other employee record'})});expect(denied.status).toBe(403);const allowed=await fetch('http://localhost/api/v1/employee_records',{method:'POST',headers:auth(value),body:JSON.stringify({employeeId:'EMP-0001',title:'Own record'})});expect(allowed.status).toBe(201);});
 it('lets an employee create and read only their own expense claims',async()=>{const value=await token('employee@paylime.pk');const created=await fetch('http://localhost/api/v1/expense_claims',{method:'POST',headers:auth(value),body:JSON.stringify({amount:2500,category:'Travel'})});expect(created.status).toBe(201);const list=await fetch('http://localhost/api/v1/expense_claims',{headers:auth(value)});const rows=(await list.json()).data;expect(rows).toHaveLength(1);expect(rows[0].employeeId).toBe('EMP-0001');});
});
