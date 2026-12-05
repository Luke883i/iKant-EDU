import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,mkdtempSync,existsSync,rmSync,writeFileSync,cpSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {buildCognitiveBacklog,renderCognitiveBacklog,createCognitiveBacklogFile} from '../src/cognitive-backlog.mjs';
import {SOURCE_FILES} from '../src/session-bootstrap.mjs';
const head='b267a2821ed525f6ae589abaddf3890f5c021255';
const sha=x=>createHash('sha256').update(x).digest('hex');
const digest=x=>sha(x);
function turn(seq=1,text='Quale stato osserviamo?',contributions=['OBSERVER'],scope='trial:local',answer='Risposta verificabile e prudente.'){
 const ch=Object.fromEntries(['integration_sha256','reflection_sha256','central_coherence_sha256','self_regulation_sha256','feedback_binding_sha256','response_observation_sha256','state_sha256'].map(k=>[k,digest(k+'-'+(k.includes('integration')||k.includes('reflection')||k.includes('state')?seq:1))]));
 const r={evidence_class:'LOCAL_SOFTWARE_SELF_RECEIPT',scope,seq,turn:seq,request_id:'r-'+seq,request_sha256:sha(text),answer_sha256:sha(answer),provider_invoked:true,durable_write:'NOT_ATTESTED_BY_CORE',native_chat_delivery:'NOT_ATTESTED',external_truth:'NOT_ATTESTED',...ch};
 const slots={ESITO:'PASS_SCOPED | RUNTIME_LOCALE_VERIFICATO',A:answer};
 return {github_source:{repository:'Luke883i/iKant-EDU',head,zip_sha256:'a'.repeat(64)},
  host_language_request:{event:'host_language_request',status:'AWAITING_HOST',source_head:head,requestId:r.request_id,session:'local',input:text,contributions,instructions:contributions.map(c=>c+': caution for future checks').join('\n')},
  owner_output:{schema:'ikant-edu-session-host-ingress/1',status:'PASS_SCOPED',owner_status:'PASS_SCOPED',new_turn:true,origin:'SESSION_CHAT_LOCAL_NODE',source_git_head:head,owner_receipt:r,oneshell:{origin:'SESSION_CHAT_LOCAL_NODE',receipt_class:'LOCAL_SOFTWARE_SELF_RECEIPT',slots},visual:{route:'SESSION_CHAT_LOCAL_NODE',header:{logo_status:'VERIFIED'},slots,original_a_sha256:sha(answer)},native_chat_delivery:'NOT_ATTESTED',language_transport:'HOST_CANDIDATE_RELAYED_TO_EXISTING_CORE',mcp_invoked:false}};
}
const clean=()=>[turn(1),turn(2,'Spiega il tuo controllo',['SEMANTIC','OBSERVER'])];
const run=(evidence,extra={})=>buildCognitiveBacklog({evidence,expectedHead:head,...extra});
test('V3 as-is: six actual per-turn roles, distinct evidence classes, no fake cognitive gain',()=>{
 const model=run(clean());
 assert.equal(model.turns.length,2);
 assert.equal(model.turns[1].issues.length,3);
 assert.deepEqual(Object.keys(model.turns[0].as_is),['concetti','riesame','criteri','riscontri','stato','voce']);
 assert.match(model.turns[0].as_is.concetti.observed,/SEMANTIC assente/);
 assert.match(model.turns[1].as_is.concetti.observed,/SEMANTIC presente/);
 assert.match(model.turns[1].as_is.riesame.observed,/OBSERVER presente/);
 assert.match(model.turns[1].as_is.criteri.observed,/0 \/ 2 impronte diverse/);
 assert.match(model.turns[1].as_is.riscontri.observed,/Nessuna correzione esterna verificata/);
 assert.match(model.turns[1].as_is.stato.observed,/Persistenza dichiarata: NOT_ATTESTED_BY_CORE/);
 assert.match(model.turns[1].as_is.voce.observed,/verità esterna NOT_ATTESTED/);
 assert.equal(model.turns[0].issues.length,0);
 assert.equal(Object.hasOwn(model.turns[0],'answer'),false);
 assert.match(model.turns[1].issues[0].evidence_class,/HOST_PROPOSED/);
 assert.equal(model.source_identity.paths,5);
});
test('V3 HTML faithful: original six roles, center, switch, SHA panel, limited issues; no historical data in sanitized template',()=>{
 const html=renderCognitiveBacklog(run(clean()));
 const template=readFileSync(new URL('../assets/cognitive-backlog-template.html',import.meta.url),'utf8');
 assert.doesNotMatch(template,/project-chat-20261126|iKant-20261126-ontology-frontier|Sono iKant-EDU:/);
 for(const phrase of ['Diario cognitivo','core-flow','id="turn1"','id="turn2"','id="rows"','id="proof-items"',
  'Collegare idee','Esaminare i limiti','Mantenere criteri','Legare correzioni','Conservare lo stato','Dare una risposta',
  'Questioni da verificare','Questo turno, dati registrati','Come funziona e cosa prova'])
  assert.ok(html.includes(phrase),'missing prototype feature: '+phrase);
 assert.equal((template.match(/<section aria-label="Questioni da verificare/g)||[]).length,1);
 assert.doesNotMatch(html,/__IKANT_BACKLOG_MODEL_JSON__/);
 assert.match(html,/ANSWERS_REDACTED|NOT_ATTESTED_BY_CORE/);
 assert.match(html,/"answer_sha256"/);
 assert.doesNotMatch(html,/Risposta verificabile e prudente/);
 assert.doesNotMatch(template,/https:\/\/.*?<script/);
 assert.equal(SOURCE_FILES.includes('assets/cognitive-backlog-template.html'),true);
 assert.equal(SOURCE_FILES.includes('src/cognitive-backlog.mjs'),true);
});
test('V3 privacy, output readback and strict no-overwrite',()=>{
 const dir=mkdtempSync(join(tmpdir(),'cb-v3-'));
 try{
  const output=join(dir,'privato.html');
  const out=createCognitiveBacklogFile({evidence:clean(),expectedHead:head,output});
  assert.equal(out.status,'CREATED_SCOPED');
  assert.equal(out.sha256,sha(readFileSync(output)));
  assert.equal(out.content_scope,'ANSWERS_REDACTED');
  assert.throws(()=>createCognitiveBacklogFile({evidence:clean(),expectedHead:head,output}),/EEXIST/);
  const plus=renderCognitiveBacklog(run(clean(),{includeAnswers:true}));
  assert.match(plus,/Risposta verificabile e prudente/);
  const unsafe=renderCognitiveBacklog(run([turn(1,'</script><img src=x onerror=alert(1)>')],{includeQuestion:true}));
  assert.doesNotMatch(unsafe,/<img src=x onerror=alert\(1\)>/);
  assert.match(unsafe,/\\u003c/);
  assert.match(unsafe,/render\(MODEL.turns.length-1\)/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('V3 fail-closed: tampered A, receipt, source, authority, cross scope and false semantic routing',()=>{
 const cases=[];
 const apply=fn=>{const c=structuredClone(clean());fn(c);cases.push(c);};
 apply(c=>c[1].owner_output.visual.slots={...c[1].owner_output.visual.slots,A:'forged'});
 apply(c=>c[1].owner_output.owner_receipt.answer_sha256='0'.repeat(64));
 apply(c=>c[1].owner_output.owner_receipt.integration_sha256='X');
 apply(c=>c[1].host_language_request.input='forged');
 apply(c=>c[1].host_language_request.source_head='0'.repeat(40));
 apply(c=>c[1].owner_output.source_git_head='0'.repeat(40));
 apply(c=>c[1].owner_output.owner_status='NOT_RUN');
 apply(c=>c[1].owner_output.native_chat_delivery='ATTESTED');
 apply(c=>c[1].owner_output.mcp_invoked=true);
 apply(c=>c[1].owner_output.owner_receipt.external_truth='ATTESTED');
 apply(c=>c[1].owner_output.owner_receipt.scope='foreign:session');
 apply(c=>c[1].owner_output.owner_receipt.seq=4);
 apply(c=>c[1].host_language_request.contributions=['SEMANTIC','SEMANTIC']);
 apply(c=>c[1].host_language_request.instructions='No cognitive directives at all');
 apply(c=>c[1].owner_output.visual.header.logo_status='FORGED');
 apply(c=>c[1].owner_output.owner_receipt.durable_write='PERSISTED_BUT_UNPROVEN');
 apply(c=>c[1].owner_output.language_transport='HOST_ONLY');
 apply(c=>c[1].owner_output.owner_receipt.request_id='different');
 apply(c=>c[1]=structuredClone(c[0]));
 for(let i=0;i<cases.length;i++)assert.throws(()=>run(cases[i]),/COGNITIVE_BACKLOG_/,`mutant ${i}`);
 assert.throws(()=>run(clean(),{expectedHead:'0'.repeat(40)}),/COGNITIVE_BACKLOG_/);
 assert.throws(()=>run([]),/COGNITIVE_BACKLOG_/);
 assert.throws(()=>run([turn(1),turn(2),turn(3)]),/COGNITIVE_BACKLOG_/);
});

test('V3 Host owner: original prototype and human authority cannot be replaced by a report',()=>{
 const owner=readFileSync(new URL('../project/COGNITIVE_BACKLOG_PRESENTATION.md',import.meta.url),'utf8');
 const contract=JSON.parse(readFileSync(new URL('../contracts/cognitive-backlog-v3-dod.json',import.meta.url),'utf8'));
 for(const token of ['No seventh OneShell region','six original functions','StateVault writer',
   'SOURCE','TARGET_RUNTIME','EXTERNAL','HOST_PROPOSED','DOCUMENT_NOT_CREATED',
   'original accepted','--include-answers','text-pasted receipt','CI alone closes only scoped software leaves'])
  assert.ok(owner.includes(token),'missing Host owner claim: '+token);
 assert.deepEqual(contract.global_and,['SOURCE','TARGET_RUNTIME','EXTERNAL']);
 assert.equal(contract.source_fidelity.original_six_rows,6);
 assert.equal(contract.metrics.new_cognitive_writers,0);
 assert.equal(contract.metrics.sha_or_scope_mismatch_accepted,0);
});


test('V3 narrative measures actual 0/1/3/7 changes, never infers improved cognition',()=>{
 for(const n of [0,1,3,7]){
  const docs=clean(),prev=docs[0].owner_output.owner_receipt,now=docs[1].owner_output.owner_receipt;
  const keys=['integration_sha256','reflection_sha256','central_coherence_sha256',
    'self_regulation_sha256','feedback_binding_sha256','response_observation_sha256','state_sha256'];
  for(let i=0;i<keys.length;i++)now[keys[i]]=i<n?sha(keys[i]+'-different'):prev[keys[i]];
  const model=run(docs),row=model.turns[1];
  assert.equal(row.trace_comparison.changed_fields.length,n);
  assert.match(row.trace_comparison.summary,new RegExp(n+' / 7'));
  assert.equal(model.epistemic_superiority.paired_quality_gain,'NOT_MEASURED');
  assert.equal(model.epistemic_superiority.paired_decision_gain,'NOT_MEASURED');
  assert.doesNotMatch(renderCognitiveBacklog(model),/Le altre quattro impronte restano identiche/);
 }
});
test('V3 previous directive question cannot invent OBSERVER',()=>{
 const docs=[turn(1,'Turno uno',['PLANNING']),turn(2,'Turno due',['SEMANTIC'])];
 const issue=run(docs).turns[1].issues.find(x=>x.id==='DIRECTIVE_EFFECT');
 assert.ok(issue);assert.match(issue.context,/PLANNING/);assert.doesNotMatch(issue.context,/solo OBSERVER/);
});
test('V3 scientific contract fail-closed before independent paired qualification',()=>{
 const c=JSON.parse(readFileSync(new URL('../contracts/cognitive-backlog-v3-dod.json',import.meta.url),'utf8'));
 assert.equal(c.epistemic_superiority_qualification.acceptance,'NOT_SATISFIED');
 assert.equal(c.epistemic_superiority_qualification.grades.comparative_answer_quality.status,'NOT_MEASURED');
 assert.match(c.post_turn_delivery.metrics.disabled_auto_turn_disposition,/AUTO_DIARY_NOT_ENABLED/);
});

// Execute the actual embedded renderer using a deliberately small DOM double.
// This is an executable JS/initial-selection oracle, not browser certification.
test('Diary renderer opens the current observation, including a one-turn baseline',async()=>{
 const {runInNewContext}=await import('node:vm');
 const make=()=>({children:[],textContent:'',hidden:false,append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},setAttribute(){},addEventListener(){}});
 for(const docs of [[turn(1)],clean()]){
  const html=renderCognitiveBacklog(run(docs));const source=html.split('<script>')[1].split('</script>')[0];const nodes=new Map();const document={getElementById(id){if(!nodes.has(id))nodes.set(id,make());return nodes.get(id)},createElement(){return make()}};
  runInNewContext(source,{document});assert.match(nodes.get('current').textContent,new RegExp('^Turno '+docs.length+' '));assert.equal(nodes.get('rows').children.length,6);assert.equal(nodes.get('turn1').hidden,docs.length===1);
 }
});
