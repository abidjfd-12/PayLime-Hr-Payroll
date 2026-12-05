import type { BaseRecord } from '../../shared/types';
import { db } from '../db/database';
import { DexieRepository } from './dexieRepository';

export class SchedulingRepository {
  private shifts=new DexieRepository('shifts');
  private holidays=new DexieRepository('holidays');
  listShifts(){return this.shifts.list({page:1,pageSize:100,sort:'name'});}
  getShift(id:string){return this.shifts.get(id);}
  createShift(row:BaseRecord){return this.shifts.create(row);}
  updateShift(id:string,patch:Partial<BaseRecord>,version:number){return this.shifts.update(id,patch,version);}
  softDeleteShift(id:string,actorId:string){return this.shifts.softDelete(id,actorId);}
  findShiftByName(name:string){return db.tableFor('shifts').where('name').equals(name).filter(r=>!r.deletedAt).first();}
  async hasAssignments(shiftId:string){return (await db.tableFor('shift_assignments').where('shiftId').equals(shiftId).filter(r=>!r.deletedAt).count())>0;}
  listHolidays(){return this.holidays.list({page:1,pageSize:100,sort:'date'});}
  getHoliday(id:string){return this.holidays.get(id);}
  createHoliday(row:BaseRecord){return this.holidays.create(row);}
  updateHoliday(id:string,patch:Partial<BaseRecord>,version:number){return this.holidays.update(id,patch,version);}
  softDeleteHoliday(id:string,actorId:string){return this.holidays.softDelete(id,actorId);}
  findHolidayByDate(date:string){return db.tableFor('holidays').where('date').equals(date).filter(r=>!r.deletedAt).first();}

  async listAssignments(filters:{employeeId?:string;shiftId?:string;departmentId?:string}={}){const rows=await db.tableFor('shift_assignments').filter(r=>!r.deletedAt&&(!filters.employeeId||r.employeeId===filters.employeeId)&&(!filters.shiftId||r.shiftId===filters.shiftId)).toArray();if(!filters.departmentId)return rows;const result=[];for(const row of rows){const employee=await db.tableFor('employees').get(String(row.employeeId));if(employee?.departmentId===filters.departmentId)result.push(row);}return result;}
  async assignShift(input:{employeeId:string;shiftId:string;date:string},actorId:string){
    const assignments=db.tableFor('shift_assignments'),employees=db.tableFor('employees'),shifts=db.tableFor('shifts');
    return db.transaction('rw',[assignments,employees,shifts],async()=>{
      const employee=await employees.get(input.employeeId),shift=await shifts.get(input.shiftId);
      if(!employee||employee.deletedAt)throw Object.assign(Error('Employee not found'),{status:404,code:'EMPLOYEE_NOT_FOUND'});
      if(!shift||shift.deletedAt)throw Object.assign(Error('Shift not found'),{status:404,code:'SHIFT_NOT_FOUND'});
      const existing=await assignments.where('employeeId').equals(input.employeeId).filter(r=>r.date===input.date&&!r.deletedAt).first(),now=new Date().toISOString();
      if(existing){const next={...existing,shiftId:input.shiftId,updatedAt:now,updatedBy:actorId,version:Number(existing.version??1)+1};await assignments.put(next);return next;}
      const row={id:crypto.randomUUID(),...input,version:1,createdAt:now,updatedAt:now,createdBy:actorId,updatedBy:actorId,deletedAt:null};await assignments.add(row);return row;
    });
  }
}
