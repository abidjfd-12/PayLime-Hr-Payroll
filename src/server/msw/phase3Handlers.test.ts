import 'fake-indexeddb/auto';
import{afterAll,afterEach,beforeAll,beforeEach,describe,expect,it}from'vitest';
import{setupServer}from'msw/node';
import{handlers}from'./handlers';
import{db}from'../db/database';
import{seedDemoData}from'../seed';
import{issueSession}from'../services/auth';
import type{Actor}from'../../shared/types';
const server=setupServer(...handlers);
beforeAll(()=>server.listen({onUnhandledRequest:'error'}));
afterEach(()=>server.resetHandlers());
afterAll(()=>server.close());
beforeEach(async()=>{await db.delete();await db.open();await seedDemoData();});
async function token(email:string){const response=await fetch('http://localhost/api/v1/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'demo1234'})});expect(response.status).toBe(200);return(await response.json()).data.accessToken as string;}
const auth=(value:string)=>({Authorization:'Bearer '+value,'Content-Type':'application/json'});
async function session(actor:Actor){return auth((await issueSession(actor)).accessToken);}
describe('Phase 3 payroll and system API',()=>{
 it('denies payroll endpoints to HR despite a valid session',async()=>{const value=await token('hr@paylime.pk');const response=await fetch('http://localhost/api/v1/payroll/runs',{headers:auth(value)});expect(response.status).toBe(403);});
 it('creates a payroll preview and requires every employee approval before run approval',async()=>{const value=await token('accounts@paylime.pk');const response=await fetch('http://localhost/api/v1/payroll/runs',{method:'POST',headers:{...auth(value),'Idempotency-Key':'api-preview-2027-01'},body:JSON.stringify({period:'2027-01'})});expect(response.status).toBe(201);const run=(await response.json()).data;expect(run.items).toHaveLength(45);const denied=await fetch('http://localhost/api/v1/payroll/runs/'+run.id+'/approve',{method:'POST',headers:auth(value),body:'{}'});expect(denied.status).toBe(409);});
 it('returns manager reports restricted to the manager department',async()=>{const value=await token('manager@paylime.pk');const response=await fetch('http://localhost/api/v1/reports/headcount?period=2026-11',{headers:auth(value)});expect(response.status).toBe(200);const data=(await response.json()).data;expect(data.departmentId).toBe('DEP-002');expect((data.rows as any[]).every(row=>row.departmentId==='DEP-002')).toBe(true);});
 it('restricts employee record creation to the authenticated employee',async()=>{const value=await token('employee@paylime.pk');const denied=await fetch('http://localhost/api/v1/employee_records',{method:'POST',headers:auth(value),body:JSON.stringify({employeeId:'EMP-0002',title:'Other employee record'})});expect(denied.status).toBe(403);const allowed=await fetch('http://localhost/api/v1/employee_records',{method:'POST',headers:auth(value),body:JSON.stringify({employeeId:'EMP-0001',title:'Own record'})});expect(allowed.status).toBe(201);});
 it('lets an employee create and read only their own expense claims',async()=>{const value=await token('employee@paylime.pk');const created=await fetch('http://localhost/api/v1/expense_claims',{method:'POST',headers:auth(value),body:JSON.stringify({amount:2500,category:'Travel'})});expect(created.status).toBe(201);const list=await fetch('http://localhost/api/v1/expense_claims',{headers:auth(value)});const rows=(await list.json()).data;expect(rows).toHaveLength(1);expect(rows[0].employeeId).toBe('EMP-0001');});

 it('persists payment method updates with If-Match and freezes approved employee rows',async()=>{
  const accountHeaders=await session({userId:'USR-0004',name:'Maryam Ali',role:'Accountant',employeeId:'EMP-0011',departmentId:'DEP-004'});
  const created=await fetch('http://localhost/api/v1/payroll/runs',{method:'POST',headers:{...accountHeaders,'Idempotency-Key':'payment-method-2027-01'},body:JSON.stringify({period:'2027-01'})});
  expect(created.status).toBe(201);const run=(await created.json()).data,item=run.items[0];
  const saved=await fetch('http://localhost/api/v1/payroll/runs/'+run.id+'/items/'+item.employeeId+'/payment-method',{method:'PATCH',headers:{...accountHeaders,'If-Match':String(item.version)},body:JSON.stringify({paymentMethod:'Cash'})});
  expect(saved.status).toBe(200);expect((await saved.json()).data.paymentMethod).toBe('Cash');
  const approved=await fetch('http://localhost/api/v1/payroll/runs/'+run.id+'/items/'+item.employeeId+'/approve',{method:'POST',headers:accountHeaders,body:'{}'});
  expect(approved.status).toBe(200);
  const locked=await fetch('http://localhost/api/v1/payroll/runs/'+run.id+'/items/'+item.employeeId+'/payment-method',{method:'PATCH',headers:{...accountHeaders,'If-Match':'2'},body:JSON.stringify({paymentMethod:'Bank'})});
  expect(locked.status).toBe(409);
 });
 it('reviews employee profile update requests and applies only approved fields',async()=>{
  const employee=await session({userId:'USR-0005',name:'Ayesha Khan',role:'Employee',employeeId:'EMP-0001',departmentId:'DEP-002'});
  const hr=await session({userId:'USR-0002',name:'Sana Iqbal',role:'HR',employeeId:'EMP-0010',departmentId:'DEP-003'});
  const created=await fetch('http://localhost/api/v1/profile_update_requests',{method:'POST',headers:employee,body:JSON.stringify({phone:'0312-1234567'})});
  expect(created.status).toBe(201);
  const queue=await fetch('http://localhost/api/v1/profile_update_requests',{headers:hr});
  const request=(await queue.json()).data[0];
  const reviewed=await fetch('http://localhost/api/v1/profile_update_requests/'+request.id+'/review',{method:'POST',headers:hr,body:JSON.stringify({status:'approved'})});
  expect(reviewed.status).toBe(200);
  expect((await db.tableFor('employees').get('EMP-0001'))?.phone).toBe('0312-1234567');
 });
 it('creates and reads KPI scorecards with department scope',async()=>{
  const hr=await session({userId:'USR-0002',name:'Sana Iqbal',role:'HR',employeeId:'EMP-0010',departmentId:'DEP-003'});
  const manager=await session({userId:'USR-0003',name:'Bilal Hussain',role:'Manager',employeeId:'EMP-0009',departmentId:'DEP-002'});
  const created=await fetch('http://localhost/api/v1/kpis',{method:'POST',headers:hr,body:JSON.stringify({employeeId:'EMP-0001',period:'2026-12',score:90,category:'Quality'})});
  expect(created.status).toBe(201);
  const list=await fetch('http://localhost/api/v1/kpis?period=2026-12',{headers:manager});
  expect(list.status).toBe(200);
  expect((await list.json()).data.map((x:any)=>x.employeeId)).toEqual(['EMP-0001']);
 });
 it('exports a complete workspace backup only for Super Admin',async()=>{
  const admin=await session({userId:'USR-0001',name:'Abid Ali',role:'Super Admin'});
  const hr=await session({userId:'USR-0002',name:'Sana Iqbal',role:'HR',employeeId:'EMP-0010',departmentId:'DEP-003'});
  const denied=await fetch('http://localhost/api/v1/system/export',{headers:hr});
  expect(denied.status).toBe(403);
  const response=await fetch('http://localhost/api/v1/system/export',{headers:admin});
  expect(response.status).toBe(200);
  const backup=(await response.json()).data;
  expect(backup.format).toBe('paylime-demo-backup');
  expect(backup.tables.employees).toHaveLength(45);
  expect(backup.tables.users[0].passwordHash).toBeUndefined();
 });
});
