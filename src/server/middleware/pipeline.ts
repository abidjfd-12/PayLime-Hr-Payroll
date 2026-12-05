export function requestId() { return crypto.randomUUID(); }
export async function simulateLatency() {
  const min = Number(import.meta.env.VITE_MOCK_LATENCY_MIN ?? 150);
  const max = Number(import.meta.env.VITE_MOCK_LATENCY_MAX ?? 400);
  await new Promise(resolve => setTimeout(resolve, min + Math.random() * Math.max(0, max - min)));
}
const attempts = new Map<string, { count: number; resetAt: number }>();
export function checkLoginRateLimit(key: string, limit = 5, windowMs = 60_000) {
  const now = Date.now(); const current = attempts.get(key);
  if (!current || current.resetAt <= now) { attempts.set(key, { count: 1, resetAt: now + windowMs }); return true; }
  current.count += 1; return current.count <= limit;
}
const loginFailures = new Map<string,{count:number;lockedUntil:number}>();
export function isLoginLocked(key:string){
 const normalized=key.trim().toLowerCase(),entry=loginFailures.get(normalized);
 if(!entry)return false;
 if(entry.lockedUntil<=Date.now()&&entry.count>=5){loginFailures.delete(normalized);return false;}
 return entry.lockedUntil>Date.now();
}
export function recordLoginFailure(key:string){
 const normalized=key.trim().toLowerCase(),entry=loginFailures.get(normalized),count=(entry?.count??0)+1;
 loginFailures.set(normalized,{count,lockedUntil:count>=5?Date.now()+60_000:0});
}
export function clearLoginFailures(key:string){loginFailures.delete(key.trim().toLowerCase());}
export function injectFailure(){if(import.meta.env.VITE_MOCK_FAILURES==='true'&&Math.random()<0.08)throw Object.assign(Error('Simulated backend outage'),{status:503,code:'SERVICE_UNAVAILABLE'});if(import.meta.env.VITE_MOCK_OFFLINE==='true')throw Object.assign(Error('Demo API is offline'),{status:503,code:'OFFLINE'});}

export type PipelineContext={request:Request;requestId:string;actor?:import('../../shared/types').Actor;body?:unknown;result?:unknown;error?:unknown};
export type PipelineNext=()=>Promise<void>;
export type PipelineMiddleware=(context:PipelineContext,next:PipelineNext)=>Promise<void>;
export type ApiPipelineSteps={rateLimit?:PipelineMiddleware;authenticate?:PipelineMiddleware;authorize?:PipelineMiddleware;validate?:PipelineMiddleware;handler:PipelineMiddleware;audit?:PipelineMiddleware;errorMapper?:PipelineMiddleware};
export function createApiPipeline(steps:ApiPipelineSteps):PipelineMiddleware{
 const ordered:PipelineMiddleware[]=[
  async(c,n)=>{c.requestId=requestId();await n();},
  async(_c,n)=>{await simulateLatency();injectFailure();await n();},
  ...(steps.rateLimit?[steps.rateLimit]:[]),
  ...(steps.authenticate?[steps.authenticate]:[]),
  ...(steps.authorize?[steps.authorize]:[]),
  ...(steps.validate?[steps.validate]:[]),
  steps.handler,
  ...(steps.audit?[steps.audit]:[])
 ];
 return async context=>{let index=-1;const dispatch=async(i:number):Promise<void>=>{if(i<=index)throw new Error('Middleware next() called more than once');index=i;const current=ordered[i];if(current)await current(context,()=>dispatch(i+1));};try{await dispatch(0);}catch(error){context.error=error;if(steps.errorMapper)await steps.errorMapper(context,async()=>{});else throw error;}};
}
