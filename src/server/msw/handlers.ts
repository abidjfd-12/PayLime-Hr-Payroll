import { http, HttpResponse } from 'msw';
import { db } from '../db/database';
import { requireActor } from '../middleware/auth';
import { requestId, simulateLatency, checkLoginRateLimit } from '../middleware/pipeline';
import { createDemoToken, verifyAccessToken, hashDemoPassword } from '../security/jwt';
import { loginSchema } from '../../shared/schemas';
import { can } from '../../shared/permissions';
import type { ModuleName } from '../../shared/types';

const error = (e: unknown, id: string) => {
  const value = e as Error & { status?: number; code?: string; fields?: Record<string,string> };
  return HttpResponse.json({ error: { code: value.code ?? 'INTERNAL_ERROR', message: value.message ?? 'Unexpected error', ...(value.fields ? {fields:value.fields} : {}), requestId:id } }, {status:value.status ?? 500});
};
const ok = (data: unknown, status=200) => HttpResponse.json({data},{status});
export const handlers = [
  http.post('/api/v1/auth/login', async ({request}) => {
    const id=requestId();
    try {
      await simulateLatency();
      if(!checkLoginRateLimit('demo-login')) return HttpResponse.json({error:{code:'RATE_LIMITED',message:'Too many login attempts. Try again in 60 seconds.',requestId:id}},{status:429});
      const parsed=loginSchema.safeParse(await request.json());
      if(!parsed.success) return HttpResponse.json({error:{code:'VALIDATION_ERROR',message:'Check the submitted fields',fields:Object.fromEntries(parsed.error.issues.map(x=>[String(x.path[0]),x.message])),requestId:id}},{status:422});
      const user=await db.users.where('email').equals(parsed.data.email.toLowerCase()).first();
      if(!user || user.passwordHash!==await hashDemoPassword(parsed.data.password) || !user.active) throw Object.assign(Error('Email or password is incorrect'),{status:401,code:'INVALID_CREDENTIALS'});
      const actor={userId:user.id,name:String(user.name),role:user.role as any,employeeId:user.employeeId as string|null,departmentId:user.departmentId as string|null};
      const now=new Date().toISOString();
      await db.login_history.add({id:crypto.randomUUID(),version:1,createdAt:now,updatedAt:now,createdBy:user.id,updatedBy:user.id,deletedAt:null,userId:user.id,at:now,result:'success'});
      return ok({accessToken:createDemoToken(actor),refreshToken:createDemoToken(actor,10080),expiresIn:1800,user:{id:user.id,name:user.name,email:user.email,role:user.role,employeeId:user.employeeId}});
    } catch(e) { return error(e,id); }
  }),
  http.post('/api/v1/auth/refresh', async ({request}) => {
    const id=requestId();
    try { const body=await request.json() as {refreshToken?:string}; const actor=body.refreshToken?await verifyAccessToken(body.refreshToken):null; if(!actor) throw Object.assign(Error('Refresh token expired'),{status:401,code:'UNAUTHORIZED'}); return ok({accessToken:createDemoToken(actor),expiresIn:1800}); }
    catch(e){return error(e,id);}
  }),
  http.post('/api/v1/auth/logout', async ({request}) => {const id=requestId();try{await requireActor(request);return ok({loggedOut:true});}catch(e){return error(e,id);}}),
  http.get('/api/v1/auth/me', async ({request}) => {const id=requestId();try{const actor=await requireActor(request);const user=await db.users.get(actor.userId);if(!user)throw Object.assign(Error('User not found'),{status:404});return ok({id:user.id,name:user.name,email:user.email,role:user.role,employeeId:user.employeeId});}catch(e){return error(e,id);}}),
  http.get('/api/v1/auth/sessions', async ({request}) => {const id=requestId();try{const actor=await requireActor(request);return ok([{id:'current',userId:actor.userId,current:true}]);}catch(e){return error(e,id);}}),
  http.get('/api/v1/auth/login-history', async ({request}) => {const id=requestId();try{const actor=await requireActor(request);return ok(await db.login_history.where('userId').equals(actor.userId).toArray());}catch(e){return error(e,id);}}),
  http.post('/api/v1/auth/2fa/verify', async ({request}) => {const id=requestId();try{const body=await request.json() as {otp?:string;email?:string};if(body.otp!=='123456')throw Object.assign(Error('Invalid verification code'),{status:422,code:'INVALID_OTP'});const user=await db.users.where('email').equals(String(body.email??'').toLowerCase()).first();if(!user)throw Object.assign(Error('User not found'),{status:404});const actor={userId:user.id,name:String(user.name),role:user.role as any,employeeId:user.employeeId as string|null,departmentId:user.departmentId as string|null};return ok({accessToken:createDemoToken(actor),refreshToken:createDemoToken(actor,10080),expiresIn:1800});}catch(e){return error(e,id);}}),
  http.post('/api/v1/auth/forgot-password', async ({request}) => {const body=await request.json() as {email?:string};const user=await db.users.where('email').equals(String(body.email??'').toLowerCase()).first();return ok({message:'Demo reset token generated if the account exists.',demoResetToken:user?crypto.randomUUID():null});}),
  http.post('/api/v1/auth/reset-password', async ({request}) => {const id=requestId();try{const body=await request.json() as {token?:string;password?:string};if(!body.token||!body.password||body.password.length<8)throw Object.assign(Error('A reset token and password of at least 8 characters are required'),{status:422});return ok({accepted:true,note:'Token delivery is simulated in this browser demo.'});}catch(e){return error(e,id);}}),
  http.post('/api/v1/auth/change-password', async ({request}) => {const id=requestId();try{await requireActor(request);return ok({accepted:true});}catch(e){return error(e,id);}}),
  http.all('/api/v1/:resource/:id?', async ({request,params}) => {
    const id=requestId();
    try {
      await simulateLatency();
      const actor=await requireActor(request), resource=String(params.resource);
      const modules:Record<string,ModuleName>={employees:'people',departments:'departments',designations:'departments',attendance_records:'attendance',leave_requests:'leave',notifications:'notifications',payroll_runs:'payroll',payroll_items:'payroll',loans:'finance',salary_slips:'slips',announcements:'records'};
      const module=modules[resource];if(!module)throw Object.assign(Error('Endpoint not found'),{status:404});
      const action=request.method==='GET'?'view':request.method==='POST'?'create':request.method==='DELETE'?'delete':'edit';
      if(!can(actor.role,module,action as any))throw Object.assign(Error('Permission denied'),{status:403});
      const table=db.table(resource), recordId=params.id?String(params.id):null;
      if(request.method==='GET'){
        if(recordId){const row=await table.get(recordId);if(!row||row.deletedAt)throw Object.assign(Error('Record not found'),{status:404});if(actor.role==='Employee'&&row.employeeId!==actor.employeeId)throw Object.assign(Error('Own records only'),{status:403});if(actor.role==='Manager'&&row.departmentId!==actor.departmentId)throw Object.assign(Error('Department scope only'),{status:403});return ok(row);}
        const q=new URL(request.url).searchParams,page=Math.max(1,Number(q.get('page')||1)),pageSize=Math.min(100,Math.max(1,Number(q.get('pageSize')||20))),search=(q.get('search')||'').toLowerCase();
        let rows=await table.filter((r:any)=>!r.deletedAt).toArray();
        if(actor.role==='Employee')rows=rows.filter((r:any)=>r.employeeId===actor.employeeId);
        if(actor.role==='Manager')rows=rows.filter((r:any)=>r.departmentId===actor.departmentId);
        if(search)rows=rows.filter((r:any)=>Object.values(r).some(v=>String(v??'').toLowerCase().includes(search)));
        const total=rows.length;return HttpResponse.json({data:rows.slice((page-1)*pageSize,page*pageSize),meta:{page,pageSize,total,totalPages:Math.ceil(total/pageSize)}});
      }
      if(request.method==='POST'){const body=await request.json() as Record<string,unknown>,now=new Date().toISOString();const row={...body,id:String(body.id??crypto.randomUUID()),version:1,createdAt:now,updatedAt:now,createdBy:actor.userId,updatedBy:actor.userId,deletedAt:null};await table.add(row);return ok(row,201);}
      if(!recordId)throw Object.assign(Error('Record id required'),{status:400});
      const old=await table.get(recordId);if(!old||old.deletedAt)throw Object.assign(Error('Record not found'),{status:404});
      if(request.method==='DELETE'){await table.put({...old,deletedAt:new Date().toISOString(),version:Number(old.version)+1,updatedBy:actor.userId});return ok({id:recordId,deleted:true});}
      const version=Number(request.headers.get('if-match')?.replaceAll('"','')||0);if(version!==Number(old.version))throw Object.assign(Error('Record version conflict'),{status:409,code:'VERSION_CONFLICT'});
      const patch=await request.json() as Record<string,unknown>;for(const key of ['id','createdAt','createdBy','version'])delete patch[key];
      const next={...old,...patch,version:version+1,updatedAt:new Date().toISOString(),updatedBy:actor.userId};await table.put(next);return ok(next);
    } catch(e){return error(e,id);}
  })
];