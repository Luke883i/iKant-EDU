// Read-only development governance; no runtime, network or external authority.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {TextDecoder} from 'node:util';
import {createHash} from 'node:crypto';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const CANONICAL='contracts/canonical-roadmap.json', PACKET='contracts/roadmap-reconciliation.json';
const REQUIRED_POLICY={"directions":["REPOSITORY_TO_SESSION","SESSION_TO_REPOSITORY"],"triggers":["BEFORE_ROADMAP_DECLARATION","BEFORE_SLICE","AFTER_SLICE","HEAD_OR_BASE_CHANGE","BEFORE_PR"],"gap_policy":"EXACT_STRUCTURED_DIFF_AND_EXPLICIT_DISPOSITIONS","canonical":"CONTESTABLE_BY_EVIDENCE_AND_AUTHORIZED_PR","no_fixed_pr_count":true,"independent_external_and":true,"external_acceptance":"BLOCKED_EXTERNAL","release":"NOT_AUTHORIZED","no_implicit_chat_sync":true,"scope":"DEVELOPMENT_GOVERNANCE_ONLY"};
function stable(v){if(Array.isArray(v))return v.map(stable);if(v&&typeof v==="object")return Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])]));return v;}
function equal(a,b){return JSON.stringify(stable(a))===JSON.stringify(stable(b));}
function must(ok,code){if(!ok)throw Error(code);}
function records(rows,label){must(Array.isArray(rows),"MISSING_GROUP:"+label);const out=new Map();for(const x of rows){must(x&&typeof x==="object"&&!Array.isArray(x)&&typeof x.id==="string"&&/^[A-Za-z0-9._:-]+$/.test(x.id)&&!out.has(x.id),"DUPLICATE_OR_INVALID_ID:"+label);out.set(x.id,x);}return out;}
function detailedRoute(c){return c.roadmap_alignment?.convergence?.integration_qualification?.semantic_audit;}
function detailedNext(c){
 const nodes=detailedRoute(c)?.replan?.nodes;
 must(Array.isArray(nodes)&&nodes.length>0,'DETAIL_ROUTE_MISSING');
 const by=records(nodes,'CONVERGENCE_DETAIL');
 const statuses=new Set(['OPEN','PARTIAL','PROPOSED','PASS_SCOPED','BLOCKED_EXTERNAL']);
 // These are non-compensable acceptance dependencies, not a second plan.
 const gates=[['5.E.7.b','5.E.7.a'],['5.E.7.c','5.E.7.b'],['5.E.7.d','5.E.7.b','5.E.7.c'],['5.E.7.e','5.E.7.a','5.E.7.b','5.E.7.c','5.E.7.d'],['6.A','5.E.7.e'],['6.B','6.A'],['6.C','6.B'],['6.D','6.C'],['7.A','6.C','6.D'],['7.B','7.A']];
 for(const [id,...deps] of gates)must(by.has(id)&&deps.every(d=>by.has(d)&&by.get(id).needs?.includes(d)),'DETAIL_AND:'+id);
 for(const n of nodes){
  must(statuses.has(n.status)&&Array.isArray(n.needs)&&new Set(n.needs).size===n.needs.length&&n.needs.every(d=>by.has(d)),'DETAIL_NODE:'+n.id);
  must(!/^7\./.test(n.id)||n.status==='BLOCKED_EXTERNAL','DETAIL_EXTERNAL:'+n.id);
 }
 const visiting=new Set(),done=new Set();
 function visit(id){must(!visiting.has(id),'DETAIL_CYCLE:'+id);if(done.has(id))return;visiting.add(id);for(const d of by.get(id).needs)visit(d);visiting.delete(id);done.add(id);}
 for(const n of nodes)visit(n.id);
 const ready=n=>n.needs.every(d=>by.get(d).status==='PASS_SCOPED');
 for(const n of nodes)must(n.status!=='PASS_SCOPED'||ready(n),'DETAIL_PREMATURE_PASS:'+n.id);
 // A closed route node must also reconcile its existing AND leaves. This
 // checks declared local scope, not the authenticity of runtime evidence.
 const v=c.roadmap_alignment.convergence,q=v.integration_qualification;
 const cut=[
  ['5.E.7.a',[[q.leaves,['A01']],[q.semantic_audit.leaves,['R09']]]],
  ['5.E.7.b',[[q.leaves,['A03','A07']],[v.interdomain_qualification?.leaves,['I07']]]],
  ['5.E.7.c',[[q.leaves,['A08']],[v.economy_qualification?.leaves,['C08']]]],
  ['5.E.7.d',[[q.leaves,['A09']],[v.settlement_qualification?.leaves,['S08']]]],
  ['5.E.7.e',[[q.leaves,['A02','A04','A05','A06','A10']]]]
 ];
 for(const [id,groups] of cut)if(by.get(id).status==='PASS_SCOPED'){
  for(const [rows,ids] of groups){
   const leaves=records(rows,'DETAIL_LEAVES:'+id);
   for(const leaf of ids)must(['PASS_SCOPED','LOCAL_TREE_PASS_SCOPED'].includes(leaves.get(leaf)?.status),'DETAIL_OPEN_LEAF:'+id+':'+leaf);
  }
 }
 return nodes.find(n=>['OPEN','PARTIAL','PROPOSED'].includes(n.status)&&ready(n))?.id??null;
}
export function liveNext(c){if(detailedRoute(c))return detailedNext(c);if(c.roadmap_alignment?.convergence)return c.roadmap_alignment.convergence.local_phase;const rows=c.roadmap_alignment?.local_order;if(!Array.isArray(rows))return c.functional_delivery?.local_order?.[0]?.id??null;return rows.find(x=>x.status==="PROPOSED"&&x.needs.length===0)?.id??null;}
export function historicalOperationalNext(c){
 const strict=liveNext(c),o=c.roadmap_alignment?.convergence?.operational_exit;
 if(!o)return strict;
 must(o.schema==='ikant-bounded-contraction-entry/1'&&o.status==='CANDIDATE_NATIVE_CI_REQUIRED'&&o.scope==='LOCAL_BOUNDED_BASELINE_NOT_GLOBAL_ACCEPTANCE'&&o.authority===0&&o.external==='BLOCKED_EXTERNAL'&&o.allow_deletion===false&&o.work_next==='6.A'&&o.historical_next===(c.roadmap_alignment?.convergence?.active_route?'5.E.7.a':strict)&&/^[a-f0-9]{40}$/.test(o.base),'OPERATIONAL_ENTRY_SCOPE');
 must(equal(o.residual,['A01','R09','A03','A07','I07','A08','C08','A09','S08','A05','A10'])&&Array.isArray(o.criteria)&&o.criteria.length===5&&o.criteria.every(s=>typeof s==='string'&&s.length>30),'OPERATIONAL_ENTRY_RESIDUAL');
 return o.work_next;
}
// F04 migration: historical acceptance dependencies are never erased by navigation.
// This version does not accept a self-declared F04 completion; a subsequent
// reviewed source transition must bind actual native and merge evidence.
const F04_MERGE_WITNESS=Object.freeze({"schema":"ikant-phase-closure-witness/1","phase":"F04","authority":0,"external":"BLOCKED_EXTERNAL","source":"c6c56fdc6ba239c96f1c33f10703f6506ef529ad","candidate":"239bd8555b7b71178f2bfde48625d871b67736a8","merge":"a4220342d9d841fa7c08e45fa7521c7a49772e0d","tree":"32a3419c546cc53ee92cfd6aeaf81b89aea772f9","native_run":48323416197});
function reviewedClosure(w,p){return p.id==='F04'&&equal(w,F04_MERGE_WITNESS);}
const EC_GATES=['E1','E2','E3','E4','E5','E6'];
const EC_SHA=/^[a-f0-9]{40}$/;
const EC_DIGEST=/^[a-f0-9]{64}$/;
const enterpriseOf=c=>c?.roadmap_alignment?.convergence?.active_route?.enterprise;
const scopeDigest=p=>createHash('sha256').update(JSON.stringify(stable(p))).digest('hex');
const isText=x=>typeof x==='string'&&x.trim().length>=12;
// A resolver is a trust boundary, never deserialized from the candidate. The
// default has no approved Enterprise witness. A reviewed later successor must
// bind a trusted source/readback just as the historical F04 closure does.
function reviewedEnterprise(){return null;}
function enterpriseNext(e,rows,verify){
 must(e&&e.destination==='TECHNICAL_ENTERPRISE_CANDIDATE_NOT_RELEASE'&&e.host_contract==='contracts/session-chat-a-owner-dod.json'&&e.external==='BLOCKED_EXTERNAL'&&e.release==='NOT_AUTHORIZED','EC_SCOPE');
 const p=e.profile;
 must(p&&/^EC-LOCAL-[1-9][0-9]*$/.test(p.id)&&p.state==='PROPOSED_FOR_OWNER_REVIEW'&&Array.isArray(p.supported)&&p.supported.length>0&&p.supported.every(isText)&&Array.isArray(p.excluded)&&p.excluded.length>0&&p.excluded.every(isText)&&isText(p.scope_rule),'EC_PROFILE');
 must(equal(p.obligations?.map(x=>x.id),EC_GATES)&&p.obligations.every(x=>isText(x.criterion)),'EC_GATE_SET');
 must(/^(?:E[1-6](?::[A-Z0-9-]+)?|VERIFY|OPERATE)$/.test(e.next_obligation)&&isText(e.next_work),'EC_NEXT_WORK');
 const refs=e.witnesses;
 must(Array.isArray(refs)&&new Set(refs.map(w=>w?.gate)).size===refs.length&&refs.every(w=>EC_GATES.includes(w?.gate)),'EC_WITNESS_SET');
 const digest=scopeDigest(p);
 function bound(w,gate){
  must(w&&w.gate===gate&&w.scope_digest===digest&&EC_SHA.test(w.head??'')&&EC_SHA.test(w.tree??'')&&EC_DIGEST.test(w.receipt_digest??'')&&isText(w.positive)&&isText(w.negative)&&isText(w.rollback),'EC_WITNESS_BINDING');
  const observed=typeof verify==='function'?verify(w.receipt_digest,{profile:p,scope_digest:digest,gate}):null;
  must(observed&&observed.gate===gate&&observed.scope_digest===digest&&observed.head===w.head&&observed.tree===w.tree&&observed.receipt_digest===w.receipt_digest&&observed.result==='PASS_SCOPED'&&observed.scopeAccepted===true&&observed.successorQualified===true&&observed.positivePassed===true&&observed.negativePassed===true&&observed.rollbackPassed===true,'EC_UNVERIFIED_WITNESS');
 }
 for(const w of refs)bound(w,w.gate);
 must(!refs.length||refs.every(w=>w.head===refs[0].head&&w.tree===refs[0].tree),'EC_MIXED_EPOCH');
 const complete=refs.length===EC_GATES.length;
 must(rows[0].status===(complete?'CLOSED_SCOPED':'OPEN')&&rows[0].closure===undefined,'ENGINEERING_UNATTESTED_PROMOTION');
 must(!e.verification||complete,'EC_PREMATURE_VERIFY');
 if(e.verification){bound(e.verification,'VERIFY');must(refs.every(w=>w.head===e.verification.head&&w.tree===e.verification.tree),'EC_VERIFY_EPOCH');}
 must(rows[1].status===(e.verification?'CLOSED_SCOPED':'OPEN')&&rows[1].closure===undefined&&rows[2].status==='BLOCKED_EXTERNAL'&&rows[2].closure===undefined,'ENGINEERING_UNATTESTED_PROMOTION');
 must(!complete?EC_GATES.includes(e.next_obligation.split(':')[0])&&!refs.some(w=>w.gate===e.next_obligation.split(':')[0]):e.next_obligation===(e.verification?'OPERATE':'VERIFY'),'EC_NEXT_OBLIGATION');
 return !complete?'ENGINEERING':e.verification?'OPERATE':'VERIFY';
}
export function operationalNext(c,verifyClosure=reviewedClosure,verifyEnterprise=reviewedEnterprise){
 const historical=historicalOperationalNext(c),r=c.roadmap_alignment?.convergence?.active_route;
 if(!r){must(c.roadmap_alignment?.schema!=='ikant-roadmap-alignment/2','ACTIVE_ROUTE_MISSING');return historical;}
 must(['ikant-operational-phase-route/1','ikant-operational-phase-route/2','ikant-operational-phase-route/3'].includes(r.schema)&&r.scope==='DEVELOPMENT_GOVERNANCE_ONLY'&&r.authority===0&&r.external==='BLOCKED_EXTERNAL'&&r.release==='NOT_AUTHORIZED'&&/^[a-f0-9]{40}$/.test(r.base)&&r.qualification==='F04_CANDIDATE_NATIVE_CI_AND_SUCCESSOR_REVIEW_REQUIRED'&&r.base==='c6c56fdc6ba239c96f1c33f10703f6506ef529ad','ACTIVE_ROUTE_SCOPE');
 const expected=[["000-010"],["PR125"],["PR126"],["PR127"],["D1-D7"],["5.E.7.a","5.E.7.b","5.E.7.c","5.E.7.d","5.E.7.e","I07","C08","S08"],["6.A","6.B","6.C","6.D"],["7.A","A11","I08","C09","S09"],["7.B","K0-K5"]],statuses=['LOCAL_PROGRAM_COMPLETE','MERGED_PASS_SCOPED','MERGED_PASS_SCOPED','MERGED_PASS_SCOPED','PROPOSED','OPEN','OPEN','BLOCKED_EXTERNAL','BLOCKED_EXTERNAL'];
 must(Array.isArray(r.phases)&&r.phases.length===expected.length,'ACTIVE_PHASE_COUNT');
 const completed=new Set(),nodes=detailedRoute(c)?.replan?.nodes??[];
 for(const [i,p] of r.phases.entries()){
  must(p.id==='F0'+i&&equal(p.needs,i?['F0'+(i-1)]:[])&&equal(p.covers,expected[i])&&typeof p.title==='string'&&p.title.length>3&&typeof p.exit==='string'&&p.exit.length>20,'ACTIVE_PHASE_BINDING');
  if(p.status!==statuses[i]){
   const w=p.closure,sha=/^[a-f0-9]{40}$/;
   must(i>=4&&i<=6&&p.status==='MERGED_PASS_SCOPED'&&w?.schema==='ikant-phase-closure-witness/1'&&w.phase===p.id&&w.authority===0&&w.external==='BLOCKED_EXTERNAL'&&sha.test(w.source??'')&&sha.test(w.candidate??'')&&sha.test(w.merge??'')&&sha.test(w.tree??'')&&Number.isSafeInteger(w.native_run)&&w.native_run>0&&typeof verifyClosure==='function'&&verifyClosure(w,p)===true,'ACTIVE_UNVERIFIED_CLOSURE');
   const required=i===5?['5.E.7.a','5.E.7.b','5.E.7.c','5.E.7.d','5.E.7.e']:i===6?['6.A','6.B','6.C','6.D']:[];
   must(required.every(id=>nodes.find(n=>n.id===id)?.status==='PASS_SCOPED'),'ACTIVE_INHERITED_OPEN');
  }else must(p.closure===undefined,'ACTIVE_UNVERIFIED_CLOSURE');
  if(['LOCAL_PROGRAM_COMPLETE','MERGED_PASS_SCOPED'].includes(p.status)){must(p.needs.every(d=>completed.has(d)),'ACTIVE_PREMATURE_CLOSURE');completed.add(p.id);}
 }
 must(equal(r.subphases,[{"id":"F05.01","ref":"5.E.7.a"},{"id":"F05.02","ref":"VERIFIABLE_METHOD_EFFECT"},{"id":"F05.03","ref":"5.E.7.b"},{"id":"F05.04","ref":"5.E.7.c"},{"id":"F05.05","ref":"5.E.7.d"},{"id":"F05.06","ref":"5.E.7.e"},{"id":"F06.01","ref":"6.A"},{"id":"F06.02","ref":"6.B"},{"id":"F06.03","ref":"6.C"},{"id":"F06.04","ref":"6.D"},{"id":"F07.01","ref":"7.A"},{"id":"F08.01","ref":"7.B"}]),'ACTIVE_SUBPHASE_CROSSWALK');
 must(c.refactor_hypothesis.current_first_open==='K1.REVIEW'&&c.stop.external_acceptance==='BLOCKED_EXTERNAL'&&c.stop.release==='NOT_AUTHORIZED','ACTIVE_GLOBAL_GATE');
 // In v2 the F rows are immutable historical acceptance evidence, not work selectors.
 if(['ikant-operational-phase-route/2','ikant-operational-phase-route/3'].includes(r.schema)){
  const rows=r.engineering,ids=['ENGINEERING','VERIFY','OPERATE'];
  must(Array.isArray(rows)&&equal(rows.map(x=>x.id),ids),'ENGINEERING_ROUTE');
  const covers=[['F00','F01','F02','F03','F04','F05','F06','K0'],['F07','K1','K2','K5'],['F08','K3','K4']];
  for(const [i,p] of rows.entries()){
   must(equal(p.needs,i?[ids[i-1]]:[])&&equal(p.covers,covers[i]),'ENGINEERING_CROSSWALK');
   if(r.schema==='ikant-operational-phase-route/2')must(p.status===(i===2?'BLOCKED_EXTERNAL':'OPEN')&&p.closure===undefined,'ENGINEERING_UNATTESTED_PROMOTION');
   must(typeof p.title==='string'&&p.title.length>12&&typeof p.exit==='string'&&p.exit.length>30,'ENGINEERING_ORACLE_MISSING');
  }
  if(r.schema==='ikant-operational-phase-route/3')return enterpriseNext(r.enterprise,rows,verifyEnterprise);
  must(r.enterprise===undefined,'EC_ROUTE_DOWNGRADE');
  return rows.find(p=>p.status==='OPEN'&&!p.needs.length)?.id??null;
 }
 must(r.engineering===undefined,'COMPETING_ENGINEERING_ROUTE');
 return r.phases.find(p=>['PROPOSED','OPEN'].includes(p.status)&&p.needs.every(d=>completed.has(d)))?.id??null;
}
function renderEnterprise(e){const p=e.profile;return '**Destinazione:** Enterprise Candidate tecnico, non rilascio. **Perimetro proposto:** `'+p.id+'` (da accettare esplicitamente). **Prossimo lavoro:** '+e.next_obligation+' — '+e.next_work+'\n\n**Supportato nel perimetro da qualificare:** '+p.supported.join('; ')+'.\n\n**Escluso/non qualificato:** '+p.excluded.join('; ')+'.\n\n| AND di uscita ENGINEERING | Evidenza necessaria |\n| --- | --- |\n'+p.obligations.map(x=>'| '+x.id+' | '+x.criterion+' |').join('\n')+'\n\nGli obblighi storici restano aperti; sufficienza circoscritta non equivale a superiorità scientifica. Ogni PR verifica impatti su bootstrap, handoff, prompt, OneShell, guida e diario; la costituzione Host è in `'+e.host_contract+'`.\n\n';}
export function renderActiveRoute(c){
 const r=c.roadmap_alignment?.convergence?.active_route;if(!r)return '';
 const next=operationalNext(c);
 if(['ikant-operational-phase-route/2','ikant-operational-phase-route/3'].includes(r.schema))return '## Roadmap convergente di sviluppo locale\n\n**Fase operativa corrente:** `'+next+'`. **Gate globale indipendente:** `'+c.refactor_hypothesis.current_first_open+'`. Nessuna promozione scientifica o autorizzazione al rilascio.\n\n'+(r.enterprise?renderEnterprise(r.enterprise):'')+'| Obiettivo | Stato | Uscita necessaria | Obblighi ereditati |\n| --- | --- | --- | --- |\n'+r.engineering.map(p=>'| '+p.id+' | '+p.status+' | '+p.exit+' | '+p.covers.join(', ')+' |').join('\n')+'\n\nF00–F08 e K0–K5 sono evidenze e condizioni storiche, non una seconda rotta operativa. Gli ID, gli stati e gli AND originali sono conservati nel contratto canonico. F05 e F06 restano aperte; nessun gate esterno e’ chiuso.\n\n';
 const following=r.phases[r.phases.findIndex(p=>p.id===next)+1]?.id??'NONE';
 return '## Roadmap convergente di sviluppo locale\n\n**Fase operativa corrente:** `'+operationalNext(c)+'`. **Gate globale indipendente:** `'+c.refactor_hypothesis.current_first_open+'`. '+next+' resta candidata fino alla qualificazione del successore; '+following+' non e ancora attiva. Nessun grant, cancellazione o promozione.\n\n| Fase | Capacita | Stato | Uscita / evidenza |\n| --- | --- | --- | --- |\n'+r.phases.map(p=>'| '+p.id+' | '+p.title+' | '+p.status+' | '+p.exit+' |').join('\n')+'\n\n**Crosswalk delle sottoslice:** '+r.subphases.map(p=>p.id+' = '+p.ref).join('; ')+'. Gli AND e gli ID storici restano vincolanti; non sono una seconda rotta attiva.\n\n';
}
export function benchmark(c){return {global:c.stages.map(x=>({id:x.id,title:x.title,needs:x.needs,status:x.status,owner:x.actor,scope:x.scope,positive:x.positive,negative:x.negative,oracle:x.oracle,rollback:x.rollback,covers:x.covers})),reticulum:[
{id:"GLOBAL_STOP",first:c.refactor_hypothesis.current_first_open,stop:c.stop,semantics:c.plan_semantics},
{id:"AUDIT4",source:c.audit4.source_snapshot,source_blob:c.audit4.source_snapshot_git_blob_sha,index:c.audit4.source_index,index_blob:c.audit4.source_index_git_blob_sha,dod:c.audit4.dod_total,findings:c.audit4.findings_total,edges:c.audit4.dependency_edges},
{id:"TYPED_AND",ids:c.refactor_hypothesis.global_leaf_ids,closure:c.refactor_hypothesis.continuation.closure},
{id:"LOCAL_DEFERRED",external:c.refactor_hypothesis.local_work_policy.external_gate_ids,audit:c.refactor_hypothesis.local_work_policy.deferred_audit_ids,authority:c.refactor_hypothesis.local_work_policy.reviewer_defer},
{id:"SOURCE_ORACLES",paths:c.source_oracles,archived:c.archived_roadmaps},
...(detailedRoute(c)?[{id:"CONVERGENCE_DETAIL",nodes:detailedRoute(c).replan.nodes,next:liveNext(c)}]:[]),
...(c.roadmap_alignment?.convergence?.operational_exit?[{id:'OPERATIONAL_ENTRY',next:historicalOperationalNext(c),scope:c.roadmap_alignment.convergence.operational_exit}]:[]),
...(['ikant-operational-phase-route/2','ikant-operational-phase-route/3'].includes(c.roadmap_alignment?.convergence?.active_route?.schema)?[{id:'HISTORICAL_F_PHASES',phases:c.roadmap_alignment.convergence.active_route.phases,subphases:c.roadmap_alignment.convergence.active_route.subphases}]:[]),
...(enterpriseOf(c)?[{id:'EC_SCOPED_EXIT',...enterpriseOf(c)}]:[])
],local:c.roadmap_alignment?.convergence?.active_route?.engineering??c.roadmap_alignment?.convergence?.active_route?.phases??c.roadmap_alignment?.local_order??c.functional_delivery.local_order.map(x=>({id:x.id,title:x.title,positive:x.exit,status:c.functional_delivery.status}))};}
export function calculateGaps(c,session){if(session===null)return [{id:"SESSION_UNAVAILABLE",fields:[]}];const expected=benchmark(c),out=[];must(session&&typeof session==="object"&&Object.keys(session).sort().join(",")==="global,local,reticulum","SESSION_PLAN_SHAPE");for(const group of ["global","reticulum","local"]){const tag=group.toUpperCase(),a=records(expected[group],tag),b=records(session[group],tag);for(const id of [...new Set([...a.keys(),...b.keys()])].sort()){if(!b.has(id))out.push({id:"REPO_ONLY:"+tag+":"+id,fields:[]});else if(!a.has(id))out.push({id:"SESSION_ONLY:"+tag+":"+id,fields:[]});else{const x=a.get(id),y=b.get(id),fields=[...new Set([...Object.keys(x),...Object.keys(y)])].sort().filter(k=>!equal(x[k],y[k]));if(fields.length)out.push({id:"DIFF:"+tag+":"+id,fields});}}const common=[...a.keys()].filter(k=>b.has(k));if(!equal(common,[...b.keys()].filter(k=>a.has(k))))out.push({id:"ORDER:"+tag,fields:["order"]});}return out;}
export function sourceChanges(a,b,path="$"){if(equal(a,b))return [];if(a&&b&&typeof a==="object"&&typeof b==="object"&&!Array.isArray(a)&&!Array.isArray(b)){return [...new Set([...Object.keys(a),...Object.keys(b)])].sort().flatMap(k=>sourceChanges(a[k],b[k],path+"."+k));}return [path];}
export function validateAlignment(c){const p=c?.roadmap_alignment,errors=[];const need=(ok,e)=>{if(!ok)errors.push(e);};need(["ikant-roadmap-alignment/1","ikant-roadmap-alignment/2"].includes(p?.schema)&&p?.authority==="CANONICAL_BENCHMARK_NOT_INFALLIBLE","ALIGNMENT_AUTHORITY");if(!p)return errors;
 need(equal(p.policy,REQUIRED_POLICY),"ALIGNMENT_POLICY");need(p.global_first_open===c.refactor_hypothesis?.current_first_open&&p.legacy_local_orders==="HISTORICAL_ORACLES_NOT_LIVE_NEXT","ALIGNMENT_FIRST_OPEN");
 need(/^[a-f0-9]{40}$/.test(p.anchor?.main_head??"")&&/^[a-f0-9]{40}$/.test(p.anchor?.main_tree??"")&&/^[a-f0-9]{40}$/.test(p.anchor?.native_candidate??"")&&Number.isSafeInteger(p.anchor?.native_run)&&Number.isSafeInteger(p.anchor?.merge_pr)&&p.anchor?.scope==="MERGED_SOURCE_AND_PRIOR_CANDIDATE_EVIDENCE_NOT_FINAL_EXTERNAL_ACCEPTANCE","ALIGNMENT_ANCHOR");
 need(typeof p.goal==="string"&&p.goal.length>60,"ALIGNMENT_GOAL");const seen=new Set(),covered=new Set(),oldIds=c.functional_delivery?.local_order?.map(x=>x.id)??[],stages=c.stages??[],validRefs=new Set([...oldIds,...stages.map(x=>x.id)]);
 if(!Array.isArray(p.local_order)||!p.local_order.length)return [...errors,"ALIGNMENT_LOCAL_MISSING"];
 for(const x of p.local_order){need(typeof x?.id==="string"&&/^[A-Z][A-Z0-9_]+$/.test(x.id)&&!seen.has(x.id),"ALIGNMENT_DUPLICATE_OR_INVALID_SLICE");need(Array.isArray(x.needs)&&new Set(x.needs).size===x.needs.length&&x.needs.every(d=>seen.has(d)),"ALIGNMENT_DEPENDENCY_CYCLE_OR_FORWARD");seen.add(x.id);need(["PROPOSED","BLOCKED_EXTERNAL"].includes(x.status),"ALIGNMENT_UNVERIFIED_PROMOTION");need(["SOURCE + TARGET_RUNTIME","EXTERNAL + TARGET_RUNTIME"].includes(x.scope)&&!(x.scope==="EXTERNAL + TARGET_RUNTIME"&&x.status!=="BLOCKED_EXTERNAL"),"ALIGNMENT_EXTERNAL_BYPASS");for(const k of ["title","owner","positive","negative","rollback"])need(typeof x[k]==="string"&&x[k].length>=12,"ALIGNMENT_MISSING_ORACLE:"+k);need(Array.isArray(x.covers)&&x.covers.length&&x.covers.every(y=>validRefs.has(y)),"ALIGNMENT_ORPHAN_CROSSWALK");for(const y of x.covers??[])covered.add(y);}
 const v=p.convergence;
 if(v){need(v.schema==="ikant-roadmap-convergence/1"&&v.scope==="LOCAL_ENGINEERING_ROUTE_NOT_GLOBAL_ACCEPTANCE"&&v.global_first_open===p.global_first_open&&v.policy==="REVALIDATE_EVERY_PR_AND_HEAD_CHANGE_NO_FIXED_PR_COUNT","CONVERGENCE_POLICY");
 const rr=Array.isArray(v.route)?v.route:[];need(rr.length>0&&new Set(rr.map(x=>x.id)).size===rr.length&&rr.every(x=>typeof x.exit==="string"&&x.exit.length>=20&&["LOCAL_IMPLEMENTATION_PARTIAL","PASS_SCOPED","PROPOSED","CONTINUOUS","BLOCKED_EXTERNAL"].includes(x.status)),"CONVERGENCE_ROUTE");
 need(rr.find(x=>x.status==="PROPOSED")?.id===v.next&&p.local_order.some(x=>x.id===v.local_phase&&x.status==="PROPOSED"),"CONVERGENCE_NEXT");
 need(rr.find(x=>x.id==="OPERATIONAL_DELIVERY")?.status==="BLOCKED_EXTERNAL","CONVERGENCE_EXTERNAL");}
 need(oldIds.every(x=>covered.has(x))&&stages.every(x=>covered.has(x.id)),"ALIGNMENT_INHERITED_GATE_LOSS");try{const next=liveNext(c);operationalNext(c);need(next!==null||!!detailedRoute(c),"ALIGNMENT_NO_SAFE_LOCAL");}catch(e){errors.push(e.message);}return [...new Set(errors)];}
