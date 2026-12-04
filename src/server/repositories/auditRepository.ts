import{db}from'../db/database';import type{Actor,BaseRecord,ModuleName}from'../../shared/types';
export interface IAuditRepository{write(entry:BaseRecord,notification:BaseRecord):Promise<void>;}
export class DexieAuditRepository implements IAuditRepository{private audit=db.tableFor('audit_logs');private notifications=db.tableFor('notifications');async write(entry:BaseRecord,notification:BaseRecord){await db.transaction('rw',[this.audit,this.notifications],async()=>{await this.audit.add(entry);await this.notifications.add(notification);});}}
