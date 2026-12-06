import 'fake-indexeddb/auto';
import {beforeEach,describe,expect,it}from'vitest';
import {db}from'../db/database';
import {FinanceService}from'./finance';
import {FinanceRepository}from'../repositories/financeRepository';
import type{Actor,BaseRecord}from'../../shared/types';
const accountant:Actor={userId:'USR-ACC',name:'Accounts',role:'Accountant'};
const employee:Actor={userId:'USR-EMP',name:'Employee',role:'Employee',employeeId:'EMP-1'};
const unlinkedEmployee:Actor={userId:'USR-EMP-UNLINKED',name:'Unlinked Employee',role:'Employee'};
const hr:Actor={userId:'USR-HR',name:'HR',role:'HR'};
const row=(id:string,fields:Record<string,unknown>={}):BaseRecord=>({id,version:1,createdAt:'2026-01-01T00:00:00.000Z',updatedAt:'2026-01-01T00:00:00.000Z',createdBy:'test',updatedBy:'test',deletedAt:null,...fields});
const service=new FinanceService();
beforeEach(async()=>{await db.delete();await db.open();await db.tableFor('employees').add(row('EMP-1',{name:'Test Employee',salary:90000,status:'active',departmentId:'DEP-A'}));});
describe('Phase 3 finance workflows',()=>{
 it('creates PKR loans and advances with employee validation and role checks',async()=>{
  const loan=await service.createLoan({employeeId:'EMP-1',principal:30000,installmentAmount:5000,type:'loan'},accountant);
  const advance=await service.createLoan({employeeId:'EMP-1',principal:10000,installmentAmount:2500,type:'advance'},accountant);
  expect(loan.outstanding).toBe(30000);expect(advance.type).toBe('advance');
  expect((await db.tableFor('audit_logs').toArray()).some(x=>x.entityId===loan.id&&x.action==='create')).toBe(true);
  expect((await db.tableFor('notifications').toArray()).some(x=>x.recipientUserId===accountant.userId&&x.body?.toString().includes(String(loan.id)))).toBe(true);
  await expect(service.updateLoan(String(loan.id),{installmentAmount:'invalid'},accountant)).rejects.toMatchObject({status:422,code:'VALIDATION_ERROR'});
  await expect(service.updateLoan(String(loan.id),{status:'closed'},accountant)).rejects.toMatchObject({status:409,code:'LOAN_BALANCE_REMAINING'});
  await expect(service.createLoan({employeeId:'EMP-1',principal:1000,installmentAmount:2000},accountant)).rejects.toMatchObject({status:422,code:'VALIDATION_ERROR'});
  await expect(service.createLoan({employeeId:'EMP-1',principal:1000,installmentAmount:100},employee)).rejects.toMatchObject({status:403,code:'FORBIDDEN'});
 });
 it('requires full clearance before final settlement approval and reconciles loan balances',async()=>{
  const loan=await service.createLoan({employeeId:'EMP-1',principal:20000,installmentAmount:5000,type:'loan'},accountant);
  const settlement=await service.calculateSettlement({employeeId:'EMP-1',pendingSalaryDays:10,leaveDays:3,noticeShortfallDays:1},accountant);
  expect(Number((settlement as any).netSettlement)).toBeGreaterThan(0);
  await expect(service.calculateSettlement({employeeId:'EMP-1',pendingSalaryDays:5},accountant)).rejects.toMatchObject({status:409,code:'SETTLEMENT_EXISTS'});
  await expect(service.approveSettlement(String(settlement.id),accountant)).rejects.toMatchObject({status:409,code:'CLEARANCE_PENDING'});
  const clearance=await service.clearance(String(settlement.id),accountant);
  for(const item of clearance)await service.updateClearance(String(item.id),{status:'cleared',notes:'Checked and cleared'},accountant);
  const approved=await service.approveSettlement(String(settlement.id),accountant);
  expect(approved.status).toBe('approved');
  expect((await db.tableFor('loans').get(String(loan.id)))?.outstanding).toBe(0);
  expect((await db.tableFor('loan_installments').toArray()).filter(x=>x.payrollRunId===String(settlement.id)||x.settlementId===String(settlement.id)).length).toBe(1);
 });
 it('requires all four clearance departments even if a checklist row is missing',async()=>{
  const settlement=await service.calculateSettlement({employeeId:'EMP-1',pendingSalaryDays:5},accountant);
  const items=await service.clearance(String(settlement.id),accountant);
  for(const item of items)await service.updateClearance(String(item.id),{status:'cleared'},accountant);
  await db.tableFor('clearance_items').delete(String(items[0].id));
  await expect(service.approveSettlement(String(settlement.id),accountant)).rejects.toMatchObject({status:409,code:'CLEARANCE_PENDING'});
 });
 it('allows HR to update only the HR clearance item',async()=>{
  const settlement=await service.calculateSettlement({employeeId:'EMP-1',pendingSalaryDays:5},accountant);
  const rows=await service.clearance(String(settlement.id),hr);
  expect(rows).toHaveLength(1);expect(rows[0].department).toBe('HR');
  await service.updateClearance(String(rows[0].id),{status:'cleared'},hr);
  const finance=(await service.clearance(String(settlement.id),accountant)).find(x=>x.department==='Finance');
  await expect(service.updateClearance(String(finance?.id),{status:'cleared'},hr)).rejects.toMatchObject({status:403,code:'ROW_SCOPE_DENIED'});
 });
 it('allows HR to submit and view expense claims but not approve them',async()=>{
  const claim=await service.createExpense({employeeId:'EMP-1',amount:2500,category:'Office'},hr);
  expect((await service.expenses(hr)).map(x=>x.id)).toContain(claim.id);
  await expect(service.reviewExpense(String(claim.id),{status:'approved'},hr)).rejects.toMatchObject({status:403,code:'FORBIDDEN'});
 });
 it('denies expense reads when an employee has no linked employee profile',async()=>{
  await db.tableFor('expense_claims').add(row('EXP-UNLINKED',{amount:1000,status:'pending'}));
  await expect(service.expenses(unlinkedEmployee)).rejects.toMatchObject({status:403,code:'ROW_SCOPE_DENIED'});
 });
 it('scopes employee expense claims to the signed-in employee',async()=>{
  const own=await service.createExpense({employeeId:'EMP-OTHER',amount:1500,category:'Travel'},employee);
  expect(own.employeeId).toBe('EMP-1');
  expect((await service.expenses(employee)).map(x=>x.id)).toContain(own.id);
  await expect(service.reviewExpense(String(own.id),{status:'approved'},employee)).rejects.toMatchObject({status:403,code:'FORBIDDEN'});
  const reviewed=await service.reviewExpense(String(own.id),{status:'approved'},accountant);
  expect(reviewed.status).toBe('approved');
 });
 it('rejects malformed finance inputs before writing domain rows',async()=>{
  await expect(service.createLoan({employeeId:'EMP-1',principal:'NaN',installmentAmount:10},accountant)).rejects.toMatchObject({status:422,code:'VALIDATION_ERROR'});
  await expect(service.createExpense({employeeId:'EMP-1',amount:-1},accountant)).rejects.toMatchObject({status:422,code:'VALIDATION_ERROR'});
  expect(await db.tableFor('loans').count()).toBe(0);
  expect(await db.tableFor('expense_claims').count()).toBe(0);
 });

});
