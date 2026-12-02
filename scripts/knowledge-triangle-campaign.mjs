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
process.env.IKANT_DIALOGUE_KNOWLEDGE_MODE='ON';
process.env.IKANT_COGNITION_MODE='COMPLETE';
process.env.IKANT_FOCUS_MODE='SHADOW';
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
 ['M-ablation-bypass',"const live=activeMemoryEpisodes(state),episodes=ablateGraph?live:scopedMemoryEpisodes(live,query);","const live=ablateGraph?state.episodes:activeMemoryEpisodes(state),episodes=ablateGraph?live:scopedMemoryEpisodes(live,query);"],
 ['E-withdrawn-state',"const withdrawn=e=>familyKey(e)===key||(e.sourceType==='memory'&&!activeIds.has(e.sourceId));","const withdrawn=e=>familyKey(e)===key;"],
 ['M-reacquisition',"if(sourceType==='memory'&&relation!=='RETRACT'&&!activeMemoryEpisodes(next).some(e=>e.id===sourceId))throw new Error('MEMORY_SOURCE_REVOKED');","if(false)throw new Error('MEMORY_SOURCE_REVOKED');"],
 ['E-reference-revocation',"const episode=activeMemoryEpisodes(state).find(e=>e.id===episodeId);","const episode=state.episodes.find(e=>e.id===episodeId);"],
 ['E-reference-scope',"const prefix=modelPrefix.exec(statement);\n  if(!prefix||prefix[1].toLowerCase()!==model)continue;","const prefix=modelPrefix.exec(statement);\n  if(!prefix)continue;"],
 ['E-reference-ambiguity',"if(subjects.size!==1)return {query:","if(subjects.size===0)return {query:"],
 ['E-reference-epistemic-filter',"if(supported&&(!p.positive||dialogueCompositionAnswer(query(p.a,p.b),state,now,true,replay)?.projection.status!=='DERIVED'))continue;","if(false)continue;"],
 ['E-reference-replay',"supports:scoped?.referenceEpisode?[scoped.referenceEpisode]:[]","supports:[]"]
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
 const refQuestion=(r,id='root',supported=false)=>'Following dependencies in model '+r.model+', does the '+(supported?'supported ':'')+'subject of memory '+id+' rely on '+r.c+'?';
 const expectA=xs=>({kind:'ASSERTION',statements:xs});
 const memo=(s,id,text,supports=[])=>core.recordMemory(s,{id,text,supports}).state;
 const ev=(s,claimId,stmt,sourceId,sourceType='user',extra={})=>core.addEvidence(s,{claimId,statement:stmt,sourceId,sourceType,observedAt:NOW,...extra}).state;
 const revoke=(s,text)=>core.retractSourceFamily(s,{sourceFingerprint:sha(text)}).state;
 const oldRevoke=(s,text)=>before.retractSourceFamily(s,{sourceFingerprint:sha(text)}).state;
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
   i%3===0?['query',question(r),{kind:'QUERY',query:'In transitive model '+r.model+', does '+r.a+' depend on '+r.c+'?'}]:
   [i%3===1?'memory-reference-query':'supported-reference-query',refQuestion(r,'root',i%3===2),{kind:'REFERENCE_QUERY',model:r.model,episodeId:'root',supported:i%3===2,target:r.c,language:'en'}]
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
  const dead=revoke(path,root),legacy=oldRevoke(path,root),one=revoke(both,root),none=revoke(one,alt);
  assert.ok(!dead.claims.a,'TRIANGLE_ORACLE E WITHDRAWN_STATE '+i);
  assert.equal(one.claims.a.supports.length,1,'TRIANGLE_ORACLE E ALTERNATIVE_STATE '+i);
  assert.ok(!none.claims.a,'TRIANGLE_ORACLE E ALL_WITHDRAWN_STATE '+i);
  const retry=core.retractSourceFamily(legacy,{sourceFingerprint:sha(root)});
  assert.ok(!retry.state.claims.a,'TRIANGLE_ORACLE E LEGACY_CLEANUP '+i);
  assert.equal(core.retractSourceFamily(retry.state,{sourceFingerprint:sha(root)}).status,'ALREADY_REVOKED','TRIANGLE_ORACLE E IDEMPOTENCE '+i);
  const independent=ev(path,'a',root,'independent');
  const unrelated='othernode'+i,otherTarget='otherhub'+i,other=statement(r,unrelated,otherTarget);
  const multi=memo(independent,'multi','In model '+r.model+', '+r.a+' depends on '+r.b+'; '+unrelated+' depends on '+otherTarget+'.');
  const multiBoth=ev(multi,'other',other,'other-a'),multiContested=ev(multiBoth,'other',other,'other-b','user',{relation:'CONTRADICT'});
  const foreignMemory=memo(independent,'foreign-memory','In model '+r.foreign+', '+r.a+' depends on '+r.b+'.');
  const refDead=revoke(independent,root);
  const extended=[
   ['missing-conclusion',path,question(r,'unknown'+i),'UNKNOWN'],
   ['legacy-revocation-replay',legacy,question(r),'UNKNOWN'],
   ['memory-reference',path,refQuestion(r),'DERIVED'],
   ['revoked-reference',refDead,refQuestion(r),'UNKNOWN'],
   ['foreign-reference',foreignMemory,refQuestion(r,'foreign-memory'),'UNKNOWN'],
   ['ambiguous-reference',multiBoth,refQuestion(r,'multi'),'UNKNOWN'],
   ['epistemic-disambiguation',multiContested,refQuestion(r,'multi',true),'DERIVED'],
   ['supported-reference-ambiguous',multiBoth,refQuestion(r,'multi',true),'UNKNOWN'],
   ['supported-reference-single',multi,refQuestion(r,'multi',true),'DERIVED'],
   ['no-referenced-episode',independent,refQuestion(r,'missing'),'UNKNOWN']
  ][i%10];
  const scenarios=[
   ['attributed-chain',path,question(r),'DERIVED'],
   ['memory-source-revoked',dead,question(r),'UNKNOWN',legacy],
   ['alternative-source',one,question(r),'DERIVED',oldRevoke(both,root)],
   ['all-sources-revoked',none,question(r),'UNKNOWN',oldRevoke(oldRevoke(both,root),alt)],
   ['contradiction',conflict,question(r),'CONTESTED'],
   ['foreign-conflict',foreign,question(r),'DERIVED'],
   ['expired-source',stale,question(r),'UNKNOWN'],
   extended,
   ['dependent-memory-revoked',revoke(child,root),question(r),'UNKNOWN',oldRevoke(child,root)],
   ['independent-memory-survives',revoke(joint,root),question(r),'DERIVED',oldRevoke(joint,root)]
  ];
  for(const [family,state,q,expected,oldState] of scenarios){
   const old=status(before.answerDialogueKnowledge(oldState??state,q,NOW));
   // A previous core that cannot parse explicit reference syntax abstains.
   judge('E',family,i,status(core.answerDialogueKnowledge(state,q,NOW)),old==='UNRECOGNIZED'?'UNKNOWN':old,expected);
  }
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
  assert.throws(()=>ev(replay,'reacquire',root,'replay','memory'),/MEMORY_SOURCE_REVOKED/,'TRIANGLE_ORACLE M RESURRECTION '+i);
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
 // A real capacity-bound turn must preserve the referenced episode so that
 // the independent native receipt replay sees exactly the same referent.
 const rr=mk(99999),rrRoot=statement(rr),rrSecond=statement(rr,rr.b,rr.c);
 let full=memo(core.initialState(),'root',rrRoot);
 for(let j=0;j<63;j++)full=memo(full,'noise'+j,'Unrelated context '+j);
 full=ev(ev(full,'a',rrRoot,'first'),'b',rrSecond,'second');
 const rq=refQuestion(rr),actual=await core.cognitiveTurn({state:full,text:rq,now:NOW,remember:true});
 assert.equal(actual.result.integration.epistemic_projection.status,'DERIVED','TRIANGLE_ORACLE E REFERENCE_ANSWER');
 assert.ok(actual.state.episodes.some(e=>e.id==='root'),'TRIANGLE_ORACLE E REFERENCE_EVICTED');
 assert.equal(core.verifyLocalTurnReceipt({...actual,text:rq}),true,'TRIANGLE_ORACLE E REFERENCE_REPLAY');
 for(const s of Object.values(stats)){assert.equal(s.cases,count);assert.equal(s.losses,0);}
 console.log(JSON.stringify({scope:'NATIVE_PRIMITIVES_GENERATED_FIXTURES_NOT_INDEPENDENT_UTILITY',base:BASE,scenarios:count*3,domains:stats,digest:digest.digest('hex'),authority:0}));
}finally{unlinkSync(previousFile);}
