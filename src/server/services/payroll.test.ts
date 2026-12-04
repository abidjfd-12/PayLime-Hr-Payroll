import 'fake-indexeddb/auto';
import {beforeEach,describe,expect,it}from'vitest';
import {db}from'../db/database';
import {PayrollService}from'./payroll';
import type{Actor,BaseRecord}from'../../shared/types';
const actor:Actor={userId:'USR-ACC',name:'Accounts',role:'Accountant'};
const admin:Actor={userId:'USR-ADMIN',name:'Admin',role:'Super Admin'};
const manager:Actor={userId:'USR-MGR',name:'Manager',role:'Manager',departmentId:'DEP-A'};
const row=(id:string,fields:Record<string,unknown>={}):BaseRecord=>({id,version:1,createdAt:'2026-01-01T00:00:00.000Z',updatedAt:'2026-01-01T00:00:00.000Z',createdBy:'test',updatedBy:'test',deletedAt:null,...fields});
const service=new PayrollService();
beforeEach(async()=>{await db.delete();await db.open();});
async function seed(){await db.tableFor('employees').add(row('EMP-1',{employeeCode:'EMP-1',name:'Test Employee',salary:100000,status:'active',joinDate:'2020-01-01',departmentId:'DEP-A'}));await db.tableFor('salary_structures').add(row('SAL-1',{employeeId:'EMP-1',basic:70000,houseRent:14000,medical:6000,transport:6000,otherAllowances:4000,effectiveFrom:'2026-01-01'}));await db.tableFor('loans').add(row('LOAN-1',{employeeId:'EMP-1',type:'loan',principal:20000,outstanding:20000,installmentAmount:5000,status:'active',startDate:'2026-01-01'}));}
describe('Phase 3 payroll lifecycle',()=>{
 it('creates an idempotent PKR preview with a traceable calculation',async()=>{await seed();const first=await service.preview('2027-01','request-1',actor),again=await service.preview('2027-01','request-1',actor);expect(first.id).toBe('PR-2027-01');expect((first as any).totalEmployees).toBe(1);expect((first.items[0].breakdown as any).gross).toBe(first.items[0].gross);expect(again.id).toBe(first.id);expect(await db.tableFor('payroll_runs').count()).toBe(1);});
 it('requires individual approvals before run approval and lock',async()=>{await seed();const run=await service.preview('2027-01',undefined,actor);await expect(service.approve(String(run.id),actor)).rejects.toMatchObject({status:409,code:'EMPLOYEES_NOT_APPROVED'});await expect(service.lock(String(run.id),actor)).rejects.toMatchObject({status:409});await service.approveItem(String(run.id),'EMP-1',actor);await service.approve(String(run.id),actor);const locked=await service.lock(String(run.id),actor);expect((locked as any).status).toBe('locked');expect(await db.tableFor('salary_slips').count()).toBe(1);const slip=(await db.tableFor('salary_slips').toArray())[0];expect(slip.breakdown).toBeTruthy();expect(slip.taxDetails).toBeTruthy();const loan=await db.tableFor('loans').get('LOAN-1');expect(loan?.outstanding).toBe(15000);});
 it('allows only Super Admin to unlock and reverses loan repayments and slips',async()=>{await seed();const run=await service.preview('2027-01',undefined,actor);await service.approveItem(String(run.id),'EMP-1',actor);await service.approve(String(run.id),actor);await service.lock(String(run.id),actor);await expect(service.unlock(String(run.id),'Reason long enough',actor)).rejects.toMatchObject({status:403});const unlocked=await service.unlock(String(run.id),'Correction to payroll period',admin);expect(unlocked.status).toBe('draft');expect(await db.tableFor('salary_slips').count()).toBe(0);expect(await db.tableFor('loan_installments').count()).toBe(0);expect((await db.tableFor('loans').get('LOAN-1'))?.outstanding).toBe(20000);});
 it('recalculates validated adjustments and keeps run totals synchronized',async()=>{await seed();const run=await service.preview('2027-02',undefined,actor),before=Number((run as any).totalGross),updated=await service.adjustments(String(run.id),'EMP-1',{bonus:1000},'Approved performance bonus',actor);expect(Number(updated.gross)).toBeGreaterThan(0);expect(Number((await db.tableFor('payroll_runs').get(String(run.id)))?.totalGross)).toBe(before+1000);await service.approveItem(String(run.id),'EMP-1',actor);await expect(service.adjustments(String(run.id),'EMP-1',{bonus:2000},'Another bonus',actor)).rejects.toMatchObject({status:409,code:'PAYROLL_READ_ONLY'});});
 it('rejects duplicate period previews without a matching idempotency key',async()=>{await seed();await service.preview('2027-01','key-1',actor);await expect(service.preview('2027-01','key-2',actor)).rejects.toMatchObject({status:409,code:'PAYROLL_PERIOD_EXISTS'});});
 it('persists bank or cash payment methods only while the run is a draft',async()=>{
  await seed();const run=await service.preview('2027-03','payment-method',actor);
  const saved=await service.updatePaymentMethod(String(run.id),'EMP-1','Cash',1,actor);
  expect(saved.paymentMethod).toBe('Cash');
  expect((await db.tableFor('payroll_items').get(String(run.items[0].id)))?.paymentMethod).toBe('Cash');
  await service.approveItem(String(run.id),'EMP-1',actor);
  await expect(service.updatePaymentMethod(String(run.id),'EMP-1','Bank',2,actor)).rejects.toMatchObject({status:409,code:'PAYROLL_READ_ONLY'});
  await expect(service.updatePaymentMethod(String(run.id),'EMP-1','Cheque',2,actor)).rejects.toMatchObject({status:422,code:'INVALID_PAYMENT_METHOD'});
 });
 it('denies payroll access to managers',async()=>{await expect(service.list(manager)).rejects.toMatchObject({status:403,code:'FORBIDDEN'});});
});
