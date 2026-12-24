/* Synthetic server-only adapter. No route, real tenant, credential, provider, or storage. */
const PID=/^SAMPLE-[A-Z][0-9]{1,3}$/;
const TEN=/^synthetic-[a-z0-9-]{1,40}$/;
function deny(status,code){return {ok:false,status,code,mode:'synthetic'}}
function validDate(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s}
function validNumber(v){return v===null||(typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100)}
async function execute(authorization,body,{resolvePrincipal,loadProject},meta){
 if(typeof authorization!=='string'||!authorization.startsWith('Bearer ')||!authorization.slice(7).trim()||authorization.length>8192)return deny(401,'authentication-required');
 let p;try{p=await resolvePrincipal(authorization.slice(7))}catch(e){return deny(503,'connector-unavailable')}
 if(!p||p.active!==true)return deny(401,'authentication-required');
 if(typeof p.actor!=='string'||!TEN.test(p.actor)||typeof p.tenant!=='string'||!TEN.test(p.tenant)||p.subscriptionActive!==true||p.mustChangePin!==false||p.intelligenceView!==true||p.projectControlView!==true||!Array.isArray(p.projectIds)||!p.projectIds.every(x=>typeof x==='string'&&PID.test(x)))return deny(403,'permission-required');
 meta.actor=p.actor;meta.tenant=p.tenant;
 if(!body||Object.getPrototypeOf(body)!==Object.prototype||Object.keys(body).some(k=>!['operation','projectId'].includes(k)))return deny(400,'invalid-request');
 const op=body.operation;if(!['project.progress','portfolio.summary'].includes(op))return deny(400,'operation-not-supported');
 meta.operation=op;if(!Array.isArray(p.operations)||!p.operations.includes(op))return deny(403,'operation-not-granted');
 const permitted=[...new Set(p.projectIds)].sort();let ids;
 if(op==='project.progress'){const id=body.projectId;if(typeof id!=='string'||!PID.test(id))return deny(400,'invalid-project-id');if(!permitted.includes(id))return deny(404,'project-unavailable');ids=[id]}
 else{if(Object.hasOwn(body,'projectId'))return deny(400,'invalid-request');if(permitted.length>100)return deny(403,'portfolio-scope-too-large');ids=permitted}
 const rows=[];
 try{for(const id of ids){const r=await loadProject(p.tenant,id);if(r===null)return deny(404,'project-unavailable');if(!r||r.tenant!==p.tenant||r.projectId!==id||typeof r.name!=='string'||!r.name||r.name.length>160||typeof r.revision!=='string'||!r.revision||r.revision.length>80||!validDate(r.asOf)||r.plannedAsOf!==r.asOf||r.actualAsOf!==r.asOf||!validNumber(r.planned)||!validNumber(r.actual))return deny(503,'connector-unavailable');
 const variancePoints=r.planned===null||r.actual===null?null:Math.round((r.actual-r.planned)*1e6)/1e6;
 rows.push({projectId:id,name:r.name,planned:r.planned,actual:r.actual,variancePoints,...(variancePoints===null?{reason:'missing-progress-value'}:{}),evidence:{projectId:id,source:'synthetic-project-control',revision:r.revision,asOf:r.asOf}})}}catch(e){return deny(503,'connector-unavailable')}
 return {ok:true,status:200,mode:'synthetic',operation:op,result:op==='project.progress'?rows[0]:rows}
}
export async function query(authorization,body,dependencies){
 const meta={operation:'unvalidated'};let correlationId;
 try{
  if(!dependencies||typeof dependencies.newCorrelationId!=='function'||typeof dependencies.audit!=='function')return deny(503,'connector-unavailable');
  correlationId=await dependencies.newCorrelationId();
  if(typeof correlationId!=='string'||!/^req-[a-zA-Z0-9_-]{8,80}$/.test(correlationId))return deny(503,'connector-unavailable');
  let out;try{out=await execute(authorization,body,dependencies,meta)}catch(e){out=deny(503,'connector-unavailable')}
  const accepted=await dependencies.audit({correlationId,operation:meta.operation,status:out.status,actor:meta.actor||null,tenant:meta.tenant||null});
  if(accepted!==true)return {...deny(503,'connector-unavailable'),correlationId};
  return {...out,correlationId};
 }catch(e){return {...deny(503,'connector-unavailable'),...(correlationId?{correlationId}:{})}}
}
