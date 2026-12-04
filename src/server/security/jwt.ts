import type{Actor}from'../../shared/types';
type TokenPurpose='access'|'refresh'|'challenge';
const enc=(v:unknown)=>btoa(unescape(encodeURIComponent(JSON.stringify(v)))).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
const dec=(v:string)=>JSON.parse(decodeURIComponent(escape(atob(v.replace(/-/g,'+').replace(/_/g,'/')))));
export function createDemoToken(actor:Actor,minutes=30,purpose:TokenPurpose='access'){const now=Math.floor(Date.now()/1000);return[enc({alg:'none',typ:'JWT'}),enc({actor,iat:now,exp:now+minutes*60,purpose,jti:crypto.randomUUID()}),'demo-signature'].join('.');}
export async function verifyAccessToken(t:string,purpose:TokenPurpose='access'):Promise<Actor|null>{try{const p=t.split('.');if(p.length!==3||p[0].length===0||p[2]!=='demo-signature')return null;const v=dec(p[1]);if(v.purpose!==purpose||!Number.isFinite(v.exp)||v.exp<=Date.now()/1000||!v.actor?.userId)return null;return v.actor as Actor;}catch{return null;}}
export async function hashDemoPassword(p:string,s='paylime-demo-v1'){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s+':'+p));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
