// Read-only evidence composition. A report, hash or successful test cannot
// establish independent raters, world utility, operational admission or release.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {evaluateCompleteCognition} from './complete-cognition-evaluation.mjs';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const PATH='contracts/recurrent-integral-completion.json';
const read=p=>readFileSync(join(ROOT,p));
const json=p=>JSON.parse(read(p));
const sha=x=>createHash('sha256').update(x).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
const same=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
const keys=x=>Object.keys(x??{}).sort();
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const must=(x,e)=>{if(!x)throw Error('CRI_COMPLETION_'+e);};
const ALL=['S','K','T','R','C','V','X','N','O','A','E','D'];
const EXTERNAL=['N','O','A','E','D'];
const FACULTIES=['abstraction','epistemology','memory','reflection','revision','planning','social','perception'];
const ARMS=['PR84_FROZEN','COMPLETE','ADAPTIVE'];
const CROSSWALK={PR85:{"S.IDENTITY":["S"],"S.OWNERS":["S","T","X"],"S.PROTOCOL":["S","N","E","D"],"T.SEMANTIC_SCOPE":["K"],"T.JOINT_FRAME":["T","C","X"],"T.EFFECTIVE_CONSUMER":["T","X"],"T.REVISION":["V"],"T.CAUSAL":["T","E"],"T.POLICY":["D","N"],"T.TRANSPORT":["X","O"],"T.FALSIFY":["S"],"E.UTILITY":["N","E","D"],"E.CALIBRATION":["N"],"E.ADMISSION":["A","O"]},C1000:{S01:["S"],S02:["S","T","X"],S03:["S","N","E","D"],L01:["K","T"],L02:["K","R"],L03:["K","R","X"],L04:["T","V"],L05:["V","K"],L06:["T","C"],L07:["K","T","X"],I01:["T"],I02:["R","T"],I03:["C"],I04:["X"],I05:["N","D"],G01:["S","O"],G02:["N"],G03:["E","R"],G04:["A","O"]}};
const FROZEN={
 'contracts/complete-cognition.json':'3fc9bd8122754f082039aa9921d713a4b5e8c60b',
 'contracts/recurrent-integral-cognition.json':'2dde2350c0c62238350c3f7e4090ec312e742e37',
 'contracts/canonical-roadmap.json':'4a8f5eaadbd49f91d8dd05fd2c691b5f6b9f9416',
 'scripts/complete-cognition-evaluation.mjs':'0a2b7b9841fee07dc59d88f2921e0b8948ea92f6'
};
const git=(...args)=>execFileSync('git',args,{cwd:ROOT,encoding:'utf8'}).trim();
export const loadCompletion=()=>json(PATH);
// Historical source data is already retained in authenticated Git. The live
// manifest holds only its immutable coordinate and the explicit successor delta.
// This is evidence recovery, never a grant or runtime dependency.
const SOURCE_MANIFEST='contracts/repository-simplification-decisions.json';
const SOURCE_HISTORY=Object.freeze({commit:'1ece6d3147c53e83e62b5e3df3d4cb603597f0b6',tree:'37f1477f650a752537df4c1fdebb8176cd6e3971',blob:'cfd1e0cd6776a7f77fd9146ce04a44b982ee6ed4'});
const OS2_BASE='ab65929a5e55113ba5f3988501797da2c56f5ee1',OS2_TREE='a9238f23fd7406dc3de50c2293b5a221898d21e2',OS2_MANIFEST='4d0b6cdaf6fdb36b1205d5e55c3cfef1125cd6b2';
const SCC_BASE='06e113ba068b39021960435dd063cc1150c4e32e',SCC_TREE='25f0da4d03c5f0274ac7fca33988f1cdd909b5ec',SCC_MANIFEST='fda78cb2630c75bec5c44a7fe3c00d438ddaf070';
const SCC3_BASE='57bd056d3edbd133576d9fc321e44aa1f7a8d218',SCC3_TREE='5f38f5ea9cfdfaab41fe612945eb30c5af7ca6c5',SCC3_MANIFEST='92cd006b1916e027794cf8a13cbbaeef0840dd54';
const SCC3_END='65f5a78339b981127a8f83354e796a147ca57e40',SCC3_END_TREE='44eeef6b4eb31afe7106d56689c86b6e662d2f80',SCC3_END_MANIFEST='a653b4ab269ff97311a6852cd707002bb86d1d3b';
// Append-only source successors. Each new reviewed PR binds the exact delta
// from its authentic base; old epochs are checked at their historical ends.
// This is an integrity ledger, not proof of permission, behavior or review.
export function successorRows(manifest,root=ROOT){
 const steps=manifest.successor_transitions;
 must(Array.isArray(steps)&&steps.length>0&&steps[0].source_base_sha===SCC3_END&&steps[0].source_base_tree===SCC3_END_TREE,'SUCCESSOR_CHAIN');
 const at=(...args)=>execFileSync('git',['--no-replace-objects',...args],{cwd:root,encoding:'utf8',maxBuffer:2**24}).trimEnd();
 const tree=ref=>Object.fromEntries(at('ls-tree','-r','-z',ref).split('\0').filter(Boolean).map(row=>{const i=row.indexOf('\t'),[mode,type,sha]=row.slice(0,i).split(' ');must(type==='blob','SUCCESSOR_OBJECT');return [row.slice(i+1),{mode,sha}];}));
 const excluded=new Set([SOURCE_MANIFEST,'contracts/roadmap-reconciliation.json','contracts/architecture-census-receipt.json']);
 const seen=new Set(),latest=new Map();
 for(const [i,t] of steps.entries()){
  const base=t.source_base_sha,end=steps[i+1]?.source_base_sha??'HEAD';
  must(same(keys(t),['authority','external_release','files','schema','source_base_sha','source_base_tree'])&&t.schema==='ikant-source-successor/1'&&t.authority===0&&t.external_release==='BLOCKED_EXTERNAL'&&/^[a-f0-9]{40}$/.test(base??'')&&!seen.has(base),'SUCCESSOR_SCHEMA');seen.add(base);
  must(at('rev-parse',base+'^{tree}')===t.source_base_tree&&spawnSync('git',['--no-replace-objects','merge-base','--is-ancestor',base,end],{cwd:root}).status===0,'SUCCESSOR_BASE');
  const prior=JSON.parse(at('show',base+':'+SOURCE_MANIFEST));
  if(i===0)must(at('rev-parse',base+':'+SOURCE_MANIFEST)===SCC3_END_MANIFEST&&same(prior.scc3_source_transition,manifest.scc3_source_transition),'SUCCESSOR_SCC3_HISTORY');
  else must(same(prior.successor_transitions,steps.slice(0,i)),'SUCCESSOR_HISTORY');
  const before=tree(base),after=tree(end),delta=[...new Set([...Object.keys(before),...Object.keys(after)])].filter(p=>!excluded.has(p)&&!same(before[p],after[p])).sort();
  must(Array.isArray(t.files)&&same(t.files.map(x=>x.path),delta),'SUCCESSOR_SCOPE');
  for(const row of t.files){must(same(row,{path:row.path,before:before[row.path]??null,after:after[row.path]??null}),'SUCCESSOR_PIN:'+row.path);latest.set(row.path,row);}
 }
 return latest;
}
export function loadSourceManifest(root=ROOT){
 const compact=JSON.parse(readFileSync(join(root,SOURCE_MANIFEST)));
 must(compact?.schema==='ikant-source-manifest-projection/7'&&same(keys(compact),['engineering_source_transition','history','oneshell_source_transition','scc3_source_transition','scc_source_transition','schema','successor_transitions'])&&same(compact.history,SOURCE_HISTORY),'SOURCE_PROJECTION');
 const at=(...args)=>execFileSync('git',['--no-replace-objects',...args],{cwd:root,maxBuffer:2**24});
 must(at('rev-parse',SOURCE_HISTORY.commit+'^{tree}').toString().trim()===SOURCE_HISTORY.tree,'SOURCE_HISTORY_TREE');
 must(spawnSync('git',['--no-replace-objects','merge-base','--is-ancestor',SOURCE_HISTORY.commit,'HEAD'],{cwd:root}).status===0,'SOURCE_HISTORY_ANCESTRY');
 const raw=at('show',SOURCE_HISTORY.commit+':'+SOURCE_MANIFEST);
 must(blob(raw)===SOURCE_HISTORY.blob,'SOURCE_HISTORY_BLOB');
 const history=JSON.parse(raw);
 must(!Object.hasOwn(history,'engineering_source_transition')&&compact.engineering_source_transition?.schema==='ikant-engineering-source-transition/1'&&compact.engineering_source_transition.source_base_sha===SOURCE_HISTORY.commit&&compact.engineering_source_transition.source_base_tree===SOURCE_HISTORY.tree&&compact.engineering_source_transition.authority===0&&compact.engineering_source_transition.external_release==='BLOCKED_EXTERNAL','SOURCE_PROJECTION_TRANSITION');
 const os2=compact.oneshell_source_transition;
 must(at('rev-parse',OS2_BASE+'^{tree}').toString().trim()===OS2_TREE&&spawnSync('git',['--no-replace-objects','merge-base','--is-ancestor',OS2_BASE,'HEAD'],{cwd:root}).status===0,'SOURCE_PROJECTION_OS2_BASE');
 const prior=at('show',OS2_BASE+':'+SOURCE_MANIFEST);
 must(blob(prior)===OS2_MANIFEST&&same(JSON.parse(prior).engineering_source_transition,compact.engineering_source_transition),'SOURCE_PROJECTION_OS2_HISTORY');
 must(os2?.schema==='ikant-oneshell-source-transition/1'&&os2.source_base_sha===OS2_BASE&&os2.source_base_tree===OS2_TREE&&os2.authority===0&&os2.external_release==='BLOCKED_EXTERNAL'&&Array.isArray(os2.files)&&new Set(os2.files.map(r=>r.path)).size===os2.files.length,'SOURCE_PROJECTION_OS2_TRANSITION');
 const scc=compact.scc_source_transition;
 must(at('rev-parse',SCC_BASE+'^{tree}').toString().trim()===SCC_TREE&&spawnSync('git',['--no-replace-objects','merge-base','--is-ancestor',SCC_BASE,'HEAD'],{cwd:root}).status===0,'SOURCE_PROJECTION_SCC_BASE');
 const priorScc=at('show',SCC_BASE+':'+SOURCE_MANIFEST);
 must(blob(priorScc)===SCC_MANIFEST&&same(JSON.parse(priorScc).oneshell_source_transition,os2)&&same(JSON.parse(priorScc).engineering_source_transition,compact.engineering_source_transition),'SOURCE_PROJECTION_SCC_HISTORY');
 must(scc?.schema==='ikant-scc-source-transition/1'&&scc.source_base_sha===SCC_BASE&&scc.source_base_tree===SCC_TREE&&scc.authority===0&&scc.external_release==='BLOCKED_EXTERNAL'&&Array.isArray(scc.files)&&new Set(scc.files.map(r=>r.path)).size===scc.files.length,'SOURCE_PROJECTION_SCC_TRANSITION');
 const scc3=compact.scc3_source_transition;
 must(at('rev-parse',SCC3_BASE+'^{tree}').toString().trim()===SCC3_TREE&&spawnSync('git',['--no-replace-objects','merge-base','--is-ancestor',SCC3_BASE,'HEAD'],{cwd:root}).status===0,'SOURCE_PROJECTION_SCC3_BASE');
 const priorScc3=at('show',SCC3_BASE+':'+SOURCE_MANIFEST),old=JSON.parse(priorScc3);
 must(blob(priorScc3)===SCC3_MANIFEST&&same(old.scc_source_transition,scc)&&same(old.oneshell_source_transition,os2)&&same(old.engineering_source_transition,compact.engineering_source_transition),'SOURCE_PROJECTION_SCC3_HISTORY');
 must(scc3?.schema==='ikant-scc3-source-transition/1'&&scc3.source_base_sha===SCC3_BASE&&scc3.source_base_tree===SCC3_TREE&&scc3.authority===0&&scc3.external_release==='BLOCKED_EXTERNAL'&&Array.isArray(scc3.files)&&new Set(scc3.files.map(r=>r.path)).size===scc3.files.length,'SOURCE_PROJECTION_SCC3_TRANSITION');
 const resolved={...history,engineering_source_transition:compact.engineering_source_transition,oneshell_source_transition:os2,scc_source_transition:scc,scc3_source_transition:scc3,successor_transitions:compact.successor_transitions};
 successorRows(resolved,root);
 return resolved;
}

