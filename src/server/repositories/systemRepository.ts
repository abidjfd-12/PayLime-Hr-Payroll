import type { BaseRecord, TableName } from '../../shared/types';
import { db } from '../db/database';
import { DexieRepository } from './dexieRepository';
const allowed:TableName[]=['roles','role_permissions','users','employees','departments','designations','shifts','shift_assignments','attendance_records','attendance_corrections','holidays','leave_types','leave_policies','leave_balances','leave_balance_ledger','leave_requests','salary_structures','salary_revisions','payroll_runs','payroll_items','payroll_adjustments','loans','loan_installments','final_settlements','salary_slips','employee_records','clearance_items','notifications','audit_logs','login_history','settings','announcements','profile_update_requests','recruitment_candidates','kpis','assets','asset_assignments','expense_claims','employee_documents','employee_bank_accounts','files'];
const encodeBlob=async(blob:Blob)=>{const bytes=new Uint8Array(await blob.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));return btoa(binary);};
const decodeBlob=(value:string,mimeType:string)=>{const binary=atob(value),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);return new Blob([bytes],{type:mimeType});};
export class SystemRepository{
 private repo(name:TableName){return new DexieRepository(name);}
 list(name:TableName){return this.repo(name).list({page:1,pageSize:100,sort:'-createdAt'});}
 get(name:TableName,id:string){return this.repo(name).get(id);}
 create(name:TableName,row:BaseRecord){return this.repo(name).create(row);}
 update(name:TableName,id:string,patch:Partial<BaseRecord>,version:number){return this.repo(name).update(id,patch,version);}
 remove(name:TableName,id:string,actorId:string){return this.repo(name).softDelete(id,actorId);}
 async exportWorkspace(){const tables:Record<string,BaseRecord[]>={};for(const name of allowed){const rows=await db.tableFor(name).toArray(),output:BaseRecord[]=[];for(const row of rows){if(row.deletedAt&&name!=='users')continue;const copy={...row};if(name==='users')delete copy.passwordHash;if(name==='files'&&copy.blob instanceof Blob){copy.blobBase64=await encodeBlob(copy.blob);delete copy.blob;}output.push(copy);}tables[name]=output;}return{format:'paylime-demo-backup',version:1,exportedAt:new Date().toISOString(),tables};}
 async importWorkspace(value:unknown){
  const invalid=()=>Object.assign(Error('Backup file format is invalid or incomplete'),{status:422,code:'INVALID_BACKUP'});
  if(!value||typeof value!=='object'||Array.isArray(value)||(value as any).format!=='paylime-demo-backup'||(value as any).version!==1||!(value as any).tables||typeof (value as any).tables!=='object'||Array.isArray((value as any).tables))throw invalid();
  const source=(value as any).tables as Record<string,unknown>,keys=Object.keys(source);
  if(keys.length!==allowed.length||allowed.some(name=>!Object.prototype.hasOwnProperty.call(source,name)))throw invalid();
  const oldUsers=await db.tableFor('users').toArray(),passwords=new Map(oldUsers.filter(u=>typeof u.passwordHash==='string'&&u.passwordHash).map(u=>[String(u.id),u.passwordHash]));
  const normalized=new Map<TableName,BaseRecord[]>();
  for(const key of keys){
   if(!allowed.includes(key as TableName)||!Array.isArray(source[key])||(source[key] as unknown[]).length>10000)throw invalid();
   const name=key as TableName,seen=new Set<string>(),rows:BaseRecord[]=[];
   for(const entry of source[key] as unknown[]){
    if(!entry||typeof entry!=='object'||Array.isArray(entry))throw invalid();
    const input=entry as Record<string,unknown>,id=typeof input.id==='string'?input.id.trim():'';
    if(!id||id.length>256||seen.has(id))throw invalid();seen.add(id);
    const copy={...input,id} as BaseRecord;
    if(name==='users'){
     const localPassword=passwords.get(id);if(!localPassword)throw Object.assign(Error('This backup contains a user account without a local demo credential. Restore it in the browser where that account was created.'),{status:422,code:'BACKUP_CREDENTIAL_MISSING'});
     copy.passwordHash=localPassword;
    }
    if(name==='files'&&typeof copy.blobBase64==='string'){
     if(copy.blobBase64.length>20_000_000||!/^[A-Za-z0-9+/]*={0,2}$/.test(copy.blobBase64))throw invalid();
     try{copy.blob=decodeBlob(copy.blobBase64,String(copy.mimeType??'application/octet-stream'));}catch{throw invalid();}
     delete copy.blobBase64;
    }
    rows.push(copy);
   }
   normalized.set(name,rows);
  }
  if(!(normalized.get('users')??[]).length)throw invalid();
  await db.transaction('rw',[...allowed.map(n=>db.tableFor(n)),db.tableFor('sessions')],async()=>{
   await db.tableFor('sessions').clear();
   for(const name of allowed){await db.tableFor(name).clear();const rows=normalized.get(name)??[];if(rows.length)await db.tableFor(name).bulkPut(rows);}
  });
  return{imported:true,tables:keys.length};
 }
}
