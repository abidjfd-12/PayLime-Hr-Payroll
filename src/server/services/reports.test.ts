import 'fake-indexeddb/auto';
import {beforeEach,describe,expect,it}from'vitest';
import {db}from'../db/database';
import {ReportsService}from'./reports';
import type{Actor,BaseRecord}from'../../shared/types';
const manager:Actor={userId:'USR-MGR',name:'Manager',role:'Manager',departmentId:'DEP-A'};
const accountant:Actor={userId:'USR-ACC',name:'Accountant',role:'Accountant'};
const unscopedManager:Actor={userId:'USR-MGR-UNSCOPED',name:'Unassigned Manager',role:'Manager'};
const row=(id:string,fields:Record<string,unknown>={}):BaseRecord=>({id,version:1,createdAt:'2026-12-01T00:00:00.000Z',updatedAt:'2026-12-01T00:00:00.000Z',createdBy:'test',updatedBy:'test',deletedAt:null,...fields});
const service=new ReportsService();
beforeEach(async()=>{await db.delete();await db.open();});
describe('Phase 3 computed reports',()=>{
 it('uses locked payroll only and scopes manager reports to their department',async()=>{
  await db.tableFor('employees').bulkAdd([row('EMP-1',{name:'A',departmentId:'DEP-A',status:'active'}),row('EMP-2',{name:'B',departmentId:'DEP-B',status:'active'})]);
  await db.tableFor('payroll_runs').bulkAdd([row('PR-LOCKED',{period:'2026-12',status:'locked'}),row('PR-DRAFT',{period:'2026-12',status:'draft'})]);
  await db.tableFor('payroll_items').bulkAdd([row('PI-1',{payrollRunId:'PR-LOCKED',employeeId:'EMP-1',gross:100000,deductions:10000,net:90000}),row('PI-2',{payrollRunId:'PR-LOCKED',employeeId:'EMP-2',gross:80000,deductions:8000,net:72000}),row('PI-3',{payrollRunId:'PR-DRAFT',employeeId:'EMP-1',gross:50000,deductions:5000,net:45000})]);
  const result=await service.get('payroll','2026-12',undefined,manager) as any;
  expect(result.employeeCount).toBe(1);expect(result.totalGross).toBe(100000);expect(result.totalNet).toBe(90000);expect(result.items[0].employeeId).toBe('EMP-1');
 });
 it('computes attendance, leave, tax, loan and overtime datasets from persisted records',async()=>{
  await db.tableFor('employees').add(row('EMP-1',{name:'A',departmentId:'DEP-A',status:'active'}));
  await db.tableFor('payroll_runs').add(row('PR-LOCKED',{period:'2026-12',status:'locked'}));
  await db.tableFor('payroll_items').add(row('PI-1',{payrollRunId:'PR-LOCKED',employeeId:'EMP-1',gross:100000,deductions:15000,net:85000,deductionDetails:{tax:5000}}));
  await db.tableFor('attendance_records').add(row('ATT-1',{employeeId:'EMP-1',date:'2026-12-02',status:'Late',lateMinutes:15,overtimeMinutes:60}));
  await db.tableFor('leave_requests').add(row('LV-1',{employeeId:'EMP-1',startDate:'2026-12-03',endDate:'2026-12-04',status:'Approved'}));
  await db.tableFor('loans').add(row('LOAN-1',{employeeId:'EMP-1',principal:20000,outstanding:10000,status:'active'}));
  const attendance=await service.get('attendance','2026-12',undefined,accountant)as any;
  expect(attendance.present).toBe(1);expect(attendance.lateMinutes).toBe(15);expect(attendance.overtimeMinutes).toBe(60);
  const leave=await service.get('leave','2026-12',undefined,accountant)as any;expect(leave.approved).toBe(1);
  const tax=await service.get('tax','2026-12',undefined,accountant)as any;expect(tax.totalTax).toBe(5000);
  const loans=await service.get('loans','2026-12',undefined,accountant)as any;expect(loans.outstanding).toBe(10000);
  const overtime=await service.get('overtime','2026-12',undefined,accountant)as any;expect(overtime.totalMinutes).toBe(60);
 });
 it('fails closed when a manager has no department assignment',async()=>{
  await db.tableFor('employees').add(row('EMP-UNASSIGNED',{name:'Unassigned employee',status:'active'}));
  await expect(service.get('payroll','2026-12',undefined,unscopedManager)).rejects.toMatchObject({status:403,code:'DEPARTMENT_SCOPE_REQUIRED'});
 });
 it('rejects invalid periods and unsupported report names',async()=>{
  await expect(service.get('payroll','2026-13',undefined,accountant)).rejects.toMatchObject({status:422,code:'INVALID_PERIOD'});
  await expect(service.get('unknown','2026-12',undefined,accountant)).rejects.toMatchObject({status:404,code:'REPORT_NOT_FOUND'});
 });
});
