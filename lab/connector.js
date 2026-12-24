/* Synthetic connector adapter. NEVER use as an authorization boundary in production. */
const FIXTURES = Object.freeze([
 Object.freeze({id:'SAMPLE-A1',tenant:'synthetic-a',name:'Sample tower',planned:72,actual:63,revision:'demo-1',asOf:'2026-01-15'}),
 Object.freeze({id:'SAMPLE-A2',tenant:'synthetic-a',name:'Sample school',planned:40,actual:45,revision:'demo-1',asOf:'2026-01-15'}),
 Object.freeze({id:'SAMPLE-B1',tenant:'synthetic-b',name:'Sample hospital',planned:90,actual:70,revision:'demo-1',asOf:'2026-01-15'})
]);
const PROFILES=Object.freeze({
 'reader-a':Object.freeze({tenant:'synthetic-a',modules:Object.freeze(['intelligence','project-control']),projects:Object.freeze(['SAMPLE-A1'])}),
 'portfolio-a':Object.freeze({tenant:'synthetic-a',modules:Object.freeze(['intelligence','project-control']),projects:Object.freeze(['SAMPLE-A1','SAMPLE-A2'])}),
 'reader-b':Object.freeze({tenant:'synthetic-b',modules:Object.freeze(['intelligence','project-control']),projects:Object.freeze(['SAMPLE-B1'])}),
 'no-access':Object.freeze({tenant:'synthetic-a',modules:Object.freeze(['intelligence']),projects:Object.freeze([])})});
function error(status,code){return {ok:false,status,code,mode:'synthetic'};}
function evidence(p){return {projectId:p.id,revision:p.revision,asOf:p.asOf,source:'synthetic-project-control'};}
export function connector(profileId,query){
 const who=Object.hasOwn(PROFILES,profileId)?PROFILES[profileId]:null;
 if(!who)return error(401,'demo-profile-required');
 if(!who.modules.includes('intelligence')||!who.modules.includes('project-control'))return error(403,'module-not-granted');
 if(!query||typeof query!=='object'||Array.isArray(query)||Object.keys(query).some(k=>!['operation','projectId'].includes(k)))return error(400,'invalid-request');
 if(!['project.progress','portfolio.summary'].includes(query.operation))return error(400,'operation-not-supported');
 const permitted=FIXTURES.filter(p=>p.tenant===who.tenant&&who.projects.includes(p.id));
 const result=p=>({projectId:p.id,name:p.name,planned:p.planned,actual:p.actual,variancePoints:p.actual-p.planned,evidence:evidence(p)});
 if(query.operation==='project.progress'){
  if(typeof query.projectId!=='string')return error(400,'project-id-required');
  const p=permitted.find(p=>p.id===query.projectId);if(!p)return error(404,'project-unavailable');
  return {ok:true,status:200,mode:'synthetic',operation:query.operation,result:result(p)};
 }
 if(Object.hasOwn(query,'projectId'))return error(400,'invalid-request');
 return {ok:true,status:200,mode:'synthetic',operation:query.operation,result:permitted.map(result)};
}
