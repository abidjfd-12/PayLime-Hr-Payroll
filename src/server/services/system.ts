import type{Actor,BaseRecord,TableName}from'../../shared/types';import{SystemRepository}from'../repositories/systemRepository';import{db}from'../db/database';import{auditMutation}from'../middleware/audit';
const repository=new SystemRepository(),stamp=()=>new Date().toISOString(),row=(id:string,fields:Record<string,unknown>):BaseRecord=>({id,version:1,createdAt:stamp(),updatedAt:stamp(),createdBy:'system',updatedBy:'system',deletedAt:null,...fields});
const fail=(s:number,c:string,m:string)=>Object.assign(Error(m),{status:s,code:c});
const admin=(a:Actor)=>{if(!['Super Admin','HR'].includes(a.role))throw fail(403,'FORBIDDEN','HR system access is required');};
export class SystemService{
 private async audited<T>(actor:Actor,action:string,entity:string,result:T):Promise<T>{const id=String((result as any)?.id??'collection');await auditMutation(actor,action,'settings',entity,id,null,result);return result;}
 async settings(actor:Actor){admin(actor);return(await repository.list('settings')).data;}
 async updateSettings(input:Record<string,unknown>,actor:Actor){if(!['Super Admin','HR'].includes(actor.role))throw fail(403,'FORBIDDEN','HR system access is required');const allowed=['company','payroll','workingDays','notifications','currency','attendance'];const result=[];for(const key of Object.keys(input)){if(!allowed.includes(key))throw fail(422,'INVALID_SETTING','Unsupported setting: '+key);if(actor.role!=='Super Admin'&&['payroll','currency'].includes(key))throw fail(403,'FORBIDDEN','Only Super Admin can change payroll and currency settings');const current=(await repository.list('settings')).data.find(r=>r.key===key);if(current)result.push(await repository.update('settings',String(current.id),{value:input[key],updatedBy:actor.userId},Number(current.version)));else result.push(await repository.create('settings',row('SETTING-'+key,{key,value:input[key]})));}return this.audited(actor,'update','settings',result);}
 async notifications(actor:Actor){const rows=(await repository.list('notifications')).data;return rows.filter(r=>r.recipientUserId===actor.userId||r.recipientUserId==='all').sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));}
 async markNotificationRead(id:string,actor:Actor){const current=await repository.get('notifications',id);if(!current)throw fail(404,'NOT_FOUND','Notification not found');if(current.recipientUserId!==actor.userId&&current.recipientUserId!=='all')throw fail(403,'ROW_SCOPE_DENIED','This notification belongs to another user');const updated=await repository.update('notifications',id,{read:true,readAt:stamp(),updatedBy:actor.userId},Number(current.version));const now=stamp();await db.tableFor('audit_logs').add({id:crypto.randomUUID(),version:1,createdAt:now,updatedAt:now,createdBy:actor.userId,updatedBy:actor.userId,deletedAt:null,actorId:actor.userId,role:actor.role,action:'read',module:'settings',entity:'notifications',entityId:id,before:current,after:updated,ip:'demo',timestamp:now});return updated;}
 async audit(actor:Actor){if(!['Super Admin','HR'].includes(actor.role))throw fail(403,'FORBIDDEN','Audit history is restricted');return(await repository.list('audit_logs')).data;}
 async announcements(actor:Actor){const rows=(await repository.list('announcements')).data;return rows.filter(r=>actor.role==='Super Admin'||actor.role==='HR'||r.status==='published');}
 async createAnnouncement(input:any,actor:Actor){admin(actor);if(String(input.title??'').trim().length<3||String(input.body??'').trim().length<3)throw fail(422,'VALIDATION_ERROR','Announcement title and body are required');const created=await repository.create('announcements',row('ANN-'+crypto.randomUUID(),{title:String(input.title).trim(),body:String(input.body).trim(),status:input.status==='draft'?'draft':'published',publishedAt:input.status==='draft'?null:stamp().slice(0,10)}));return this.audited(actor,'create','announcements',created);}
 async requestProfileChange(input:Record<string,unknown>,actor:Actor){
  if(actor.role!=='Employee'||!actor.employeeId)throw fail(403,'FORBIDDEN','Only an employee can submit a self-service profile request');
  const allowed=['name','phone','address','emergencyContact'];
  for(const key of Object.keys(input))if(!allowed.includes(key))throw fail(422,'INVALID_PROFILE_FIELD','This profile field cannot be changed through self-service');
  const requested:Record<string,string>={};
  for(const [key,value] of Object.entries(input)){if(typeof value!=='string'||!value.trim()||value.trim().length>300)throw fail(422,'INVALID_PROFILE_VALUE','Profile update values must be non-empty text under 300 characters');requested[key]=value.trim();}
  if(!Object.keys(requested).length)throw fail(422,'EMPTY_PROFILE_REQUEST','Enter at least one profile field to update');
  if(requested.name&&requested.name.length<2)throw fail(422,'INVALID_PROFILE_VALUE','Name must contain at least 2 characters');
  if(requested.phone&&!/^03\d{2}-?\d{7}$/.test(requested.phone))throw fail(422,'INVALID_PROFILE_VALUE','Phone must use a valid Pakistan mobile format');
  const existing=(await repository.list('profile_update_requests')).data.find(r=>r.employeeId===actor.employeeId&&r.status==='pending');
  if(existing)throw fail(409,'REQUEST_PENDING','You already have a pending profile update request');
  const created=await repository.create('profile_update_requests',row('PROFILE-'+crypto.randomUUID(),{employeeId:actor.employeeId,requestedJson:requested,status:'pending'}));return this.audited(actor,'create','profile_update_requests',created);
 }
 async profileRequests(actor:Actor){admin(actor);return(await repository.list('profile_update_requests')).data;}
 async reviewProfileRequest(id:string,input:any,actor:Actor){admin(actor);if(!['approved','rejected'].includes(input.status))throw fail(422,'VALIDATION_ERROR','Status must be approved or rejected');const result=await db.transaction('rw',db.tableFor('profile_update_requests'),db.tableFor('employees'),async()=>{const current=await db.tableFor('profile_update_requests').get(id);if(!current||current.deletedAt)throw fail(404,'NOT_FOUND','Profile request not found');if(current.status!=='pending')throw fail(409,'INVALID_REQUEST_STATE','Profile request already reviewed');const now=stamp(),result={...current,status:input.status,reviewedBy:actor.userId,reviewedAt:now,reviewComment:String(input.comment??''),updatedAt:now,updatedBy:actor.userId,version:Number(current.version??1)+1};if(input.status==='approved'){const employee=await db.tableFor('employees').get(String(current.employeeId));if(!employee||employee.deletedAt)throw fail(404,'EMPLOYEE_NOT_FOUND','Profile request employee no longer exists');const patch=(current.requestedJson??{}) as Record<string,unknown>,safe=Object.fromEntries(Object.entries(patch).filter(([k])=>['name','phone','address','emergencyContact'].includes(k)));await db.tableFor('employees').put({...employee,...safe,updatedAt:now,updatedBy:actor.userId,version:Number(employee.version??1)+1});}await db.tableFor('profile_update_requests').put(result);return result;});return this.audited(actor,'review','profile_update_requests',result);}
 async employeeRecords(actor:Actor){
  const rows=(await repository.list('employee_records')).data;
  if(actor.role==='Employee'){if(!actor.employeeId)throw fail(403,'ROW_SCOPE_DENIED','Employee profile is not linked');return rows.filter(r=>r.employeeId===actor.employeeId);}
  if(actor.role==='Manager'){if(!String(actor.departmentId??'').trim())throw fail(403,'DEPARTMENT_SCOPE_REQUIRED','Manager record access requires an assigned department');const employees=(await repository.list('employees')).data,ids=new Set(employees.filter(e=>e.departmentId===actor.departmentId).map(e=>String(e.id)));return rows.filter(r=>ids.has(String(r.employeeId)));}
  if(!['HR','Super Admin'].includes(actor.role))throw fail(403,'FORBIDDEN','Employee record access is restricted');
  return rows;
 }
 async createEmployeeRecord(input:Record<string,unknown>,actor:Actor){
  if(actor.role==='Employee'&&!actor.employeeId)throw fail(403,'ROW_SCOPE_DENIED','Employee profile is not linked');
  if(actor.role==='Employee'&&input.employeeId!==undefined&&String(input.employeeId)!==String(actor.employeeId))throw fail(403,'ROW_SCOPE_DENIED','Employees may add records only to their own profile');
  const employeeId=actor.role==='Employee'?String(actor.employeeId):String(input.employeeId??'');
  if(!employeeId)throw fail(422,'EMPLOYEE_REQUIRED','An employee profile is required');
  if(!['Employee','HR','Super Admin'].includes(actor.role))throw fail(403,'FORBIDDEN','Only employees and HR administrators can add employee records');
  const employee=await repository.get('employees',employeeId);if(!employee)throw fail(404,'EMPLOYEE_NOT_FOUND','Employee not found');
  const type=String(input.type??input.recordType??'document');
  if(!['document','certificate','contract','promotion','warning','exit','other'].includes(type))throw fail(422,'INVALID_RECORD_TYPE','Unsupported employee record type');
  const effectiveDate=String(input.effectiveDate??input.issueDate??stamp().slice(0,10));
  if(!/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate)||Number.isNaN(Date.parse(effectiveDate)))throw fail(422,'INVALID_DATE','A valid issue or effective date is required');
  const details=input.details&&typeof input.details==='object'?input.details as Record<string,unknown>:{title:input.title,category:input.category,issueDate:input.issueDate,expiryDate:input.expiryDate};
  const expiryDate=String(details.expiryDate??input.expiryDate??'');
  if(expiryDate&&(!/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)||Number.isNaN(Date.parse(expiryDate))))throw fail(422,'INVALID_DATE','Expiry date must be a valid YYYY-MM-DD date');
  if(actor.role==='Employee'&&type!=='document')throw fail(403,'FORBIDDEN','Employees may submit document records only');
  const created=await repository.create('employee_records',row('ER-'+crypto.randomUUID(),{employeeId,type,effectiveDate,issueDate:effectiveDate,expiryDate:expiryDate||null,title:String(details.title??'Employee record').trim(),category:String(details.category??type),reason:String(input.reason??''),details,status:'active',createdBy:actor.userId}));return this.audited(actor,'create','employee_records',created);
 }
 async kpis(period:string|undefined,actor:Actor){
  if(!['Super Admin','HR','Manager','Employee'].includes(actor.role))throw fail(403,'FORBIDDEN','KPI access is restricted');
  const rows=(await repository.list('kpis')).data;
  const employeeId=actor.role==='Employee'?String(actor.employeeId??''):undefined;
  if(actor.role==='Employee'&&!employeeId)throw fail(403,'ROW_SCOPE_DENIED','Employee profile is not linked');
  const employees=(actor.role==='Manager')?(await repository.list('employees')).data:[];
  if(actor.role==='Manager'&&!String(actor.departmentId??'').trim())throw fail(403,'DEPARTMENT_SCOPE_REQUIRED','Manager KPI access requires an assigned department');
  const ids=new Set(employees.filter(e=>e.departmentId===actor.departmentId).map(e=>String(e.id)));
  return rows.filter(r=>(!period||r.period===period)&&(!employeeId||r.employeeId===employeeId)&&(actor.role!=='Manager'||ids.has(String(r.employeeId))));
 }
 async createKpi(input:Record<string,unknown>,actor:Actor){
  if(!['Super Admin','HR'].includes(actor.role))throw fail(403,'FORBIDDEN','Only HR and Super Admin can create KPI reviews');
  const employeeId=String(input.employeeId??''),employee=await repository.get('employees',employeeId),period=String(input.period??'');
  if(!employee)throw fail(404,'EMPLOYEE_NOT_FOUND','Employee not found');
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(period))throw fail(422,'INVALID_PERIOD','KPI period must use YYYY-MM format');
  const score=Number(input.score),category=String(input.category??'Overall').trim();if(!Number.isInteger(score)||score<0||score>100)throw fail(422,'INVALID_SCORE','KPI score must be a whole number between 0 and 100');
  if(!category||category.length>80)throw fail(422,'INVALID_CATEGORY','KPI category must contain 1 to 80 characters');
  const duplicate=(await repository.list('kpis')).data.find(x=>x.employeeId===employeeId&&x.period===period&&x.category===category);if(duplicate)throw fail(409,'KPI_EXISTS','A KPI review already exists for this employee, period and category');
  const created=await repository.create('kpis',row('KPI-'+crypto.randomUUID(),{employeeId,period,score,category,notes:String(input.notes??''),reviewedBy:actor.userId}));return this.audited(actor,'create','kpis',created);
 }
 async recruitment(actor:Actor){admin(actor);return(await repository.list('recruitment_candidates')).data;}
 async createCandidate(input:any,actor:Actor){admin(actor);if(String(input.name??'').trim().length<2||(input.email&&!String(input.email).includes('@')))throw fail(422,'VALIDATION_ERROR','Candidate name and a valid optional email are required');const email=String(input.email??'').trim().toLowerCase(),existing=email?(await repository.list('recruitment_candidates')).data.find(r=>String(r.email).toLowerCase()===email):null;if(existing)throw fail(409,'DUPLICATE_CANDIDATE','A candidate with this email already exists');const created=await repository.create('recruitment_candidates',row('CAND-'+crypto.randomUUID(),{name:String(input.name).trim(),email,phone:String(input.phone??''),appliedFor:String(input.appliedFor??''),stage:'applied'}));return this.audited(actor,'create','recruitment_candidates',created);}
 async updateCandidate(id:string,input:any,actor:Actor){admin(actor);const current=await repository.get('recruitment_candidates',id);if(!current)throw fail(404,'NOT_FOUND','Candidate not found');if(input.stage&&!['applied','screening','interview','offer','hired','rejected'].includes(input.stage))throw fail(422,'VALIDATION_ERROR','Invalid recruitment stage');const updated=await repository.update('recruitment_candidates',id,{stage:input.stage??current.stage,notes:input.notes??current.notes},Number(input.version??current.version));return this.audited(actor,'update','recruitment_candidates',updated);}
 async assets(actor:Actor){admin(actor);return(await repository.list('assets')).data;}
 async createAsset(input:any,actor:Actor){admin(actor);if(!String(input.assetTag??'').trim()||!String(input.name??'').trim())throw fail(422,'VALIDATION_ERROR','Asset tag and name are required');const duplicate=(await repository.list('assets')).data.find(r=>r.assetTag===input.assetTag);if(duplicate)throw fail(409,'DUPLICATE_ASSET_TAG','Asset tag already exists');const created=await repository.create('assets',row('ASSET-'+crypto.randomUUID(),{assetTag:String(input.assetTag),name:String(input.name),category:String(input.category??'Other'),status:'available'}));return this.audited(actor,'create','assets',created);}
 async assignAsset(id:string,employeeId:string,actor:Actor){admin(actor);const asset=await repository.get('assets',id),employee=await repository.get('employees',employeeId);if(!asset||!employee)throw fail(404,'NOT_FOUND','Asset or employee not found');if(asset.status!=='available')throw fail(409,'ASSET_UNAVAILABLE','Asset is not available');const assignment=await repository.create('asset_assignments',row('ASG-'+crypto.randomUUID(),{assetId:id,employeeId,assignedAt:stamp(),returnedAt:null}));await repository.update('assets',id,{status:'assigned',assignedTo:employeeId},Number(asset.version));return assignment;}
 async returnAsset(id:string,actor:Actor){admin(actor);const asset=await repository.get('assets',id);if(!asset)throw fail(404,'NOT_FOUND','Asset not found');if(asset.status!=='assigned')throw fail(409,'ASSET_NOT_ASSIGNED','Asset is not currently assigned');const assignments=(await repository.list('asset_assignments')).data,assignment=assignments.find(a=>a.assetId===id&&!a.returnedAt);if(assignment)await repository.update('asset_assignments',String(assignment.id),{returnedAt:stamp()},Number(assignment.version));return repository.update('assets',id,{status:'available',assignedTo:null},Number(asset.version));}
 async backup(actor:Actor){if(actor.role!=='Super Admin')throw fail(403,'FORBIDDEN','Only Super Admin can export a workspace backup');return repository.exportWorkspace();}
 async restore(input:unknown,actor:Actor){if(actor.role!=='Super Admin')throw fail(403,'FORBIDDEN','Only Super Admin can restore a workspace backup');return repository.importWorkspace(input);}
}
