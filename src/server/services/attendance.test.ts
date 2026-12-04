import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db/database';
import { AttendanceService } from './attendance';
import type { Actor, BaseRecord } from '../../shared/types';

const manager:Actor={userId:'manager-1',name:'Manager',role:'Manager',employeeId:'EMP-1',departmentId:'DEP-A'};
const hr:Actor={userId:'hr-1',name:'HR',role:'HR'};
const row=(id:string,fields:Record<string,unknown>={}):BaseRecord=>({id,version:1,createdAt:'2026-12-01T00:00:00.000Z',updatedAt:'2026-12-01T00:00:00.000Z',createdBy:'test',updatedBy:'test',deletedAt:null,...fields});
const service=new AttendanceService();

beforeEach(async()=>{await db.delete();await db.open();});

describe('Phase 2 attendance scope and validation',()=>{
  it('returns only the manager department attendance rows',async()=>{
    await db.tableFor('employees').bulkAdd([
      row('EMP-1',{departmentId:'DEP-A',name:'A'}),
      row('EMP-2',{departmentId:'DEP-B',name:'B'})
    ]);
    await db.tableFor('attendance_records').bulkAdd([
      row('ATT-1',{employeeId:'EMP-1',date:'2026-12-02',status:'Present'}),
      row('ATT-2',{employeeId:'EMP-2',date:'2026-12-02',status:'Present'})
    ]);
    const rows=await service.team('2026-12-01','2026-12-31',manager);
    expect(rows.map(x=>x.employeeId)).toEqual(['EMP-1']);
    expect((await service.team('2026-12-01','2026-12-31',hr)).length).toBe(2);
  });
  it('denies employee access to team attendance and cross-department check-in',async()=>{
    await db.tableFor('employees').add(row('EMP-2',{departmentId:'DEP-B',name:'B'}));
    await expect(service.team('2026-12-01','2026-12-31',{...manager,role:'Employee'})).rejects.toMatchObject({status:403});
    await expect(service.checkIn({employeeId:'EMP-2',date:'2026-12-02',time:'09:00'},manager)).rejects.toMatchObject({status:403,code:'ROW_SCOPE_DENIED'});
  });
  it('rejects malformed attendance date, time and GPS coordinates',async()=>{
    await db.tableFor('employees').add(row('EMP-1',{departmentId:'DEP-A'}));
    await expect(service.checkIn({date:'2026-12-02',time:'25:00'}, {...manager,role:'Employee'})).rejects.toMatchObject({status:422,code:'INVALID_ATTENDANCE_EVENT'});
    await expect(service.checkIn({date:'2026-12-02',time:'09:00',gps:{latitude:120,longitude:0}}, {...manager,role:'Employee'})).rejects.toMatchObject({status:422,code:'INVALID_GPS'});
  });
  it('restricts absent marking to HR and blocks locked payroll months',async()=>{
    await expect(service.runAbsentMarker('2026-12-02',manager)).rejects.toMatchObject({status:403,code:'FORBIDDEN'});
    await db.tableFor('payroll_runs').add(row('RUN-1',{period:'2026-11',status:'locked'}));
    await expect(service.runAbsentMarker('2026-11-20',hr)).rejects.toMatchObject({status:409,code:'PAYROLL_MONTH_LOCKED'});
  });
});
