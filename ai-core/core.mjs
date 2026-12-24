import {connector} from '../lab/connector.js';
export const PROFILES=Object.freeze({'reader-a':'Tenant A · one project','portfolio-a':'Tenant A · two projects','reader-b':'Tenant B · one project','no-access':'No Project Control grant'});
function parse(input){
 if(typeof input!=='string'||input.length>100)return null;
 const command=input.trim().toUpperCase().replace(/\s+/g,' ');
 if(command==='PORTFOLIO SUMMARY')return {key:'portfolio.summary',text:'Portfolio summary',request:{operation:'portfolio.summary'}};
 const m=/^PROJECT PROGRESS (SAMPLE-[A-Z][0-9]{1,3})$/.exec(command);
 return m?{key:'project.progress:'+m[1],text:'Project progress '+m[1],request:{operation:'project.progress',projectId:m[1]}}:null;
}
export function createWorkspace(){
 const stores=new Map();let profile='reader-a',seq=0;
 function store(){if(!stores.has(profile))stores.set(profile,{chats:[],selected:null,used:new Set()});return stores.get(profile)}
 function current(){const s=store();return s.chats.find(c=>c.id===s.selected)}
 function newChat(){const s=store(),old=current();if(old&&!old.messages.length)return old.id;
  const chat={id:'demo-'+(++seq),title:'New conversation',messages:[]};s.chats.unshift(chat);s.selected=chat.id;return chat.id}
 function setProfile(id){if(!Object.hasOwn(PROFILES,id))return false;profile=id;if(!current())newChat();return true}
 function select(id){const s=store();if(!s.chats.some(c=>c.id===id))return false;s.selected=id;return true}
 function send(input){const q=parse(input);if(!q)return {ok:false,notice:'Only the listed synthetic commands are accepted. Nothing was saved.'};
  if(!current())newChat();const c=current();let value;try{value=connector(profile,q.request)}catch(e){return {ok:false,notice:'Synthetic connector unavailable. Nothing was saved.'}}
  if(!c.messages.length)c.title=q.text;store().used.add(q.key);c.messages.push({command:q.text,response:value});return {ok:true};
 }
 function suggestions(){if(current()?.messages.length)return [];const s=store(),all=[{key:'portfolio.summary',text:'Portfolio summary',detail:'List the projects visible to this demo profile.'}];
  const p=connector(profile,{operation:'portfolio.summary'});if(p.ok)for(const row of p.result)all.push({key:'project.progress:'+row.projectId,text:'Project progress '+row.projectId,detail:'Compare same-date planned and actual percentages.'});
  return all.filter(q=>!s.used.has(q.key));
 }
 function reset(){stores.delete(profile);newChat()}
 function view(){const s=store(),c=current();return JSON.parse(JSON.stringify({profile,selected:s.selected,chats:s.chats.map(x=>({id:x.id,title:x.title})),messages:c?.messages||[],suggestions:suggestions()}))}
 newChat();return {view,newChat,setProfile,select,send,reset}
}
