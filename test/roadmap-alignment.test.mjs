import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {benchmark,calculateGaps,validateAlignment,buildReport,verifyPacket,referenceInventory,liveNext,operationalNext,historicalOperationalNext,changedObjects,verifyConvergenceTrace} from '../scripts/roadmap-alignment.mjs';
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8');
const candidate=JSON.parse(read('contracts/canonical-roadmap.json'));
const packet=JSON.parse(read('contracts/roadmap-reconciliation.json'));
// A minimal independent fixture, not a simulated proof of the historical Git base.
const base=structuredClone(candidate);delete base.roadmap_alignment;
const identity={base_head:'a'.repeat(40),benchmark_blob:'b'.repeat(40),candidate_blob:'c'.repeat(40)};
function fixture(){const session=benchmark(candidate);const report=buildReport(base,candidate,session);return {schema:'ikant-roadmap-reconciliation/1',...identity,source_status:'SESSION_PROPOSAL_REPORTED',origin:'Independent structured fixture for negative oracles.',authority:'PROPOSAL_ONLY_NO_APPROVAL',relay:'REQUIRED_NOT_ATTESTED',selected:'ROADMAP_GOVERNANCE',next_action:'Relay the checked benchmark and review any conflict.',session,report,dispositions:report.base_gaps.map(x=>({id:x.id,action:'UPDATE_REPOSITORY',reason:'Resolve the proposed local plan difference in the candidate.',evidence:'fixture-only'})),source_decisions:report.source_changes.map(path=>({path,reason:'Independent fixture adds only the local plan.',evidence:'fixture-only'}))};}
test('Roadmap governance: canonical local plan preserves inherited external AND and historic coverage',()=>{
 assert.deepEqual(validateAlignment(candidate),[]);
 assert.equal(candidate.roadmap_alignment.global_first_open,'K1.REVIEW');
 assert.ok(liveNext(candidate));assert.ok(candidate.roadmap_alignment.local_order.every(x=>x.status!=='PASS_SCOPED'));
 assert.ok(read('project/PROMPT.md').includes('Roadmap: read AGENTS.md.'));
 assert.ok(Buffer.byteLength(read('project/PROMPT.md'))<8000);
 const ci=read('.github/workflows/ci.yml');assert.ok(ci.includes('node scripts/roadmap-alignment.mjs --verify --base="$PR_BASE"'));assert.ok(ci.includes('node --test test/roadmap-alignment.test.mjs'));
 assert.ok(read('AGENTS.md').includes('REQUIRED_NOT_ATTESTED'));assert.ok(packet.origin.length>20);
 const forged=structuredClone(candidate);forged.roadmap_alignment.policy.independent_external_and=false;assert.ok(validateAlignment(forged).includes('ALIGNMENT_POLICY'));
 const cycle=structuredClone(candidate);cycle.roadmap_alignment.local_order[0].needs=[cycle.roadmap_alignment.local_order[0].id];assert.ok(validateAlignment(cycle).includes('ALIGNMENT_DEPENDENCY_CYCLE_OR_FORWARD'));
 const promoted=structuredClone(candidate);promoted.roadmap_alignment.local_order[0].status='PASS_SCOPED';assert.ok(validateAlignment(promoted).includes('ALIGNMENT_UNVERIFIED_PROMOTION'));
});
test('Roadmap governance: both directions, field changes, ordering and duplicate IDs',()=>{
 const plan=benchmark(candidate);assert.deepEqual(calculateGaps(candidate,plan),[]);
 const changed=structuredClone(plan);const removed=changed.local.shift();changed.local[0].negative='different falsifier';changed.local.push({...removed,id:'NEW_PROPOSAL'});changed.local.reverse();changed.global=[];
 const g=calculateGaps(candidate,changed);assert.ok(g.some(x=>x.id==='REPO_ONLY:LOCAL:'+removed.id));assert.ok(g.some(x=>x.id==='SESSION_ONLY:LOCAL:NEW_PROPOSAL'));assert.ok(g.some(x=>x.id.startsWith('DIFF:LOCAL:')&&x.fields.includes('negative')));assert.ok(g.some(x=>x.id==='ORDER:LOCAL'));assert.equal(g.filter(x=>x.id.startsWith('REPO_ONLY:GLOBAL:')).length,6);
 changed.local.push(changed.local[0]);assert.throws(()=>calculateGaps(candidate,changed),/DUPLICATE_OR_INVALID_ID/);
});
test('Roadmap governance: declared divergent proposal is reviewable but not external acceptance',()=>{
 const f=fixture();assert.equal(verifyPacket(base,candidate,f,identity).status,'STRUCTURALLY_ALIGNED_NOT_ATTESTED');
 f.session.global=[];f.report=buildReport(base,candidate,f.session);f.dispositions=[...new Set([...f.report.base_gaps,...f.report.candidate_gaps].map(x=>x.id))].sort().map(id=>({id,action:id.includes(':GLOBAL:')?'KEEP_GAP':'UPDATE_REPOSITORY',reason:'Explicitly retain independent external gate and review.',evidence:'fixture-only'}));
 const v=verifyPacket(base,candidate,f,identity);assert.equal(v.status,'GAPS_DECLARED_RELAY_OR_REVIEW_REQUIRED');assert.equal(v.global_first_open,'K1.REVIEW');
 const unknown=fixture();unknown.session=null;unknown.source_status='NO_SESSION_ROADMAP';unknown.report=buildReport(base,candidate,null);assert.throws(()=>verifyPacket(base,candidate,unknown,identity),/UNKNOWN_SESSION_CANNOT_CHANGE_PLAN/);
 const n=fixture();n.session=null;n.source_status='NO_SESSION_ROADMAP';n.report=buildReport(candidate,candidate,null);n.dispositions=[{id:'SESSION_UNAVAILABLE',action:'KEEP_GAP',reason:'No development roadmap in this session to compare.',evidence:'fixture-only'}];n.source_decisions=[];assert.equal(verifyPacket(candidate,candidate,n,identity).status,'UNKNOWN_SESSION');
});
test('Roadmap governance: tracked-text candidate inventory includes semantic markers and classifies unknowns',()=>{
 const result=referenceInventory(candidate,['src/a.mjs','docs/x.md','x.png','z.txt'],p=>Buffer.from(p==='x.png'?[0,255]:p==='src/a.mjs'?'K2.LINEAGE and source':p==='docs/x.md'?'roadmap reference':'no match'));
 assert.equal(result.tracked,4);assert.deepEqual(result.binary,['x.png']);assert.deepEqual(result.candidates.map(x=>x.path),['docs/x.md','src/a.mjs']);assert.ok(result.missing_explicit.some(x=>x.path==='contracts/canonical-roadmap.json'));
});
test('Roadmap governance physical packet lesions: exact green preimage, named red counterexample, neutral restoration',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-roadmap-packet-'));try{
 const file=join(dir,'packet.json'),script=join(dir,'check.mjs'),module=new URL('../scripts/roadmap-alignment.mjs',import.meta.url).href;
 writeFileSync(join(dir,'base.json'),JSON.stringify(base));writeFileSync(join(dir,'candidate.json'),JSON.stringify(candidate));writeFileSync(script,'import {readFileSync} from "node:fs";import {verifyPacket} from '+JSON.stringify(module)+';const j=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));try{verifyPacket(j("base.json"),j("candidate.json"),j("packet.json"),'+JSON.stringify(identity)+');console.log("GREEN")}catch(e){console.error(e.message);process.exitCode=1;}');
 const run=()=>spawnSync(process.execPath,[script],{encoding:'utf8',timeout:10000});const clean=JSON.stringify(fixture());
 const attacks=[
 ['stale base',p=>p.base_head='0'.repeat(40),'STALE_OR_FORGED_IDENTITY'],
 ['wrong canonical blob',p=>p.benchmark_blob='0'.repeat(40),'STALE_OR_FORGED_IDENTITY'],
 ['wrong candidate blob',p=>p.candidate_blob='0'.repeat(40),'STALE_OR_FORGED_IDENTITY'],
 ['hidden gap',p=>p.report.base_gaps.pop(),'UNDECLARED_OR_FORGED_GAPS'],
 ['invented gap',p=>p.report.candidate_gaps.push({id:'FORGED',fields:[]}),'UNDECLARED_OR_FORGED_GAPS'],
 ['missing disposition',p=>p.dispositions.pop(),'DISPOSITION_COVERAGE'],
 ['false resolution',p=>p.dispositions[0].action='UPDATE_SESSION','DISPOSITION_FALSE_RESOLUTION'],
 ['empty reason',p=>p.dispositions[0].reason='','DISPOSITION_REASON'],
 ['hidden source change',p=>p.source_decisions.pop(),'UNDECLARED_CANONICAL_CHANGE'],
 ['false relay',p=>p.relay='DELIVERED','PACKET_FALSE_AUTHORITY'],
 ['duplicate session id',p=>p.session.local.push(p.session.local[0]),'DUPLICATE_OR_INVALID_ID'],
 ['false session origin',p=>p.source_status='NO_SESSION_ROADMAP','SESSION_ORIGIN']
 ];
 for(const [id,mutate,expected] of attacks){writeFileSync(file,clean);const green=run();assert.equal(green.status,0,id+green.stderr);assert.match(green.stdout,/GREEN/);const v=JSON.parse(clean);mutate(v);writeFileSync(file,JSON.stringify(v));const red=run();assert.equal(red.status,1,id);assert.ok(red.stderr.includes(expected),id+red.stderr);writeFileSync(file,clean);assert.equal(run().status,0,id+' restoration');}
 console.log('ROADMAP_PACKET_PHYSICAL '+attacks.length+'/'+attacks.length);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('Roadmap governance physical implementation lesions: bypassed guard killed by independent expected negative',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-roadmap-code-'));try{
 const file=join(dir,'roadmap-alignment.mjs'),harness=join(dir,'harness.mjs'),source=read('scripts/roadmap-alignment.mjs');
 writeFileSync(join(dir,'base.json'),JSON.stringify(base));writeFileSync(join(dir,'candidate.json'),JSON.stringify(candidate));
 const attacks=[
 ['UNDECLARED_OR_FORGED_GAPS','must(equal(p.report,report),"UNDECLARED_OR_FORGED_GAPS");',p=>p.report.base_gaps.pop()],
 ['STALE_OR_FORGED_IDENTITY','must(p.base_head===identity.base_head&&p.benchmark_blob===identity.benchmark_blob&&p.candidate_blob===identity.candidate_blob,"STALE_OR_FORGED_IDENTITY");',p=>p.base_head='0'.repeat(40)],
 ['DISPOSITION_COVERAGE','must(Array.isArray(p.dispositions)&&equal(p.dispositions.map(x=>x.id).sort(),all),"DISPOSITION_COVERAGE");',p=>p.dispositions.pop()],
 ['UNDECLARED_CANONICAL_CHANGE','must(Array.isArray(p.source_decisions)&&equal(p.source_decisions.map(x=>x.path).sort(),[...report.source_changes].sort())&&p.source_decisions.every(x=>typeof x.reason==="string"&&x.reason.length>=20&&typeof x.evidence==="string"&&x.evidence.length>=8),"UNDECLARED_CANONICAL_CHANGE");',p=>p.source_decisions.pop()]
 ];
 const run=()=>spawnSync(process.execPath,[harness],{encoding:'utf8',timeout:10000});
 for(const [expected,anchor,mutate] of attacks){const f=fixture();mutate(f);writeFileSync(join(dir,'packet.json'),JSON.stringify(f));
 writeFileSync(harness,'import {readFileSync} from "node:fs";import {verifyPacket} from "./roadmap-alignment.mjs";const j=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));try{verifyPacket(j("base.json"),j("candidate.json"),j("packet.json"),'+JSON.stringify(identity)+');console.error("NEGATIVE_ACCEPTED");process.exitCode=1;}catch(e){if(e.message!=='+JSON.stringify(expected)+'){console.error(e.message);process.exitCode=2;}else console.log("EXPECTED_REJECTION");}');
 writeFileSync(file,source);assert.equal(run().status,0,expected);assert.equal(source.split(anchor).length,2);
 writeFileSync(file,source.replace(anchor,''));const r=run();assert.equal(r.status,1,r.stderr);assert.match(r.stderr,/NEGATIVE_ACCEPTED/);writeFileSync(file,source);assert.equal(run().status,0);}
 console.log('ROADMAP_IMPLEMENTATION_PHYSICAL '+attacks.length+'/'+attacks.length);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('Convergence trace: exact changed objects, predecessor, next and falsifiers',()=>{
 const baseObjects={'src/a.mjs':'100644 blob a','gone':'100644 blob b','contracts/roadmap-reconciliation.json':'old'};
 const headObjects={'src/a.mjs':'100755 blob a','new':'100644 blob c','contracts/roadmap-reconciliation.json':'new','contracts/architecture-census-receipt.json':'generated'};
 const changes=changedObjects(baseObjects,headObjects);
 assert.deepEqual(changes,[{path:'gone',before:'100644 blob b',after:null},{path:'new',before:null,after:'100644 blob c'},{path:'src/a.mjs',before:'100644 blob a',after:'100755 blob a'}]);
 const identity={base_head:'a'.repeat(40),previous_packet:'b'.repeat(40),before_next:'DIALOGUE_ABSTRACTION',changes};
 const t={schema:'ikant-roadmap-convergence-trace/1',...identity,after_next:operationalNext(candidate),decision:'REPLAN',intent:'Keep the actual evidence-bound development route.',before_assessment:'Previous roadmap is stale relative to merged evidence.',after_assessment:'Next candidate addresses actual cognitive insufficiency.',next_action:'Run an actual comparison of a derived strategy.',rollback:'Revert only the governance candidate and retain history.',falsifiers:[{hypothesis:'A reused packet is acceptable.',counterexample:'Change a tracked object without changing trace.',oracle:'TRACE_CHANGED_OBJECTS',status:'NOT_RUN'}],external:'BLOCKED_EXTERNAL',attestation:'HOST_REPORTED_NOT_INDEPENDENTLY_ATTESTED'};
 assert.equal(verifyConvergenceTrace(t,identity,candidate),true);
 for(const [mutate,error] of [[x=>delete x.schema,'TRACE_REQUIRED'],[x=>x.previous_packet='0'.repeat(40),'TRACE_STALE_PREDECESSOR'],[x=>x.base_head='0'.repeat(40),'TRACE_STALE_PREDECESSOR'],[x=>x.changes.pop(),'TRACE_CHANGED_OBJECTS'],[x=>x.after_next='FORGED','TRACE_NEXT'],[x=>x.decision='KEEP','TRACE_DECISION_MISMATCH'],[x=>x.falsifiers=[],'TRACE_FALSIFIERS'],[x=>x.external='AUTHORIZED','TRACE_AUTHORITY']]){
  const m=structuredClone(t);mutate(m);assert.throws(()=>verifyConvergenceTrace(m,identity,candidate),new RegExp(error));
 }
 const keep={...t,before_next:t.after_next,decision:'KEEP'};assert.equal(verifyConvergenceTrace(keep,{...identity,before_next:t.after_next},candidate),true);
});
test('Convergence physical checker lesions reject stale trace and changed object bypass',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-convergence-'));try{
 const source=read('scripts/roadmap-alignment.mjs'),file=join(dir,'check.mjs'),harness=join(dir,'harness.mjs');
 const identity={base_head:'a'.repeat(40),previous_packet:'b'.repeat(40),before_next:'DIALOGUE_ABSTRACTION',changes:[]};
 const t={schema:'ikant-roadmap-convergence-trace/1',...identity,after_next:operationalNext(candidate),decision:'REPLAN',intent:'Keep the actual evidence-bound development route.',before_assessment:'Previous roadmap is stale relative to merged evidence.',after_assessment:'Next candidate addresses actual cognitive insufficiency.',next_action:'Run an actual comparison of a derived strategy.',rollback:'Revert only the governance candidate and retain history.',falsifiers:[{hypothesis:'A reused packet is acceptable.',counterexample:'Change a tracked object without changing trace.',oracle:'TRACE_CHANGED_OBJECTS',status:'NOT_RUN'}],external:'BLOCKED_EXTERNAL',attestation:'HOST_REPORTED_NOT_INDEPENDENTLY_ATTESTED'};
 const attacks=[['must(equal(t.changes,identity.changes),"TRACE_CHANGED_OBJECTS");',x=>x.changes.push({path:'x'}),'TRACE_CHANGED_OBJECTS'],['must(t.base_head===identity.base_head&&t.previous_packet===identity.previous_packet,"TRACE_STALE_PREDECESSOR");',x=>x.previous_packet='0'.repeat(40),'TRACE_STALE_PREDECESSOR']];
 const run=()=>spawnSync(process.execPath,[harness],{encoding:'utf8',timeout:10000});
 for(const [anchor,mutate,error] of attacks){const x=structuredClone(t);mutate(x);writeFileSync(harness,'import {verifyConvergenceTrace} from "./check.mjs";try{verifyConvergenceTrace('+JSON.stringify(x)+','+JSON.stringify(identity)+','+JSON.stringify(candidate)+');process.exitCode=1}catch(e){if(e.message!=='+JSON.stringify(error)+')process.exitCode=2;}');writeFileSync(file,source);assert.equal(run().status,0);assert.equal(source.split(anchor).length,2);writeFileSync(file,source.replace(anchor,''));assert.equal(run().status,1);writeFileSync(file,source);assert.equal(run().status,0);}
 }finally{rmSync(dir,{recursive:true,force:true});}
});

