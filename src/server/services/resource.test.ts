import 'fake-indexeddb/auto';
import{beforeEach,describe,expect,it}from'vitest';
import{db}from'../db/database';
import{ResourceService}from'./resource';
import type{Actor,BaseRecord}from'../../shared/types';
const employee:Actor={userId:'USER-1',name:'Employee',role:'Employee',employeeId:'EMP-1'};
const manager:Actor={userId:'MGR-1',name:'Manager',role:'Manager',employeeId:'EMP-3',departmentId:'DEP-A'};
const row=(id:string,fields:Record<string,unknown>={}):BaseRecord=>({id,version:1,createdAt:'2026-01-01T00:00:00.000Z',updatedAt:'2026-01-01T00:00:00.000Z',createdBy:'test',updatedBy:'test',deletedAt:null,...fields});
beforeEach(async()=>{await db.delete();await db.open();});
describe('Phase 3 generic resource ownership',()=>{
 it('forces employee-created profile records to the authenticated employee',async()=>{const service=new ResourceService();await expect(service.create('employee_records',{employeeId:'EMP-2',title:'Spoof'},employee)).rejects.toMatchObject({status:403,code:'ROW_SCOPE_DENIED'});const created=await service.create('employee_records',{title:'Own record'},employee);expect(created.employeeId).toBe('EMP-1');});
 it('blocks managers from creating cross-department records',async()=>{await db.tableFor('employees').add(row('EMP-2',{departmentId:'DEP-B'}));const service=new ResourceService();await expect(service.create('employee_records',{employeeId:'EMP-2',title:'Cross scope'},manager)).rejects.toMatchObject({status:403,code:'ROW_SCOPE_DENIED'});});
 it('prevents employees from changing ownership when updating their own records',async()=>{await db.tableFor('employee_records').add(row('REC-1',{employeeId:'EMP-1',title:'My record'}));const service=new ResourceService();await expect(service.update('employee_records','REC-1',{employeeId:'EMP-2'},1,employee)).rejects.toMatchObject({status:403,code:'ROW_SCOPE_DENIED'});});
});
