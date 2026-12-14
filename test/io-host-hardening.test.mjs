import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {SOURCE_FILES,verifyLocalSource} from '../src/session-bootstrap.mjs';
const root=new URL('../',import.meta.url),head='a'.repeat(40);
const setup=['project/PROMPT.md','project/ONESHELL_PRESENTATION.md','project/COGNITIVE_BACKLOG_PRESENTATION.md','project/INSTALL_SESSION_CHAT.md'];
const hash=(alg,b)=>createHash(alg).update(b).digest('hex');
const row=(path,b)=>({path,sha:hash('sha1',Buffer.concat([Buffer.from('blob '+b.length+'\0'),b])),sha256:hash('sha256',b)});
function fixture(fn){const directory=mkdtempSync(join(tmpdir(),'io-host-setup-'));try{const rows=Object.fromEntries([...SOURCE_FILES,...setup].map(path=>{const b=readFileSync(new URL(path,root)),p=join(directory,path);mkdirSync(dirname(p),{recursive:true});writeFileSync(p,b);return [path,row(path,b)];}));const lock={schema:'ikant-session-source-lock/1',repository:'Luke883i/iKant-EDU',head,blobs:SOURCE_FILES.map(p=>rows[p]),handoff_profile:'OS2_SINGLE_OWNER',handoff_setup:setup.map(p=>rows[p])};const verify=(sourceLock=lock)=>verifyLocalSource({directory,expectedHead:head,sourceLock});return fn({directory,lock,verify});}finally{rmSync(directory,{recursive:true,force:true});}}
test('IO-HOST H1 current executable requires complete OS2; bare historical lock cannot select legacy ingress',()=>fixture(({directory,lock,verify})=>{
 const r=verify();assert.equal(r.status,'PASS_SCOPED');assert(r.atlas);assert.equal(r.host_git_origin,'NOT_ATTESTED');
 const {handoff_profile,handoff_setup,...bare}=lock;
 assert.throws(()=>verify(bare),/SETUP_PROFILE_UNKNOWN/);
 for(const path of setup)rmSync(join(directory,path));
 assert.throws(()=>verify(bare),/SETUP_PROFILE_UNKNOWN/);
 assert.throws(()=>verify({...bare,blobs:bare.blobs.map(({sha256,...row})=>row)}),/SOURCE_LOCK_DIGEST_MISMATCH/);
}));
test('IO-HOST H1 SHA-256 is mandatory and must match every runtime blob independently of Git SHA',()=>fixture(({lock,verify})=>{
 for(const path of SOURCE_FILES){
  for(const sha256 of [undefined,null,'0'.repeat(64),'not-a-digest']){
   const blobs=lock.blobs.map(x=>x.path===path?{...x,sha256}:x);
   assert.throws(()=>verify({...lock,blobs}),/SOURCE_LOCK_DIGEST_MISMATCH/,path);
  }
 }
 assert.equal(verify().status,'PASS_SCOPED');
}));
test('IO-HOST H2 declared current profile rejects missing, duplicate and unknown setup',()=>fixture(({lock,verify})=>{const {handoff_setup,...missing}=lock;assert.throws(()=>verify(missing),/SETUP_MANIFEST_MISMATCH/);assert.throws(()=>verify({...lock,handoff_setup:lock.handoff_setup.slice(1)}),/SETUP_MANIFEST_MISMATCH/);assert.throws(()=>verify({...lock,handoff_setup:[lock.handoff_setup[0],...lock.handoff_setup.slice(0,3)]}),/SETUP_MANIFEST_MISMATCH/);assert.throws(()=>verify({...lock,handoff_profile:'UNKNOWN'}),/SETUP_PROFILE_UNKNOWN/);assert.throws(()=>verify({...missing,handoff_profile:'UNKNOWN'}),/SETUP_PROFILE_UNKNOWN/);assert.throws(()=>verify({...lock,handoff_setup:{}}),/SETUP_MANIFEST_MISMATCH/);}));
test('IO-HOST H3 physical setup substitution is rejected before runtime',()=>fixture(({directory,verify})=>{for(const path of setup){const p=join(directory,path),original=readFileSync(p);try{writeFileSync(p,Buffer.concat([original,Buffer.from('\nUNAUTHORIZED_SETUP_CHANGE\n')]));assert.throws(()=>verify(),/SETUP_SOURCE_MISMATCH/);}finally{writeFileSync(p,original);}assert.equal(verify().status,'PASS_SCOPED');}}));
test('IO-HOST H4 current presentation cannot be downgraded or reprofiled by coherent lock edit',()=>fixture(({directory,lock,verify})=>{const {handoff_profile,...downgrade}=lock;assert.throws(()=>verify(downgrade),/SETUP_PROFILE_UNKNOWN/);const path=setup[1],p=join(directory,path),b=Buffer.from(readFileSync(p,'utf8').replace('OS/2.0','OS/1.0'));writeFileSync(p,b);const altered={...lock,handoff_setup:lock.handoff_setup.map(x=>x.path===path?row(path,b):x)};assert.throws(()=>verify(altered),/SETUP_PROFILE_MISMATCH/);}));
// The lock is rebuilt from each copied specimen, so rejection by the named
// behavior oracle (not a stale source digest) distinguishes adverse lesions.
function cli(directory,lock,route='--host-language',manifest=lock){
 const file=join(directory,'source-lock.json');writeFileSync(file,JSON.stringify(manifest));
 const input=JSON.stringify({text:'Verifica il fatto.',requestId:'h1-native',session:'h1-native',...(route==='--host-language'?{event:'turn'}:{})})+'\n';
 const r=spawnSync(process.execPath,['src/session-bootstrap.mjs',route,head,file],{cwd:directory,input,encoding:'utf8',timeout:12000,maxBuffer:2**21,env:{PATH:process.env.PATH??'',IKANT_SESSION_PROVIDER_ENABLED:'0',IKANT_DIARY_AUTO_ENABLED:'0'}});
 assert.ifError(r.error);assert.equal(r.signal,null);return r;
}
const accepted=r=>{assert.equal(r.status,0,r.stderr);const rows=r.stdout.trim().split('\n').map(JSON.parse);assert.ok(rows.length===2||rows.length===3);if(rows.length===3)assert.equal(rows[2].schema,'ikant-cognitive-diary-delivery/1');assert.equal(rows[0].status,'PASS_SCOPED');assert.equal(rows[1].status,'PASS_SCOPED');assert.equal(rows[1].new_turn,true);assert.ok(rows[1].oneshell.slots.A.length>0);};
const rejected=(r,error)=>{assert.equal(r.status,1,r.stderr);assert.equal(r.stdout,'');assert.match(r.stderr,new RegExp('BOOTSTRAP_BLOCKED: '+error));};
const strip=lock=>{const x=structuredClone(lock);delete x.handoff_profile;delete x.handoff_setup;return x;};
const badDigest=lock=>{const x=structuredClone(lock);x.blobs[0].sha256='0'.repeat(64);return x;};
test('IO-HOST H1 all current CLI routes deny downgrade, wrong digest and literal null before any turn',{timeout:45000},()=>fixture(({directory,lock})=>{
 for(const route of ['--run','--host-ingress','--host-language']){
  accepted(cli(directory,lock,route));
  rejected(cli(directory,strip(lock),route),'SETUP_PROFILE_UNKNOWN');
  rejected(cli(directory,badDigest(lock),route),'SOURCE_LOCK_DIGEST_MISMATCH');
  rejected(cli(directory,lock,route,null),'SOURCE_LOCK_INVALID');
 }
}));
test('IO-HOST H1 physical downgrade/digest lesions and neutral control',{timeout:45000},()=>fixture(({directory,lock})=>{
 const owner='src/session-bootstrap.mjs',path=join(directory,owner),original=readFileSync(path),text=original.toString('utf8');
 const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,'MUTATION_ANCHOR');return s.replace(a,b);};
 const profile="  if(profile!=='OS2_SINGLE_OWNER')fail('SETUP_PROFILE_UNKNOWN');";
 const digest="   if(row.sha256!==digests[row.path])fail('SOURCE_LOCK_DIGEST_MISMATCH');";
 const cases=[
  [s=>replace(replace(s,profile,"  if(profile===undefined&&setup===undefined){}else{\n"+profile),'  atlas=parseAtlasDescriptor(guide);','  atlas=parseAtlasDescriptor(guide);\n  }'),strip,'SETUP_PROFILE_UNKNOWN'],
  [s=>replace(s,digest,''),badDigest,'SOURCE_LOCK_DIGEST_MISMATCH']
 ];
 function current(){const x=structuredClone(lock);x.blobs=x.blobs.map(r=>r.path===owner?row(owner,readFileSync(path)):r);return x;}
 try{
  for(const [mutate,adverse,error] of cases){
   writeFileSync(path,original);accepted(cli(directory,current()));rejected(cli(directory,adverse(current())),error);
   writeFileSync(path,mutate(text));assert.notDeepEqual(readFileSync(path),original);accepted(cli(directory,current()));accepted(cli(directory,adverse(current())));
   writeFileSync(path,original);rejected(cli(directory,adverse(current())),error);
  }
  writeFileSync(path,text+'\n// Neutral H1 physical control.\n');accepted(cli(directory,current()));rejected(cli(directory,strip(current())),'SETUP_PROFILE_UNKNOWN');rejected(cli(directory,badDigest(current())),'SOURCE_LOCK_DIGEST_MISMATCH');
 }finally{writeFileSync(path,original);assert.deepEqual(readFileSync(path),original);}
}));
