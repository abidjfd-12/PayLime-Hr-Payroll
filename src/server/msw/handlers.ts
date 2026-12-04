import { http, HttpResponse } from 'msw';
import { resetDemoData } from '../seed';
import { requireActor } from '../middleware/auth';
import { requestId, simulateLatency, checkLoginRateLimit, injectFailure } from '../middleware/pipeline';
import { createDemoToken, verifyAccessToken } from '../security/jwt';
import { authenticate, changePassword, createPasswordReset, resetPassword, getCurrentUser, getSessions, getLoginHistory, issueSession, revokeSession, isSessionActive, getActorByEmail } from '../services/auth';
import { loginSchema } from '../../shared/schemas';
import { can } from '../../shared/permissions';
import type { ModuleName, Actor } from '../../shared/types';
import { auditMutation } from '../middleware/audit';
import { authorize, authorizeRow } from '../middleware/authorize';
import { DexieRepository } from '../repositories/dexieRepository';
import { employeeSchema } from '../../shared/schemas';
import { phase2Handlers } from './phase2Handlers';

const error = (e: unknown, id: string) => {
  const value = e as Error & { status?: number; code?: string; fields?: Record<string,string> };
  return HttpResponse.json({ error: { code: value.code ?? 'INTERNAL_ERROR', message: value.message ?? 'Unexpected error', ...(value.fields ? {fields:value.fields} : {}), requestId:id } }, {status:value.status ?? 500});
};
const ok = (data: unknown, status=200) => HttpResponse.json({data},{status});
export const handlers = [
  ...phase2Handlers,
  http.post('*/api/v1/auth/login', async ({request}) => {
    const id=requestId();
    try {
      await simulateLatency();
      injectFailure();
      if(!checkLoginRateLimit('demo-login')) return HttpResponse.json({error:{code:'RATE_LIMITED',message:'Too many login attempts. Try again in 60 seconds.',requestId:id}},{status:429});
      const parsed=loginSchema.safeParse(await request.json());
      if(!parsed.success) return HttpResponse.json({error:{code:'VALIDATION_ERROR',message:'Check the submitted fields',fields:Object.fromEntries(parsed.error.issues.map(x=>[String(x.path[0]),x.message])),requestId:id}},{status:422});
      const result=await authenticate(parsed.data.email,parsed.data.password);if('user'in result){const actor:Actor={userId:String(result.user.id),name:String(result.user.name),role:result.user.role as Actor['role'],employeeId:result.user.employeeId as string|null};await auditMutation(actor,'login','auth','users',actor.userId,null,{email:parsed.data.email,role:actor.role});}return ok(result);
    } catch(e) { return error(e,id); }
  }),
  http.post('*/api/v1/auth/refresh', async ({request}) => {
    const id=requestId();
    try { await simulateLatency();injectFailure();const body=await request.json() as {refreshToken?:string}; const actor=body.refreshToken?await verifyAccessToken(body.refreshToken,'refresh'):null; if(!actor||!(await isSessionActive(actor))) throw Object.assign(Error('Refresh token expired or session revoked'),{status:401,code:'UNAUTHORIZED'}); return ok({accessToken:createDemoToken(actor,30,'access'),expiresIn:1800}); }
    catch(e){return error(e,id);}
  }),
  http.post('*/api/v1/auth/logout', async ({request}) => {const id=requestId();try{await simulateLatency();injectFailure();const actor=await requireActor(request),result=await revokeSession(actor);await auditMutation(actor,'logout','auth','sessions',actor.sessionId??actor.userId,{active:true},{active:false});return ok(result);}catch(e){return error(e,id);}}),
  http.get('*/api/v1/auth/me', async ({request}) => {const id=requestId();try{const actor=await requireActor(request);return ok(await getCurrentUser(actor.userId));}catch(e){return error(e,id);}}),
  http.get('*/api/v1/auth/sessions', async ({request}) => {const id=requestId();try{const actor=await requireActor(request);return ok(await getSessions(actor));}catch(e){return error(e,id);}}),
  http.get('*/api/v1/auth/login-history', async ({request}) => {const id=requestId();try{const actor=await requireActor(request);return ok(await getLoginHistory(actor.userId));}catch(e){return error(e,id);}}),
  http.post('*/api/v1/auth/2fa/verify', async ({request}) => {const id=requestId();try{await simulateLatency();injectFailure();const body=await request.json() as {otp?:string;challengeToken?:string};if(body.otp!=='123456')throw Object.assign(Error('Invalid verification code'),{status:422,code:'INVALID_OTP'});const actor=body.challengeToken?await verifyAccessToken(body.challengeToken,'challenge'):null;if(!actor)throw Object.assign(Error('2FA challenge expired'),{status:401,code:'UNAUTHORIZED'});const session=await issueSession(actor);await auditMutation(actor,'2fa_verified','auth','sessions',actor.userId,null,{verified:true});return ok(session);}catch(e){return error(e,id);}}),
  http.post('*/api/v1/auth/forgot-password', async ({request}) => {const id=requestId();try{await simulateLatency();injectFailure();const body=await request.json() as {email?:string};return ok(await createPasswordReset(String(body.email??'')));}catch(e){return error(e,id);}}),
  http.post('*/api/v1/auth/reset-password', async ({request}) => {const id=requestId();try{await simulateLatency();injectFailure();const body=await request.json() as {email:string;token:string;password:string};const result=await resetPassword(body.email,body.token,body.password);const actor=await getActorByEmail(body.email);if(actor)await auditMutation(actor,'password_reset','auth','users',actor.userId,null,{passwordChanged:true});return ok(result);}catch(e){return error(e,id);}}),
  http.post('*/api/v1/auth/change-password', async ({request}) => {const id=requestId();try{const actor=await requireActor(request);const body=await request.json() as {currentPassword:string;newPassword:string};const result=await changePassword(actor.userId,body.currentPassword,body.newPassword);await auditMutation(actor,'password_change','auth','users',actor.userId,null,{passwordChanged:true});return ok(result);}catch(e){return error(e,id);}}),
  http.post('*/api/v1/system/reset-demo-data',async({request})=>{const id=requestId();try{const actor=await requireActor(request);if(actor.role!=='Super Admin')throw Object.assign(Error('Only Super Admin can reset demo data'),{status:403,code:'FORBIDDEN'});const result=await resetDemoData();return ok(result);}catch(e){return error(e,id);}}),
  http.all('*/api/v1/:resource/:id?', async ({request,params}) => {
    const id=requestId();
    try {
      await simulateLatency(); injectFailure();
      const actor=await requireActor(request),resource=String(params.resource);
      const modules:Record<string,ModuleName>={employees:'people',employee_documents:'people',employee_bank_accounts:'people',departments:'departments',designations:'departments',shifts:'attendance',shift_assignments:'attendance',holidays:'attendance',attendance_records:'attendance',leave_types:'leave',leave_policies:'leave',leave_requests:'leave',notifications:'notifications',payroll_runs:'payroll',payroll_items:'payroll',loans:'finance',salary_slips:'slips',announcements:'records'};
      const module=modules[resource];if(!module)throw Object.assign(Error('Endpoint not found'),{status:404,code:'NOT_FOUND'});
      const action=request.method==='GET'?'view':request.method==='POST'?'create':request.method==='DELETE'?'delete':'edit';
      authorize(actor,module,action as any);
      const repo=new DexieRepository(resource as any),recordId=params.id?String(params.id):null;
      if(request.method==='GET'){
        if(recordId){const row=await repo.get(recordId);if(!row)throw Object.assign(Error('Record not found'),{status:404});authorizeRow(actor,row);return ok(row);}
        const q=new URL(request.url).searchParams,filters:Record<string,string>={};
        for(const[k,v]of q.entries()){const match=k.match(/^filter\[([^\]]+)\]$/);if(match)filters[match[1]]=v;}
        if(actor.role==='Employee')filters[resource==='employees'?'id':'employeeId']=String(actor.employeeId??'');
        if(actor.role==='Manager')filters.departmentId=String(actor.departmentId??'');
        const result=await repo.list({page:Number(q.get('page')||1),pageSize:Number(q.get('pageSize')||20),search:q.get('search')||undefined,sort:q.get('sort')||undefined,filters});
        return HttpResponse.json(result);
      }
      if(request.method==='POST'){
        const body=await request.json() as Record<string,unknown>;
        if(resource==='employees'){const parsed=employeeSchema.safeParse(body);if(!parsed.success)return HttpResponse.json({error:{code:'VALIDATION_ERROR',message:'Check the submitted fields',fields:Object.fromEntries(parsed.error.issues.map(x=>[String(x.path[0]),x.message])),requestId:id}},{status:422});}
        const created=await repo.create({...body,id:String(body.id??crypto.randomUUID()),version:1,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),createdBy:actor.userId,updatedBy:actor.userId,deletedAt:null} as any);
        await auditMutation(actor,'create',module,resource,created.id,null,created);return ok(created,201);
      }
      if(!recordId)throw Object.assign(Error('Record id required'),{status:400});
      const old=await repo.get(recordId);if(!old)throw Object.assign(Error('Record not found'),{status:404});authorizeRow(actor,old);
      if(request.method==='DELETE'){await repo.softDelete(recordId,actor.userId);await auditMutation(actor,'delete',module,resource,recordId,old,{...old,deletedAt:new Date().toISOString()});return ok({id:recordId,deleted:true});}
      const version=Number(request.headers.get('if-match')?.replace(/"/g,'')||0);
      if(!version)throw Object.assign(Error('If-Match version header is required'),{status:400,code:'VERSION_REQUIRED'});
      const patch=await request.json() as Record<string,unknown>;for(const key of ['id','createdAt','createdBy','version'])delete patch[key];
      if(resource==='employees'){const parsed=employeeSchema.partial().safeParse(patch);if(!parsed.success)return HttpResponse.json({error:{code:'VALIDATION_ERROR',message:'Check the submitted fields',fields:Object.fromEntries(parsed.error.issues.map(x=>[String(x.path[0]),x.message])),requestId:id}},{status:422});}
      const updated=await repo.update(recordId,patch as any,version);await auditMutation(actor,'update',module,resource,recordId,old,updated);return ok(updated);
    }catch(e){return error(e,id);}
  })
];