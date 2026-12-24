import assert from 'node:assert/strict';
import {createWorkspace,ARCHIVE} from './core.mjs';
let n=0;const ck=x=>{assert.ok(x);n++};
const w=createWorkspace(), a=w.view().selected;
w.send('Project progress SAMPLE-A1');w.newChat();w.send('Portfolio summary');w.select(a);
const raw=w.exportArchive(), archive=JSON.parse(raw);
ck(archive.version===1&&archive.format===ARCHIVE.format&&archive.profile==='reader-a');
ck(archive.selected===1&&archive.chats.length===2);
ck(!raw.includes('Sample tower')&&!raw.includes('response')&&!raw.includes('actual')&&!raw.includes('demo-1'));
w.setProfile('reader-b');w.send('Project progress SAMPLE-B1');const beforeB=JSON.stringify(w.view());
ck(!w.stageArchive(raw).ok);ck(!w.restoreArchive().ok);ck(JSON.stringify(w.view())===beforeB);
w.setProfile('reader-a');w.reset();const empty=JSON.stringify(w.view());
let stage=w.stageArchive(raw);ck(stage.ok&&stage.chatCount===2&&stage.turnCount===2);
ck(JSON.stringify(w.view())===empty);
ck(w.restoreArchive().ok);ck(w.view().messages[0].response.result.actual===63);ck(w.view().selected!==a);
ck(w.view().chats.length===2);ck(!w.view().suggestions.length);ck(w.exportArchive()===raw);
ck(!w.restoreArchive().ok);w.newChat();ck(!w.view().suggestions.length);
w.setProfile('reader-b');ck(JSON.stringify(w.view())===beforeB);w.setProfile('reader-a');
const prior=JSON.stringify(w.view());
for(const invalid of ['null','{',' '.repeat(ARCHIVE.maxBytes+1),JSON.stringify({...archive,version:2}),
 JSON.stringify({...archive,profile:'no-access'}),JSON.stringify({...archive,selected:-1}),
 JSON.stringify({...archive,selected:'0'}),JSON.stringify({...archive,extra:'private'}),
 JSON.stringify({...archive,chats:[[{command:'Portfolio summary',response:{actual:99}}]],selected:0}),
 JSON.stringify({...archive,chats:[['private company data']],selected:0}),
 JSON.stringify({...archive,chats:[['<script>alert(1)</script>']],selected:0}),
 JSON.stringify({...archive,chats:[['project progress SAMPLE-A1']],selected:0}),
 JSON.stringify({...archive,chats:[[]],selected:2}),
 JSON.stringify({...archive,chats:Array(ARCHIVE.maxChats+1).fill([]),selected:0}),
 JSON.stringify({...archive,chats:[Array(ARCHIVE.maxTurns+1).fill('Portfolio summary')],selected:0})]){
 ck(!w.stageArchive(invalid).ok);ck(!w.restoreArchive().ok);ck(JSON.stringify(w.view())===prior);
}
ck(w.stageArchive(raw).ok);w.cancelArchive();ck(!w.restoreArchive().ok);
ck(w.stageArchive(raw).ok);w.setProfile('reader-b');w.setProfile('reader-a');ck(!w.restoreArchive().ok);
ck(w.stageArchive(raw).ok);w.send('Portfolio summary');ck(!w.restoreArchive().ok);
ck(w.stageArchive(raw).ok);w.select(w.view().chats.at(-1).id);ck(!w.restoreArchive().ok);
ck(w.stageArchive(raw).ok);w.reset();ck(!w.restoreArchive().ok);
const denied={...archive,profile:'reader-b',selected:0,chats:[['Project progress SAMPLE-A1']]};
w.setProfile('reader-b');ck(w.stageArchive(JSON.stringify(denied)).ok);ck(w.restoreArchive().ok);ck(w.view().messages[0].response.status===404);
ck(!JSON.stringify(w.view()).includes('Sample tower'));
const deniedAll={...archive,profile:'no-access',selected:0,chats:[['Portfolio summary']]};
w.setProfile('no-access');ck(w.stageArchive(JSON.stringify(deniedAll)).ok);ck(w.restoreArchive().ok);ck(w.view().messages[0].response.status===403);
const many={...archive,profile:'reader-a',selected:0,chats:Array.from({length:ARCHIVE.maxChats},()=>['Portfolio summary'])};
w.setProfile('reader-a');ck(w.stageArchive(JSON.stringify(many)).ok);ck(w.restoreArchive().ok);ck(w.newChat()===null);
const full={...archive,selected:0,chats:[Array(ARCHIVE.maxTurns).fill('Portfolio summary')]};
ck(w.stageArchive(JSON.stringify(full)).ok);ck(w.restoreArchive().ok);ck(!w.send('Portfolio summary').ok);
ck(w.exportArchive().length<ARCHIVE.maxBytes);
console.log(n+' synthetic archive assertions passed');
