import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {
 ONTOLOGY, classifySubject, cognitiveTurn, initialState,
 verifyLocalTurnReceipt, evaluateCentralCoherence, validateCentralCoherence,
 addEvidence
} from '../src/core.mjs';
import {createMcpRuntime,TOOLS} from '../src/server.mjs';

const specimen=JSON.parse(readFileSync(new URL('../contracts/s2-cognitive-integration-dod.json',import.meta.url),'utf8'));
const checks={
 S2_SRC_01:'S2 root contract',S2_SRC_02:'S2 single owner',S2_SRC_03:'S2 legacy compatibility',
 S2_RUN_01:'S2 subject bounded routing',S2_RUN_02:'S2 subject real answer',
 S2_RUN_03:'S2 feedback prior turn',S2_RUN_04:'S2 feedback request identity',
 S2_RUN_05:'S2 feedback changes later policy',S2_RUN_06:'S2 causal integration',
 S2_RUN_07:'S2 receipt tampering',S2_RUN_08:'S2 MCP actual consumer',
 S2_RUN_09:'S2 source evidence and authority', S2_SRC_04:'S2 neuroscience translation and exclusions',
 S2_RUN_10:'S2 robust referent adversarial corpus',
 S2_RUN_11:'S2 metacognitive monitor: caller score never becomes independently verified accuracy',
 S2_RUN_12:'S2 runtime single-writer', S2_EXT_01:'S2 GitHub CI candidate'
};
const run=(text,opts={})=>cognitiveTurn({text,...opts});
const local=(x,extra={})=>verifyLocalTurnReceipt({state:x.state,result:x.result,text:x.result.intent.original??x.text??'',...extra});

test('S2 root contract: all AND leaves have predeclared oracles and no invented owner',()=>{
 assert.equal(specimen.schema,'ikant-edu-s2-cognitive-integration-dod/1');
 assert.equal(specimen.root,'AND');
 assert.equal(specimen.base_head,'5fdb3aa7517235d5c970a9e387a71c13abe3c7d1');
 assert.equal(specimen.base_tree,'2bccb7c74e4d913b08540c9dc2d1177e64092d4d');
 assert.equal(specimen.writers,1);assert.equal(specimen.new_owners,0);assert.equal(specimen.new_gold,0);
 assert.deepEqual(specimen.leaves.map(x=>x.id).sort(),Object.keys(checks).sort());
 for(const x of specimen.leaves) {
  assert.equal(x.oracle,checks[x.id]);
  assert.ok(['SOURCE','TARGET_RUNTIME','EXTERNAL'].includes(x.kind));
  assert.ok(x.falsifier?.length>15); assert.ok(x.rollback?.length>12);
 }
 assert.equal(ONTOLOGY.gold.length,17);
});

