import assert from 'node:assert/strict';
import {createRouter} from './provider-router.mjs';
let n=0;function ck(x){assert.ok(x);n++}
const row={tenant:'synthetic-a',projectId:'SAMPLE-A1',planned:72,actual:63,revision:'demo-1',asOf:'2026-01-15',plannedAsOf:'2026-01-15',actualAsOf:'2026-01-15',source:'synthetic-project-control',name:'SECRET SAMPLE LABEL'}, principal={actor:'synthetic-user',tenant:'synthetic-a',active:true,subscriptionActive:true,mustChangePin:false,intelligenceView:true,projectControlView:true,operation:'project.progress',projectIds:['SAMPLE-A1']},grant={ok:true,principal,evidence:{actor:principal.actor,tenant:principal.tenant,operation:principal.operation,rows:[row]}};
let seen=[];const config={authorizeAndRead:()=>grant,providers:{'mock-primary':(x)=>{seen.push(x);return {status:'ok'}},'mock-fallback':(x)=>{seen.push(x);return {status:'ok'}},'mock-secondary':()=>{throw Error('must not call')}},policies:{'synthetic-a':{'project.progress':['mock-primary','mock-fallback']},'synthetic-b':{'project.progress':['mock-secondary']}},newCorrelationId:()=> 'req-fixture1234',timeoutMs:50,totalMs:300};
const body={operation:'project.progress',projectId:'SAMPLE-A1'};const call=(over={},b=body,auth='Bearer dummy')=>createRouter({...config,...over})(auth,b);
let x=await call();ck(x.ok);ck(x.provider==='mock-primary');ck(x.attempts.length===1);ck(seen.length===1);ck(seen[0].evidence[0].variancePoints===-9);ck(!JSON.stringify(seen).includes('SECRET'));ck(!JSON.stringify(seen).includes('synthetic-a'));ck(!JSON.stringify(seen).includes('synthetic-user'));ck(!JSON.stringify(seen).includes('dummy'));ck(Object.isFrozen(seen[0].evidence[0]));ck(!JSON.stringify(x).includes('SAMPLE-A1'));let before=seen.length;
for(const b of [{...body,provider:'mock-secondary'},{...body,model:'fake'},{...body,url:'https://test.invalid'},{...body,tenant:'synthetic-b'},{...body,prompt:'arbitrary'}, {operation:'project.write'},null])ck((await call({},b)).status===400);ck((await call({},body,'token=dummy')).status===401);ck(seen.length===before);
for(const o of [{subscriptionActive:false},{mustChangePin:true},{intelligenceView:false},{projectControlView:false},{operation:'portfolio.summary'},{projectIds:['SAMPLE-B1']},{tenant:'real'}])ck((await call({authorizeAndRead:()=>({...grant,principal:{...principal,...o}})})).status===403);
for(const o of [{tenant:'synthetic-b'},{projectId:'SAMPLE-A2'},{actualAsOf:'2026-01-16'},{revision:'bad'},{actual:101}])ck((await call({authorizeAndRead:()=>({...grant,evidence:{...grant.evidence,rows:[{...row,...o}]}})})).status===403);
ck(seen.length===before);ck((await call({authorizeAndRead:()=>({ok:false,status:404})})).status===404);ck((await call({policies:{'synthetic-a':{'project.progress':[]}}})).code==='no-provider-allowed');
x=await call({providers:{...config.providers,'mock-primary':()=>({status:'unavailable'})}});ck(x.provider==='mock-fallback');ck(x.attempts.join(',')==='mock-primary,mock-fallback');
x=await call({providers:{...config.providers,'mock-primary':()=>({status:'ok',text:'untrusted'})}});ck(x.code==='invalid-provider-result');ck(x.attempts.length===1);
let aborted=false;x=await call({providers:{...config.providers,'mock-primary':(_,signal)=>new Promise(resolve=>{setTimeout(()=>{aborted=signal.aborted;resolve({status:'ok'})},120)})}});ck(x.status===504);ck(x.attempts.length===1);await new Promise(r=>setTimeout(r,140));ck(aborted);
// Explicit fallback requires refreshed authorization; revoke or change data before trying it.
let authCalls=0,fallCalls=0;
x=await call({authorizeAndRead:()=>++authCalls===1?grant:{ok:false,status:403},providers:{...config.providers,'mock-primary':()=>({status:'unavailable'}),'mock-fallback':()=>{fallCalls++;return {status:'ok'}}}});ck(x.status===403);ck(x.attempts.length===1);ck(fallCalls===0);
const changed={...grant,evidence:{...grant.evidence,rows:[{...row,revision:'demo-2',actual:64}]}};
authCalls=0;x=await call({authorizeAndRead:()=>++authCalls===1?grant:changed,providers:{...config.providers,'mock-primary':()=>({status:'unavailable'}),'mock-fallback':()=>{fallCalls++;return {status:'ok'}}}});ck(x.code==='authorized-snapshot-changed');ck(fallCalls===0);
authCalls=0;x=await call({authorizeAndRead:()=>++authCalls===1?grant:{ok:false,status:401}});ck(x.status===401);ck(!x.ok);ck(x.attempts.length===1);ck(!Object.hasOwn(x,'provider'));
authCalls=0;x=await call({authorizeAndRead:()=>++authCalls===1?grant:changed});ck(x.code==='authorized-snapshot-changed');ck(!Object.hasOwn(x,'provider'));
authCalls=0;x=await call({authorizeAndRead:()=>{authCalls++;return grant},providers:{...config.providers,'mock-primary':()=>({status:'unavailable'})}});ck(x.ok);ck(authCalls===3);
// Tenant B policy selects only its provider, with authoritative B scope and no tenant/user in payload.
const bprincipal={...principal,actor:'synthetic-user-b',tenant:'synthetic-b',projectIds:['SAMPLE-B1']};
const bgrant={ok:true,principal:bprincipal,evidence:{actor:bprincipal.actor,tenant:bprincipal.tenant,operation:bprincipal.operation,rows:[{...row,tenant:'synthetic-b',projectId:'SAMPLE-B1'}]}};
x=await call({authorizeAndRead:()=>bgrant,providers:{...config.providers,'mock-secondary':payload=>{ck(payload.evidence[0].projectId==='SAMPLE-B1');ck(!JSON.stringify(payload).includes('synthetic-b'));return {status:'ok'}}}},{operation:'project.progress',projectId:'SAMPLE-B1'});ck(x.provider==='mock-secondary');ck(x.attempts.length===1);
// A provider throwing cannot trigger another provider, and its error never surfaces.
x=await call({providers:{...config.providers,'mock-primary':()=>{throw Error('secret mock error')}}});ck(x.code==='provider-failed');ck(x.attempts.length===1);ck(!JSON.stringify(x).includes('secret mock error'));
// Invalid authority object or provider policy fails closed.
x=await call({authorizeAndRead:()=>({get principal(){throw Error('broken')}})});ck(x.code==='authority-unavailable');
assert.throws(()=>createRouter({...config,providers:{'arbitrary-provider':()=>{}}}));n++;
assert.throws(()=>createRouter({...config,policies:{'synthetic-a':{'project.progress':['mock-primary','mock-primary']}}}));n++;
assert.throws(()=>createRouter({...config,policies:{'synthetic-a':{'project.progress':['not-allowed']}}}));n++;
// No provider fallback or calls after authority timeout.
let authAborted=false;before=seen.length;x=await call({authorizeAndRead:(_,__,signal)=>new Promise(resolve=>setTimeout(()=>{authAborted=signal.aborted;resolve(grant)},120))});ck(x.code==='authority-unavailable');ck(x.attempts.length===0);await new Promise(r=>setTimeout(r,140));ck(authAborted);ck(seen.length===before);
// Portfolio scope returns only the exact authorized IDs, sorted with stable evidence.
const portfolioBody={operation:'portfolio.summary'};
const portfolioPrincipal={...principal,operation:'portfolio.summary',projectIds:['SAMPLE-A2','SAMPLE-A1']};
const row2={...row,projectId:'SAMPLE-A2',planned:40,actual:45};
const portfolio={ok:true,principal:portfolioPrincipal,evidence:{actor:principal.actor,tenant:principal.tenant,operation:'portfolio.summary',rows:[row2,row]}};
const portfolioConfig={authorizeAndRead:()=>portfolio,policies:{'synthetic-a':{'portfolio.summary':['mock-primary']}},providers:{'mock-primary':payload=>{ck(payload.evidence.map(e=>e.projectId).join(',')==='SAMPLE-A1,SAMPLE-A2');ck(payload.evidence[1].variancePoints===5);return {status:'ok'}}}};
ck((await call(portfolioConfig,portfolioBody)).ok);
for(const rows of [[row,row],[row],[row,{...row2,tenant:'synthetic-b'}],[row,row2,{...row2,projectId:'SAMPLE-A3'}]]){
 ck((await call({...portfolioConfig,authorizeAndRead:()=>({...portfolio,evidence:{...portfolio.evidence,rows}})},portfolioBody)).status===403);
}
x=await call({authorizeAndRead:()=>({...grant,evidence:{...grant.evidence,rows:[{...row,planned:null}]}}),providers:{...config.providers,'mock-primary':payload=>{ck(payload.evidence[0].variancePoints===null);return {status:'ok'}}}});ck(x.ok);
console.log(n+' synthetic provider routing assertions passed');
