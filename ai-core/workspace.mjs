import {createWorkspace,PROFILES,ARCHIVE} from './core.mjs';
const $=id=>document.getElementById(id), w=createWorkspace(), root=document.documentElement;
let draftOpen=false;const log=$('log'),messages=$('messages'),input=$('input'),status=$('status');messages.classList.add('messages');
function el(tag,text='',className=''){const n=document.createElement(tag);n.textContent=text;if(className)n.className=className;return n}
for(const [id,name] of Object.entries(PROFILES)){const o=el('option',name);o.value=id;$('profile').append(o)}
function cancelBackup(message=''){w.cancelArchive();$('backupConfirm').hidden=true;$('backupStatus').textContent=message;$('backupPaste').value='';$('backupFile').value=''}
function reviewBackup(raw){const result=w.stageArchive(raw);$('backupPaste').value='';$('backupFile').value='';$('backupConfirm').hidden=!result.ok;
 $('backupStatus').textContent=result.ok?result.chatCount+' conversations · '+result.turnCount+' synthetic turns. Replace only this profile after reviewing.':result.notice}
$('export').addEventListener('click',()=>{cancelBackup();const blob=new Blob([w.exportArchive()],{type:'application/json'});const url=URL.createObjectURL(blob);const link=el('a');link.href=url;link.download='vertex-intelligence-demo-'+w.view().profile+'.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);$('backupStatus').textContent='Demo backup prepared. It contains commands only.'});
$('reviewBackup').addEventListener('click',()=>reviewBackup($('backupPaste').value));
$('backupFile').addEventListener('change',async()=>{const file=$('backupFile').files[0],profile=w.view().profile;cancelBackup();if(!file)return;if(file.size>ARCHIVE.maxBytes){$('backupStatus').textContent='Backup is too large.';return}try{const raw=await file.text();if(w.view().profile!==profile)return;reviewBackup(raw)}catch{$('backupStatus').textContent='Could not read the backup.'}});
$('cancelBackup').addEventListener('click',()=>cancelBackup('Restore cancelled.'));
$('restore').addEventListener('click',()=>{const r=w.restoreArchive();cancelBackup(r.ok?'Synthetic conversations restored. Responses were replayed with the current profile.':r.notice);if(r.ok){input.value='';draftOpen=false;status.textContent='';render(true)}});
function releases(open){$('releases').hidden=!open;$('version').setAttribute('aria-expanded',String(open));if(!open)$('version').focus()}
$('version').addEventListener('click',()=>releases($('releases').hidden));$('closeReleases').addEventListener('click',()=>releases(false));
function openComposer(){draftOpen=true;$('welcomeActions').hidden=true;$('composer').hidden=false;input.focus()}
function updateTheme(mode){root.dataset.theme=mode;const src='../branding/'+mode+'.svg?brand=15-v1';$('vi15Identity').src=src;$('heroMark').src=src;$('vi15Favicon').href=src;$('theme').textContent=mode==='dark'?'☀':'☾';$('theme').setAttribute('aria-label',mode==='dark'?'Switch to light theme':'Switch to dark theme')}
const themeMedia=matchMedia('(prefers-color-scheme: dark)');let explicitTheme=false;
updateTheme(themeMedia.matches?'dark':'light');$('theme').addEventListener('click',()=>{explicitTheme=true;updateTheme(root.dataset.theme==='dark'?'light':'dark')});
themeMedia.addEventListener?.('change',e=>{if(!explicitTheme)updateTheme(e.matches?'dark':'light')});
$('direction').addEventListener('click',()=>{root.dir=root.dir==='rtl'?'ltr':'rtl';$('direction').setAttribute('aria-label',root.dir==='rtl'?'Switch layout to left-to-right':'Switch layout to right-to-left')});
function setSide(open){$('layout').classList.toggle('side-off',!open);$('sidebar').inert=!open;$('sideToggle').setAttribute('aria-expanded',String(open))}
setSide(!matchMedia('(max-width:760px)').matches);$('sideToggle').addEventListener('click',()=>setSide($('sideToggle').getAttribute('aria-expanded')!=='true'));
const metric=x=>x==null?'Not available':x+'%';
function answer(response){const a=el('div','','answer');a.append(el('h3',response.ok?'Read-only connector result':'Connector request denied'));a.append(el('span','Synthetic status · '+response.status,'tag'));
 if(!response.ok){a.append(el('p','This demo profile does not have access to the requested data, or the request is unsupported.'));a.append(el('small',response.code));return a}
 const rows=Array.isArray(response.result)?response.result:[response.result];if(!rows.length)a.append(el('p','No authorized projects.'));
 for(const row of rows){const r=el('div','','evidence-row');r.append(el('h3',row.projectId+' · '+row.name));const variance=row.variancePoints==null?'Not available':(row.variancePoints>0?'+':'')+row.variancePoints+' percentage points';r.append(el('p','Planned '+metric(row.planned)+' · Actual '+metric(row.actual)+' · Variance '+variance));r.append(el('p','Evidence · '+row.evidence.source+' · revision '+row.evidence.revision+' · as of '+row.evidence.asOf,'muted'));a.append(r)}return a
}
function render(scroll=false){const v=w.view();$('profile').value=v.profile;const history=$('history');history.replaceChildren();for(const chat of v.chats){const b=el('button',chat.title);b.type='button';b.setAttribute('aria-current',String(chat.id===v.selected));b.addEventListener('click',()=>{if(w.select(chat.id)){cancelBackup();draftOpen=false;input.value='';status.textContent='';if(matchMedia('(max-width:760px)').matches)setSide(false);render(true)}});history.append(b)}
 const empty=!v.messages.length;$('welcome').hidden=!empty;$('welcomeActions').hidden=!empty||draftOpen;$('composer').hidden=empty&&!draftOpen;
 const suggestions=$('suggestions');suggestions.replaceChildren();if(empty){for(const q of v.suggestions){const b=el('button');b.type='button';b.append(el('b',q.text),el('small',q.detail));b.addEventListener('click',()=>send(q.text));suggestions.append(b)}if(!v.suggestions.length)suggestions.append(el('p','All suggested questions have been used in this profile. Type a supported command to continue.','muted'))}
 messages.replaceChildren();for(const m of v.messages){const turn=el('section','','turn');turn.append(el('div',m.command,'message-user'),answer(m.response));messages.append(turn)}if(scroll)log.scrollTop=log.scrollHeight;
}
function send(text){const r=w.send(text);input.value='';status.textContent=r.ok?'':r.notice;if(r.ok){cancelBackup();draftOpen=true;render(true)}}
$('keyboard').addEventListener('click',openComposer);$('composer').addEventListener('submit',e=>{e.preventDefault();send(input.value)});input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('composer').requestSubmit()}});
$('new').addEventListener('click',()=>{if(!w.newChat()){status.textContent='Demo conversation limit reached. Export or clear this profile.';return}cancelBackup();draftOpen=false;input.value='';status.textContent='';if(matchMedia('(max-width:760px)').matches)setSide(false);render(true)});
$('profile').addEventListener('change',e=>{if(w.setProfile(e.target.value)){cancelBackup();draftOpen=false;input.value='';status.textContent='';render(true)}});$('reset').addEventListener('click',()=>{if(!confirm('Clear this synthetic profile’s demo history? Export first if needed.'))return;w.reset();cancelBackup();draftOpen=false;input.value='';status.textContent='This profile’s disposable demo history was cleared.';render(true)});render();
