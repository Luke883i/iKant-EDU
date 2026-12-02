// Three deterministic native domains. Generated grammar/state fixtures are not
// independent natural tasks, and primitive calls are not full cognitive turns.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {execFileSync,spawnSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const BASE='a497c4d45e4c25f71f635d663a4d9026aa2edfe2';
const PREVIOUS='c9354bf1f1bb0ca9c0f53927ab0236860cd3799d';
const NOW='2026-12-01T12:00:00.000Z';
const sha=s=>createHash('sha256').update(s).digest('hex');
const args=process.argv.slice(2);
const count=Number(args.find(x=>x.startsWith('--count='))?.split('=')[1]??100000);
assert.ok(Number.isSafeInteger(count)&&count>=10&&count<=100000&&count%10===0);
const corePath=join(ROOT,'src/core.mjs');
const tempPath=tag=>join(ROOT,'src','.knowledge-triangle-'+tag+'-'+process.pid+'.mjs');
const git=(...a)=>execFileSync('git',a,{cwd:ROOT,encoding:'utf8',maxBuffer:10*1024*1024}).trim();
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const status=a=>/supported derivation exists|derivazione supportata/.test(a??'')?'DERIVED':/conclusion is contested|conclusione e contestata/.test(a??'')?'CONTESTED':/do not determine|does not determine|non determinano/.test(a??'')?'UNKNOWN':'UNRECOGNIZED';
process.env.IKANT_COMPOSITION_MODE='ON';
const MUTATIONS=[
 ['A-positive-polarity',"[/^(.+?) (?:depends on|relies on|requires|needs|is dependent on) (.+)$/iu,true]","[/^(.+?) (?:depends on|relies on|requires|needs|is dependent on) (.+)$/iu,false]"],
 ['A-negative-polarity',"[/^(.+?) (?:does not depend on|does not rely on|does not require|no longer depends on|no longer relies on|no longer needs) (.+)$/iu,false]","[/^(.+?) (?:does not depend on|does not rely on|does not require|no longer depends on|no longer relies on|no longer needs) (.+)$/iu,true]"],
 ['A-conditional',"&&!DIALOGUE_RESERVED.test(value)?value:null;","?value:null;"],
 ['A-scope',"const model=h[1].toLowerCase(),clauses=h[2].split('; ');","const model='foreign',clauses=h[2].split('; ');"],
 ['E-memory-source',"(e.sourceType!=='memory'||activeMemory.has(e.sourceId))&&",""],
 ['E-freshness',"const live=e=>eligible(e)&&!sourceStale(e,finiteDate(now));","const live=e=>eligible(e);"],
 ['E-opposition',"if(p.positive)for(const s of opposes)edges.push","if(false)for(const s of opposes)edges.push"],
 ['E-clean-priority',"const clean=findPath(positive,true);","const clean=findPath(positive,false);"],
 ['M-source-fingerprint',"fingerprints.has(sha(e.text))||aliases.has('memory:'+e.id)","aliases.has('memory:'+e.id)"],
 ['M-source-alias',"fingerprints.has(sha(e.text))||aliases.has('memory:'+e.id)","fingerprints.has(sha(e.text))"],
 ['M-dependency-closure',"excluded.add(e.id);changed=true;","changed=false;"],
 ['M-alternative-support',"e.supports.every(id=>excluded.has(id))","e.supports.some(id=>excluded.has(id))"],
 ['M-foreign-scope',"return !model||model===scope;","return true;"],
 ['M-unknown-scope',"return !model||model===scope;","return model===scope;"],
 ['M-unknown-query',"if(!scope)return episodes;","if(!scope)return [];"],
 ['M-ablation-bypass',"const live=activeMemoryEpisodes(state),episodes=ablateGraph?live:scopedMemoryEpisodes(live,query);","const live=ablateGraph?state.episodes:activeMemoryEpisodes(state),episodes=ablateGraph?live:scopedMemoryEpisodes(live,query);"]
];
function mutate(){
 const original=readFileSync(corePath),source=original.toString('utf8'),out=[];
 const run=env=>spawnSync(process.execPath,[fileURLToPath(import.meta.url),'--count=100'],{cwd:ROOT,env:{...process.env,...env},encoding:'utf8',timeout:120000});
 const pre=run({});assert.equal(pre.status,0,pre.stderr);
 for(const [id,from,to] of MUTATIONS){
  assert.equal(source.split(from).length,2,'MUTATION_ANCHOR '+id);
  const bytes=source.replace(from,to),p=tempPath(id);
  try{
   writeFileSync(p,bytes,{flag:'wx'});
   const syntax=spawnSync(process.execPath,['--check',p],{encoding:'utf8'});
   assert.equal(syntax.status,0,'MUTANT_SYNTAX '+id+' '+syntax.stderr);
   const child=run({IKANT_TRIANGLE_TEST_CORE:p});
   const killed=child.status!==0&&/TRIANGLE_ORACLE (A|E|M) /.test(child.stderr??'');
   out.push({id,killed,exit:child.status,sha256:sha(bytes),witness:(child.stderr??'').match(/TRIANGLE_ORACLE [^\n]*/)?.[0]??null});
  }finally{unlinkSync(p);}
 }
 assert.deepEqual(readFileSync(corePath),original);
 const post=run({});assert.equal(post.status,0,post.stderr);assert.equal(post.stdout,pre.stdout);
 console.log(JSON.stringify({scope:'PHYSICAL_NATIVE_CORE_LESSIONS',total:out.length,killed:out.filter(x=>x.killed).length,restored:true,mutations:out}));
 assert.ok(out.every(x=>x.killed),'MUTANT_SURVIVED');
}
if(args.includes('--falsify')){mutate();process.exit(0);}
assert.equal(git('rev-parse',BASE+':src/core.mjs'),PREVIOUS);
const previousFile=tempPath('baseline');
writeFileSync(previousFile,execFileSync('git',['show',BASE+':src/core.mjs'],{cwd:ROOT,maxBuffer:10*1024*1024}),{flag:'wx'});
const stats=Object.fromEntries(['A','E','M'].map(k=>[k,{cases:0,candidate_correct:0,baseline_correct:0,wins:0,losses:0,families:{}}]));
const digest=createHash('sha256');
function judge(domain,family,i,actual,old,expected){
 const a=same(actual,expected),b=same(old,expected),d=stats[domain];
 d.cases++;d.candidate_correct+=Number(a);d.baseline_correct+=Number(b);d.wins+=Number(a&&!b);d.losses+=Number(!a&&b);
 const f=d.families[family]??={cases:0,correct:0,baseline_correct:0};f.cases++;f.correct+=Number(a);f.baseline_correct+=Number(b);
 digest.update(JSON.stringify([domain,family,i,actual,old,expected])+'\n');
 assert.ok(a,'TRIANGLE_ORACLE '+domain+' '+family+' root '+i+' '+JSON.stringify({actual,old,expected}));
}
try{
 const before=await import(pathToFileURL(previousFile).href);
 const core=await import(pathToFileURL(process.env.IKANT_TRIANGLE_TEST_CORE??corePath).href);
 const mk=(i)=>({model:'lab'+i,foreign:'else'+i,a:'node'+i,b:'hub'+i,c:'cloud'+i});
 const statement=(r,a=r.a,b=r.b,positive=true)=>'In model '+r.model+', '+a+(positive?' depends on ':' does not depend on ')+b+'.';
 const question=(r,b=r.c)=>'Following dependencies in model '+r.model+', does '+r.a+' rely on '+b+'?';
 const expectA=xs=>({kind:'ASSERTION',statements:xs});
 const memo=(s,id,text,supports=[])=>core.recordMemory(s,{id,text,supports}).state;
 const ev=(s,claimId,stmt,sourceId,sourceType='user',extra={})=>core.addEvidence(s,{claimId,statement:stmt,sourceId,sourceType,observedAt:NOW,...extra}).state;
 const revoke=(s,text)=>core.retractSourceFamily(s,{sourceFingerprint:sha(text)}).state;
 for(let i=0;i<count/10;i++){
  const r=mk(i),positive=statement(r),negative=statement(r,r.a,r.b,false),second=statement(r,r.b,r.c);
  const cases=[
   ['english-paraphrase','Within model '+r.model+', '+r.a+' relies on '+r.b+'.',expectA([positive])],
   ['english-requires','In model '+r.model+', '+r.a+' requires '+r.b+'.',expectA([positive])],
   ['italian','Nel modello '+r.model+', '+r.a+' dipende da '+r.b+'.',expectA([positive])],
   ['correction','Correction: In model '+r.model+', '+r.a+' no longer relies on '+r.b+'.',expectA([negative])],
   ['negative-it','Nel modello '+r.model+', '+r.a+' non dipende da '+r.b+'.',expectA([negative])],
   ['composite','In model '+r.model+', '+r.a+' depends on '+r.b+'; '+r.b+' needs '+r.c+'.',expectA([positive,second])],
   ['quote','"'+positive+'"',null],
   ['conditional','Within model '+r.model+', '+r.a+' depends on '+r.b+' if approved.',null],
   ['unrecognized-paraphrase','Within model '+r.model+', '+r.a+' is contingent on '+r.b+'.',null],
   ['query',question(r),{kind:'QUERY',query:'In transitive model '+r.model+', does '+r.a+' depend on '+r.c+'?'}]
  ];
  for(const [family,text,expected] of cases)judge('A',family,i,core.parseDialogueKnowledge(text),before.parseDialogueKnowledge(text),expected);
 }
 for(let i=0;i<count/10;i++){
  const r=mk(i),root=statement(r),alt='Within model '+r.model+', '+r.a+' relies on '+r.b+'.',second=statement(r,r.b,r.c);
  let s=core.initialState();
  s=memo(s,'root',root);s=memo(s,'alt',alt);
  s=memo(s,'child','Attributed note '+r.a+' '+r.b+' child',['root']);
  s=memo(s,'joint','Attributed note '+r.a+' '+r.b+' joint',['root','alt']);
  s=memo(s,'grand','Attributed note '+r.a+' '+r.b+' grand',['child']);
  const path=ev(ev(s,'a',root,'root','memory'),'b',second,'second');
  const both=ev(path,'a',root,'alt','memory');
  const old='2026-11-30T00:00:00.000Z';
  const stale=ev(ev(s,'a',root,'root','memory'),'b',second,'second','user',{observedAt:old,expiresAt:old});
  const conflict=ev(path,'a',root,'contrary','user',{relation:'CONTRADICT'});
  const foreign=ev(ev(path,'foreign','In model '+r.foreign+', '+r.a+' depends on '+r.c+'.','foreign-a'),'foreign','In model '+r.foreign+', '+r.a+' depends on '+r.c+'.','foreign-b','user',{relation:'CONTRADICT'});
  const child=ev(ev(s,'a',root,'grand','memory'),'b',second,'second');
  const joint=ev(ev(s,'a',root,'joint','memory'),'b',second,'second');
  const scenarios=[
   ['attributed-chain',path,question(r),'DERIVED'],
   ['memory-source-revoked',revoke(path,root),question(r),'UNKNOWN'],
   ['alternative-source',revoke(both,root),question(r),'DERIVED'],
   ['all-sources-revoked',revoke(revoke(both,root),alt),question(r),'UNKNOWN'],
   ['contradiction',conflict,question(r),'CONTESTED'],
   ['foreign-conflict',foreign,question(r),'DERIVED'],
   ['expired-source',stale,question(r),'UNKNOWN'],
   ['missing-conclusion',path,question(r,'unknown'+i),'UNKNOWN'],
   ['dependent-memory-revoked',revoke(child,root),question(r),'UNKNOWN'],
   ['independent-memory-survives',revoke(joint,root),question(r),'DERIVED']
  ];
  for(const [family,state,q,expected] of scenarios)judge('E',family,i,status(core.answerDialogueKnowledge(state,q,NOW)),status(before.answerDialogueKnowledge(state,q,NOW)),expected);
 }
 for(let i=0;i<count/10;i++){
  const r=mk(i),root=statement(r),alt='Within model '+r.model+', '+r.a+' relies on '+r.b+'.',foreign='In model '+r.foreign+', '+r.a+' depends on '+r.b+'.';
  let s=core.initialState();
  s=memo(s,'root',root);s=memo(s,'alt',alt);
  s=memo(s,'child','Attributed note '+r.a+' '+r.b+' child',['root']);
  s=memo(s,'grand','Attributed note '+r.a+' '+r.b+' grand',['child']);
  s=memo(s,'joint','Attributed note '+r.a+' '+r.b+' joint',['root','alt']);
  s=memo(s,'foreign',foreign);s=memo(s,'unknown','Unclassified context '+r.a+' '+r.b+'.');
  const dead=revoke(s,root),both=revoke(dead,alt);
  const replay=memo(dead,'replay',root);
  const alias=ev(s,'alias',root,'root','memory',{sourceBody:'different attributed source '+i});
  const deadAlias=revoke(alias,'different attributed source '+i);
  const generic='Explain '+r.a+' '+r.b;
  const scoped=question(r,r.b);
  const all=['root','alt','child','grand','joint','foreign','unknown'];
  const filter=(...exclude)=>all.filter(x=>!exclude.includes(x)).sort();
  const scenarios=[
   ['scope',s,scoped,false,filter('foreign')],
   ['unknown-query',s,generic,false,filter()],
   ['source-revocation',dead,scoped,false,filter('root','child','grand','foreign')],
   ['both-revoked',both,scoped,false,filter('root','alt','child','grand','joint','foreign')],
   ['non-scoped-revocation',dead,generic,false,filter('root','child','grand')],
   ['no-resurrection',replay,scoped,false,filter('root','child','grand','foreign')],
   ['alias-revocation',deadAlias,scoped,false,filter('root','child','grand','foreign')],
   ['security-under-ablation',dead,generic,true,filter('root','child','grand')],
   ['unrelated-revocation',revoke(s,'absent source '+i),scoped,false,filter('foreign')],
   ['alternative-revocation',revoke(s,alt),scoped,false,filter('alt','foreign')]
  ];
  for(const [family,state,q,ablateGraph,expected] of scenarios){
   const snapshot=JSON.stringify(state);
   const retrieve=c=>c.retrieveGraph(state,q,{limit:8,ablateGraph}).map(x=>x.id).sort();
   judge('M',family,i,retrieve(core),retrieve(before),expected);
   assert.equal(JSON.stringify(state),snapshot,'TRIANGLE_ORACLE M STATE_MUTATED');
  }
 }
 for(const s of Object.values(stats)){assert.equal(s.cases,count);assert.equal(s.losses,0);}
 console.log(JSON.stringify({scope:'NATIVE_PRIMITIVES_GENERATED_FIXTURES_NOT_INDEPENDENT_UTILITY',base:BASE,scenarios:count*3,domains:stats,digest:digest.digest('hex'),authority:0}));
}finally{unlinkSync(previousFile);}
