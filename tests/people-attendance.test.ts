import 'fake-indexeddb/auto';
import {beforeEach,afterAll,describe,it,expect} from 'vitest';
import {db} from '../src/server/db/database';
import {seedDemoData} from '../src/server/seed';
import {PeopleService} from '../src/server/services/people';
import {AttendanceService} from '../src/server/services/attendance';
import type {Actor} from '../src/shared/types';
const admin:Actor={userId:'USR-0001',name:'Demo Admin',role:'Super Admin'};
const employee:Actor={userId:'USR-0005',name:'Demo Employee',role:'Employee',employeeId:'EMP-0001',departmentId:'DEP-002'};const hr:Actor={userId:'USR-0002',name:'Demo HR',role:'HR',employeeId:'EMP-0010',departmentId:'DEP-003'};
beforeEach(async()=>{await db.delete();await db.open();await seedDemoData();});
afterAll(async()=>{await db.delete();});
describe('PeopleService',()=>{
 it('creates an employee with an automatic employee code',async()=>{
  const service=new PeopleService();
  const row=await service.create({name:'Sample User',email:'sample@paylime.pk',phone:'0300-1234567',cnic:'00000-0000000-0',departmentId:'DEP-002',designationId:'DES-002',salary:50000},admin);
  expect(row.employeeCode).toBe('EMP-0046');
 });
 it('rejects a duplicate CNIC',async()=>{
  const service=new PeopleService();
  await expect(service.create({name:'Duplicate User',email:'duplicate@paylime.pk',phone:'0300-7654321',cnic:'35202-1000000-1',departmentId:'DEP-002',designationId:'DES-002',salary:50000},admin)).rejects.toMatchObject({status:409,code:'DUPLICATE_CNIC'});
 });
});
describe('AttendanceService',()=>{
 it('checks in and rejects a second check-in',async()=>{
  const service=new AttendanceService(),input={date:'2026-12-04',time:'09:05'};
  const record=await service.checkIn(input,employee);
  expect(record.status).toBe('Present');
  await expect(service.checkIn(input,employee)).rejects.toMatchObject({status:409,code:'ALREADY_CHECKED_IN'});
 });
 it('calculates overtime on check-out',async()=>{const service=new AttendanceService();await service.checkIn({date:'2026-12-04',time:'09:00'},employee);const row=await service.checkOut({date:'2026-12-04',time:'18:30'},employee);expect(row.overtimeMinutes).toBe(30);});
 it('applies an approved correction to the attendance record',async()=>{const service=new AttendanceService();await service.checkIn({date:'2026-12-04',time:'09:00'},employee);const correction=await service.requestCorrection({employeeId:'EMP-0001',date:'2026-12-04',requestedValues:{checkIn:'08:45'},reason:'Correct check-in time'},employee);await service.approveCorrection(String(correction),hr,true);const row=await db.tableFor('attendance_records').where('[employeeId+date]').equals(['EMP-0001','2026-12-04']).first();expect(row?.checkIn).toBe('08:45');});
 it('blocks manual attendance changes in a locked payroll month',async()=>{
  const service=new AttendanceService();
  await expect(service.manualEntry({employeeId:'EMP-0001',date:'2026-11-05',status:'Present',reason:'Correction request from employee'},admin)).rejects.toMatchObject({status:409,code:'PAYROLL_MONTH_LOCKED'});
 });
});