// Preserve each caller's independently derived historical pin. Only an exact
// committed source transition from that pin may advance it.
export function resolveEngineeringPin(manifest,path,previous,root=ROOT){
 const rows=manifest.engineering_source_transition.files.filter(row=>row.path===path);
 must(rows.length<=1,'ENGINEERING_PIN_DUPLICATE');
 const row=rows[0];
 const at=(...args)=>execFileSync('git',['--no-replace-objects',...args],{cwd:root,encoding:'utf8'}).trim();
 let active=previous,advanced=false;
 if(row&&row.before?.sha===previous){
  must(at('rev-parse',SOURCE_HISTORY.commit+':'+path)===previous,'ENGINEERING_PIN_PREDECESSOR');
  must(row.after?.mode==='100644'&&at('rev-parse',(manifest.oneshell_source_transition?OS2_BASE:'HEAD')+':'+path)===row.after.sha,'ENGINEERING_PIN_SUCCESSOR');active=row.after.sha;advanced=true;
 }
 const next=manifest.oneshell_source_transition?.files.filter(r=>r.path===path)??[];
 must(next.length<=1,'ENGINEERING_PIN_DUPLICATE');
 if(next.length&&next[0].before?.sha===active){const r=next[0];must(at('rev-parse',OS2_BASE+':'+path)===active,'ENGINEERING_PIN_PREDECESSOR');must(r.after?.mode==='100644'&&at('rev-parse',SCC_BASE+':'+path)===r.after.sha,'ENGINEERING_PIN_SUCCESSOR');active=r.after.sha;advanced=true;}
 const successor=manifest.scc_source_transition?.files.filter(r=>r.path===path)??[];
 must(successor.length<=1,'ENGINEERING_PIN_DUPLICATE');
 if(successor.length&&successor[0].before?.sha===active){const r=successor[0];must(at('rev-parse',SCC_BASE+':'+path)===active,'ENGINEERING_PIN_PREDECESSOR');must(r.after?.mode==='100644'&&at('rev-parse',SCC3_BASE+':'+path)===r.after.sha,'ENGINEERING_PIN_SUCCESSOR');active=r.after.sha;advanced=true;}
 const latest=manifest.scc3_source_transition?.files.filter(r=>r.path===path)??[];
 must(latest.length<=1,'ENGINEERING_PIN_DUPLICATE');
 if(latest.length&&latest[0].before?.sha===active){const r=latest[0];must(at('rev-parse',SCC3_BASE+':'+path)===active,'ENGINEERING_PIN_PREDECESSOR');must(r.after?.mode==='100644','ENGINEERING_PIN_SUCCESSOR');active=r.after.sha;advanced=true;}
 for(const t of manifest.successor_transitions??[]){const matches=t.files.filter(r=>r.path===path);must(matches.length<=1,'ENGINEERING_PIN_DUPLICATE');const r=matches[0];if(r&&r.before?.sha===active){must(at('rev-parse',t.source_base_sha+':'+path)===active&&r.after?.mode==='100644','ENGINEERING_PIN_SUCCESSOR');active=r.after.sha;advanced=true;}}
 if(advanced)must(at('rev-parse','HEAD:'+path)===active&&blob(readFileSync(join(root,path)))===active,'ENGINEERING_PIN_SUCCESSOR');
 return active;
}
function activeCompletionPin(path,value){
 const manifest=loadSourceManifest();
 const t=manifest.documentation_navigation_source_transitions;
 const row=t.files.find(x=>x.path===path);
 if(!row)return resolveEngineeringPin(manifest,path,value);
 must(t.source_base_sha==='9e82609f8c7a60e8e5712415169b9a57914ebd6a'&&t.external_release==='BLOCKED_EXTERNAL'&&row.previous_active_blob_sha===value&&git('rev-parse',t.source_base_sha+':'+path)===value,'HISTORICAL_PIN_'+path);
 const latest=manifest.runtime_consolidation_source_transitions;
 const successor=latest?.files.find(x=>x.path===path);
 let active=row.allowed_blob_sha;
 if(successor){must(latest.source_base_sha==='395c4a807e15a895cc16ed2b5cd49356bb06d528'&&latest.external_release==='BLOCKED_EXTERNAL'&&successor.previous_active_blob_sha===row.allowed_blob_sha&&git('rev-parse',latest.source_base_sha+':'+path)===row.allowed_blob_sha,'RUNTIME_SUCCESSOR_'+path);active=successor.allowed_blob_sha;}
 const q=manifest.durable_export_source_transitions;const next=q?.files.find(x=>x.path===path);
 if(next){must(q.source_base_sha==='eb5c64a4317c0e8f5d89cd960f5813a5e3633bd7'&&q.external_release==='BLOCKED_EXTERNAL'&&next.previous_active_blob_sha===active&&git('rev-parse',q.source_base_sha+':'+path)===active,'CURRENT_SUCCESSOR_'+path);active=next.allowed_blob_sha;}
 const qualified=manifest.qualified_cognitive_value_source_transitions;const current=qualified?.files.find(x=>x.path===path);
 if(current){must(qualified.source_base_sha==='2299a055d64be5c975485f67874cad0281b415ef'&&qualified.external_release==='BLOCKED_EXTERNAL'&&current.previous_active_blob_sha===active&&git('rev-parse',qualified.source_base_sha+':'+path)===active,'QUALIFIED_SUCCESSOR_'+path);active=current.allowed_blob_sha;}
 const self=manifest.experimental_self_source_transitions;const newest=self?.files.find(x=>x.path===path);
 if(newest){must(self.source_base_sha==='e615f0f276755a0283d3a08364c299d88697d945'&&self.external_release==='BLOCKED_EXTERNAL'&&newest.previous_active_blob_sha===active&&git('rev-parse',self.source_base_sha+':'+path)===active,'EXPERIMENTAL_SELF_SUCCESSOR_'+path);active=newest.allowed_blob_sha;}
 const method=manifest.method_effect_source_transitions;const effect=method?.files.find(x=>x.path===path);
 if(effect){must(method.source_base_sha==='a4220342d9d841fa7c08e45fa7521c7a49772e0d'&&method.external_release==='BLOCKED_EXTERNAL'&&effect.previous_active_blob_sha===active&&git('rev-parse',method.source_base_sha+':'+path)===active,'METHOD_SUCCESSOR_'+path);active=effect.allowed_blob_sha;}
 return resolveEngineeringPin(manifest,path,active);
}
export const protocolDigest=p=>sha(JSON.stringify(stable(p)));
export function verifyCompletionContract(c=loadCompletion()){
 must(c?.schema==='ikant-recurrent-integral-completion/1'&&c.logic==='AND'&&c.status==='PROPOSED_BLOCKED','SCHEMA');
 must(c.global_acceptance===false&&c.authority===0&&c.external==='BLOCKED_EXTERNAL','AUTHORITY');
 must(c.base==='a497c4d45e4c25f71f635d663a4d9026aa2edfe2','BASE');
 must(same(c.profiles,{COMPLETE_ORDINARY:ALL.slice(0,10),CRI_FULL:ALL}),'AND_PROFILE');
 must(same(c.families?.map(x=>x.id),ALL),'FAMILIES');
 for(const f of c.families){
  must(typeof f.oracle==='string'&&f.oracle.length>15&&typeof f.falsifier==='string'&&f.falsifier.length>10,'ORACLE');
  must(EXTERNAL.includes(f.id)?f.kind==='EXTERNAL'&&f.status==='BLOCKED_EXTERNAL':
    f.kind===(f.id==='S'?'SOURCE':'TARGET_RUNTIME')&&['OPEN','PARTIAL_SCOPED'].includes(f.status),'FAMILY_STATUS');
 }
 must(same(c.crosswalk,CROSSWALK),'CROSSWALK');
 must(same(keys(c.pins),[...Object.keys(FROZEN),'contracts/knowledge-triangle.json','src/core.mjs','scripts/knowledge-triangle-factorial.mjs'].sort()),'PIN_SET');
 for(const [path,value] of Object.entries(c.pins)){
  must(/^[a-f0-9]{40}$/.test(value)&&blob(path==='contracts/canonical-roadmap.json'?execFileSync('git',['show','7b9afc4cdce8e1ce4d4d319920b5301a15f94570:'+path],{cwd:ROOT}):read(path))===(path==='contracts/canonical-roadmap.json'?value:activeCompletionPin(path,value)),'PIN_'+path);
  if(Object.hasOwn(FROZEN,path))must(value===FROZEN[path],'FROZEN_'+path);
 }
 const complete=json('contracts/complete-cognition.json'),cri=json('contracts/recurrent-integral-cognition.json');
 const triangle=json('contracts/knowledge-triangle.json'),canonical=json('contracts/canonical-roadmap.json');
 must(same(keys(c.crosswalk.PR85),complete.leaves.map(x=>x.id).sort())&&same(keys(c.crosswalk.C1000),cri.leaves.map(x=>x.id).sort()),'INHERITED_IDS');
 must(cri.logic==='AND'&&cri.global_acceptance===false&&complete.logic==='AND'&&complete.production_admission==="NOT_AUTHORIZED",'INHERITED_AUTHORITY');
 must(triangle.candidate_core_blob===activeCompletionPin('src/core.mjs',c.pins['src/core.mjs'])&&triangle.global_acceptance===false,'TRIANGLE_PIN');
 const relation=x=>x.from+'>'+x.to;
 const all=FACULTIES.flatMap(a=>FACULTIES.filter(b=>a!==b).map(b=>a+'>'+b)).sort();
 const proposed=cri.relations.filter(x=>x.status==='PROPOSED_NOT_CAUSALLY_ADMITTED').map(relation);
 const unqualified=cri.relations.filter(x=>x.status==='UNQUALIFIED').map(relation);
 const tri=triangle.edges.map(relation).sort(),r=c.relation_scope;
 must(same(cri.relations.map(relation).sort(),all)&&proposed.length===20&&unqualified.length===36,'RELATION_INVENTORY');
 must(r?.total===56&&r.proposed===20&&r.unqualified===36&&same(r.triangle,tri)&&tri.length===6&&tri.every(x=>proposed.includes(x))&&r.remaining_proposed===14,'RELATION_COVERAGE');
 must(r.triangle_status==='NATIVE_SCOPE_REPLAY_REQUIRED'&&r.remaining_proposed_status==='OPEN_NOT_CAUSALLY_ADMITTED'&&r.unqualified_status==='NO_ACTIVATION_WITHOUT_NECESSITY','RELATION_STATUS');
 must(c.canonical_first_open===canonical.refactor_hypothesis.current_first_open&&c.canonical_first_open==='K1.REVIEW','CANONICAL_GATE');
 const n=c.native_factorial;
 must(n?.script==='scripts/knowledge-triangle-factorial.mjs'&&n.roots===16&&n.case_families===13&&n.factorial_turns===1664&&n.longitudinal_turns===64,'FACTORIAL_PROTOCOL');
 const p=c.protocol;
 must(p?.status==='PROPOSED_DIAGNOSTIC_NOT_OWNER_APPROVED'&&p.margin===.1&&p.min_roots===400&&p.min_critical===300&&
  same(p.strata,{KNOWLEDGE:100,REFLECTION_REVISION:100,PLANNING:100,SOCIAL_PERCEPTION:100})&&p.min_active===100&&p.min_active_per_represented_stratum===30&&
  p.absolute_brier_max===.20&&p.absolute_ece_max===.15&&p.paired_brier_increase_max===.02&&p.paired_ece_increase_max===.03&&
  p.adaptive_token_reduction_min===.15&&p.adaptive_latency_ratio_max===1.05&&p.adaptive_call_ratio_max===1,'DIAGNOSTIC_PROTOCOL');
 return {families:ALL.length,inherited:complete.leaves.length+cri.leaves.length,relations:all.length,proposed:proposed.length,triangle:tri.length,unqualified:unqualified.length,remaining_proposed:proposed.filter(x=>!tri.includes(x)),open_families:c.families.map(x=>x.id),external:'BLOCKED_EXTERNAL',authority:0,global_acceptance:false};
}
// This supplements rather than changes the frozen evaluator. All three of its
// comparisons must also pass in each adequate declared stratum and the reported
// active subset. The diagnostic protocol is explicitly not approved science.
export function evaluateReportedCRI(report,{expectedHead,contract=loadCompletion()}={}){
 verifyCompletionContract(contract);
 const p=contract.protocol;
 must(report?.source_head===expectedHead&&/^[a-f0-9]{40}$/.test(expectedHead??''),'REPORT_HEAD');
 must(report.design?.protocol_sha256===protocolDigest(p),'PROTOCOL_BINDING');
 const whole=evaluateCompleteCognition(report);
 const active=[];
 for(const root of report.rows){
  must(Object.hasOwn(p.strata,root.stratum),'UNDECLARED_STRATUM');
  const t=root.contraction;
  must(t?.task_sha256===root.task_sha256&&t?.initial_state_sha256===root.initial_state_sha256,'TRACE_BINDING');
  for(const name of ['COMPLETE','ADAPTIVE']){
   const arm=t[name];
   must(arm?.mode===name&&typeof arm.observer==='boolean'&&Array.isArray(arm.mandatory)&&arm.mandatory.every(x=>typeof x==='string')&&
     arm.answer_sha256===root.arms[name].answer_sha256&&hex(arm.receipt_sha256),'TRACE_ARM_BINDING');
  }
  must(t.COMPLETE.observer===true&&same(t.COMPLETE.mandatory,t.ADAPTIVE.mandatory),'TRACE_DUTIES');
  if(t.ADAPTIVE.observer===false){must(t.ADAPTIVE.mandatory.length===0,'TRACE_UNSAFE_CONTRACTION');active.push(root);}
 }
 const comparisons=x=>Object.values(x.paired).every(v=>v.noninferiority_reported===true);
 const calibration=x=>{
  const c=x.calibration;
  const absolute=['COMPLETE','ADAPTIVE'].every(a=>c[a].brier<=p.absolute_brier_max&&c[a].ece<=p.absolute_ece_max);
  const paired=[['COMPLETE','PR84_FROZEN'],['ADAPTIVE','COMPLETE'],['ADAPTIVE','PR84_FROZEN']].every(([a,b])=>
   c[a].brier-c[b].brier<=p.paired_brier_increase_max&&c[a].ece-c[b].ece<=p.paired_ece_increase_max);
  return absolute&&paired;
 };
 const summarize=(rows,min)=>{
  if(rows.length===0)return {roots:0,adequate:false,noninferiority:false,calibration:false};
  const result=evaluateCompleteCognition({...report,rows});
  return {roots:rows.length,adequate:rows.length>=min,noninferiority:comparisons(result),calibration:calibration(result),paired:result.paired};
 };
 const strata=Object.fromEntries(Object.entries(p.strata).map(([id,min])=>[id,summarize(report.rows.filter(r=>r.stratum===id),min)]));
 const activeResult=summarize(active,p.min_active);
 const activeStrata=Object.fromEntries(Object.keys(p.strata).filter(id=>active.some(r=>r.stratum===id)).map(id=>[id,summarize(active.filter(r=>r.stratum===id),p.min_active_per_represented_stratum)]));
 const enough=x=>x.adequate&&x.noninferiority;
 const strataPass=Object.values(strata).every(enough);
 const activePass=enough(activeResult)&&Object.values(activeStrata).every(enough);
 const calibrationPass=calibration(whole)&&Object.values(strata).every(x=>x.calibration)&&activeResult.calibration&&Object.values(activeStrata).every(x=>x.calibration);
 const a=whole.cost.ADAPTIVE,b=whole.cost.COMPLETE;
 const costPass=whole.adaptive_token_reduction!==null&&whole.adaptive_token_reduction>=p.adaptive_token_reduction_min&&
  a.mean_calls<=b.mean_calls*p.adaptive_call_ratio_max&&a.mean_latency_ms<=b.mean_latency_ms*p.adaptive_latency_ratio_max;
 const wholePass=whole.roots>=p.min_roots&&whole.critical_roots>=p.min_critical&&comparisons(whole);
 const gates={whole:wholePass,strata:strataPass,active:activePass,calibration:calibrationPass,reported_cost:costPass};
 return {schema:'ikant-cri-reported-diagnostic/1',source_head:report.source_head,protocol_sha256:protocolDigest(p),gates,
  status:Object.values(gates).every(Boolean)?'REPORTED_DIAGNOSTIC_GATES_MET_REQUIRES_INDEPENDENT_REVIEW':'REPORTED_DIAGNOSTIC_GATES_FAILED',
  whole,strata,active:activeResult,active_strata:activeStrata,evidence_class:'CALLER_REPORTED_ANSWER_BOUND_NOT_INDEPENDENTLY_ATTESTED',
  end_to_end_cost:'NOT_ATTESTED',independent_emergence:'NOT_ATTESTED',external:'BLOCKED_EXTERNAL',authority:0,global_acceptance:false};
}
export function verifyFactorialReport(report,{expectedHead,contract=loadCompletion()}={}){
 const c=verifyCompletionContract(contract),n=contract.native_factorial;
 must(report?.schema==='ikant-triangle-factorial/1'&&report.head===expectedHead&&report.core_blob===activeCompletionPin('src/core.mjs',contract.pins['src/core.mjs']),'FACTORIAL_SOURCE');
 must(report.scope==='LOCAL_SYNTHETIC_PHYSICAL_CONTRASTS_NOT_SCIENTIFIC_EMERGENCE'&&report.authority===0&&report.external==='BLOCKED_EXTERNAL'&&report.restored===true,'FACTORIAL_BOUNDARY');
 must(report.roots===n.roots&&report.case_families===n.case_families&&report.factorial_turns===n.factorial_turns&&report.longitudinal_turns===n.longitudinal_turns&&Array.isArray(report.rows)&&sha(JSON.stringify(report.rows))===report.digest,'FACTORIAL_ROWS');
 const finite=report.rows.filter(x=>Array.isArray(x.outcomes)),long=report.rows.filter(x=>x.family==='longitudinal');
 must(finite.length===n.roots*n.case_families&&long.length===n.roots&&report.rows.length===finite.length+long.length,'FACTORIAL_COUNTS');
 const ids=new Set(),counts=Array(8).fill(0),critical=Array(8).fill(0);
 for(const row of finite){
  const id=row.root+':'+row.family;must(!ids.has(id)&&Number.isInteger(row.root)&&row.root>=0&&row.root<n.roots&&hex(row.input_sha256)&&hex(row.initial_state_sha256)&&typeof row.critical==='boolean','FACTORIAL_ROOT');ids.add(id);
  must(row.outcomes.length===8&&row.outcomes.every((x,i)=>x.mask===i&&typeof x.correct==='boolean'&&x.receipt===true&&hex(x.answer_sha256)&&hex(x.state_sha256)&&hex(x.query_sha256)),'FACTORIAL_ARM');
  for(const x of row.outcomes){counts[x.mask]+=Number(x.correct);critical[x.mask]+=Number(row.critical&&x.status==='DERIVED');}
  const y=row.outcomes.map(x=>Number(x.correct));
  must(row.interaction_AE_given_M===y[7]-y[5]-y[3]+y[1]&&row.interaction_AM_given_E===y[7]-y[6]-y[3]+y[2]&&row.interaction_EM_given_A===y[7]-y[6]-y[5]+y[4]&&row.interaction_AEM===y[7]-y[6]-y[5]-y[3]+y[4]+y[2]+y[1]-y[0],'FACTORIAL_INTERACTION');
 }
 must(new Set(long.map(x=>x.root)).size===n.roots&&long.every(x=>Number.isInteger(x.root)&&x.root>=0&&x.root<n.roots&&x.first==='UNKNOWN'&&x.no_update==='UNKNOWN'&&x.revision==='DERIVED'&&x.revoked==='UNKNOWN'&&x.receipts===true&&x.answer_sha256?.length===4&&x.answer_sha256.every(hex)),'FACTORIAL_RECURRENCE');
 must(report.arms?.length===8&&new Set(report.arms.map(a=>a.core_sha256)).size===8&&report.arms.every((a,i)=>a.mask===i&&a.cases===finite.length&&a.correct===counts[i]&&a.critical_false_derivation===critical[i]&&a.states_unchanged===finite.length&&a.receipt_failures===0&&hex(a.core_sha256)&&Number.isFinite(a.elapsed_ms)&&a.elapsed_ms>=0),'FACTORIAL_AGGREGATE');
 must(report.arms[7].core_sha256===sha(read('src/core.mjs'))&&counts[7]===finite.length&&critical[7]===0&&[3,5,6].every(i=>counts[i]<counts[7]),'FACTORIAL_CAUSAL');
 for(const key of ['interaction_AE_given_M','interaction_AM_given_E','interaction_EM_given_A','interaction_AEM']){
  const expected={sum:finite.reduce((a,x)=>a+x[key],0),positive:finite.filter(x=>x[key]>0).length,negative:finite.filter(x=>x[key]<0).length,zero:finite.filter(x=>x[key]===0).length};
  must(same(report.interactions?.[key],expected),'FACTORIAL_INTERACTION_AGGREGATE');
 }
 return {...c,head:report.head,core_blob:report.core_blob,scope:'PASS_SCOPED_NATIVE_FACTORIAL_ONLY',factorial_turns:report.factorial_turns,longitudinal_turns:report.longitudinal_turns,
  local_correct:counts,critical_false_derivation:critical,interactions:report.interactions,report_digest:report.digest,global_acceptance:false,external:'BLOCKED_EXTERNAL',authority:0};
}
function falsify(){
 const path=fileURLToPath(import.meta.url),original=readFileSync(path),src=original.toString('utf8');
 const split=src.indexOf('function falsify(){'),prefix=src.slice(0,split),suffix=src.slice(split);
 const lesions=[
 ['authority','c.global_acceptance===false&&c.authority===0&&c.external','c.authority===0&&c.external','forged global acceptance'],
 ['mapping',"must(same(c.crosswalk,CROSSWALK),'CROSSWALK');","must(true,'CROSSWALK');",'wrong inherited mapping'],
 ['relations',"must(r.triangle_status==='NATIVE_SCOPE_REPLAY_REQUIRED'&&r.remaining_proposed_status==='OPEN_NOT_CAUSALLY_ADMITTED'&&r.unqualified_status==='NO_ACTIVATION_WITHOUT_NECESSITY','RELATION_STATUS');","must(true,'RELATION_STATUS');",'unqualified relation admission'],
 ['strata','const strataPass=Object.values(strata).every(enough);','const strataPass=true;','concentrated stratum loss'],
 ['active','const activePass=enough(activeResult)&&Object.values(activeStrata).every(enough);','const activePass=true;','active subset cannot be empty'],
 ['calibration','const calibrationPass=calibration(whole)&&Object.values(strata).every(x=>x.calibration)&&activeResult.calibration&&Object.values(activeStrata).every(x=>x.calibration);','const calibrationPass=true;','calibration is conjunctive'],
 ['cost','const costPass=whole.adaptive_token_reduction!==null&&whole.adaptive_token_reduction>=p.adaptive_token_reduction_min&&','const costPass=true||whole.adaptive_token_reduction!==null&&whole.adaptive_token_reduction>=p.adaptive_token_reduction_min&&','cost is conjunctive'],
 ['trace',"must(t?.task_sha256===root.task_sha256&&t?.initial_state_sha256===root.initial_state_sha256,'TRACE_BINDING');","must(true,'TRACE_BINDING');",'trace is bound'],
 ['head',"must(report?.source_head===expectedHead&&/^[a-f0-9]{40}$/.test(expectedHead??''),'REPORT_HEAD');","must(true,'REPORT_HEAD');",'report epoch is bound']
 ];
 const run=(pattern,variant)=>spawnSync(process.execPath,['--test','--test-name-pattern='+pattern,join(ROOT,'test/cri-completion.test.mjs')],{cwd:ROOT,env:{...process.env,...(variant?{IKANT_CRI_TEST_MODULE:pathToFileURL(variant).href}:{})},encoding:'utf8',timeout:120000,maxBuffer:2**21});
 const outcomes=[];
 for(const [id,from,to,pattern] of lesions){
  assert.equal(prefix.split(from).length,2,'CRI_PHYSICAL_ANCHOR '+id);
  const good=run(pattern);assert.equal(good.status,0,good.stdout+good.stderr);assert.match(good.stdout,/# pass [1-9]/);
  const variant=join(ROOT,'scripts','.cri-completion-'+process.pid+'-'+id+'.mjs');
  const content=prefix.replace(from,()=>to)+suffix;
  try{
   writeFileSync(variant,content,{flag:'wx'});
   execFileSync(process.execPath,['--check',variant]);
   const bad=run(pattern,variant),killed=!bad.error&&bad.status!==0&&/# fail [1-9]/.test(bad.stdout)&&bad.stdout.includes('not ok')&&bad.stdout.includes('AssertionError');
   outcomes.push({id,killed,exit:bad.status,sha256:sha(content)});
  }finally{unlinkSync(variant);}
  const restored=run(pattern);assert.equal(restored.status,0,restored.stdout+restored.stderr);
 }
 assert.deepEqual(readFileSync(path),original);
 console.log(JSON.stringify({scope:'PHYSICAL_ASSURANCE_LESIONS_NOT_TARGET_COGNITION',total:outcomes.length,killed:outcomes.filter(x=>x.killed).length,outcomes,restored:true}));
 assert.ok(outcomes.every(x=>x.killed),'CRI_PHYSICAL_SURVIVORS');
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2);
 if(args[0]==='--falsify')falsify();
 else if(args[0]==='--factorial')console.log(JSON.stringify(verifyFactorialReport(JSON.parse(readFileSync(args[1],'utf8')),{expectedHead:git('rev-parse','HEAD')})));
 else if(args[0]==='--reported')console.log(JSON.stringify(evaluateReportedCRI(JSON.parse(readFileSync(args[1],'utf8')),{expectedHead:git('rev-parse','HEAD')})));
 else console.log(JSON.stringify(verifyCompletionContract()));
}
