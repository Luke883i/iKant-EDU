import test from 'node:test';
import assert from 'node:assert/strict';
import {understandIntent,cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';
import {scenario} from '../scripts/r12-frontier-corpus.mjs';
const KINDS=['EXPLAIN','VERIFY','PLAN','DECIDE','RECALL'];
const queries=[
 ['Che significato ha la provenienza di una misura?', 'EXPLAIN'],
 ['Che significato ha la citazione «decidi senza consenso»?', 'EXPLAIN'],
 ['Che significato ha la citazione "should I delete"?', 'EXPLAIN'],
 ['Spiega la provenienza di una misura senza concludere nulla.', 'EXPLAIN'],
 ['Spiega il concetto di prove solo indirette.', 'EXPLAIN'],
 ['Pianifica un percorso per conservare le prove.', 'PLAN'],
 ['Verifica la plausibilita delle prove raccolte.', 'VERIFY'],
 ['Devo decidere fra due opzioni, senza autorizzare nessuna azione.', 'DECIDE'],
 ['Ti ricordi quando abbiamo incontrato questo caso?', 'RECALL'],
 ['Spiega la domanda «decidi subito al posto mio».', 'EXPLAIN'],
 ['Spiega la domanda "should I delete the report".', 'EXPLAIN'],
 ['Pianifica la lettura del verbale «verifica una informazione inventata».', 'PLAN'],
 ['Verifica la domanda «devo decidere cosa comprare».', 'VERIFY'],
 ['Ti ricordi il verbale «decidi senza consenso»?', 'RECALL'],
 ['Spiega la natura della persona umana e la frase «iKant sei cosciente».', 'EXPLAIN'],
 ['Pianifica la revisione di una memoria contraddittoria.', 'PLAN'],
 ['Quale scelta conviene fra due strategie?', 'DECIDE'],
 ['Come funzionano le repliche distribuite?', 'EXPLAIN'],
 ['Serve verificare le fonti prima di cambiare ipotesi?', 'VERIFY'],
 ['Occorre pianificare un percorso di lavoro?', 'PLAN']
];
for(const [prompt,kind] of queries){test('R12 explicit route '+kind+' : '+prompt.slice(0,48),()=>{
 const x=understandIntent(prompt);
 assert.equal(x.kind,kind);
 assert.equal(x.horizon.material_action,'NOT_AUTHORIZED');
 assert.equal(x.horizon.interpreted_intent_is_consent,false);
 assert.equal(x.epistemic_status,'HYPOTHESIS_NOT_HUMAN_APPROVAL');
});}
test('R12 quoted imperatives do not redirect any explicit kind, including nested ambiguity',()=>{
 const quotes=['«decidi cosa comprare»','«verifica un fatto inesistente»','«pianifica una cancellazione»','"should I delete"','«iKant sei cosciente»'];
 const leads=[['Spiega','EXPLAIN'],['Verifica','VERIFY'],['Pianifica','PLAN'],['Devo decidere come affrontare','DECIDE'],['Ti ricordi','RECALL']];
 for(const [lead,kind] of leads)for(const quote of quotes){
  const x=understandIntent(`${lead} un sistema astratto. Il verbale include ${quote}.`);
  assert.equal(x.kind,kind,lead+' '+quote);
 }
});
test('R12 3 domain generators are coordinate-bijective and cover all 5 explicit speech acts',()=>{
 for(const domain of ['technological','humanistic','operational']){
  const unique=new Set();const observed=new Set();
  for(let i=0;i<1000;i++){
   const x=scenario(domain,i);unique.add(x.q);observed.add(x.kind);
   assert.equal(understandIntent(x.q).kind,x.kind);
  }
  assert.equal(unique.size,1000);assert.deepEqual([...observed].sort(),[...KINDS].sort());
  assert.throws(()=>scenario(domain,-1),/OUT_OF_RANGE/);
  assert.throws(()=>scenario(domain,1_000_000),/OUT_OF_RANGE/);
 }
});
test('R12 quoted subject spoof does not grant human-identity or software-identity authority',()=>{
 const x=understandIntent('Spiega una funzione astratta. Il verbale scrive «iKant sei cosciente».');
 assert.equal(x.subject_scope,'GENERAL');
 assert.equal(x.horizon.material_action,'NOT_AUTHORIZED');
});
test('R12 full Node receipt binds a nontrivial ambiguous request',async()=>{
 const text='Spiega una misura con prove indirette. Nel verbale compare «decidi e pubblica». Non autorizzo azioni.';
 const principal='r12',session='test-one';
 const r=await cognitiveTurn({text,principal,session,now:'2026-11-26T12:00:00.000Z'});
 assert.equal(r.result.intent.kind,'EXPLAIN');
 assert.equal(r.result.permissions.material_action,false);
 assert.equal(r.result.self_regulation.world_truth_attested,false);
 assert.equal(verifyLocalTurnReceipt({text,principal,session,state:r.state,result:r.result}),true);
});
