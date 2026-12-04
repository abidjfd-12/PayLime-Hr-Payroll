import 'fake-indexeddb/auto';
import {beforeEach,describe,expect,it}from'vitest';
import {db}from'../db/database';
import {SystemService}from'./system';
import type{Actor,BaseRecord}from'../../shared/types';
const admin:Actor={userId:'USR-ADMIN',name:'Admin',role:'Super Admin'};
const hr:Actor={userId:'USR-HR',name:'HR',role:'HR'};
const employee:Actor={userId:'USR-EMP',name:'Employee',role:'Employee',employeeId:'EMP-1'};
const manager:Actor={userId:'USR-MGR',name:'Manager',role:'Manager',departmentId:'DEP-A'};
const row=(id:string,fields:Record<string,unknown>={}):BaseRecord=>({id,version:1,createdAt:'2026-01-01T00:00:00.000Z',updatedAt:'2026-01-01T00:00:00.000Z',createdBy:'test',updatedBy:'test',deletedAt:null,...fields});
const service=new SystemService();
beforeEach(async()=>{await db.delete();await db.open();await db.tableFor('employees').bulkAdd([row('EMP-1',{name:'Employee One',phone:'0300-0000000',departmentId:'DEP-A',status:'active'}),row('EMP-2',{name:'Employee Two',departmentId:'DEP-B',status:'active'})]);});
describe('Phase 3 system and self-service workflows',()=>{
 it('allows employees to create and read only their own document records',async()=>{
  const own=await service.createEmployeeRecord({employeeId:'EMP-2',title:'CNIC copy',category:'Identity',issueDate:'2026-01-01',recordType:'document'},employee);
  expect(own.employeeId).toBe('EMP-1');
  expect((await service.employeeRecords(employee)).map(r=>r.id)).toEqual([own.id]);
  await expect(service.createEmployeeRecord({employeeId:'EMP-2',type:'contract'},employee)).rejects.toMatchObject({status:403,code:'FORBIDDEN'});
 });
 it('scopes manager records to their department and allows HR records',async()=>{
  await db.tableFor('employee_records').bulkAdd([row('ER-1',{employeeId:'EMP-1',type:'contract'}),row('ER-2',{employeeId:'EMP-2',type:'contract'})]);
  expect((await service.employeeRecords(manager)).map(r=>r.id)).toEqual(['ER-1']);
  expect((await service.employeeRecords(hr)).length).toBe(2);
 });
 it('routes profile updates through HR review and applies only allowed fields',async()=>{
  const request=await service.requestProfileChange({name:'Updated Name',phone:'0311-1111111',salary:999999},employee);
  await expect(service.requestProfileChange({phone:'0312-2222222'},employee)).rejects.toMatchObject({status:409,code:'REQUEST_PENDING'});
  await service.reviewProfileRequest(String(request.id),{status:'approved'},hr);
  const saved=await db.tableFor('employees').get('EMP-1');
  expect(saved?.name).toBe('Updated Name');expect(saved?.phone).toBe('0311-1111111');expect(saved?.salary).toBeUndefined();
 });
 it('restricts payroll settings from HR and supports Super Admin backup restore without exporting password hashes',async()=>{
  await db.tableFor('users').add(row('USR-ADMIN',{email:'admin@example.test',passwordHash:'secret-hash',role:'Super Admin'}));
  await expect(service.updateSettings({payroll:{eobiAmount:500}},hr)).rejects.toMatchObject({status:403,code:'FORBIDDEN'});
  const backup=await service.backup(admin);
  expect((backup.tables.users[0] as any).passwordHash).toBeUndefined();
  await db.tableFor('employees').delete('EMP-1');
  await service.restore(backup,admin);
  expect(await db.tableFor('employees').get('EMP-1')).toBeTruthy();
  expect((await db.tableFor('users').get('USR-ADMIN'))?.passwordHash).toBe('secret-hash');
  await expect(service.restore({format:'invalid',version:1,tables:{}},admin)).rejects.toMatchObject({status:422,code:'INVALID_BACKUP'});
 });
});
