import { shiftSchema, holidaySchema, shiftAssignmentSchema } from '../../shared/schemas';
import type { Actor, BaseRecord } from '../../shared/types';
import { SchedulingRepository } from '../repositories/schedulingRepository';

const repository = new SchedulingRepository();
const fail = (status:number, code:string, message:string) => Object.assign(Error(message), {status,code});
const stamp = () => new Date().toISOString();
const assertAdmin = (actor:Actor) => { if (!['HR','Super Admin'].includes(actor.role)) throw fail(403,'FORBIDDEN','Only HR or Super Admin can manage shifts and holidays'); };
const validationError = (message:string, issues:{path:(string|number)[];message:string}[]) => Object.assign(Error(message),{status:422,code:'VALIDATION_ERROR',fields:Object.fromEntries(issues.map(issue=>[String(issue.path[0]),issue.message]))});

export class SchedulingService {
  async listShifts(actor:Actor) { assertAdmin(actor); return (await repository.listShifts()).data; }
  async createShift(input:unknown,actor:Actor) {
    assertAdmin(actor);
    const parsed=shiftSchema.safeParse(input);
    if(!parsed.success) throw validationError('Shift details are invalid',parsed.error.issues);
    if(parsed.data.startTime===parsed.data.endTime) throw Object.assign(Error('Shift start and end times must differ'),{status:422,code:'VALIDATION_ERROR',fields:{endTime:'Shift start and end times must differ'}});
    if(await repository.findShiftByName(parsed.data.name)) throw fail(409,'DUPLICATE_SHIFT','A shift with this name already exists');
    return repository.createShift({id:crypto.randomUUID(),...parsed.data,version:1,createdAt:stamp(),updatedAt:stamp(),createdBy:actor.userId,updatedBy:actor.userId,deletedAt:null} as BaseRecord);
  }
  async updateShift(id:string,input:unknown,version:number,actor:Actor) {
    assertAdmin(actor);
    const parsed=shiftSchema.partial().safeParse(input);
    if(!parsed.success) throw validationError('Shift details are invalid',parsed.error.issues);
    const current=await repository.getShift(id); if(!current) throw fail(404,'NOT_FOUND','Shift not found');
    const startTime=String(parsed.data.startTime??current.startTime??''),endTime=String(parsed.data.endTime??current.endTime??'');
    if(startTime&&endTime&&startTime===endTime) throw Object.assign(Error('Shift start and end times must differ'),{status:422,code:'VALIDATION_ERROR',fields:{endTime:'Shift start and end times must differ'}});
    if(parsed.data.name&&parsed.data.name!==current.name){const duplicate=await repository.findShiftByName(parsed.data.name);if(duplicate&&duplicate.id!==id)throw fail(409,'DUPLICATE_SHIFT','A shift with this name already exists');}
    return repository.updateShift(id,{...parsed.data,updatedBy:actor.userId},version);
  }
  async deleteShift(id:string,actor:Actor) {
    assertAdmin(actor);
    if(!await repository.getShift(id)) throw fail(404,'NOT_FOUND','Shift not found');
    if(await repository.hasAssignments(id)) throw fail(409,'SHIFT_IN_USE','Reassign employees before deleting this shift');
    await repository.softDeleteShift(id,actor.userId); return {id,deleted:true};
  }
  async listHolidays(actor:Actor) { assertAdmin(actor); return (await repository.listHolidays()).data; }
  async createHoliday(input:unknown,actor:Actor) {
    assertAdmin(actor);
    const parsed=holidaySchema.safeParse(input);
    if(!parsed.success) throw validationError('Holiday details are invalid',parsed.error.issues);
    if(await repository.findHolidayByDate(parsed.data.date)) throw fail(409,'DUPLICATE_HOLIDAY','A holiday already exists for this date');
    return repository.createHoliday({id:crypto.randomUUID(),...parsed.data,version:1,createdAt:stamp(),updatedAt:stamp(),createdBy:actor.userId,updatedBy:actor.userId,deletedAt:null} as BaseRecord);
  }
  async updateHoliday(id:string,input:unknown,version:number,actor:Actor) {
    assertAdmin(actor);
    const parsed=holidaySchema.partial().safeParse(input);
    if(!parsed.success) throw validationError('Holiday details are invalid',parsed.error.issues);
    if(!await repository.getHoliday(id)) throw fail(404,'NOT_FOUND','Holiday not found');
    if(parsed.data.date){const duplicate=await repository.findHolidayByDate(parsed.data.date);if(duplicate&&duplicate.id!==id)throw fail(409,'DUPLICATE_HOLIDAY','A holiday already exists for this date');}
    return repository.updateHoliday(id,{...parsed.data,updatedBy:actor.userId},version);
  }
  async deleteHoliday(id:string,actor:Actor) {
    assertAdmin(actor);
    if(!await repository.getHoliday(id)) throw fail(404,'NOT_FOUND','Holiday not found');
    await repository.softDeleteHoliday(id,actor.userId); return {id,deleted:true};
  }

  async listAssignments(filters:{employeeId?:string;shiftId?:string},actor:Actor){
    if(!['HR','Super Admin','Manager'].includes(actor.role))throw fail(403,'FORBIDDEN','Shift assignments are not available to this role');
    const rows=await repository.listAssignments(filters);
    if(actor.role==='Manager')return rows.filter(async row=>row.departmentId===actor.departmentId);
    return rows;
  }
  async assignShift(input:unknown,actor:Actor){
    assertAdmin(actor);
    const parsed=shiftAssignmentSchema.safeParse(input);
    if(!parsed.success)throw validationError('Shift assignment details are invalid',parsed.error.issues);
    return repository.assignShift(parsed.data,actor.userId);
  }
}
