import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {benchmark,calculateGaps,validateAlignment,buildReport,verifyPacket,referenceInventory,liveNext} from '../scripts/roadmap-alignment.mjs';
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
