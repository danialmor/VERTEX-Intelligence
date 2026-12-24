import {connector} from '../../lab/connector.js';
const scopes=Object.freeze({progress:'project.progress',portfolio:'portfolio.summary'});
const base=Object.freeze([
 {id:'fixture',kind:'connector',label:'Project Control fixture connector',source:'lab/connector.js',scope:[scopes.progress,scopes.portfolio],capability:'Same-date synthetic percentages and evidence; simulated profile permissions only.'},
 {id:'progress',kind:'tool',label:'Project progress',source:'lab/connector.js',scope:[scopes.progress],capability:'One authorized synthetic project; planned, actual and variance in percentage points.'},
 {id:'portfolio',kind:'tool',label:'Portfolio summary',source:'lab/connector.js',scope:[scopes.portfolio],capability:'List only synthetic projects visible to selected demo profile.'},
 {id:'production-pc',kind:'connector',label:'Project Control production connector',source:'Protected VERTEX Hub integration — planned',scope:[scopes.progress,scopes.portfolio],capability:'Proposed authenticated, tenant/project scoped read-only evidence.',status:'not-connected',version:'Not deployed',evidence:'Prior isolated Hub fixture milestone: 32 synthetic tests passed, including 10 actual loopback HTTP tests. No production endpoint is configured in this workspace.',evidenceLink:'https://github.com/danialmor/VERTEX/commit/18843e7781241956057376d16a38a8b1428f2a3d'},
 {id:'provider',kind:'provider',label:'External model / provider',source:'No configured provider',scope:[],capability:'Model calls and token routing are not enabled.',status:'not-configured',version:'Not configured',evidence:'This registry contains no credentials, provider URL or model calls.'},
 {id:'voice',kind:'voice',label:'Voice input and output',source:'AI Core preview',scope:[],capability:'No microphone, speech recognition or speech playback.',status:'unavailable',version:'Not configured',evidence:'Talk to V is explicitly disabled in the demo workspace.'}
]);
const fixtureRow=r=>r?.projectId==='SAMPLE-A1'&&r.planned===72&&r.actual===63&&r.variancePoints===-9&&r.evidence?.projectId==='SAMPLE-A1'&&r.evidence?.source==='synthetic-project-control'&&r.evidence?.revision==='demo-1'&&r.evidence?.asOf==='2026-01-15';
function safe(fn){try{return fn()===true}catch(e){return false}}
export function buildRegistry(run=connector){
 const progress=safe(()=>{const a=run('reader-a',{operation:scopes.progress,projectId:'SAMPLE-A1'}),b=run('reader-a',{operation:scopes.progress,projectId:'SAMPLE-B1'});return a.ok===true&&a.status===200&&a.mode==='synthetic'&&fixtureRow(a.result)&&b.ok===false&&b.status===404&&b.mode==='synthetic'&&!Object.hasOwn(b,'result')});
 const portfolio=safe(()=>{const a=run('reader-a',{operation:scopes.portfolio}),b=run('no-access',{operation:scopes.portfolio});return a.ok===true&&a.status===200&&a.mode==='synthetic'&&Array.isArray(a.result)&&a.result.length===1&&fixtureRow(a.result[0])&&b.ok===false&&b.status===403&&b.mode==='synthetic'&&!Object.hasOwn(b,'result')});
 return base.map(item=>{
  if(item.status)return {...item,scope:[...item.scope]};
  const ok=item.id==='fixture'?progress&&portfolio:item.id==='progress'?progress:portfolio;
  return {...item,scope:[...item.scope],status:ok?'demo-available':'demo-check-failed',version:ok?'Synthetic revision demo-1':'Not verified',evidence:item.id==='fixture'?(ok?'Local fixture progress and portfolio probes passed. No live server authentication tested here.':'One or more local fixture probes failed.'):item.id==='progress'?(ok?'Expected -9 percentage points; cross-tenant fixture request denied.':'Expected progress or denial probe failed.'):(ok?'One visible project; no-grant fixture request denied.':'Expected filtered portfolio or denial probe failed.')};
 });
}
export function filterRegistry(entries,{kind='all',status='all',operation='all',text=''}={}){
 const q=typeof text==='string'?text.trim().toLowerCase():'';
 return entries.filter(x=>(kind==='all'||x.kind===kind)&&(status==='all'||x.status===status)&&(operation==='all'||(operation==='none'?!x.scope.length:x.scope.includes(operation)))&&(!q||[x.label,x.source,x.capability,x.version,x.evidence,...x.scope].join(' ').toLowerCase().includes(q)));
}