// Fixture: acceptance dependencies, independent of the live selection result.
function detailFixture(){
 const nodes=[['5.E.7.a'],['5.E.7.b','5.E.7.a'],['5.E.7.c','5.E.7.b'],['5.E.7.d','5.E.7.b','5.E.7.c'],['5.E.7.e','5.E.7.a','5.E.7.b','5.E.7.c','5.E.7.d'],['6.A','5.E.7.e'],['6.B','6.A'],['6.C','6.B'],['6.D','6.C'],['7.A','6.C','6.D'],['7.B','7.A']].map(([id,...needs],i)=>({id,needs,status:i===0?'PARTIAL':id.startsWith('7.')?'BLOCKED_EXTERNAL':'OPEN'}));
 const passed=ids=>ids.map(id=>({id,status:'PASS_SCOPED'}));
 return {roadmap_alignment:{convergence:{local_phase:'ADAPTIVE_ADMISSION',integration_qualification:{leaves:passed(['A01','A02','A03','A04','A05','A06','A07','A08','A09','A10']),semantic_audit:{leaves:passed(['R09']),replan:{nodes}}},interdomain_qualification:{leaves:passed(['I07'])},economy_qualification:{leaves:passed(['C08'])},settlement_qualification:{leaves:passed(['S08'])}}}};
}
function detailChecks(select){
 const c=detailFixture(),nodes=c.roadmap_alignment.convergence.integration_qualification.semantic_audit.replan.nodes;
 assert.equal(select(c),'5.E.7.a');
 for(let i=0;i<9;i++){assert.equal(select(c),nodes[i].id);nodes[i].status='PASS_SCOPED';}
 assert.equal(select(c),null,'External is not a local next step');
 const statusOnly=detailFixture(),v=statusOnly.roadmap_alignment.convergence;for(const n of v.integration_qualification.semantic_audit.replan.nodes.slice(0,5))n.status='PASS_SCOPED';v.integration_qualification.leaves.find(l=>l.id==='A01').status='OPEN';assert.throws(()=>select(statusOnly),/DETAIL_OPEN_LEAF:5.E.7.a:A01/);
 for(const [edit,error] of [
  [n=>n[0].needs=['5.E.7.b'],/DETAIL_CYCLE/],
  [n=>n[1].needs=[],/DETAIL_AND/],
  [n=>n[1].status='PASS_SCOPED',/DETAIL_PREMATURE_PASS/],
  [n=>n[0].needs=['missing'],/DETAIL_NODE/],
  [n=>n.push(n[0]),/DUPLICATE_OR_INVALID_ID/],
  [n=>n[9].status='OPEN',/DETAIL_EXTERNAL/],
  [n=>n[0].status='UNKNOWN',/DETAIL_NODE/],
  [n=>n.pop(),/DETAIL_AND/]
 ]){const x=detailFixture();edit(x.roadmap_alignment.convergence.integration_qualification.semantic_audit.replan.nodes);assert.throws(()=>select(x),error);}
 const malformed=detailFixture();delete malformed.roadmap_alignment.convergence.integration_qualification.semantic_audit.replan.nodes;assert.throws(()=>select(malformed),/DETAIL_ROUTE_MISSING/);
 const reordered=detailFixture();reordered.roadmap_alignment.convergence.integration_qualification.semantic_audit.replan.nodes.reverse();assert.equal(select(reordered),'5.E.7.a');
 const neutral=detailFixture();neutral.roadmap_alignment.convergence.local_phase='HISTORICAL_ONLY';assert.equal(select(neutral),'5.E.7.a');
 assert.equal(select({roadmap_alignment:{convergence:{local_phase:'HISTORICAL_ONLY'}}}),'HISTORICAL_ONLY');
}
test('Detailed roadmap chooses only dependency-ready local work and never external acceptance',()=>detailChecks(liveNext));
test('Detailed roadmap physical selector lesions are killed by behavior, not hashes',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-detail-'));try{
 const file=join(dir,'selector.mjs'),source=read('scripts/roadmap-alignment.mjs');
 const lesions=[
 ['if(detailedRoute(c))return detailedNext(c);',''],
 ["for(const [id,...deps] of gates)must(by.has(id)&&deps.every(d=>by.has(d)&&by.get(id).needs?.includes(d)),'DETAIL_AND:'+id);",''],
 ["must(!visiting.has(id),'DETAIL_CYCLE:'+id);",'if(visiting.has(id))return;'],
 ["must(!/^7\\./.test(n.id)||n.status==='BLOCKED_EXTERNAL','DETAIL_EXTERNAL:'+n.id);",''],
 ["for(const n of nodes)must(n.status!=='PASS_SCOPED'||ready(n),'DETAIL_PREMATURE_PASS:'+n.id);",''],
 ["&&ready(n))?.id??null;",')?.id??null;'],
 ["for(const leaf of ids)must(['PASS_SCOPED','LOCAL_TREE_PASS_SCOPED'].includes(leaves.get(leaf)?.status),'DETAIL_OPEN_LEAF:'+id+':'+leaf);",'']
 ];
 for(const [i,[anchor,replacement]] of lesions.entries()){
  assert.equal(source.split(anchor).length,2,anchor);
  writeFileSync(file,source.replace(anchor,replacement));
  const mutated=await import(new URL('file://'+file+'?mutant='+i).href);
  assert.throws(()=>detailChecks(mutated.liveNext),assert.AssertionError,'survived '+i);
 }
 writeFileSync(file,source+'\n// neutral\n');detailChecks((await import(new URL('file://'+file+'?neutral=1').href)).liveNext);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('Current detailed route and rendered view distinguish live next from historical group',()=>{
 const next=liveNext(candidate),a=candidate.roadmap_alignment.convergence;
 assert.equal(next,'5.E.7.a');
 assert.equal(a.global_first_open,'K1.REVIEW');
 const d=read('docs/ROADMAP.md');assert.ok(d.includes('prossima slice derivata \x60'+next+'\x60'));assert.ok(d.includes('gruppo storico \x60'+a.local_phase+'\x60'));assert.ok(d.includes('Crosswalk storico e riconciliazione bidirezionale'));
 assert.equal(benchmark(candidate).reticulum.find(x=>x.id==='CONVERGENCE_DETAIL').next,next);
});

test('Current detailed route cannot close wave by status-only promotion',()=>{
 const x=structuredClone(candidate),v=x.roadmap_alignment.convergence,q=v.integration_qualification;
 for(const n of q.semantic_audit.replan.nodes.slice(0,5))n.status='PASS_SCOPED';
 assert.throws(()=>liveNext(x),/DETAIL_OPEN_LEAF:5.E.7.a:A01/);
 assert.ok(validateAlignment(x).includes('DETAIL_OPEN_LEAF:5.E.7.a:A01'));
 // A fully declared scoped fixture is a structural control, not runtime proof.
 const y=detailFixture(),u=y.roadmap_alignment.convergence;
 for(const n of u.integration_qualification.semantic_audit.replan.nodes.slice(0,5))n.status='PASS_SCOPED';
 assert.equal(liveNext(y),'6.A');
 const groups=[u.integration_qualification.leaves,u.integration_qualification.semantic_audit.leaves,u.interdomain_qualification.leaves,u.economy_qualification.leaves,u.settlement_qualification.leaves];
 for(const rows of groups)for(const leaf of rows){leaf.status='OPEN';assert.throws(()=>liveNext(y),/DETAIL_OPEN_LEAF/);leaf.status='PASS_SCOPED';}
 assert.equal(liveNext(y),'6.A');
});

test('Bounded contraction entry is read-only, preserves every historical gate and rejects promotion',()=>{
 assert.equal(liveNext(candidate),'5.E.7.a');assert.equal(historicalOperationalNext(candidate),'6.A');assert.equal(operationalNext(candidate),'ENGINEERING');
 for(const edit of [o=>o.allow_deletion=true,o=>o.external='AUTHORIZED',o=>o.authority=1,o=>o.work_next='6.B',o=>o.residual.pop(),o=>o.status='PASS_SCOPED']){const c=structuredClone(candidate);edit(c.roadmap_alignment.convergence.operational_exit);assert.throws(()=>historicalOperationalNext(c),/OPERATIONAL_ENTRY/);assert.ok(validateAlignment(c).some(e=>e.startsWith('OPERATIONAL_ENTRY')));}
 const c=structuredClone(candidate);delete c.roadmap_alignment.convergence.operational_exit;assert.equal(historicalOperationalNext(c),'5.E.7.a');assert.equal(operationalNext(c),'ENGINEERING');
});

test('F04 active route is singular, scope-bound and cannot self-promote',()=>{
 assert.equal(operationalNext(candidate),'ENGINEERING');
 assert.equal(liveNext(candidate),'5.E.7.a');
 assert.equal(benchmark(candidate).local.length,3);
 assert.deepEqual(benchmark(candidate).local.map(p=>p.id),['ENGINEERING','VERIFY','OPERATE']);
 for(const [edit,error] of [
  [r=>r.phases.pop(),/ACTIVE_PHASE_COUNT/],
  [r=>r.phases[5].id='F04',/ACTIVE_PHASE_BINDING/],
  [r=>r.phases[6].needs=[],/ACTIVE_PHASE_BINDING/],
  [r=>r.phases[5].covers.pop(),/ACTIVE_PHASE_BINDING/],
  [r=>r.phases[4].closure.merge='0'.repeat(40),/ACTIVE_UNVERIFIED_CLOSURE/],
  [r=>r.phases[7].status='PROPOSED',/ACTIVE_UNVERIFIED_CLOSURE/],
  [r=>r.external='PASS',/ACTIVE_ROUTE_SCOPE/],
  [r=>r.subphases.pop(),/ACTIVE_SUBPHASE_CROSSWALK/]
 ]){
  const c=structuredClone(candidate);edit(c.roadmap_alignment.convergence.active_route);
  assert.throws(()=>operationalNext(c),error);
  assert.ok(validateAlignment(c).some(e=>error.test(e)));
 }
 const d=read('docs/ROADMAP.md');assert.match(d,/Fase operativa corrente:.*ENGINEERING/);assert.match(d,/Gate globale indipendente:.*K1.REVIEW/);
 assert.ok(d.indexOf('Fase operativa corrente')<d.indexOf('Rotta storica di qualificazione'));
});

test('F04 completion requires an independently supplied verifier; a scoped fixture reaches F05 without closing historic debt',()=>{
 const c=structuredClone(candidate),p=c.roadmap_alignment.convergence.active_route.phases[4];
 p.status='MERGED_PASS_SCOPED';
 p.closure={schema:'ikant-phase-closure-witness/1',phase:'F04',authority:0,external:'BLOCKED_EXTERNAL',source:'1'.repeat(40),candidate:'2'.repeat(40),merge:'3'.repeat(40),tree:'4'.repeat(40),native_run:1};
 assert.throws(()=>operationalNext(c),/ACTIVE_UNVERIFIED_CLOSURE/);
 assert.throws(()=>operationalNext(c,()=>false),/ACTIVE_UNVERIFIED_CLOSURE/);
 const fixtureVerify=w=>w===p.closure; // structural positive only, never actual attestation
 assert.equal(operationalNext(c,fixtureVerify),'ENGINEERING');
 const f=c.roadmap_alignment.convergence.active_route.phases[5];f.status='MERGED_PASS_SCOPED';f.closure={...p.closure,phase:'F05'};
 assert.throws(()=>operationalNext(c,()=>true),/ACTIVE_INHERITED_OPEN/);
 const missing=structuredClone(candidate);delete missing.roadmap_alignment.convergence.active_route;
 assert.throws(()=>operationalNext(missing),/ACTIVE_ROUTE_MISSING/);
 assert.ok(validateAlignment(missing).includes('ACTIVE_ROUTE_MISSING'));
});

test('F04 static direct consumers are classified and unexpected executable consumers remain unknown',()=>{
 const paths=['src/core.mjs','scripts/roadmap-alignment.mjs','src/unknown.mjs','docs/ROADMAP.md','test/new.test.mjs'];const texts=['docs/ROADMAP.md','operationalNext(c)','operationalNext(c)','active_route','operationalNext(c)'];
 const result=referenceInventory(candidate,paths,p=>Buffer.from(texts[paths.indexOf(p)]));assert.deepEqual(result.unknown_active_consumers,['src/unknown.mjs']);assert.equal(result.operational_consumers.length,5);assert.equal(result.operational_consumers.find(x=>x.path==='src/core.mjs').role,'DOCUMENT_READ_ONLY_CONSUMER');
});

test('Observed F04 witness is exact, local only, and rejects altered identities',()=>{
 const c=structuredClone(candidate),p=c.roadmap_alignment.convergence.active_route.phases[4];
 assert.equal(operationalNext(c),'ENGINEERING');assert.equal(liveNext(c),'5.E.7.a');
 for(const field of ['source','candidate','merge','tree','native_run','external','authority']){const f=structuredClone(c);f.roadmap_alignment.convergence.active_route.phases[4].closure[field]=null;assert.throws(()=>operationalNext(f),/ACTIVE_UNVERIFIED_CLOSURE/);}
 const f=structuredClone(c);delete f.roadmap_alignment.convergence.active_route.phases[4].closure;assert.throws(()=>operationalNext(f),/ACTIVE_UNVERIFIED_CLOSURE/);
});

 test('Engineering route replaces F selection without closing any inherited obligations',()=>{
  assert.equal(operationalNext(candidate),'ENGINEERING');
  assert.equal(liveNext(candidate),'5.E.7.a');
  const r=candidate.roadmap_alignment.convergence.active_route;
  assert.deepEqual(r.phases.map(p=>p.id),Array.from({length:9},(_,i)=>'F0'+i));
  assert.equal(r.phases[5].status,'OPEN');assert.equal(r.phases[6].status,'OPEN');
  assert.equal(candidate.refactor_hypothesis.current_first_open,'K1.REVIEW');
  for(const [edit,error] of [[r=>delete r.engineering,/ENGINEERING_ROUTE/],[r=>r.engineering.reverse(),/ENGINEERING_ROUTE/],[r=>r.engineering[0].covers.pop(),/ENGINEERING_CROSSWALK/],[r=>r.engineering[0].status='PASS_SCOPED',/ENGINEERING_UNATTESTED_PROMOTION/],[r=>r.engineering[2].status='OPEN',/ENGINEERING_UNATTESTED_PROMOTION/],[r=>r.schema='ikant-operational-phase-route/1',/COMPETING_ENGINEERING_ROUTE/]]){
   const c=structuredClone(candidate);edit(c.roadmap_alignment.convergence.active_route);assert.throws(()=>operationalNext(c),error);
  }
 });
