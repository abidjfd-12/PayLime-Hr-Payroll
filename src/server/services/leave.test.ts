import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db/database';
import { LeaveService } from './leave';
import type { Actor, BaseRecord } from '../../shared/types';

const manager:Actor={userId:'M-1',name:'Manager',role:'Manager',employeeId:'EMP-1',departmentId:'DEP-A'};
const row=(id:string,fields:Record<string,unknown>={}):BaseRecord=>({id,version:1,createdAt:'2026-12-01T00:00:00.000Z',updatedAt:'2026-12-01T00:00:00.000Z',createdBy:'test',updatedBy:'test',deletedAt:null,...fields});
const service=new LeaveService();
beforeEach(async()=>{await db.delete();await db.open();});

describe('Phase 2 leave department authorization',()=>{
  it('blocks managers from creating leave for another department',async()=>{
    await db.tableFor('employees').add(row('EMP-2',{departmentId:'DEP-B'}));
    await expect(service.create({employeeId:'EMP-2',leaveTypeId:'LT-01',startDate:'2026-12-08',endDate:'2026-12-08',reason:'Personal'},manager)).rejects.toMatchObject({status:403,code:'ROW_SCOPE_DENIED'});
  });
  it('blocks managers from cancelling another department leave',async()=>{
    await db.tableFor('employees').add(row('EMP-2',{departmentId:'DEP-B'}));
    await db.tableFor('leave_requests').add(row('LV-2',{employeeId:'EMP-2',leaveTypeId:'LT-01',startDate:'2026-12-08',endDate:'2026-12-08',days:1,status:'Pending'}));
    await expect(service.cancel('LV-2',manager)).rejects.toMatchObject({status:403,code:'ROW_SCOPE_DENIED'});
  });
});
