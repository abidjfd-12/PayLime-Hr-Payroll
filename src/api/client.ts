import type{Actor}from'../shared/types';
import{currentActor}from'./phase3';
import{ResourceService}from'../server/services/resource';
import{SystemService}from'../server/services/system';
import{ReportsService}from'../server/services/reports';
import{PeopleService}from'../server/services/people';
import{authorize}from'../server/middleware/authorize';
import{auditMutation}from'../server/middleware/audit';
import{authenticate,changePassword,createPasswordReset,resetPassword,getCurrentUser,getSessions,getLoginHistory,issueSession,revokeSession,isSessionActive,getActorByEmail}from'../server/services/auth';
import{createDemoToken,verifyAccessToken}from'../server/security/jwt';
import{loginSchema,twoFactorVerifySchema,refreshTokenSchema,forgotPasswordSchema,resetPasswordSchema,changePasswordSchema}from'../shared/schemas';
import{resetDemoData}from'../server/seed';
import{clearLoginFailures,injectFailure,isLoginLocked,recordLoginFailure,simulateLatency}from'../server/middleware/pipeline';
const resources=new ResourceService(),system=new SystemService(),reports=new ReportsService(),people=new PeopleService();
let access:string|null=null,refreshToken:string|null=null,onUnauthorized:()=>void=()=>{};
export function setUnauthorizedHandler(handler:()=>void){onUnauthorized=handler;}
export function setSession(value:{accessToken:string;refreshToken?:string}|null){access=value?.accessToken??null;refreshToken=value?.refreshToken??null;}
export class ApiClientError extends Error{constructor(public status:number,public code:string,message:string,public fields?:Record<string,string>){super(message);}}
const bodyOf=(init:RequestInit)=>{if(!init.body)return undefined;if(typeof init.body==='string'){try{return JSON.parse(init.body);}catch{return init.body;}}return init.body;};
const fail=(status:number,code:string,message:string,fields?:Record<string,string>):never=>{throw Object.assign(Error(message),{status,code,fields});};
const ok=<T,>(data:T)=>({data});
function actor(){return currentActor();}
async function directRequest(path:string,init:RequestInit={}):Promise<any>{
 const url=new URL(path,'http://paylime.local'),pathname=url.pathname.replace(/^\/api\/v1/,'').replace(/\/$/,''),method=(init.method??'GET').toUpperCase(),body=bodyOf(init);
 if(pathname==='/auth/login'&&method==='POST'){const parsed=loginSchema.safeParse(body);if(!parsed.success)fail(422,'VALIDATION_ERROR','Check the submitted fields',Object.fromEntries(parsed.error.issues.map(x=>[String(x.path[0]),x.message])));const email=parsed.data!.email.trim().toLowerCase();if(isLoginLocked(email))fail(429,'ACCOUNT_LOCKED','Too many failed sign-in attempts. Try again after the temporary lock expires.');let result;try{result=await authenticate(email,parsed.data!.password);clearLoginFailures(email);}catch(error){const value=error as Error&{status?:number};if(value.status===401)recordLoginFailure(email);throw error;}if('user'in result){const a:Actor={userId:String(result.user.id),name:String(result.user.name),role:result.user.role as Actor['role'],employeeId:result.user.employeeId as string|null};await auditMutation(a,'login','auth','users',a.userId,null,{email,role:a.role});}return ok(result);}
 if(pathname==='/auth/refresh'&&method==='POST'){const parsed=refreshTokenSchema.safeParse(body);if(!parsed.success)fail(422,'VALIDATION_ERROR','Check the submitted fields');const a=(await verifyAccessToken(parsed.data!.refreshToken,'refresh')) as Actor|null;if(!a||!(await isSessionActive(a)))fail(401,'UNAUTHORIZED','Refresh token expired or session revoked');return ok({accessToken:createDemoToken(a as Actor,30,'access'),expiresIn:1800});}
 if(pathname==='/auth/2fa/verify'&&method==='POST'){const parsed=twoFactorVerifySchema.safeParse(body);if(!parsed.success)fail(422,'VALIDATION_ERROR','Check the submitted fields');if(parsed.data!.otp!=='123456')fail(422,'INVALID_OTP','Invalid verification code');const a=(await verifyAccessToken(parsed.data!.challengeToken,'challenge')) as Actor|null;if(!a)fail(401,'UNAUTHORIZED','2FA challenge expired');const session=await issueSession(a as Actor);await auditMutation(a as Actor,'2fa_verified','auth','sessions',(a as Actor).userId,null,{verified:true});return ok(session);}
 if(pathname==='/auth/forgot-password'&&method==='POST'){const parsed=forgotPasswordSchema.safeParse(body);if(!parsed.success)fail(422,'VALIDATION_ERROR','Check the submitted fields');return ok(await createPasswordReset(parsed.data!.email));}
 if(pathname==='/auth/reset-password'&&method==='POST'){const parsed=resetPasswordSchema.safeParse(body);if(!parsed.success)fail(422,'VALIDATION_ERROR','Check the submitted fields');const result=await resetPassword(parsed.data!.email,parsed.data!.token,parsed.data!.password),a=await getActorByEmail(parsed.data!.email);if(a)await auditMutation(a,'password_reset','auth','users',a.userId,null,{passwordChanged:true});return ok(result);}
 const a=actor();
 if(pathname==='/auth/logout'&&method==='POST'){const sessionActor=access?await verifyAccessToken(access,'access'):null,logoutActor=sessionActor??a;const result=await revokeSession(logoutActor);await auditMutation(logoutActor,'logout','auth','sessions',logoutActor.sessionId??logoutActor.userId,{active:true},{active:false});return ok(result);}
 if(pathname==='/auth/me'&&method==='GET')return ok(await getCurrentUser(a.userId));
 if(pathname==='/auth/sessions'&&method==='GET')return ok(await getSessions(a));
 if(pathname==='/auth/login-history'&&method==='GET')return ok(await getLoginHistory(['Super Admin','HR'].includes(a.role)?undefined:a.userId));
 if(pathname==='/auth/change-password'&&method==='POST'){const parsed=changePasswordSchema.safeParse(body);if(!parsed.success)fail(422,'VALIDATION_ERROR','Check the submitted fields');const result=await changePassword(a.userId,parsed.data!.currentPassword,parsed.data!.newPassword);await auditMutation(a,'password_change','auth','users',a.userId,null,{passwordChanged:true});return ok(result);}
 if(pathname==='/system/reset-demo-data'&&method==='POST'){if(a.role!=='Super Admin')fail(403,'FORBIDDEN','Only Super Admin can reset demo data');return ok(await resetDemoData());}
 if(pathname==='/settings'&&method==='GET')return ok(await system.settings(a));
 if(pathname==='/settings'&&method==='PATCH')return ok(await system.updateSettings(body as Record<string,unknown>,a));
 const reportMatch=pathname.match(/^\/reports\/([^/]+)$/);if(reportMatch&&method==='GET')return ok(await reports.get(decodeURIComponent(reportMatch[1]),url.searchParams.get('period')??'',url.searchParams.get('departmentId')??undefined,a));
 if(pathname==='/employees/export'&&method==='GET'){authorize(a,'people','export');return ok(await people.exportRows(a));}
 if(pathname==='/employees/import'&&method==='POST'){authorize(a,'people','create');const result=await people.importRows((body as any)?.rows??[],a);await auditMutation(a,'import','people','employees','bulk',null,result);return ok(result);}
 const exitMatch=pathname.match(/^\/employees\/([^/]+)\/exit$/);if(exitMatch&&method==='POST'){authorize(a,'people','edit');const version=Number(new Headers(init.headers).get('If-Match')??0);return ok(await people.exit(decodeURIComponent(exitMatch[1]),body as any,version,a));}
 const reinstateMatch=pathname.match(/^\/employees\/([^/]+)\/reinstate$/);if(reinstateMatch&&method==='POST')return ok(await people.reinstate(decodeURIComponent(reinstateMatch[1]),a));
 const docMatch=pathname.match(/^\/employees\/([^/]+)\/documents$/);if(docMatch){const employeeId=decodeURIComponent(docMatch[1]);if(method==='GET')return ok(await people.listDocuments(employeeId,a));if(method==='POST'&&body instanceof FormData){const fileEntry=body.get('file');if(!fileEntry||typeof fileEntry==='string')fail(422,'FILE_REQUIRED','A file is required');const file=fileEntry as File;const kind=String(body.get('kind')??'document')==='photo'?'photo':'document';return ok(await people.attachFile(employeeId,file,file.name||'employee-file',file.type||'application/octet-stream',kind,a));}}
 const fileMatch=pathname.match(/^\/files\/([^/]+)$/);if(fileMatch&&method==='GET'){const file=await people.getFile(decodeURIComponent(fileMatch[1]),a);return file.blob;}
 const generic=pathname.match(/^\/([^/]+)(?:\/([^/]+))?$/);if(!generic)fail(404,'NOT_FOUND','Endpoint not found');
 const match=generic as RegExpMatchArray,resource=decodeURIComponent(match[1]!),id=match[2]?decodeURIComponent(match[2]):null,module=resources.moduleFor(resource);if(!module)fail(404,'NOT_FOUND','Endpoint not found');
 const action=method==='GET'?'view':method==='POST'?'create':method==='DELETE'?'delete':'edit';authorize(a,module,action as any);
 if(method==='GET'){if(id)return ok(await resources.get(resource,id,a));const filters:Record<string,string>={};for(const[k,v]of url.searchParams.entries()){const match=k.match(/^filter\[([^\]]+)\]$/);if(match)filters[match[1]]=v;}return resources.list(resource,{page:Number(url.searchParams.get('page')||1),pageSize:Number(url.searchParams.get('pageSize')||20),search:url.searchParams.get('search')||undefined,sort:url.searchParams.get('sort')||undefined,filters},a);}
 if(method==='POST'){const created=await resources.create(resource,body,a);await auditMutation(a,'create',module,resource,created.id,null,created);return ok(created);}
 if(!id)fail(400,'RECORD_ID_REQUIRED','Record id required');const recordId=id as string,before=await resources.get(resource,recordId,a);
 if(method==='DELETE'){await resources.remove(resource,recordId,a);await auditMutation(a,'delete',module,resource,recordId,before,{deletedAt:new Date().toISOString()});return ok({id,deleted:true});}
 const version=Number(new Headers(init.headers).get('If-Match')??0),updated=await resources.update(resource,recordId,body,version,a);await auditMutation(a,'update',module,resource,recordId,before,updated);return ok(updated);
}
export async function apiRequest<T>(path:string,init:RequestInit={}):Promise<T>{try{return await directRequest(path,init) as T;}catch(error){const value=error as Error&{status?:number;code?:string;fields?:Record<string,string>};const status=value.status??500;if(status===401){setSession(null);onUnauthorized();}throw new ApiClientError(status,value.code??'REQUEST_FAILED',value.message??'Request failed',value.fields);}}
export const api={get:<T>(path:string)=>apiRequest<T>(path),post:<T>(path:string,value:unknown)=>apiRequest<T>(path,{method:'POST',body:JSON.stringify(value)}),patch:<T>(path:string,value:unknown,version:number)=>apiRequest<T>(path,{method:'PATCH',body:JSON.stringify(value),headers:{'If-Match':String(version)}}),upload:<T>(path:string,form:FormData)=>apiRequest<T>(path,{method:'POST',body:form}),delete:<T>(path:string)=>apiRequest<T>(path,{method:'DELETE'})};
