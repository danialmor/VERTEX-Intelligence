/** Synthetic provider routing contract. No network, actual model, deployment or credentials. */
import {performance} from 'node:perf_hooks';
const IDS=['mock-primary','mock-fallback','mock-secondary'];
const OPS=['project.progress','portfolio.summary'];
const TEN=/^synthetic-[a-z0-9-]{1,40}$/;
const PID=/^SAMPLE-[A-Z][0-9]{1,3}$/;
const plain=x=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype;
const exact=(x,keys)=>plain(x)&&Reflect.ownKeys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const number=x=>x===null||(typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=100);
function date(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s}
function bounded(fn,ms){
 const ac=new AbortController();let timer;
 const work=Promise.resolve().then(()=>fn(ac.signal)).then(value=>({kind:'value',value}),()=>({kind:'error'}));
 const clock=new Promise(resolve=>{timer=setTimeout(()=>{ac.abort();resolve({kind:'timeout'})},ms)});
 return Promise.race([work,clock]).finally(()=>clearTimeout(timer));
}
function projection(a,q){
 const p=a?.principal,e=a?.evidence;
 if(a?.ok!==true||!p||!e||typeof p.actor!=='string'||!TEN.test(p.actor)||typeof p.tenant!=='string'||!TEN.test(p.tenant)||p.active!==true||p.subscriptionActive!==true||p.mustChangePin!==false||p.intelligenceView!==true||p.projectControlView!==true||p.operation!==q.operation||!Array.isArray(p.projectIds)||!p.projectIds.every(x=>typeof x==='string'&&PID.test(x)))return null;
 const ids=[...new Set(p.projectIds)].sort();if(!ids.length||ids.length>10||e.actor!==p.actor||e.tenant!==p.tenant||e.operation!==q.operation||!Array.isArray(e.rows)||e.rows.length>10)return null;
 const expected=q.operation==='project.progress'?(ids.includes(q.projectId)?[q.projectId]:[]):ids;
 if(!expected.length||e.rows.length!==expected.length)return null;
 const seen=new Set(),rows=[];
 for(const r of e.rows){
  if(!r||r.tenant!==p.tenant||typeof r.projectId!=='string'||!expected.includes(r.projectId)||seen.has(r.projectId)||r.source!=='synthetic-project-control'||typeof r.revision!=='string'||!/^demo-[A-Za-z0-9.-]{1,40}$/.test(r.revision)||!date(r.asOf)||r.plannedAsOf!==r.asOf||r.actualAsOf!==r.asOf||!number(r.planned)||!number(r.actual))return null;
  seen.add(r.projectId);rows.push(Object.freeze({projectId:r.projectId,planned:r.planned,actual:r.actual,variancePoints:r.planned===null||r.actual===null?null:Math.round((r.actual-r.planned)*1e6)/1e6,revision:r.revision,asOf:r.asOf}));
 }
 rows.sort((a,b)=>a.projectId.localeCompare(b.projectId));
 const input=Object.freeze({operation:q.operation,evidence:Object.freeze(rows)});
 return {tenant:p.tenant,actor:p.actor,fingerprint:JSON.stringify([p.tenant,p.actor,ids,input]),input};
}
export function createRouter({authorizeAndRead,providers,policies,newCorrelationId,timeoutMs=250,totalMs=750}){
 if(typeof authorizeAndRead!=='function'||typeof newCorrelationId!=='function'||!plain(providers)||!plain(policies)||!Number.isInteger(timeoutMs)||timeoutMs<10||timeoutMs>500||!Number.isInteger(totalMs)||totalMs<timeoutMs||totalMs>1500)throw Error('invalid fixture config');
 const allow=new Map();for(const [id,fn] of Object.entries(providers)){if(!IDS.includes(id)||typeof fn!=='function')throw Error('invalid mock provider');allow.set(id,fn)}
 const policy=new Map();for(const [tenant,ops] of Object.entries(policies)){if(!TEN.test(tenant)||!plain(ops))throw Error('invalid tenant policy');const m=new Map();for(const [op,list] of Object.entries(ops)){if(!OPS.includes(op)||!Array.isArray(list)||list.length>2||new Set(list).size!==list.length||!list.every(id=>allow.has(id)))throw Error('invalid provider policy');m.set(op,Object.freeze([...list]))}policy.set(tenant,m)}
 // All injected functions belong to the trusted synthetic server-side test harness, never the caller.
 return async function route(authorization,body){
  let correlationId;try{correlationId=newCorrelationId()}catch(e){return {ok:false,status:503,mode:'synthetic',code:'router-unavailable'}}
  if(typeof correlationId!=='string'||!/^req-[a-zA-Z0-9_-]{8,80}$/.test(correlationId))return {ok:false,status:503,mode:'synthetic',code:'router-unavailable'};
  const attempts=[];const out=(status,code,provider)=>({ok:status===200,status,mode:'synthetic',code,correlationId,attempts:[...attempts],...(provider?{provider}: {})});
  if(typeof authorization!=='string'||authorization.length>8192||!/^Bearer [A-Za-z0-9_.-]+$/.test(authorization))return out(401,'authentication-required');
  let q;try{
   if(!plain(body)||!OPS.includes(body.operation)||!exact(body,body.operation==='project.progress'?['operation','projectId']:['operation'])||(body.operation==='project.progress'&&(typeof body.projectId!=='string'||!PID.test(body.projectId))))return out(400,'invalid-request');
   q=Object.freeze({...body});
  }catch(e){return out(400,'invalid-request')}
  const deadline=performance.now()+totalMs;const remaining=()=>Math.min(timeoutMs,deadline-performance.now());
  const authorize=async()=>{
   const ms=remaining();if(ms<=0)return {error:out(504,'routing-deadline-exceeded')};
   const auth=await bounded(signal=>authorizeAndRead(authorization,q,signal),ms);
   if(auth.kind!=='value')return {error:out(503,'authority-unavailable')};
   try{
    if(auth.value?.ok===false){const status=[401,403,404].includes(auth.value.status)?auth.value.status:503;return {error:out(status,status===503?'authority-unavailable':'access-denied')}}
    const p=projection(auth.value,q);return p?{p}:{error:out(403,'invalid-authorized-evidence')};
   }catch(e){return {error:out(503,'authority-unavailable')}}
  };
  const initial=await authorize();if(initial.error)return initial.error;
  const p=initial.p;
  const chosen=policy.get(p.tenant)?.get(q.operation)||[];if(!chosen.length)return out(503,'no-provider-allowed');
  for(const id of chosen){
   // Refresh authority before a fallback; never carry stale grants or revised data across attempts.
   if(attempts.length){const fresh=await authorize();if(fresh.error)return fresh.error;if(fresh.p.fingerprint!==p.fingerprint)return out(403,'authorized-snapshot-changed')}
   const ms=remaining();if(ms<=0)return out(504,'routing-deadline-exceeded');
   attempts.push(id);const r=await bounded(signal=>allow.get(id)(p.input,signal),ms);
   if(r.kind==='timeout')return out(504,'provider-timeout'); // uncertain completion: no overlapping fallback
   if(r.kind==='error')return out(503,'provider-failed'); // unknown failure: no fallback
   let status;try{if(exact(r.value,['status']))status=r.value.status}catch(e){}
   if(status==='unavailable')continue; // explicit safe mock rejection only
   if(status==='ok'){
    // Re-check actor, scope and exact evidence revision before releasing even synthetic success.
    const final=await authorize();if(final.error)return final.error;
    if(final.p.fingerprint!==p.fingerprint)return out(403,'authorized-snapshot-changed');
    return out(200,'mock-evidence-accepted',id);
   }
   return out(503,'invalid-provider-result');
  }return out(503,'providers-unavailable');
 }
}
