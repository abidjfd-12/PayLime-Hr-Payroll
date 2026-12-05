import { http, HttpResponse } from 'msw';
import { resetDemoData } from '../seed';
import { requireActor } from '../middleware/auth';
import { requestId, simulateLatency, isLoginLocked, recordLoginFailure, clearLoginFailures, injectFailure } from '../middleware/pipeline';
import { createDemoToken, verifyAccessToken } from '../security/jwt';
import { authenticate, changePassword, createPasswordReset, resetPassword, getCurrentUser, getSessions, getLoginHistory, issueSession, revokeSession, isSessionActive, getActorByEmail } from '../services/auth';
import { loginSchema, twoFactorVerifySchema, refreshTokenSchema, forgotPasswordSchema, resetPasswordSchema, changePasswordSchema } from '../../shared/schemas';
import type { ModuleName, Actor } from '../../shared/types';
import { auditMutation } from '../middleware/audit';
import { authorize, authorizeRow } from '../middleware/authorize';
import { phase2Handlers } from './phase2Handlers';
import { phase3Handlers } from './phase3Handlers';
import { ResourceService } from '../services/resource';
const resourceService=new ResourceService();

const error = (e: unknown, id: string) => {
  const value = e as Error & { status?: number; code?: string; fields?: Record<string,string> };
  return HttpResponse.json({ error: { code: value.code ?? 'INTERNAL_ERROR', message: value.message ?? 'Unexpected error', ...(value.fields ? {fields:value.fields} : {}), requestId:id } }, {status:value.status ?? 500});
};
const ok = (data: unknown, status=200) => HttpResponse.json({data},{status});
export const handlers = [
  ...phase3Handlers,
  ...phase2Handlers,
  http.post('*/api/v1/auth/login', async ({request}) => {
    const id=requestId();
    try {
      await simulateLatency();
      injectFailure();
      const parsed=loginSchema.safeParse(await request.json());
      if(!parsed.success) return HttpResponse.json({error:{code:'VALIDATION_ERROR',message:'Check the submitted fields',fields:Object.fromEntries(parsed.error.issues.map(x=>[String(x.path[0]),x.message])),requestId:id}},{status:422});
      const key=parsed.data.email.trim().toLowerCase();
      if(isLoginLocked(key)) return HttpResponse.json({error:{code:'RATE_LIMITED',message:'Too many failed login attempts. Try again in 60 seconds.',requestId:id}},{status:429});
      let result;
      try { result=await authenticate(parsed.data.email,parsed.data.password); }
      catch(authError) {
        if((authError as {status?:number}).status===401)recordLoginFailure(key);
        throw authError;
      }
      clearLoginFailures(key);
      if('user'in result){const actor:Actor={userId:String(result.user.id),name:String(result.user.name),role:result.user.role as Actor['role'],employeeId:result.user.employeeId as string|null};await auditMutation(actor,'login','auth','users',actor.userId,null,{email:parsed.data.email,role:actor.role});}
      return ok(result);
    } catch(e) { return error(e,id); }
  }),
  http.post('*/api/v1/auth/refresh', async ({request}) => {
    const id=requestId();
    try {
      await simulateLatency();injectFailure();
      const parsed=refreshTokenSchema.safeParse(await request.json());
      if(!parsed.success)return HttpResponse.json({error:{code:'VALIDATION_ERROR',message:'Check the submitted fields',fields:Object.fromEntries(parsed.error.issues.map(x=>[String(x.path[0]),x.message])),requestId:id}},{status:422});
      const actor=await verifyAccessToken(parsed.data.refreshToken,'refresh');
      if(!actor||!(await isSessionActive(actor)))throw Object.assign(Error('Refresh token expired or session revoked'),{status:401,code:'UNAUTHORIZED'});
      return ok({accessToken:createDemoToken(actor,30,'access'),expiresIn:1800});
    }catch(e){return error(e,id);}
  }),
  http.post('*/api/v1/auth/logout', async ({request}) => {const id=requestId();try{await simulateLatency();injectFailure();const actor=await requireActor(request),result=await revokeSession(actor);await auditMutation(actor,'logout','auth','sessions',actor.sessionId??actor.userId,{active:true},{active:false});return ok(result);}catch(e){return error(e,id);}}),
  http.get('*/api/v1/auth/me', async ({request}) => {const id=requestId();try{const actor=await requireActor(request);return ok(await getCurrentUser(actor.userId));}catch(e){return error(e,id);}}),
  http.get('*/api/v1/auth/sessions', async ({request}) => {const id=requestId();try{const actor=await requireActor(request);return ok(await getSessions(actor));}catch(e){return error(e,id);}}),
  http.get('*/api/v1/auth/login-history', async ({request}) => {const id=requestId();try{const actor=await requireActor(request);return ok(await getLoginHistory(['Super Admin','HR'].includes(actor.role)?undefined:actor.userId));}catch(e){return error(e,id);}}),
  http.post('*/api/v1/auth/2fa/verify', async ({request}) => {
    const id=requestId();
    try{
      await simulateLatency();injectFailure();
      const parsed=twoFactorVerifySchema.safeParse(await request.json());
      if(!parsed.success)return HttpResponse.json({error:{code:'VALIDATION_ERROR',message:'Check the submitted fields',fields:Object.fromEntries(parsed.error.issues.map(x=>[String(x.path[0]),x.message])),requestId:id}},{status:422});
      if(parsed.data.otp!=='123456')throw Object.assign(Error('Invalid verification code'),{status:422,code:'INVALID_OTP'});
      const actor=await verifyAccessToken(parsed.data.challengeToken,'challenge');
      if(!actor)throw Object.assign(Error('2FA challenge expired'),{status:401,code:'UNAUTHORIZED'});
      const session=await issueSession(actor);
      await auditMutation(actor,'2fa_verified','auth','sessions',actor.userId,null,{verified:true});
      return ok(session);
    }catch(e){return error(e,id);}
  }),
  http.post('*/api/v1/auth/forgot-password', async ({request}) => {
    const id=requestId();
    try{
      await simulateLatency();injectFailure();
      const parsed=forgotPasswordSchema.safeParse(await request.json());
      if(!parsed.success)return HttpResponse.json({error:{code:'VALIDATION_ERROR',message:'Check the submitted fields',fields:Object.fromEntries(parsed.error.issues.map(x=>[String(x.path[0]),x.message])),requestId:id}},{status:422});
      return ok(await createPasswordReset(parsed.data.email));
    }catch(e){return error(e,id);}
  }),
  http.post('*/api/v1/auth/reset-password', async ({request}) => {
    const id=requestId();
    try{
      await simulateLatency();injectFailure();
      const parsed=resetPasswordSchema.safeParse(await request.json());
      if(!parsed.success)return HttpResponse.json({error:{code:'VALIDATION_ERROR',message:'Check the submitted fields',fields:Object.fromEntries(parsed.error.issues.map(x=>[String(x.path[0]),x.message])),requestId:id}},{status:422});
      const result=await resetPassword(parsed.data.email,parsed.data.token,parsed.data.password);
      const actor=await getActorByEmail(parsed.data.email);
      if(actor)await auditMutation(actor,'password_reset','auth','users',actor.userId,null,{passwordChanged:true});
      return ok(result);
    }catch(e){return error(e,id);}
  }),
  http.post('*/api/v1/auth/change-password', async ({request}) => {
    const id=requestId();
    try{
      const actor=await requireActor(request);
      const parsed=changePasswordSchema.safeParse(await request.json());
      if(!parsed.success)return HttpResponse.json({error:{code:'VALIDATION_ERROR',message:'Check the submitted fields',fields:Object.fromEntries(parsed.error.issues.map(x=>[String(x.path[0]),x.message])),requestId:id}},{status:422});
      const result=await changePassword(actor.userId,parsed.data.currentPassword,parsed.data.newPassword);
      await auditMutation(actor,'password_change','auth','users',actor.userId,null,{passwordChanged:true});
      return ok(result);
    }catch(e){return error(e,id);}
  }),
  http.post('*/api/v1/system/reset-demo-data',async({request})=>{const id=requestId();try{const actor=await requireActor(request);if(actor.role!=='Super Admin')throw Object.assign(Error('Only Super Admin can reset demo data'),{status:403,code:'FORBIDDEN'});const result=await resetDemoData();return ok(result);}catch(e){return error(e,id);}}),
  http.all('*/api/v1/:resource/:id?', async ({request,params}) => {
    const id=requestId();
    try {
      await simulateLatency();injectFailure();
      const actor=await requireActor(request),resource=String(params.resource);
      const module=resourceService.moduleFor(resource);
      if(!module)throw Object.assign(Error('Endpoint not found'),{status:404,code:'NOT_FOUND'});
      const action=request.method==='GET'?'view':request.method==='POST'?'create':request.method==='DELETE'?'delete':'edit';
      authorize(actor,module,action as any);
      const recordId=params.id?String(params.id):null;
      if(request.method==='GET'){
        if(recordId)return ok(await resourceService.get(resource,recordId,actor));
        const q=new URL(request.url).searchParams,filters:Record<string,string>={};
        for(const[k,v]of q.entries()){const match=k.match(/^filter\[([^\]]+)\]$/);if(match)filters[match[1]]=v;}
        return HttpResponse.json(await resourceService.list(resource,{page:Number(q.get('page')||1),pageSize:Number(q.get('pageSize')||20),search:q.get('search')||undefined,sort:q.get('sort')||undefined,filters},actor));
      }
      if(request.method==='POST'){
        const created=await resourceService.create(resource,await request.json(),actor);
        await auditMutation(actor,'create',module,resource,created.id,null,created);
        return ok(created,201);
      }
      if(!recordId)throw Object.assign(Error('Record id required'),{status:400,code:'RECORD_ID_REQUIRED'});
      const before=await resourceService.get(resource,recordId,actor);
      if(request.method==='DELETE'){
        await resourceService.remove(resource,recordId,actor);
        await auditMutation(actor,'delete',module,resource,recordId,before,{deletedAt:new Date().toISOString()});
        return ok({id:recordId,deleted:true});
      }
      const version=Number(request.headers.get('if-match')?.replace(/"/g,'')||0);
      const updated=await resourceService.update(resource,recordId,await request.json(),version,actor);
      await auditMutation(actor,'update',module,resource,recordId,before,updated);
      return ok(updated);
    }catch(e){return error(e,id);}
  })
];