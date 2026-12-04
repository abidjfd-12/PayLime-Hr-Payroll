import type { BaseRecord, TableName } from '../../shared/types';
import { DexieRepository } from './dexieRepository';
import { db } from '../db/database';
export class FinanceRepository{
 private repo=(name:TableName)=>new DexieRepository(name);
 list(name:'loans'|'final_settlements'|'expense_claims'){return this.repo(name).list({page:1,pageSize:100,sort:'-createdAt'});}
 get(name:'loans'|'final_settlements'|'expense_claims',id:string){return this.repo(name).get(id);}
 create(name:'loans'|'final_settlements'|'expense_claims',row:BaseRecord){return this.repo(name).create(row);}
 update(name:'loans'|'final_settlements'|'expense_claims',id:string,patch:Partial<BaseRecord>,version:number){return this.repo(name).update(id,patch,version);}
 remove(name:'loans'|'final_settlements'|'expense_claims',id:string,actorId:string){return this.repo(name).softDelete(id,actorId);}
 employees(){return db.tableFor('employees').filter(r=>!r.deletedAt).toArray();}
 clearance(settlementId:string){return db.tableFor('clearance_items').where('settlementId').equals(settlementId).toArray();}
 async saveClearance(row:BaseRecord){await db.tableFor('clearance_items').put(row);return row;}
}