export function buildReport(base,candidate,session){return {base_gaps:calculateGaps(base,session),candidate_gaps:calculateGaps(candidate,session),source_changes:sourceChanges(base,candidate)};}
export function verifyPacket(base,candidate,p,identity){
 const priorEC=enterpriseOf(base),nextEC=enterpriseOf(candidate);
 if(priorEC){must(candidate.roadmap_alignment?.convergence?.active_route?.schema==='ikant-operational-phase-route/3'&&nextEC,'EC_ROUTE_DOWNGRADE');must(equal(priorEC.profile,nextEC.profile),'EC_SCOPE_CHANGE_REQUIRES_REVIEWED_MIGRATION');}
 must(p?.schema==="ikant-roadmap-reconciliation/1","PACKET_SCHEMA");must(p.base_head===identity.base_head&&p.benchmark_blob===identity.benchmark_blob&&p.candidate_blob===identity.candidate_blob,"STALE_OR_FORGED_IDENTITY");must(p.source_status===(p.session===null?"NO_SESSION_ROADMAP":"SESSION_PROPOSAL_REPORTED")&&typeof p.origin==="string"&&p.origin.length>=20,"SESSION_ORIGIN");must(p.relay==="REQUIRED_NOT_ATTESTED"&&p.authority==="PROPOSAL_ONLY_NO_APPROVAL","PACKET_FALSE_AUTHORITY");must(typeof p.selected==="string"&&p.selected.length>2&&typeof p.next_action==="string"&&p.next_action.length>=15,"PACKET_NEXT_ACTION");const report=buildReport(base,candidate,p.session);must(equal(p.report,report),"UNDECLARED_OR_FORGED_GAPS");must(p.session!==null||report.source_changes.length===0,"UNKNOWN_SESSION_CANNOT_CHANGE_PLAN");const b=new Set(report.base_gaps.map(x=>x.id)),a=new Set(report.candidate_gaps.map(x=>x.id)),all=[...new Set([...b,...a])].sort();must(Array.isArray(p.dispositions)&&equal(p.dispositions.map(x=>x.id).sort(),all),"DISPOSITION_COVERAGE");for(const d of p.dispositions){must(typeof d.reason==="string"&&d.reason.length>=20&&typeof d.evidence==="string"&&d.evidence.length>=8,"DISPOSITION_REASON");must(d.action==="UPDATE_REPOSITORY"&&b.has(d.id)&&!a.has(d.id)||d.action==="UPDATE_SESSION"&&a.has(d.id)&&d.id!=="SESSION_UNAVAILABLE"||d.action==="KEEP_GAP"&&a.has(d.id),"DISPOSITION_FALSE_RESOLUTION");}must(Array.isArray(p.source_decisions)&&equal(p.source_decisions.map(x=>x.path).sort(),[...report.source_changes].sort())&&p.source_decisions.every(x=>typeof x.reason==="string"&&x.reason.length>=20&&typeof x.evidence==="string"&&x.evidence.length>=8),"UNDECLARED_CANONICAL_CHANGE");return {schema:"ikant-roadmap-alignment-result/1",status:p.session===null?"UNKNOWN_SESSION":report.candidate_gaps.length?"GAPS_DECLARED_RELAY_OR_REVIEW_REQUIRED":"STRUCTURALLY_ALIGNED_NOT_ATTESTED",authority:"NO_APPROVAL_OR_EXTERNAL_PROOF",report,next_session:benchmark(candidate),next_local:operationalNext(candidate),historical_next:liveNext(candidate),global_first_open:candidate.refactor_hypothesis.current_first_open,unresolved:p.dispositions.filter(x=>x.action!=="UPDATE_REPOSITORY").map(x=>x.id)};}
