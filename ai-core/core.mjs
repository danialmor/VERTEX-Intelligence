import {connector} from '../lab/connector.js';
export const PROFILES=Object.freeze({'reader-a':'Tenant A · one project','portfolio-a':'Tenant A · two projects','reader-b':'Tenant B · one project','no-access':'No Project Control grant'});
export const ARCHIVE=Object.freeze({format:'vertex-intelligence-synthetic',version:1,maxBytes:65536,maxChats:50,maxTurns:500});
function parse(input){
 if(typeof input!=='string'||input.length>100)return null;
 const command=input.trim().toUpperCase().replace(/\s+/g,' ');
 if(command==='PORTFOLIO SUMMARY')return {key:'portfolio.summary',text:'Portfolio summary',request:{operation:'portfolio.summary'}};
 const m=/^PROJECT PROGRESS (SAMPLE-[A-Z][0-9]{1,3})$/.exec(command);
 return m?{key:'project.progress:'+m[1],text:'Project progress '+m[1],request:{operation:'project.progress',projectId:m[1]}}:null;
}
const keys=(value,list)=>value!==null&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===list.length&&list.every(k=>Object.hasOwn(value,k));
const reject=notice=>({ok:false,notice});
export function createWorkspace(){
 const stores=new Map();let profile='reader-a',seq=0,pending=null;
 function store(){if(!stores.has(profile))stores.set(profile,{chats:[],selected:null,used:new Set()});return stores.get(profile)}
 function current(){const s=store();return s.chats.find(c=>c.id===s.selected)}
 function invalidate(){pending=null}
 function newChat(){const s=store(),old=current();if(old&&!old.messages.length)return old.id;if(s.chats.length>=ARCHIVE.maxChats)return null;
  invalidate();const chat={id:'demo-'+(++seq),title:'New conversation',messages:[]};s.chats.unshift(chat);s.selected=chat.id;return chat.id}
 function setProfile(id){if(!Object.hasOwn(PROFILES,id))return false;invalidate();profile=id;if(!current())newChat();return true}
 function select(id){const s=store();if(!s.chats.some(c=>c.id===id))return false;invalidate();s.selected=id;return true}
 function send(input){const q=parse(input);if(!q)return reject('Only the listed synthetic commands are accepted. Nothing was saved.');
  if(!current())newChat();const c=current(),s=store();if(s.chats.reduce((n,x)=>n+x.messages.length,0)>=ARCHIVE.maxTurns)return reject('Demo history limit reached. Export or clear this profile to continue.');
  let value;try{value=connector(profile,q.request)}catch(e){return reject('Synthetic connector unavailable. Nothing was saved.')}
  invalidate();if(!c.messages.length)c.title=q.text;s.used.add(q.key);c.messages.push({command:q.text,response:value});return {ok:true};
 }
 function suggestions(){if(current()?.messages.length)return [];const s=store(),all=[{key:'portfolio.summary',text:'Portfolio summary',detail:'List the projects visible to this demo profile.'}];
  const p=connector(profile,{operation:'portfolio.summary'});if(p.ok)for(const row of p.result)all.push({key:'project.progress:'+row.projectId,text:'Project progress '+row.projectId,detail:'Compare same-date planned and actual percentages.'});
  return all.filter(q=>!s.used.has(q.key));
 }
 function reset(){invalidate();stores.delete(profile);newChat()}
 function exportArchive(){const s=store();return JSON.stringify({format:ARCHIVE.format,version:ARCHIVE.version,profile,selected:s.chats.findIndex(c=>c.id===s.selected),chats:s.chats.map(c=>c.messages.map(m=>m.command))},null,2)}
 function stageArchive(raw){
  invalidate();
  // Only command arrays from this synthetic profile. Never load supplied replies,
  // account claims, custom titles, IDs, markup or arbitrary text.
  if(typeof raw!=='string'||raw.length>ARCHIVE.maxBytes||new TextEncoder().encode(raw).length>ARCHIVE.maxBytes)return reject('Backup is invalid or too large.');
  let a;try{a=JSON.parse(raw)}catch{return reject('Backup is not valid JSON.')}
  if(!keys(a,['format','version','profile','selected','chats'])||a.format!==ARCHIVE.format||a.version!==ARCHIVE.version)return reject('Unsupported synthetic backup format or version.');
  if(a.profile!==profile)return reject('Switch to the matching synthetic profile before restoring.');
  if(!Array.isArray(a.chats)||a.chats.length<1||a.chats.length>ARCHIVE.maxChats||!Number.isInteger(a.selected)||a.selected<0||a.selected>=a.chats.length)return reject('Backup conversation structure is invalid.');
  let count=0;const commands=[];
  for(const chat of a.chats){if(!Array.isArray(chat)||chat.length>ARCHIVE.maxTurns||(count+=chat.length)>ARCHIVE.maxTurns)return reject('Backup exceeds the synthetic history limit.');
   const clean=[];for(const value of chat){const p=parse(value);if(!p||p.text!==value)return reject('Backup contains unsupported content. Nothing was restored.');clean.push(p.text)}commands.push(clean)}
  pending={profile,selected:a.selected,commands};return {ok:true,profile,chatCount:commands.length,turnCount:count};
 }
 function restoreArchive(){
  if(!pending||pending.profile!==profile)return reject('Review a matching backup first.');
  const staged=pending;invalidate();const chats=[],used=new Set();let next=seq;
  try{for(const commands of staged.commands){const messages=[];for(const command of commands){const q=parse(command);const response=connector(profile,q.request);used.add(q.key);messages.push({command:q.text,response})}
   chats.push({id:'demo-'+(++next),title:commands[0]||'New conversation',messages})}}catch{return reject('Synthetic replay failed. Existing history was not changed.')}
  // Commit only after every command is replayed with the current profile.
  stores.set(profile,{chats,selected:chats[staged.selected].id,used});seq=next;return {ok:true};
 }
 function cancelArchive(){invalidate()}
 function view(){const s=store(),c=current();return JSON.parse(JSON.stringify({profile,selected:s.selected,chats:s.chats.map(x=>({id:x.id,title:x.title})),messages:c?.messages||[],suggestions:suggestions()}))}
 newChat();return {view,newChat,setProfile,select,send,reset,exportArchive,stageArchive,restoreArchive,cancelArchive}
}
