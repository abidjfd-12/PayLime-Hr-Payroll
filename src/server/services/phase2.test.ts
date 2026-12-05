import 'fake-indexeddb/auto';
import {beforeEach,describe,expect,it} from 'vitest';
import {db} from '../db/database';
import {resetDemoData} from '../seed';
import {PeopleService} from './people';
import {DepartmentService} from './departments';
import {AttendanceService} from './attendance';
import {LeaveService} from './leave';
import {SchedulingService} from './scheduling';
import type {Actor} from '../../shared/types';

const hr:Actor={userId:'USR-0002',name:'Sana Iqbal',role:'HR',employeeId:'EMP-0010',departmentId:'DEP-003'};
const employee:Actor={userId:'USR-0005',name:'Ayesha Khan',role:'Employee',employeeId:'EMP-0001',departmentId:'DEP-002'};
const manager:Actor={userId:'USR-0003',name:'Bilal Hussain',role:'Manager',employeeId:'EMP-0009',departmentId:'DEP-002'};
beforeEach(async()=>{await resetDemoData();});

describe('Phase 2 People service',()=>{
 it('creates an employee with a generated EMP code and probation date',async()=>{
  const service=new PeopleService();
  const result=await service.create({name:'Test Employee',email:'phase2.person@paylime.pk',phone:'0300-7654321',cnic:'42101-7654321-8',departmentId:'DEP-002',designationId:'DES-002',salary:80000,status:'probation',joinDate:'2026-12-01'},hr);
  expect(result.id).toBe('EMP-0046');
  expect(result.probationEndDate).toBe('2027-03-01');
 });
 it('rejects duplicate CNIC and malformed phone/CNIC fields',async()=>{
  const service=new PeopleService();
  await expect(service.create({name:'Duplicate CNIC',email:'duplicate@paylime.pk',phone:'0300-7654321',cnic:'35202-1000000-1',departmentId:'DEP-002',designationId:'DES-002',salary:50000},hr)).rejects.toMatchObject({status:409,code:'DUPLICATE_CNIC'});
  await expect(service.create({name:'Invalid Employee',email:'bad@paylime.pk',phone:'123',cnic:'bad',departmentId:'DEP-002',designationId:'DES-002',salary:50000},hr)).rejects.toMatchObject({status:422,code:'VALIDATION_ERROR'});
 });
 it('imports valid rows atomically and reports invalid rows by row number',async()=>{
  const service=new PeopleService();
  const result=await service.importRows([
   {name:'Import Valid',email:'import.valid@paylime.pk',phone:'0300-7654321',cnic:'42101-7654321-8',departmentId:'DEP-002',designationId:'DES-002',salary:70000},
   {name:'Invalid Row',email:'not-an-email',phone:'bad',cnic:'bad',departmentId:'DEP-002',designationId:'DES-002',salary:-1}
  ],hr);
  expect(result.imported).toBe(1);
  expect(result.errors).toHaveLength(1);
  expect(result.errors[0].row).toBe(2);
 });
 it('limits manager employee reads to their own department',async()=>{
  const service=new PeopleService();
  const rows=await service.list({page:1,pageSize:100},manager);
  expect(rows.data.every(row=>row.departmentId==='DEP-002')).toBe(true);
 });
});

describe('Phase 2 Departments service',()=>{
 it('creates a department and returns it in the hierarchy',async()=>{
  const service=new DepartmentService();
  const created=await service.create({name:'Product Design',parentId:'DEP-002'},hr);
  expect((await service.tree()).some(row=>row.id==='DEP-002'&&Array.isArray(row.children)&&row.children.some((child:any)=>child.id===created.id))).toBe(true);
 });
 it('rejects duplicate names and blocks deleting a populated department',async()=>{
  const service=new DepartmentService();
  await expect(service.create({name:'Engineering'},hr)).rejects.toMatchObject({status:409,code:'DUPLICATE_DEPARTMENT'});
  await expect(service.remove('DEP-002',hr)).rejects.toMatchObject({status:409,code:'DEPARTMENT_HAS_EMPLOYEES'});
 });
});

