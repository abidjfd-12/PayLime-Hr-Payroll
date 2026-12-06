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
 async approveSettlement(id:string,actorId:string){return db.transaction('rw',db.tableFor('final_settlements'),db.tableFor('clearance_items'),db.tableFor('loans'),db.tableFor('loan_installments'),async()=>{const settlement=await db.tableFor('final_settlements').get(id);if(!settlement||settlement.deletedAt)throw Object.assign(Error('Settlement not found'),{status:404,code:'NOT_FOUND'});if(settlement.status!=='draft')throw Object.assign(Error('Only draft settlements can be approved'),{status:409,code:'INVALID_SETTLEMENT_STATE'});const clearance=await db.tableFor('clearance_items').where('settlementId').equals(id).toArray(),required=['HR','Finance','IT','Administration'];if(clearance.length!==required.length||required.some(department=>!clearance.some(item=>item.department===department&&item.status==='cleared')))throw Object.assign(Error('All four department clearance items must be cleared before approval'),{status:409,code:'CLEARANCE_PENDING'});let remaining=Math.max(0,Number(settlement.loanRecovery??0));const loans=await db.tableFor('loans').where('employeeId').equals(String(settlement.employeeId)).filter(x=>x.status==='active'&&!x.deletedAt).toArray(),now=new Date().toISOString();for(const loan of loans){const amount=Math.min(remaining,Number(loan.outstanding??0));if(amount>0){await db.tableFor('loans').put({...loan,outstanding:Number(loan.outstanding??0)-amount,status:Number(loan.outstanding??0)-amount<=0?'paid':'active',updatedAt:now,updatedBy:actorId,version:Number(loan.version??1)+1});await db.tableFor('loan_installments').add({id:'LI-'+crypto.randomUUID(),loanId:loan.id,employeeId:settlement.employeeId,settlementId:id,kind:'final_settlement',amount,paidAt:now,version:1,createdAt:now,updatedAt:now,createdBy:actorId,updatedBy:actorId,deletedAt:null});remaining-=amount;}if(remaining<=0)break;}const updated={...settlement,status:'approved',approvedBy:actorId,approvedAt:now,updatedAt:now,updatedBy:actorId,version:Number(settlement.version??1)+1};await db.tableFor('final_settlements').put(updated);return updated;});}
 async recordRepayment(id:string,amount:number,actorId:string){
  return db.transaction('rw',db.tableFor('loans'),db.tableFor('loan_installments'),async()=>{
   const loan=await db.tableFor('loans').get(id);
   if(!loan||loan.deletedAt)throw Object.assign(Error('Loan not found'),{status:404,code:'NOT_FOUND'});
   const outstanding=Math.max(0,Number(loan.outstanding??0));
   if(loan.status!=='active'||amount<=0||amount>outstanding)throw Object.assign(Error('Repayment must not exceed the active outstanding balance'),{status:422,code:'INVALID_REPAYMENT'});
   const now=new Date().toISOString(),remaining=outstanding-amount;
   const updated={...loan,outstanding:remaining,status:remaining===0?'paid':'active',updatedAt:now,updatedBy:actorId,version:Number(loan.version??1)+1};
   await db.tableFor('loans').put(updated);
   await db.tableFor('loan_installments').add({id:'LI-'+crypto.randomUUID(),loanId:id,employeeId:loan.employeeId,kind:'manual_repayment',amount,paidAt:now,version:1,createdAt:now,updatedAt:now,createdBy:actorId,updatedBy:actorId,deletedAt:null});
   return updated;
  });
 }
 async createSettlementWithClearance(settlement:BaseRecord,clearance:BaseRecord[]){return db.transaction('rw',db.tableFor('final_settlements'),db.tableFor('clearance_items'),async()=>{await db.tableFor('final_settlements').add(settlement);await db.tableFor('clearance_items').bulkAdd(clearance);return settlement;});}
 async saveClearance(row:BaseRecord){await db.tableFor('clearance_items').put(row);return row;}
}
