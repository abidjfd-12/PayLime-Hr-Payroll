import 'fake-indexeddb/auto';
import {beforeEach,describe,expect,it}from'vitest';
import {db}from'../db/database';
import {PeopleService}from'./people';
import type{Actor,BaseRecord}from'../../shared/types';
const hr:Actor={userId:'USR-HR',name:'HR',role:'HR'};
const row=(id:string,fields:Record<string,unknown>={}):BaseRecord=>({id,version:1,createdAt:'2026-01-01T00:00:00.000Z',updatedAt:'2026-01-01T00:00:00.000Z',createdBy:'test',updatedBy:'test',deletedAt:null,...fields});
const service=new PeopleService();
beforeEach(async()=>{await db.delete();await db.open();await db.tableFor('employees').add(row('EMP-1',{name:'Test Employee',status:'active',salary:90000}));});
describe('employee exit transaction',()=>{
 it('updates employee status and creates the corresponding record together',async()=>{
  const updated=await service.exit('EMP-1',{status:'resigned',exitDate:'2026-12-01',reason:'Personal reasons'},1,hr);
  expect(updated.status).toBe('resigned');
  const records=await db.tableFor('employee_records').toArray();
  expect(records).toHaveLength(1);
  expect(records[0]).toMatchObject({employeeId:'EMP-1',type:'resigned',effectiveDate:'2026-12-01'});
  expect((await db.tableFor('audit_logs').toArray()).some(x=>x.entityId==='EMP-1'&&x.action==='exit')).toBe(true);
  expect((await db.tableFor('notifications').toArray()).some(x=>x.recipientUserId===hr.userId)).toBe(true);
 });
 it('rejects stale employee versions without writing an exit record',async()=>{
  await expect(service.exit('EMP-1',{status:'terminated',exitDate:'2026-12-01',reason:'Policy violation'},2,hr)).rejects.toMatchObject({status:409,code:'VERSION_CONFLICT'});
  expect((await db.tableFor('employees').get('EMP-1'))?.status).toBe('active');
  expect(await db.tableFor('employee_records').count()).toBe(0);
 });
});
