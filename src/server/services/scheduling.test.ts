import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db/database';
import { SchedulingService } from './scheduling';
import type { Actor } from '../../shared/types';

const hr:Actor={userId:'test-hr',name:'Test HR',role:'HR'};
const employee:Actor={userId:'test-employee',name:'Employee',role:'Employee',employeeId:'EMP-0001'};
const service=new SchedulingService();

beforeEach(async()=>{await db.delete();await db.open();});

describe('Phase 2 scheduling services',()=>{
  it('creates, lists and updates a validated shift with optimistic versioning',async()=>{
    const created=await service.createShift({name:'Morning',startTime:'08:00',endTime:'16:00',graceMinutes:5,halfDayHours:4,weeklyOffDays:[0,6]},hr);
    expect(created.name).toBe('Morning');
    expect((await service.listShifts(hr)).map(x=>x.id)).toContain(created.id);
    const updated=await service.updateShift(String(created.id),{graceMinutes:15},1,hr);
    expect(updated.graceMinutes).toBe(15);
    await expect(service.updateShift(String(created.id),{graceMinutes:20},1,hr)).rejects.toMatchObject({status:409});
  });
  it('rejects invalid shift times and duplicate shift names',async()=>{
    await expect(service.createShift({name:'Bad',startTime:'25:00',endTime:'17:00'},hr)).rejects.toMatchObject({status:422,code:'VALIDATION_ERROR'});
    await service.createShift({name:'Standard',startTime:'09:00',endTime:'18:00'},hr);
    await expect(service.createShift({name:'Standard',startTime:'10:00',endTime:'19:00'},hr)).rejects.toMatchObject({status:409,code:'DUPLICATE_SHIFT'});
  });
  it('prevents deleting a shift that is still assigned',async()=>{
    const shift=await service.createShift({name:'Assigned',startTime:'09:00',endTime:'18:00'},hr);
    await db.tableFor('shift_assignments').add({id:'ASG-1',shiftId:shift.id,employeeId:'EMP-0001',date:'2026-12-01',version:1,createdAt:'2026-12-01',updatedAt:'2026-12-01',createdBy:'seed',updatedBy:'seed',deletedAt:null});
    await expect(service.deleteShift(String(shift.id),hr)).rejects.toMatchObject({status:409,code:'SHIFT_IN_USE'});
  });
  it('creates holidays, rejects duplicates, and supports removal',async()=>{
    const holiday=await service.createHoliday({date:'2026-12-25',name:'Quaid Day',type:'public'},hr);
    expect((await service.listHolidays(hr)).length).toBe(1);
    await expect(service.createHoliday({date:'2026-12-25',name:'Another holiday'},hr)).rejects.toMatchObject({status:409,code:'DUPLICATE_HOLIDAY'});
    await service.deleteHoliday(String(holiday.id),hr);
    expect((await service.listHolidays(hr)).length).toBe(0);
  });
  it('rejects non-HR users from changing scheduling configuration',async()=>{
    await expect(service.createHoliday({date:'2026-12-25',name:'Holiday'},employee)).rejects.toMatchObject({status:403,code:'FORBIDDEN'});
    await expect(service.listShifts(employee)).rejects.toMatchObject({status:403,code:'FORBIDDEN'});
  });
});
