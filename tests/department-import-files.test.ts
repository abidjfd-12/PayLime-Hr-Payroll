import 'fake-indexeddb/auto';
import {beforeEach,afterAll,describe,it,expect} from 'vitest';
import {db} from '../src/server/db/database';
import {seedDemoData} from '../src/server/seed';
import {PeopleService} from '../src/server/services/people';
import {DepartmentService} from '../src/server/services/departments';
import type {Actor} from '../src/shared/types';
const admin:Actor={userId:'USR-0001',name:'Demo Admin',role:'Super Admin'};
beforeEach(async()=>{await db.delete();await db.open();await seedDemoData();});
afterAll(async()=>{await db.delete();});
describe('department service',()=>{
 it('builds a parent and child department tree',async()=>{const service=new DepartmentService(),parent=await service.create({name:'Product'},admin),child=await service.create({name:'Product Design',parentId:parent.id},admin);const tree=await service.tree();expect(tree.find(x=>x.id===parent.id)?.children[0].id).toBe(child.id);});
 it('blocks deletion when employees remain assigned',async()=>{await expect(new DepartmentService().remove('DEP-002',admin)).rejects.toMatchObject({status:409,code:'DEPARTMENT_HAS_EMPLOYEES'});});
});
describe('employee workflows',()=>{
 it('imports valid rows and reports duplicate CNIC row errors',async()=>{const service=new PeopleService(),base={name:'Import Sample',phone:'0300-1234567',departmentId:'DEP-002',designationId:'DES-002',salary:'50000',cnic:'00000-0000000-0'};const result=await service.importRows([{...base,email:'one@paylime.pk'},{...base,email:'two@paylime.pk'}],admin);expect(result.imported).toBe(1);expect(result.errors).toHaveLength(1);});
 it('stores employee documents as Blob-backed file records',async()=>{const service=new PeopleService(),result=await service.attachFile('EMP-0001',new Blob(['demo file']), 'employee.txt','text/plain','document',admin);const file=await service.getFile(result.fileId,admin);expect(file.blob).toBeInstanceOf(Blob);});
 it('requires the exit workflow for resignation or termination',async()=>{const service=new PeopleService();await expect(service.update('EMP-0001',{status:'terminated'},1,admin)).rejects.toMatchObject({status:409,code:'EXIT_FLOW_REQUIRED'});});
});