export function renderConvergence(c){const v=c.roadmap_alignment?.convergence;if(!v)return "";const o=v.operational_exit,work=o?"**Prossimo lavoro locale non distruttivo:** `"+historicalOperationalNext(c)+"` (solo audit consumatori; candidata, CI nativa e review necessarie). **Accettazione storica ancora aperta:** `"+liveNext(c)+"`. Nessuna cancellazione, grant o promozione.\n\n"+o.criteria.map(x=>"- "+x).join("\n")+"\n\n**Residui:** "+o.residual.join(", ")+".\n\n":"";return "## Roadmap convergente di sviluppo locale\n\n"+work+"**Priorità storica di qualificazione:** "+v.next+" · "+(detailedRoute(c)?"prossima slice derivata `"+(liveNext(c)??"NESSUNA_SLICE_LOCALE_PRONTA")+"`; gruppo storico `"+v.local_phase+"`; gate globale `"+v.global_first_open+"`":"fase "+v.local_phase)+". I contratti di fase sotto restano obblighi di qualificazione aperti; la rotta storica conserva i relativi AND senza selezionare il lavoro corrente.\n\n| Fase | Capacità | Stato | Uscita / evidenza |\n| --- | --- | --- | --- |\n"+v.route.map(x=>"| "+x.phase+" | "+x.title+" | "+x.status+" | "+x.exit+" |").join("\n")+"\n\n**Traccia obbligatoria per ogni PR:** aggiornare la riconciliazione anche senza modifica del piano; dichiarare prima/dopo, controesempi, esito, rollback e prossima azione. Il gate verifica BASE, predecessore e inventario delle modifiche effettive, non il ragionamento privato o un’autorizzazione esterna.\n\n";}
export function renderAlignment(c){const p=c.roadmap_alignment;const esc=x=>String(x).replace(/\|/g,"\\|").replace(/\n/g," ");const active=renderActiveRoute(c),historical=renderConvergence(c);return active+(active?historical.replace('## Roadmap convergente di sviluppo locale','## Rotta storica di qualificazione (non operativa)').replace('**Prossimo lavoro locale non distruttivo:**','**Proposta storica di audit non distruttivo:**'):historical)+"## "+(detailedRoute(c)?"Crosswalk storico e riconciliazione bidirezionale":"Priorità operative attuali e riconciliazione bidirezionale")+"\n\n**Benchmark versionato, non infallibile.** Fonte unica: `contracts/canonical-roadmap.json`; contestazioni e revisioni mediante evidenza, confronto e PR autorizzata. Gli overlay successivi sono baselines e oracoli storici, non prossime slice concorrenti. Il gate globale `"+p.global_first_open+"` e gli AND esterni non sono chiusi dalla realizzazione locale.\n\n**Ancora del crosswalk storico:** merge PR"+p.anchor.merge_pr+" `"+p.anchor.main_head+"`; tree `"+p.anchor.main_tree+"`. Prova di adozione sul candidato `"+p.anchor.native_candidate+"`, run "+p.anchor.native_run+"; non attestazione esterna.\n\n**Obiettivo:** "+p.goal+"\n\n"+(detailedRoute(c)?"Il crosswalk seguente conserva responsabilità e oracoli storici, non una seconda sequenza operativa.":"**Prossima slice locale proposta:** `"+liveNext(c)+"`. Ordine di lavoro, non numero fisso di PR; preparazione indipendente ammessa senza saltare i gate.")+"\n\n| Slice | Dipendenze | Owner | Uscita necessaria | Falsificatore |\n| --- | --- | --- | --- | --- |\n"+p.local_order.map(x=>"| "+x.id+" · "+esc(x.title)+" | "+(x.needs.join(", ")||"—")+" | "+esc(x.owner)+" | "+esc(x.positive)+" | "+esc(x.negative)+" |").join("\n")+"\n\n"+p.local_order.map(x=>"- `"+x.id+"` · "+x.status+" · "+x.scope+" · crosswalk "+x.covers.join(", ")+" · rollback: "+x.rollback).join("\n")+"\n\n**Obblighi agenti/CORA:** [AGENTS.md](../AGENTS.md). Confronto strutturato, prima di dichiarare o selezionare la roadmap e dopo ogni slice/HEAD. `contracts/roadmap-reconciliation.json` è un registro di gap, non una seconda roadmap. `node scripts/roadmap-alignment.mjs --snapshot`, `--prepare <BASE> <session.json>` e `--verify --base=<BASE>` producono/riproducono dati, non giudizi semantici indipendenti né sincronizzazione reale della chat. CI non può leggere la chat privata. Senza fonte o runner, dichiarare UNKNOWN/NOT_RUN. Nessun aggiornamento automatico, approvazione, merge o deployment.\n\n## Contratti storici e gate globali (conservati)\n\n";}
const roles={
 'contracts/canonical-roadmap.json':'CANONICAL_BENCHMARK','docs/ROADMAP.md':'GENERATED_PROJECTION','contracts/roadmap-reconciliation.json':'SESSION_RECONCILIATION_EVIDENCE_NOT_PLAN','scripts/canonical-roadmap-check.mjs':'CANONICAL_VALIDATOR_AND_RENDERER','scripts/roadmap-continuation.mjs':'HISTORICAL_AND_REPLAY','scripts/roadmap-alignment.mjs':'ALIGNMENT_COMPARATOR','scripts/canonical-roadmap-mutants.mjs':'HISTORICAL_PHYSICAL_ORACLES','test/canonical-roadmap.test.mjs':'HISTORICAL_NATIVE_ORACLES','test/roadmap-alignment.test.mjs':'ALIGNMENT_NATIVE_AND_PHYSICAL_ORACLES','.github/workflows/ci.yml':'CI_ENFORCEMENT','AGENTS.md':'AGENT_ENTRYPOINT','project/PROMPT.md':'SESSION_HOST_ENTRYPOINT','project/INSTALL_SESSION_CHAT.md':'SESSION_HOST_GUIDE','README.md':'NAVIGATION','docs/INDEX.md':'NAVIGATION','docs/DOCUMENTATION_REGISTER.md':'DOCUMENT_CLASSIFICATION','docs/DEVELOPMENT_TRAJECTORY.md':'HISTORICAL_TRAJECTORY','contracts/governance-reticular-dod.json':'RUNTIME_OPERATOR_GOVERNANCE_DISTINCT','scripts/verify-governance.mjs':'RUNTIME_GOVERNANCE_VERIFIER_DISTINCT','scripts/architecture-census.mjs':'ARCHITECTURE_INVENTORY','contracts/architecture-census-receipt.json':'ARCHITECTURE_RECEIPT','contracts/repository-simplification-decisions.json':'HISTORICAL_SOURCE_TRANSITIONS'
};
export function referenceInventory(c,paths,read){
 const all=new Set(paths),explicit=new Map(Object.entries(roles));
 for(const p of c.archived_roadmaps)explicit.set(p,'ARCHIVED_ROADMAP');
 for(const p of c.source_oracles)if(!explicit.has(p))explicit.set(p,'SOURCE_ORACLE');
 function references(v){if(typeof v==='string'&&/^(?:contracts|docs|scripts|test|project)\/[A-Za-z0-9_.\/-]+\.(?:json|md|mjs|py)$/.test(v)&&!explicit.has(v))explicit.set(v,'CANONICAL_LINK_CANDIDATE');else if(v&&typeof v==='object')for(const x of Object.values(v))references(x);}
 references(c);
 const rx=/roadmap|reticul(?:um|ar|o|are)|\bK[0-5](?:\.[A-Z0-9]+)?\b|AUDIT4|local_work_policy|functional_delivery|product_delivery|first_open|next_unresolved|roadmap_alignment/i;
 const candidates=[],binary=[],operational_consumers=[];
 const direct=/\b(?:operationalNext|historicalOperationalNext|liveNext|renderActiveRoute|renderCanonicalRoadmap|renderConvergence|renderAlignment|active_route)\b/g;
 const liveOwners=new Map([['contracts/canonical-roadmap.json','NORMATIVE_SOURCE'],['scripts/roadmap-alignment.mjs','SELECTOR_OWNER'],['scripts/canonical-roadmap-check.mjs','GENERATED_PROJECTION'],['scripts/roadmap-continuation.mjs','HISTORICAL_REPLAY_AND_ACTIVE_CLI'],['scripts/canonical-roadmap-mutants.mjs','PHYSICAL_ORACLE'],['contracts/roadmap-reconciliation.json','RECONCILIATION_EVIDENCE'],['contracts/repository-simplification-decisions.json','SOURCE_TRANSITION_EVIDENCE'],['src/core.mjs','DOCUMENT_READ_ONLY_CONSUMER'],['src/session-bootstrap.mjs','DOCUMENT_HANDOFF_CONSUMER'],['src/k3-release-candidate.mjs','DOCUMENT_RELEASE_INTEGRITY_CONSUMER'],['.github/workflows/ci.yml','NATIVE_CLI_CONSUMER']]);
 for(const p of [...all].sort()){
  const data=read(p);let content;try{content=new TextDecoder('utf-8',{fatal:true}).decode(data);}catch{binary.push(p);continue;}
  if(content.includes('\0')){binary.push(p);continue;}
  const markers=[...new Set(content.match(direct)??[])].sort();
  if(p.startsWith('src/')&&content.includes('docs/ROADMAP.md'))markers.push('DOCUMENT_ROUTE');
  if(p.startsWith('.github/')&&/roadmap-alignment\.mjs|canonical-roadmap-check\.mjs|roadmap-continuation\.mjs/.test(content))markers.push('GOVERNANCE_CLI');
  if(markers.length){
   const role=liveOwners.get(p)??(p.startsWith('test/')?'NATIVE_ORACLE':/\.md$/.test(p)?'DOCUMENT_REFERENCE':'UNKNOWN_ACTIVE_CONSUMER');
   operational_consumers.push({path:p,role,markers});
  }
  const lines=content.split('\n').flatMap((line,i)=>rx.test(line)?[i+1]:[]);
  if(explicit.has(p)||rx.test(p)||lines.length)candidates.push({path:p,role:explicit.get(p)??(p.startsWith('archive/')?'HISTORICAL_CANDIDATE':'REVIEW_REQUIRED_SOURCE_CANDIDATE'),lines});
 }
 return {schema:'ikant-roadmap-reference-inventory/1',scope:'ALL_TRACKED_PATHS_STATIC_CANDIDATES_NOT_SEMANTIC_COMPLETENESS',tracked:all.size,text:all.size-binary.length,binary,candidates,operational_consumers,unknown_active_consumers:operational_consumers.filter(x=>x.role==='UNKNOWN_ACTIVE_CONSUMER').map(x=>x.path),missing_explicit:[...explicit].filter(([p])=>!all.has(p)).map(([path,role])=>({path,role})),unknown:'Dynamic consumers, indirect semantic references and external chat require human inspection.'};
}
const git=(...args)=>execFileSync('git',args,{cwd:ROOT,encoding:'utf8',maxBuffer:24*1024*1024}).trim();
const readJSON=p=>JSON.parse(readFileSync(p,'utf8'));
// The trace excludes only its own packet and the deterministic generated census.
const TRACE_EXCLUSIONS=new Set([PACKET,'contracts/architecture-census-receipt.json']);
const HOST_PRIMARY=[['P01','P06','P11','P13','P19','P20'],['P03','P05','P14','P22'],['P07','P17','P21'],['P18','P24'],['P02','P08','P10','P12','P16','P23'],['P04','P09','P15','P25']];
const HOST_OWNERS=[["project/PROMPT.md","project/INSTALL_SESSION_CHAT.md","scripts/verify-session-handoff.py","scripts/build-session-handoff.mjs","src/session-bootstrap.mjs"],["src/session-chat.mjs","src/core.mjs","project/PROMPT.md","contracts/session-chat-a-owner-dod.json"],["src/session-chat.mjs","src/store.mjs","project/INSTALL_SESSION_CHAT.md","project/PROMPT.md"],["src/session-chat.mjs","src/cognitive-backlog.mjs","src/store.mjs","project/COGNITIVE_BACKLOG_PRESENTATION.md","project/PROMPT.md"],["project/ONESHELL_PRESENTATION.md","src/oneshell-visual.mjs","project/PROMPT.md","contracts/session-chat-a-owner-dod.json"],["src/session-chat.mjs","src/openai-responses.mjs","src/core.mjs","src/store.mjs","project/PROMPT.md","project/ONESHELL_PRESENTATION.md"]];
const HOST_TESTS=[["test/handoff-link-live-contract.test.mjs","test/session-handoff.test.mjs","test/progressive-bootstrap.test.mjs"],["test/session-host-ingress.test.mjs","test/session-host-language.test.mjs","test/session-answer-boundary.test.mjs","test/session-host-physical.test.mjs"],["test/session-host-ingress.test.mjs","test/session-host-physical.test.mjs","test/diary-single-consent.test.mjs"],["test/diary-single-consent.test.mjs","test/diary-postturn-mutation.test.mjs","test/scc-continuity.test.mjs"],["test/oneshell-presentation-owner.test.mjs","test/oneshell-r0-project-source.test.mjs","test/oneshell-voice-audience.test.mjs","test/pr3-visual.test.mjs"],["test/session-host-language.test.mjs","test/edu-host-contract.test.mjs","test/session-answer-boundary.test.mjs"]];
const HOST_CLASSES=["OBSERVED_RECOVERED","REPORTED_VISIBILITY_FAIL","OBSERVED_PRESENTATION_FAIL_NOT_MACHINE_A_MUTATION","LIMIT_RISK","OBSERVED_RECOVERED","OBSERVED","REPRODUCED_RESIDUE","OBSERVED","LIMIT","OBSERVED_COMPOSITION_EXTERNAL_UNKNOWN","REPRODUCED_LIMIT","OBSERVED","LIMIT","REPRODUCED_CHECKER_LIMIT_RISK","REPRODUCED_LIMIT_RISK","REPRODUCED_LIMIT","REPRODUCED_LIMIT","REPRODUCED_RISK_NO_LEAK_PROVED","LIMIT","OBSERVED","OBSERVED","REPRODUCED_RISK_NO_TRUNCATION","LIMIT","OBSERVED_RISK","RISK_LIMIT"];
const numbered=(prefix,count)=>Array.from({length:count},(_,i)=>prefix+String(i+1).padStart(2,'0'));
export function verifyHostConstitution(h,paths){
 must(h?.schema==='ikant-host-constitution/1'&&h.authority===0&&h.external==='BLOCKED_EXTERNAL'&&h.status==='OPEN'&&h.baseline==='65f5a78339b981127a8f83354e796a147ca57e40'&&h.audit_sha256==='b2d441ce66d3b830570ac4a2e9ad122e2b7ddf35f6dc806b688fd258bcfc791d','HOST_CONSTITUTION_SCOPE');
 must(equal(h.clauses?.map(x=>x.id),['H1','H2','H3','H4','H5','H6']),'HOST_CLAUSE_SET');
 for(const [i,x] of h.clauses.entries()){
  must(equal(x.findings,HOST_PRIMARY[i]),'HOST_PRIMARY_MAPPING');
  must([x.contract,x.positive,x.negative,x.external].every(isText)&&equal(x.owners,HOST_OWNERS[i])&&x.owners.every(p=>paths.has(p))&&equal(x.tests,HOST_TESTS[i])&&x.tests.every(p=>paths.has(p)&&p.startsWith('test/')),'HOST_OWNER_ORACLE');
 }
 must(equal([...new Set(h.clauses.flatMap(x=>x.invariants))].sort(),numbered('G',18))&&equal([...new Set(h.clauses.flatMap(x=>x.dods))].sort(),numbered('D',17)),'HOST_INVARIANT_DOD_COVERAGE');
 must(equal(h.findings?.map(x=>x.id).sort(),numbered('P',25))&&h.findings.every(x=>HOST_PRIMARY[Number(x.clause?.slice(1))-1]?.includes(x.id)&&x.classification===HOST_CLASSES[Number(x.id.slice(1))-1]&&isText(x.requirement)&&isText(x.specific_negative)&&isText(x.additional_oracle)&&x.current_state==='HISTORICAL_OBSERVATION_AND_PROPOSED_ANTI_REGRESSION_NOT_RETESTED'),'HOST_FINDING_COVERAGE');
 must(equal(h.original_invariants?.map(x=>x.id).sort(),numbered('G',18))&&h.original_invariants.every(x=>isText(x.meaning)),'HOST_HISTORICAL_INVARIANTS');
 must(equal(h.original_dods?.map(x=>x.id).sort(),numbered('D',17))&&h.original_dods.every(x=>isText(x.oracle)&&typeof x.historical_status==='string'&&x.historical_status.length>0),'HOST_HISTORICAL_DOD');
 return true;
}
// Conservative dependencies: a modified delivered source affects handoff and
// bootstrap qualification even if their executables stay byte-identical.
const SURFACES={BOOTSTRAP:['src/session-bootstrap.mjs','src/session-chat.mjs','scripts/session-chat-readiness.mjs'],HANDOFF:['scripts/build-session-handoff.mjs','scripts/verify-session-handoff.py','scripts/k2-handoff-contract-check.mjs','.github/workflows/session-handoff.yml'],PROMPT:['project/PROMPT.md'],ONESHELL:['project/ONESHELL_PRESENTATION.md','src/oneshell-visual.mjs'],INSTALL_GUIDE:['project/INSTALL_SESSION_CHAT.md'],DIARY:['project/COGNITIVE_BACKLOG_PRESENTATION.md','src/cognitive-backlog.mjs','src/store.mjs']};
const delivered=p=>p.startsWith('src/')||p.startsWith('project/')||['README.md','docs/COGNITIVE_RESPONSIBILITIES.md','docs/MCP_FIRST_DEVELOPER.md','docs/ROADMAP.md','contracts/documentation-reader-dod.json','ontology.json','package.json','assets/cognitive-backlog-template.html','assets/branding/ikant-oneshell.png'].includes(p);
// The four setup documents form one coupled Host contract (each is a separate
// owner, not a separate authority). PROMPT explicitly names OneShell, the guide
// and diary; the guide binds all four to the same handoff setup lock. A change
// in any of their known shared owners therefore requires an impact disposition,
// not an unsupported NO_IMPACT. This is conservative, not dynamic closure.
const HOST_SETUP_SURFACES=new Set(['PROMPT','ONESHELL','INSTALL_GUIDE','DIARY']);
const PACKAGE_BOUNDARY=new Set([...SURFACES.BOOTSTRAP,...SURFACES.HANDOFF]);
const HOST_SETUP_DEPENDENCIES=new Set([...HOST_OWNERS.flat(),...PACKAGE_BOUNDARY,...SURFACES.ONESHELL,...SURFACES.DIARY,'src/oneshell.mjs','assets/branding/ikant-oneshell.png','assets/cognitive-backlog-template.html']);
function knownImpact(name,path){return SURFACES[name].includes(path)||((name==='HANDOFF'||name==='BOOTSTRAP')&&(delivered(path)||PACKAGE_BOUNDARY.has(path)))||(HOST_SETUP_SURFACES.has(name)&&HOST_SETUP_DEPENDENCIES.has(path));}
function verifyEnterpriseTrace(t,identity,c){
 const e=enterpriseOf(c),p=t.enterprise;
 must(p&&p.profile===e.profile.id&&p.destination===e.destination&&typeof p.selected_obligation==='string'&&/^(?:E[1-6](?::[A-Z0-9-]+)?|VERIFY|OPERATE)$/.test(p.selected_obligation)&&p.next_obligation===e.next_obligation&&isText(p.alternative)&&isText(p.risk)&&isText(p.survivors)&&isText(p.stop_or_replan_reason),'EC_TRACE_FIELDS');
 must(equal(Object.keys(p.impacts??{}).sort(),Object.keys(SURFACES).sort()),'EC_IMPACT_SET');
 for(const name of Object.keys(SURFACES)){
  const row=p.impacts[name],direct=identity.changes.filter(x=>SURFACES[name].includes(x.path)),affected=identity.changes.filter(x=>knownImpact(name,x.path));
  must(row&&['UPDATED','REQUALIFIED','NO_IMPACT','UNKNOWN'].includes(row.decision)&&isText(row.reason)&&isText(row.consumer_evidence)&&Array.isArray(row.oracles)&&row.oracles.every(isText),'EC_IMPACT_ROW:'+name);
  must(equal(row.changed_paths,affected.map(x=>x.path)),'EC_IMPACT_PATHS:'+name);
  if(row.decision==='NO_IMPACT')must(!affected.length,'EC_FALSE_NO_IMPACT:'+name);
  if(row.decision==='UPDATED')must(direct.length>0&&row.oracles.length>0,'EC_FALSE_UPDATE:'+name);
  if(row.decision==='REQUALIFIED')must(!direct.length&&row.oracles.length>0,'EC_MISSING_REQUALIFICATION:'+name);
  if(row.decision==='UNKNOWN')must(p.affected_acceptance==='OPEN','EC_UNKNOWN_PROMOTED:'+name);
 }
 must(p.affected_acceptance==='OPEN','EC_TRACE_CANNOT_ATTEST');
 if(t.decision==='REPLAN')must(t.falsifiers.some(x=>x.status==='REFUTED'),'EC_REPLAN_WITHOUT_COUNTEREXAMPLE');
 if(t.decision==='ADVANCE')must(identity.verifiedAdvance===true,'EC_FALSE_ADVANCE');
 must(typeof p.stalled==='boolean','EC_STALL_STATUS');
 if(t.decision==='STOP')must(isText(p.blocker),'EC_STOP_WITHOUT_BLOCKER');
 if(p.stalled===true)must(t.decision==='STOP'||t.decision==='REPLAN','EC_NO_PROGRESS');
 if(identity.priorTrace?.enterprise?.stalled===true&&!identity.changes.length&&p.selected_obligation===identity.priorTrace.enterprise.selected_obligation)must(t.decision==='STOP','EC_NO_PROGRESS_REPEAT');
 return true;
}
export function changedObjects(base,head){
 const paths=[...new Set([...Object.keys(base),...Object.keys(head)])].sort();
 return paths.filter(p=>!TRACE_EXCLUSIONS.has(p)&&!equal(base[p],head[p])).map(path=>({path,before:base[path]??null,after:head[path]??null}));
}
export function verifyConvergenceTrace(t,identity,c){
 must(t?.schema==="ikant-roadmap-convergence-trace/1"||t?.schema==="ikant-roadmap-convergence-trace/2","TRACE_REQUIRED");
 if(identity.requireEnterprise)must(t.schema==='ikant-roadmap-convergence-trace/2','EC_TRACE_DOWNGRADE');
 must(t.base_head===identity.base_head&&t.previous_packet===identity.previous_packet,"TRACE_STALE_PREDECESSOR");
 must(equal(t.changes,identity.changes),"TRACE_CHANGED_OBJECTS");
 must(t.before_next===identity.before_next&&t.after_next===(c.roadmap_alignment.convergence.active_route?operationalNext(c):c.roadmap_alignment.convergence.next),"TRACE_NEXT");
 must(t.decision==="KEEP"||t.decision==="REPLAN"||t.decision==="ADVANCE"||t.schema==='ikant-roadmap-convergence-trace/2'&&t.decision==='STOP',"TRACE_DECISION");
 if(t.schema==='ikant-roadmap-convergence-trace/1')must((t.decision==="KEEP")===(t.before_next===t.after_next),"TRACE_DECISION_MISMATCH");
 else must(t.decision!=='KEEP'||t.before_next===t.after_next,'TRACE_DECISION_MISMATCH');
 for(const k of ["intent","before_assessment","after_assessment","next_action","rollback"])must(typeof t[k]==="string"&&t[k].trim().length>=20,"TRACE_FIELD:"+k);
 must(Array.isArray(t.falsifiers)&&t.falsifiers.length>0&&t.falsifiers.every(f=>typeof f.hypothesis==="string"&&f.hypothesis.length>=15&&typeof f.counterexample==="string"&&f.counterexample.length>=15&&typeof f.oracle==="string"&&f.oracle.length>=8&&["NOT_RUN","REFUTED","PASS_SCOPED","UNKNOWN","BLOCKED_EXTERNAL"].includes(f.status)),"TRACE_FALSIFIERS");
 must(t.external==="BLOCKED_EXTERNAL"&&t.attestation==="HOST_REPORTED_NOT_INDEPENDENTLY_ATTESTED","TRACE_AUTHORITY");
 if(t.schema==='ikant-roadmap-convergence-trace/2')verifyEnterpriseTrace(t,identity,c);
 return true;
}
const treeObjects=ref=>Object.fromEntries(git('ls-tree','-r','-z',ref).split('\0').filter(Boolean).map(row=>{const i=row.indexOf('\t');return [row.slice(i+1),row.slice(0,i)];}));
function convergenceIdentity(b,baseHead,head){
 const c=readJSON(resolve(ROOT,CANONICAL)),priorTrace=JSON.parse(git('show',baseHead+':'+PACKET)).convergence_trace;
 const prior=new Set((enterpriseOf(b)?.witnesses??[]).map(w=>w.gate));
 const verifiedAdvance=(enterpriseOf(c)?.witnesses??[]).some(w=>!prior.has(w.gate))||!!enterpriseOf(c)?.verification&&!enterpriseOf(b)?.verification; // operationalNext already validated every witness against the trusted resolver
 return {base_head:baseHead,previous_packet:git('rev-parse',baseHead+':'+PACKET),before_next:b.roadmap_alignment?.convergence?.active_route?operationalNext(b):(b.roadmap_alignment?.convergence?.next??liveNext(b)),changes:changedObjects(treeObjects(baseHead),treeObjects(head)),requireEnterprise:!!enterpriseOf(b),verifiedAdvance,priorTrace};
}

