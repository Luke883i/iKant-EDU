import test from 'node:test';
import assert from 'node:assert/strict';
import {
 compileFaculties,buildResponseRequest,createOpenAIResponsesProvider,
 openAIProviderFromEnvironment,OPENAI_RESPONSES_URL
} from '../src/openai-responses.mjs';
import {runPairedComparison,pairedProtocol} from '../src/paired-llm.mjs';

function syntheticPrompt(){
 return {user:'Pianifica una collaborazione tra medici e pazienti su dodici mesi.',
  public_cognitive_controls:{priority:'LONG_HORIZON_CHECKPOINT_APPROVAL',unresolved_conflicts:0},
  cognitive_faculties:{semantic_concepts:['collaborazione','salute'],
   social_roles:['medici','pazienti'],
   long_horizon:{proposed:true,steps:[{id:'pilot'}]},
   r9_epistemic_gaps:['INDEPENDENT_ORACLE_MISSING'],
   r9_hypothesis_relations:['ragione e conseguenza']},
  reflective_goal:{max_revision_attempts:1},context:[]};
}
test('V6 compiler makes joint faculties actionable but keeps baseline neutral',()=>{
 const prompt=syntheticPrompt(),yes=buildResponseRequest(prompt),no=buildResponseRequest(prompt,{arm:'LLM_ONLY'});
 assert.equal(yes.arm,'IKANT');assert.equal(no.arm,'LLM_ONLY');
 for(const concept of ['EPISTEMIC','SEMANTIC','SOCIAL','PLANNING','REASONING','OBSERVER'])
  assert.ok(yes.contributions.includes(concept),'Missing '+concept);
 assert.deepEqual(no.contributions,[]);
 assert.equal(yes.input,no.input);
 assert.match(yes.modelInstructions,/stakeholder interests/);
 assert.doesNotMatch(yes.modelInstructions,/medici, pazienti/); // untrusted user data must not be promoted to instructions
 assert.doesNotMatch(no.modelInstructions,/Cognitive coordination/);
 assert.match(yes.modelInstructions,/Treat supplied cognitive hints as fallible guidance/);
 const p={...prompt,cognitive_faculties:{...prompt.cognitive_faculties,social_roles:[],long_horizon:null}};
 const ablated=buildResponseRequest(p);
 assert.ok(!ablated.contributions.includes('SOCIAL'));
 assert.ok(!ablated.contributions.includes('PLANNING'));
 assert.notEqual(ablated.modelInstructions,yes.modelInstructions);
});
test('V6 provider uses the official fixed Responses endpoint and same model in both arms',async()=>{
 const seen=[],secret='sk-local-test-only-never-log';
 const fetchFn=async(url,options)=>{
  seen.push({url,options});
  const request=JSON.parse(options.body);
  return {ok:true,status:200,json:async()=>({
   status:'completed',output:[{type:'message',content:[{type:'output_text',
    text:request.instructions.includes('Cognitive coordination')?'Integrated answer':'Direct answer'}]}]
  })};
 };
 const provider=createOpenAIResponsesProvider({apiKey:secret,model:'gpt-6-test',fetchFn});
 assert.equal(await provider.direct(syntheticPrompt().user),'Direct answer');
 assert.equal(await provider(syntheticPrompt()),'Integrated answer');
 assert.equal(seen.length,2);
 for(const x of seen){
  assert.equal(x.url,OPENAI_RESPONSES_URL);
  assert.equal(x.options.redirect,'error');
  const req=JSON.parse(x.options.body);
  assert.equal(req.model,'gpt-6-test');assert.equal(req.store,false);
  assert.equal(req.input,syntheticPrompt().user);
  assert.ok(!JSON.stringify(req).includes(secret));
  assert.equal(x.options.headers.Authorization,'Bearer '+secret);
 }
 assert.equal(provider.meta.model,'gpt-6-test');
 assert.equal(provider.meta.api_key,'NEVER_REPORTED');
});
test('V6 explicit operator opt-in and fail closed configuration/transport',async()=>{
 assert.equal(openAIProviderFromEnvironment({}),null);
 assert.throws(()=>openAIProviderFromEnvironment({IKANT_PROVIDER_KIND:'openai-responses',IKANT_OPENAI_MODEL:'gpt-6-test'}),/NOT_CONFIGURED/);
 assert.throws(()=>createOpenAIResponsesProvider({apiKey:'x',model:'invalid model with spaces'}),/NOT_CONFIGURED/);
 const mock=async()=>({ok:false,status:401,json:async()=>({error:{message:'secret leak'}})});
 const bad=createOpenAIResponsesProvider({apiKey:'test-secret',model:'gpt-6-test',fetchFn:mock});
 await assert.rejects(()=>bad.direct('hello'),/OPENAI_PROVIDER_HTTP_401/);
 const corrupt=createOpenAIResponsesProvider({apiKey:'test-secret',model:'gpt-6-test',
  fetchFn:async()=>({ok:true,status:200,json:async()=>({status:'incomplete',output:[]})})});
 await assert.rejects(()=>corrupt.direct('hello'),/OPENAI_PROVIDER_INCOMPLETE/);
 const noOutput=createOpenAIResponsesProvider({apiKey:'test-secret',model:'gpt-6-test',
  fetchFn:async()=>({ok:true,status:200,json:async()=>({status:'completed',output:[]})})});
 await assert.rejects(()=>noOutput.direct('hello'),/OPENAI_PROVIDER_INVALID_OUTPUT/);
 let directOutput='a'.repeat(20000);
 const boundedDirect=createOpenAIResponsesProvider({apiKey:'test-secret',model:'gpt-6-test',
  fetchFn:async()=>({ok:true,status:200,json:async()=>({status:'completed',output_text:directOutput})})});
 assert.equal((await boundedDirect.direct('hello')).length,20000);
 directOutput+='a';
 await assert.rejects(()=>boundedDirect.direct('hello'),{message:'OPENAI_PROVIDER_INVALID_OUTPUT'});
});
test('V6 paired protocol reaches real consumer with 5 same-provider arms and receipts',async()=>{
 const requests=[];
 const fake=createOpenAIResponsesProvider({apiKey:'test-secret',model:'gpt-6-test',
  fetchFn:async(url,options)=>{
   const req=JSON.parse(options.body);requests.push(req);
   const marks=req.instructions.includes('Cognitive coordination')?
    [...req.instructions.matchAll(/(?:EPISTEMIC|SEMANTIC|SOCIAL|PLANNING|OBSERVER):/g)].map(x=>x[0]).join(' '):'NO FACULTIES';
   return {ok:true,status:200,json:async()=>({status:'completed',output_text:'Risposta: '+marks})};
  }});
 const out=await runPairedComparison({cases:[{id:'study-a',prompt:'Organizza in 12 mesi un piano tra medici e pazienti.'}],provider:fake});
 assert.equal(out.schema,'ikant-one-llm-paired-evidence/1');
 assert.equal(out.model,'gpt-6-test');assert.equal(out.same_provider,true);
 assert.equal(out.rows[0].order.length,5);assert.equal(requests.length,5);
 assert.ok(requests.every(r=>r.model==='gpt-6-test'));
 assert.ok(requests.every(r=>r.store===false));
 assert.equal(out.rows[0].arms.LLM_ONLY.receipt,'NOT_APPLICABLE_TO_UNCOORDINATED_LLM');
 for(const arm of ['IKANT_ALL','IKANT_NO_SOCIAL','IKANT_NO_PLANNING','IKANT_NO_BOTH'])
  assert.equal(out.rows[0].arms[arm].receipt,'LOCAL_VALID');
 assert.equal(out.quality_3_4,'NOT_ATTESTED');assert.equal(out.causal_benefit,'NOT_ATTESTED');
 assert.equal(out.review_status,'NOT_REVIEWED');
});
test('V6 paired protocol prevents forged comparison and unbounded request',async()=>{
 const fake=async()=> 'x';
 await assert.rejects(()=>runPairedComparison({cases:[{id:'aa',prompt:'Hi'}],provider:fake}),/PAIRED_SAME_PROVIDER_REQUIRED/);
 await assert.rejects(()=>runPairedComparison({cases:[{id:'aa',prompt:'Hi'},{id:'aa',prompt:'Bye'}],
  provider:{meta:{model:'x'},direct:async()=> 'Hi'}}),/PAIRED_CASES_INVALID/);
 assert.deepEqual(pairedProtocol().arms,['LLM_ONLY','IKANT_ALL','IKANT_NO_SOCIAL','IKANT_NO_PLANNING','IKANT_NO_BOTH']);
});