describe('Phase 2 Attendance service',()=>{
 it('checks an employee in and rejects a duplicate check-in',async()=>{
  const service=new AttendanceService();
  const payload={date:'2026-12-07',time:'09:05'};
  const row=await service.checkIn(payload,employee);
  expect(row.status).toBe('Present');
  await expect(service.checkIn(payload,employee)).rejects.toMatchObject({status:409,code:'ALREADY_CHECKED_IN'});
 });
 it('rejects changes to a locked payroll month',async()=>{
  const service=new AttendanceService();
  await expect(service.checkIn({date:'2026-11-10',time:'09:00'},employee)).rejects.toMatchObject({status:409,code:'PAYROLL_MONTH_LOCKED'});
 });
 it('requires a reason for manual entry and validates correction payloads',async()=>{
  const service=new AttendanceService();
  await expect(service.manualEntry({employeeId:'EMP-0001',date:'2026-12-07',status:'Present',reason:'x'},hr)).rejects.toMatchObject({status:422,code:'VALIDATION_ERROR'});
  await expect(service.requestCorrection({employeeId:'EMP-0001',date:'2026-12-07',requestedValues:{},reason:'test correction'},employee)).rejects.toMatchObject({status:422,code:'VALIDATION_ERROR'});
 });
 it('applies an approved correction in one transaction',async()=>{
  const service=new AttendanceService();
  await service.checkIn({date:'2026-12-07',time:'09:00'},employee);
  const id=await service.requestCorrection({employeeId:'EMP-0001',date:'2026-12-07',requestedValues:{checkIn:'08:45'},reason:'Correct missing punch'},employee);
  const approved=await service.approveCorrection(String(id),hr,true,'Verified');
  const record=await db.tableFor('attendance_records').where('[employeeId+date]').equals(['EMP-0001','2026-12-07']).first();
  expect(approved.status).toBe('Approved');
  expect(record?.checkIn).toBe('08:45');
 });
});

describe('Phase 2 Leave service',()=>{
 it('creates, approves and records leave balance and On Leave attendance atomically',async()=>{
  const service=new LeaveService();
  const created=await service.create({employeeId:'EMP-0001',leaveTypeId:'LT-01',startDate:'2026-12-07',endDate:'2026-12-07',reason:'Personal appointment'},employee);
  const approved=await service.approve(String(created.id),hr,'Approved for testing');
  const attendance=await db.tableFor('attendance_records').where('[employeeId+date]').equals(['EMP-0001','2026-12-07']).first();
  expect(approved.status).toBe('Approved');
  expect(attendance?.status).toBe('On Leave');
  expect(await service.ledger('EMP-0001',employee)).toEqual(expect.arrayContaining([expect.objectContaining({kind:'approved_leave',amount:-1})]));
 });
 it('uses configured weekly offs when calculating and applying leave',async()=>{
  const existingSetting=await db.tableFor('settings').where('key').equals('attendance').first();await db.tableFor('settings').put({...existingSetting,id:existingSetting?.id??'SETTING-attendance',key:'attendance',value:{weeklyOffDays:[6]},version:Number(existingSetting?.version??1),createdAt:existingSetting?.createdAt??new Date().toISOString(),updatedAt:new Date().toISOString(),createdBy:'system',updatedBy:'system',deletedAt:null});
  const service=new LeaveService();
  const created=await service.create({employeeId:'EMP-0001',leaveTypeId:'LT-01',startDate:'2026-12-11',endDate:'2026-12-12',reason:'Friday appointment'},employee);
  expect(created.days).toBe(1);
  await service.approve(String(created.id),hr);
  const friday=await db.tableFor('attendance_records').where('[employeeId+date]').equals(['EMP-0001','2026-12-11']).first();
  const saturday=await db.tableFor('attendance_records').where('[employeeId+date]').equals(['EMP-0001','2026-12-12']).first();
  expect(friday?.status).toBe('On Leave');
  expect(saturday).toBeUndefined();
 });
 it('rejects overlapping requests and approval in a locked month',async()=>{
  const service=new LeaveService();
  await expect(service.create({employeeId:'EMP-0001',leaveTypeId:'LT-01',startDate:'2026-12-05',endDate:'2026-12-05',reason:'Overlapping request'},employee)).rejects.toMatchObject({status:409,code:'LEAVE_OVERLAP'});
  const locked=await service.create({employeeId:'EMP-0002',leaveTypeId:'LT-01',startDate:'2026-11-10',endDate:'2026-11-10',reason:'Locked period request'},hr);
  await expect(service.approve(String(locked.id),hr)).rejects.toMatchObject({status:409,code:'PAYROLL_MONTH_LOCKED'});
 });
});

describe('Phase 2 Scheduling service',()=>{
 it('creates a shift and assigns it to an employee',async()=>{
  const service=new SchedulingService();
  const shift=await service.createShift({name:'Evening Support',startTime:'14:00',endTime:'22:00',graceMinutes:5,halfDayHours:4,weeklyOffDays:[0,6]},hr);
  const assignment=await service.assignShift({employeeId:'EMP-0001',shiftId:String(shift.id),date:'2026-12-07'},hr);
  expect(assignment.shiftId).toBe(shift.id);
 });
 it('rejects invalid shift data and denies employee shift administration',async()=>{
  const service=new SchedulingService();
  await expect(service.createShift({name:'Invalid',startTime:'09:00',endTime:'09:00'},hr)).rejects.toMatchObject({status:422});
  await expect(service.createShift({name:'Employee Shift',startTime:'09:00',endTime:'18:00'},employee)).rejects.toMatchObject({status:403});
 });
});
