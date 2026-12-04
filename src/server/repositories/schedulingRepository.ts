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
}