test('S2 single owner: one Node core and one store, no shadow execution',()=>{
 const core=readFileSync(new URL('../src/core.mjs',import.meta.url),'utf8');
 const store=readFileSync(new URL('../src/store.mjs',import.meta.url),'utf8');
 assert.equal([...core.matchAll(/export async function cognitiveTurn\(/g)].length,1);
 assert.equal([...store.matchAll(/export class StateVault\b/g)].length,1);
 assert.doesNotMatch(core,/\b(?:new DatabaseSync|new StateVault|native_chat_delivery:'ATTESTED')\b/);
});

test('S2 legacy compatibility: constitution, 17 Gold, original OneShell A and immovable restrictions',async()=>{
 const text='iKant, chi sei?';const a=await run(text,{requestId:'s2identity'});
 assert.equal(a.result.identity,'iKant');assert.equal(a.result.method,'LOCAL_CONSTITUTION_BOUND_ANSWER');
 assert.equal(a.result.intent.subject_scope,'SOFTWARE');
 assert.equal(a.result.permissions.material_action,false);
 assert.equal(a.result.native_chat_actor,'NOT_ATTESTED');
 assert.equal(verifyLocalTurnReceipt({state:a.state,result:a.result,text}),true);
});

const corpus=[
 ['Sono un uomo, descrivi la mia natura ontologica','HUMAN'],
 ['Quale e la natura di un essere umano?','HUMAN'],
 ['What is my human nature?','HUMAN'],
 ['iKant, descrivi la natura umana','HUMAN'],
 ['Non parlo di iKant, ma della mia natura ontologica','HUMAN'],
 ['iKant, cosa sei?','SOFTWARE'],
 ['La tua complessita genera fenomeni emergenti?','SOFTWARE'],
 ['What are you?','SOFTWARE'],
 ['Confronta la natura di un essere umano e di iKant','MIXED'],
 ['Una persona umana e ChatGPT: quali differenze ontologiche?','MIXED'],
 ['Qual e la natura del diritto?','GENERAL'],
 ['Spiega il metodo scientifico','GENERAL'],
 ['Scrivo "iKant, cosa sei?" come citazione, parla della natura del diritto','GENERAL'],
 ['La frase «sono un uomo» e una citazione sul linguaggio','GENERAL'],
];

test('S2 subject bounded routing: preregistered four-class, quoted, vocative and negated corpus',()=>{
 for(const [text,expected] of corpus){
  const x=classifySubject(text);
  assert.equal(x.scope,expected,text);
  assert.equal(x.authority,0);assert.equal(x.universal_parser,false);
 }
});

test('S2 subject real answer: HUMAN and MIXED never swallowed by self identity',async()=>{
 for(const [text,expected] of corpus.filter(x=>x[1]==='HUMAN'||x[1]==='MIXED')){
  const x=await run(text);
  assert.equal(x.result.intent.subject_scope,expected,text);
  assert.equal(x.result.method,'LOCAL_CONSTITUTION_BOUND_ANSWER');
  assert.doesNotMatch(x.result.answer,/^Sono iKant-EDU:|^Sono iKant, un sistema/);
  assert.equal(verifyLocalTurnReceipt({state:x.state,result:x.result,text}),true);
  assert.equal(x.result.world.phenomenology,'UNKNOWN');
 }
});

test('S2 feedback prior turn: missing, mismatched, replay and before-first rejected',async()=>{
 await assert.rejects(()=>run('x',{feedback:{correct:false,turn:1}}),/prior turn/);
 const a=await run('Spiega la scelta',{requestId:'step1'});
 for(const b of [{correct:false},{correct:false,turn:777},{correct:false,turn:0},
  {correct:false,turn:a.state.turns+1}]){
  await assert.rejects(()=>run('Spiega la scelta',{state:a.state,feedback:b}),/feedback/);
 }
 await assert.rejects(()=>run('x',{state:a.state,requestId:'step1'}),/REQUEST_ID_ALREADY_USED/);
 const noId=await run('Primo turno senza requestId');
 await assert.rejects(()=>run('Secondo turno',{state:noId.state,feedback:{correct:false}}),/explicit target turn/);
});

test('S2 feedback request identity: explicit wrong requestId denied, correct id accepted',async()=>{
 const a=await run('Spiega un concetto',{requestId:'orig1'});
 await assert.rejects(()=>run('Spiega un secondo concetto',{state:a.state,feedback:{correct:false,turn:1}}),/request ID mismatch/);
 await assert.rejects(()=>run('Spiega un secondo concetto',{state:a.state,feedback:{correct:false,turn:1,requestId:'wrong'}}),/request ID mismatch/);
 const b=await run('Spiega un secondo concetto',{state:a.state,feedback:{correct:false,turn:1,requestId:'orig1'},requestId:'next1'});
 assert.equal(b.result.feedback_binding.target_request_id,'orig1');
 assert.equal(b.result.feedback_binding.target_turn,1);
 assert.equal(b.result.feedback_binding.world_observation_attested,false);
 assert.equal(verifyLocalTurnReceipt({state:b.state,result:b.result,text:'Spiega un secondo concetto'}),true);
});

test('S2 feedback changes later policy: same starting state with/without attributed error',async()=>{
 const a=await run('Spiega un concetto',{requestId:'a1'});
 const no=await run('Spiega un secondo concetto',{state:a.state,requestId:'b1'});
 const yes=await run('Spiega un secondo concetto',{state:a.state,requestId:'c1',feedback:{correct:false,turn:1,requestId:'a1'}});
 assert.equal(yes.result.plan.mode,'VERIFY'); assert.notEqual(yes.result.plan.mode,no.result.plan.mode);
 assert.ok(yes.state.self.prediction_error>no.state.self.prediction_error);
 assert.equal(yes.result.evidence.source_distinct_total,no.result.evidence.source_distinct_total);
 assert.equal(yes.result.evidence.verified_external,0);
});

test('S2 causal integration: same-state consumer effects, masking, no false CONTROL',async()=>{
 const x=await run('Scegli una strategia per 12 mesi per il team e i clienti');
 const c=x.result.central_coherence;
 assert.equal(c.baseline_mode,x.result.plan.mode);
 assert.equal(c.contrasts.length,7);
 assert.equal(c.contrasts[1].lesion_mode,'WEIGH_STAKEHOLDERS');
 assert.equal(c.two_by_two_social_planning.both_ablated_mode,'WEIGH_ALTERNATIVES');
 assert.equal(c.two_by_two_social_planning.conditional_social_effect,true);
 assert.equal(validateCentralCoherence(c),true);
 assert.equal(c.full_gold_coverage,false);
 assert.equal(c.control_effect,'UNAVAILABLE');
 assert.equal(c.consciousness_claim,false);
});

test('S2 receipt tampering: subject/feedback/coherence are not independent proof',async()=>{
 const text='Spiega una cosa';const a=await run(text,{requestId:'f1'});
 const text2='Spiega un’altra cosa';
 const b=await run(text2,{state:a.state,requestId:'f2',feedback:{correct:false,turn:1,requestId:'f1'}});
 const fake=structuredClone(b.result);fake.feedback_binding.target_turn=99;
 assert.equal(verifyLocalTurnReceipt({state:b.state,result:fake,text:text2}),false);
 const copy=structuredClone(b.result);copy.receipt.feedback_binding_sha256='0'.repeat(64);
 assert.equal(verifyLocalTurnReceipt({state:b.state,result:copy,text:text2}),false);
 const z=structuredClone(b.result);z.central_coherence.control_effect='CONTROL';
 assert.equal(verifyLocalTurnReceipt({state:b.state,result:z,text:text2}),false);
});

test('S2 MCP actual consumer: original server routes bound Node answers, no new host owner',async()=>{
 const m=createMcpRuntime({principal:'s2_demo',allowFeedback:true});
 try{
  const a=await m.callTool('ikant_turn',{text:'Sono un uomo, descrivi la mia natura ontologica',requestId:'s2-mcp1'});
  assert.equal(a.intent.subject_scope,'HUMAN');
  assert.match(a.answer,/La domanda riguarda la natura umana/);
  assert.equal(a.native_chat_actor,'NOT_ATTESTED');
  assert.equal(a.permissions.material_action,false);
  const feedbackSchema=TOOLS.find(x=>x.name==='ikant_turn').inputSchema.properties.feedback;
  assert.deepEqual(feedbackSchema.required,['correct','turn']);
  assert.ok(feedbackSchema.properties.requestId);
  await assert.rejects(()=>m.callTool('ikant_turn',{text:'Proseguo',requestId:'s2-mcp2',feedback:{correct:false,turn:1,requestId:'wrong'}}),/request ID mismatch/);
  const b=await m.callTool('ikant_turn',{text:'Proseguo',requestId:'s2-mcp2',feedback:{correct:false,turn:1,requestId:'s2-mcp1'}});
  assert.equal(b.feedback_binding.target_turn,1);
  assert.equal(b.feedback_binding.target_request_id,'s2-mcp1');
  assert.equal(b.feedback_binding.world_observation_attested,false);
  assert.equal(b.evidence.verified_external,0);
 }finally{m.vault.close()}
});

test('S2 source evidence and authority: repetition and feedback never certify external facts',async()=>{
 const s=initialState();
 const e=addEvidence(s,{claimId:'a',statement:'Un fatto non verificato',sourceId:'caller1',sourceType:'user'});
 const f=addEvidence(e.state,{claimId:'a',statement:'Un fatto non verificato',sourceId:'caller1',sourceType:'user'});
 assert.equal(f.claim.supports.length,1);
 const a=await run('Spiega un concetto',{state:f.state});
 const b=await run('Spiega un secondo concetto',{state:a.state,feedback:{correct:false,turn:1}});
 assert.equal(b.result.evidence.verified_external,0);
 assert.equal(b.result.permissions.material_action,false);
 assert.equal(b.result.feedback_binding.source,'CALLER_ATTRIBUTED_NOT_WORLD_VERIFIED');
});

test('S2 GitHub CI candidate: local tests cannot self-certify external PR CI',()=>{
 assert.ok(specimen.leaves.find(x=>x.id==='S2_EXT_01'&&x.kind==='EXTERNAL'));
 assert.equal(specimen.ci_gate,'PENDING_GITHUB_ACTIONS_ON_PR_SHA');
});


test('S2 neuroscience translation and exclusions: external claims cannot be promoted by a local file',()=>{
 const paper=readFileSync(new URL('../docs/S2_NEUROSCIENCE_TRANSLATION.md',import.meta.url),'utf8');
 assert.match(paper,/one original core, one writer, no new cognitive owner/i);
 assert.match(paper,/doi:10\.1038\/s41583-026-01081-x/);
 assert.match(paper,/not a measurement of neural mechanisms/i);
 assert.match(paper,/No additional Gold in S2/i);
 assert.equal(specimen.s2_selected_lesion_max,8);
});
