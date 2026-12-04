import { shiftSchema, holidaySchema } from '../../shared/schemas';
import type { Actor, BaseRecord } from '../../shared/types';
import { db } from '../db/database';
import { DexieRepository } from '../repositories/dexieRepository';

const shifts = new DexieRepository('shifts');
const holidays = new DexieRepository('holidays');
const fail = (status:number, code:string, message:string) => Object.assign(Error(message), {status,code});
const stamp = () => new Date().toISOString();
const assertAdmin = (actor:Actor) => { if (!['HR','Super Admin'].includes(actor.role)) throw fail(403,'FORBIDDEN','Only HR or Super Admin can manage shifts and holidays'); };

export class SchedulingService {
  async listShifts(actor:Actor) { assertAdmin(actor); return (await shifts.list({page:1,pageSize:100,sort:'name'})).data; }
  async createShift(input:unknown,actor:Actor) {
    assertAdmin(actor);
    const parsed=shiftSchema.safeParse(input);
    if(!parsed.success) throw Object.assign(Error('Shift details are invalid'),{status:422,code:'VALIDATION_ERROR',fields:Object.fromEntries(parsed.error.issues.map(x=>[String(x.path[0]),x.message]))});
    if(parsed.data.startTime===parsed.data.endTime) throw Object.assign(Error('Shift start and end times must differ'),{status:422,code:'VALIDATION_ERROR',fields:{endTime:'Shift start and end times must differ'}});
    const existing=await db.tableFor('shifts').where('name').equals(parsed.data.name).filter(r=>!r.deletedAt).first();
    if(existing) throw fail(409,'DUPLICATE_SHIFT','A shift with this name already exists');
    return shifts.create({id:crypto.randomUUID(),...parsed.data,version:1,createdAt:stamp(),updatedAt:stamp(),createdBy:actor.userId,updatedBy:actor.userId,deletedAt:null} as BaseRecord);
  }
  async updateShift(id:string,input:unknown,version:number,actor:Actor) {
    assertAdmin(actor);
    const parsed=shiftSchema.partial().safeParse(input);
    if(!parsed.success) throw Object.assign(Error('Shift details are invalid'),{status:422,code:'VALIDATION_ERROR',fields:Object.fromEntries(parsed.error.issues.map(x=>[String(x.path[0]),x.message]))});
    const current=await shifts.get(id); if(!current) throw fail(404,'NOT_FOUND','Shift not found');
    const startTime=String(parsed.data.startTime??current.startTime??''),endTime=String(parsed.data.endTime??current.endTime??'');if(startTime&&endTime&&startTime===endTime)throw Object.assign(Error('Shift start and end times must differ'),{status:422,code:'VALIDATION_ERROR',fields:{endTime:'Shift start and end times must differ'}});
    if(parsed.data.name && parsed.data.name!==current.name){const duplicate=await db.tableFor('shifts').where('name').equals(parsed.data.name).filter(r=>!r.deletedAt).first();if(duplicate&&duplicate.id!==id)throw fail(409,'DUPLICATE_SHIFT','A shift with this name already exists');}
    return shifts.update(id,{...parsed.data,updatedBy:actor.userId},version);
  }
  async deleteShift(id:string,actor:Actor) {
    assertAdmin(actor);
    if(!await shifts.get(id)) throw fail(404,'NOT_FOUND','Shift not found');
    const assigned=await db.tableFor('shift_assignments').where('shiftId').equals(id).count();
    if(assigned) throw fail(409,'SHIFT_IN_USE','Reassign employees before deleting this shift');
    await shifts.softDelete(id,actor.userId); return {id,deleted:true};
  }
  async listHolidays(actor:Actor) { assertAdmin(actor); return (await holidays.list({page:1,pageSize:100,sort:'date'})).data; }
  async createHoliday(input:unknown,actor:Actor) {
    assertAdmin(actor);
    const parsed=holidaySchema.safeParse(input);
    if(!parsed.success) throw Object.assign(Error('Holiday details are invalid'),{status:422,code:'VALIDATION_ERROR',fields:Object.fromEntries(parsed.error.issues.map(x=>[String(x.path[0]),x.message]))});
    const existing=await db.tableFor('holidays').where('date').equals(parsed.data.date).filter(r=>!r.deletedAt).first();
    if(existing) throw fail(409,'DUPLICATE_HOLIDAY','A holiday already exists for this date');
    return holidays.create({id:crypto.randomUUID(),...parsed.data,version:1,createdAt:stamp(),updatedAt:stamp(),createdBy:actor.userId,updatedBy:actor.userId,deletedAt:null} as BaseRecord);
  }
  async updateHoliday(id:string,input:unknown,version:number,actor:Actor) {
    assertAdmin(actor);
    const parsed=holidaySchema.partial().safeParse(input);
    if(!parsed.success) throw Object.assign(Error('Holiday details are invalid'),{status:422,code:'VALIDATION_ERROR',fields:Object.fromEntries(parsed.error.issues.map(x=>[String(x.path[0]),x.message]))});
    if(!await holidays.get(id)) throw fail(404,'NOT_FOUND','Holiday not found');
    if(parsed.data.date){const duplicate=await db.tableFor('holidays').where('date').equals(parsed.data.date).filter(r=>!r.deletedAt).first();if(duplicate&&duplicate.id!==id)throw fail(409,'DUPLICATE_HOLIDAY','A holiday already exists for this date');}
    return holidays.update(id,{...parsed.data,updatedBy:actor.userId},version);
  }
  async deleteHoliday(id:string,actor:Actor) {
    assertAdmin(actor);
    if(!await holidays.get(id)) throw fail(404,'NOT_FOUND','Holiday not found');
    await holidays.softDelete(id,actor.userId); return {id,deleted:true};
  }
}