// Resolve the actual tested PR base without trusting the packet. A stale event
// is recoverable only for a fully integrated head and an exact two-parent
// merge checkout, bound to the target ref and both source commits.
export function resolvePullRequestBase(ctx,at){
 const {reportedBase,reportedHead,baseRef,number,ref,sha}=ctx;
 const hex=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
 must([reportedBase,reportedHead,sha].every(hex)&&typeof number==='string'&&/^[1-9][0-9]*$/.test(number),'PR_BASE_IDENTITY');
 must(typeof baseRef==='string'&&/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(baseRef)&&ref==='refs/pull/'+number+'/merge','PR_BASE_REF');
 at('check-ref-format','refs/heads/'+baseRef);
 const checkout=at('rev-parse','HEAD');
 must(checkout===sha,'PR_BASE_CHECKOUT');
 const [commit,...parents]=at('rev-list','--parents','-n','1',checkout).split(/\s+/);
 must(commit===checkout&&parents.length===2&&parents.every(hex)&&parents[1]===reportedHead,'PR_BASE_MERGE_PARENTS');
 const actual=parents[0];
 if(actual===reportedBase)return actual;
 must(at('rev-parse','--verify','refs/remotes/origin/'+baseRef+'^{commit}')===actual,'PR_BASE_TARGET_DRIFT');
 // No fallback to a guessed, divergent, or merely packet-declared base.
 at('merge-base','--is-ancestor',reportedBase,actual);
 at('merge-base','--is-ancestor',actual,reportedHead);
 must(at('rev-parse',checkout+'^{tree}')===at('rev-parse',reportedHead+'^{tree}'),'PR_BASE_TREE_DIVERGENCE');
 return actual;
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
 try{
  const args=process.argv.slice(2),c=readJSON(resolve(ROOT,CANONICAL)),head=git('rev-parse','HEAD');
  const errors=validateAlignment(c);must(!errors.length,errors.join(','));
  if(enterpriseOf(c))verifyHostConstitution(readJSON(resolve(ROOT,enterpriseOf(c).host_contract)).host_constitution,new Set(git('ls-files','-z').split('\0').filter(Boolean)));
  const closed=c.roadmap_alignment?.convergence?.active_route?.phases[4]?.closure;
  if(closed){must(git('rev-parse',closed.merge+'^{tree}')===closed.tree&&git('rev-parse',closed.candidate+'^{tree}')===closed.tree&&git('rev-parse',closed.merge+'^1')===closed.source&&git('rev-parse',closed.merge+'^2')===closed.candidate,'F04_MERGE_TREE_BINDING');git('merge-base','--is-ancestor',closed.merge,head);}
  const anchor=c.roadmap_alignment.anchor;must(git('rev-parse',anchor.main_head+'^{tree}')===anchor.main_tree,'ANCHOR_TREE_MISMATCH');
  git('merge-base','--is-ancestor',anchor.main_head,head);
  if(args[0]==='--resolve-pr-base'){
   const e=process.env;must(e.GITHUB_EVENT_NAME==='pull_request','PR_BASE_EVENT');
   const actual=resolvePullRequestBase({reportedBase:e.PR_BASE,reportedHead:e.PR_HEAD,baseRef:e.PR_BASE_REF,number:e.PR_NUMBER,ref:e.GITHUB_REF,sha:e.GITHUB_SHA},(...args)=>execFileSync('git',['--no-replace-objects',...args],{cwd:ROOT,encoding:'utf8',maxBuffer:24*1024*1024}).trim());
   if(actual!==e.PR_BASE)console.error('PR_BASE_EVENT_STALE_RECONCILED '+e.PR_BASE+' -> '+actual);
   console.log(actual);
  }
  else if(args[0]==='--snapshot'){console.log(JSON.stringify({head,benchmark_blob:git('hash-object',CANONICAL),plan:benchmark(c),next_local:operationalNext(c),historical_next:liveNext(c),global_first_open:c.refactor_hypothesis.current_first_open,authority:'PROPOSAL_ONLY'},null,2));}
  else if(args[0]==='--inventory'){const paths=git('ls-files','-z').split('\0').filter(Boolean),inventory=referenceInventory(c,paths,p=>readFileSync(resolve(ROOT,p)));if(c.roadmap_alignment?.schema==='ikant-roadmap-alignment/2')must(inventory.unknown_active_consumers.length===0,'ACTIVE_CONSUMER_UNKNOWN:'+inventory.unknown_active_consumers.join(','));console.log(JSON.stringify({...inventory,head},null,2));}
  else if(args[0]==='--prepare'||args[0]==='--verify'){
   const preparing=args[0]==='--prepare';const p=preparing?null:readJSON(resolve(ROOT,PACKET));const baseHead=preparing?args[1]:p.base_head;
   must(/^[a-f0-9]{40}$/.test(baseHead??''),'BASE_SHA_REQUIRED');const required=args.find(x=>x.startsWith('--base='))?.slice(7);if(required!==undefined)must(required===baseHead,'STALE_BASE');
   git('merge-base','--is-ancestor',baseHead,head);
   const b=JSON.parse(git('show',baseHead+':'+CANONICAL));
   const inherited=JSON.parse(git('show',baseHead+':'+PACKET)).f05_development_stop;
   if(enterpriseOf(c)&&!preparing){
    const path='contracts/repository-simplification-decisions.json',old=JSON.parse(git('show',baseHead+':'+path)),current=readJSON(resolve(ROOT,path));
    const steps=current.successor_transitions,previous=old.successor_transitions??[];
    must(Array.isArray(steps)&&steps.length===previous.length+1&&equal(steps.slice(0,-1),previous)&&steps.at(-1).source_base_sha===baseHead,'EC_SUCCESSOR_CHAIN_BASE');
    if(enterpriseOf(b)){const p=enterpriseOf(b).host_contract,oldHost=JSON.parse(git('show',baseHead+':'+p)).host_constitution,newHost=readJSON(resolve(ROOT,p)).host_constitution;for(const k of ['baseline','audit_sha256','findings','original_dods','original_invariants'])must(equal(oldHost[k],newHost[k]),'EC_HOST_HISTORY_DRIFT:'+k);}
   }
   const identity={base_head:baseHead,benchmark_blob:git('rev-parse',baseHead+':'+CANONICAL),candidate_blob:git('hash-object',CANONICAL)};
   if(args[0]==='--prepare'&&c.roadmap_alignment.convergence)console.error('Convergence identity (commit non-generated changes first): '+JSON.stringify(convergenceIdentity(b,baseHead,head)));
   if(preparing){const session=readJSON(resolve(args[2]));const report=buildReport(b,c,session);console.log(JSON.stringify({schema:'ikant-roadmap-reconciliation/1',...identity,source_status:session===null?'NO_SESSION_ROADMAP':'SESSION_PROPOSAL_REPORTED',origin:'',authority:'PROPOSAL_ONLY_NO_APPROVAL',relay:'REQUIRED_NOT_ATTESTED',selected:'',next_action:'',session,report,dispositions:[...new Set([...report.base_gaps,...report.candidate_gaps].map(x=>x.id))].sort().map(id=>({id,action:'',reason:'',evidence:''})),source_decisions:report.source_changes.map(path=>({path,reason:'',evidence:''})),...(inherited?{f05_development_stop:inherited}:{})},null,2));}
   else{if(inherited)must(equal(p.f05_development_stop,inherited),'HISTORICAL_F05_WITNESS_LOSS');must(identity.candidate_blob===git('rev-parse','HEAD:'+CANONICAL)&&git('hash-object',PACKET)===git('rev-parse','HEAD:'+PACKET),'DIRTY_SOURCE');const result=verifyPacket(b,c,p,identity);if(c.roadmap_alignment.convergence){must(git('hash-object',PACKET)!==git('rev-parse',baseHead+':'+PACKET),'TRACE_REUSED');const traceIdentity=convergenceIdentity(b,baseHead,head);traceIdentity.requireEnterprise=traceIdentity.requireEnterprise||!!enterpriseOf(c);verifyConvergenceTrace(p.convergence_trace,traceIdentity,c);}console.log(JSON.stringify({...result,head,identity},null,2));}
  }else throw Error('USE_SNAPSHOT_INVENTORY_PREPARE_OR_VERIFY');
 }catch(e){console.error('ROADMAP_ALIGNMENT_REFUTED '+e.message);process.exitCode=1;}
}
