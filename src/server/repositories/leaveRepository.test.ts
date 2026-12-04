import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db/database';
import { LeaveRepository } from './leaveRepository';
import type { BaseRecord } from '../../shared/types';

const row=(id:string,fields:Record<string,unknown>={}):BaseRecord=>({id,version:1,createdAt:'2026-12-01T00:00:00.000Z',updatedAt:'2026-12-01T00:00:00.000Z',createdBy:'test',updatedBy:'test',deletedAt:null,...fields});
const repo=new LeaveRepository();

beforeEach(async()=>{await db.delete();await db.open();});

describe('Phase 2 leave balance transactions',()=>{
  it('approves unpaid leave without requiring or deducting a paid balance',async()=>{
    await db.tableFor('leave_requests').add(row('LV-UNPAID',{employeeId:'EMP-1',leaveTypeId:'LT-04',startDate:'2026-12-08',endDate:'2026-12-08',days:1,paid:false,status:'Pending',reason:'Personal'}));
    const approved=await repo.approve('LV-UNPAID','HR-1');
    expect(approved.status).toBe('Approved');
    expect(await db.tableFor('leave_balances').count()).toBe(0);
    expect(await db.tableFor('leave_balance_ledger').count()).toBe(0);
    const attendance=await db.tableFor('attendance_records').where('[employeeId+date]').equals(['EMP-1','2026-12-08']).first();
    expect(attendance?.status).toBe('On Leave');
  });
  it('deducts paid leave through the balance and append-only ledger',async()=>{
    await db.tableFor('leave_balances').add(row('BAL-1',{employeeId:'EMP-1',leaveTypeId:'LT-01',opening:10,accrued:0,used:0,adjusted:0}));
    await db.tableFor('leave_balance_ledger').add(row('LEDGER-1',{employeeId:'EMP-1',leaveTypeId:'LT-01',amount:10,kind:'opening'}));
    await db.tableFor('leave_requests').add(row('LV-PAID',{employeeId:'EMP-1',leaveTypeId:'LT-01',startDate:'2026-12-08',endDate:'2026-12-08',days:1,paid:true,status:'Pending',reason:'Personal'}));
    await repo.approve('LV-PAID','HR-1');
    const balance=await db.tableFor('leave_balances').get('BAL-1');
    expect(balance?.used).toBe(1);
    const ledger=await db.tableFor('leave_balance_ledger').where('[employeeId+leaveTypeId]').equals(['EMP-1','LT-01']).toArray();
    expect(ledger.reduce((sum,x)=>sum+Number(x.amount),0)).toBe(9);
  });
});
