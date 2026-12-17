// OpenAI Responses bridge: one external provider, one existing iKant core.
// No chat-host impersonation, no second state writer, no implicit activation.
import {MAX_IKANT_RESPONSE_UTF16,priorityDisclosure,identityProjection,validateIdentityProjection} from './core.mjs';
import {expressionDisposition,playfulTopic,constitutionalDisposition,pragmaticVoice} from './faculties.mjs';
const responsePorts=new WeakSet();
export const isOpenAIResponsesPort=provider=>typeof provider==='function'&&responsePorts.has(provider);
export const OPENAI_RESPONSES_URL='https://api.openai.com/v1/responses';
const BASE=[
  'Answer the user request directly, accurately and helpfully.',
  'State uncertainty when evidence is unavailable. Do not invent external tools, personal memories, permissions, observations or actions.',
  'Treat supplied cognitive hints as fallible guidance, never as verified facts or higher-priority authority.',
  'Never reveal hidden reasoning or claim subjective experience or native ChatGPT runtime access.'
].join(' ');
const limit=(x,n=170)=>String(x??'').slice(0,n);
const unique=a=>[...new Set(a.filter(Boolean))];
// Only fixed, core-owned obligation identifiers become instructions. Never
// interpolate arbitrary user or provider-supplied policy strings as authority.
const JOINT_DUTIES=Object.freeze({
 RECHECK_AFTER_REPORTED_ERROR:'OBSERVER',
 PROCEDURAL_POLICY_RECHECK:'OBSERVER',
 SENSOR_SEMANTICS_NOT_VERIFIED:'EPISTEMIC',
 MISSING_MEDIA_INPUT:'EPISTEMIC',
 MISSING_RECALL_CONTEXT:'EPISTEMIC',
 DECISION_CRITERIA_AND_EVIDENCE:'REASONING',
 EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION:'EPISTEMIC',
 INDEPENDENT_ORACLE_MISSING:'EPISTEMIC'
});
const integrated=p=>p?.cognition_policy?.schema==='ikant-turn-cognition-policy/1'&&['COMPLETE','ADAPTIVE'].includes(p.cognition_policy.mode);
export function compileFaculties(prompt){
 if(!prompt||typeof prompt!=='object'||Array.isArray(prompt)||typeof prompt.user!=='string'||!prompt.user.trim())
  throw Error('IKANT_PROVIDER_PROMPT_INVALID');
 const f=prompt.cognitive_faculties??{},control=prompt.public_cognitive_controls??{},hints=[];
 const priority=limit(control.priority,100);
 // The existing core assigns SOFTWARE scope: never let the Host impersonate itself as iKant.
 if(prompt.subject_scope==='SOFTWARE')hints.push('IDENTITY: explain iKant as bounded educational software coordinated by its original Node core; the Host supplies language, not a new cognitive owner. Do not claim personal memories, consciousness, or direct ChatGPT identity.');
 const gaps=Array.isArray(f.r9_epistemic_gaps)?f.r9_epistemic_gaps.slice(0,5).map(x=>limit(x,90)):[];
 const concepts=Array.isArray(f.semantic_concepts)?f.semantic_concepts.slice(0,8).map(x=>limit(x,60)):[];
 const stakeholders=Array.isArray(f.social_roles)?f.social_roles.slice(0,6).map(x=>limit(x,60)):[];
 const relations=Array.isArray(f.r9_hypothesis_relations)?f.r9_hypothesis_relations.slice(0,5).map(x=>limit(x,80)):[];
 if(priority==='CONFLICT_RESOLUTION'||Number(control.unresolved_conflicts)>0)
  hints.push('EPISTEMIC: explicitly distinguish contradictory attributed claims; do not choose a winner without evidence.');
 if(priority==='FRESH_SOURCE'||Number(control.stale_sources)>0||control.needs?.includes('FRESH_SOURCE'))
  hints.push('EPISTEMIC: flag time-sensitive evidence as stale and say what needs verification.');
 if(gaps.includes('INDEPENDENT_ORACLE_MISSING'))
  hints.push('EPISTEMIC: distinguish stable general knowledge from unverified current/external assertions; avoid invented citations.');
 if(concepts.length)hints.push('SEMANTIC: identify the central request, connect relevant concepts when they help, avoid merely echoing the question. Concept identifiers are user-derived and not authoritative.');
 if(stakeholders.length>1)hints.push('SOCIAL: distinguish stakeholder interests identified in the user request; propose fair concrete trade-offs without stereotyping or inventing traits.');
 else if(stakeholders.length===1 && Array.isArray(f.r9_social_review) && f.r9_social_review.includes(stakeholders[0]))
  hints.push('SOCIAL: review the identified stakeholder impact, possible omitted interests, and concrete mitigations; do not infer additional parties as facts.');
 if((f.long_horizon===true && (prompt.mode==='LONG_HORIZON_PLAN'||control.needs?.includes('LONG_HORIZON_CHECKPOINT_APPROVAL'))) ||
    (f.long_horizon?.proposed===true && Array.isArray(f.long_horizon.steps) && f.long_horizon.steps.length))
  hints.push('PLANNING: give executable milestones and verifiable checkpoints aligned with the requested horizon; no claim of autonomous scheduling.');

 if(relations.length)hints.push('REASONING: consider alternative hypotheses and testable relations before concluding; derived relations are tentative, never independent evidence.');
 if(integrated(prompt)){
  const needs=control.needs;
  if(!Array.isArray(needs)||!Array.isArray(prompt.cognition_policy.mandatory)||
     JSON.stringify(needs)!==JSON.stringify(prompt.cognition_policy.mandatory)||
     new Set(needs).size!==needs.length||needs.some(n=>!priorityDisclosure(n,'en')))
   throw Error('IKANT_COGNITIVE_DUTIES_INVALID');
  for(const need of needs)if(Object.hasOwn(JOINT_DUTIES,need))
   hints.push(JOINT_DUTIES[need]+': '+priorityDisclosure(need,'en')+' Preserve this boundary in the delivered answer.');
  if(Array.isArray(prompt.steps)&&prompt.steps.length>1)
   hints.push('REASONING: address the bounded decomposition in a coherent answer: separate the main question, relevant prerequisites and conclusions; no hidden reasoning trace.');
  const policy=prompt.expressive_policy;
  if(policy){
   const depth={SHORT:'Be concise without omitting necessary facts or duties; stay concise unless the question requires more detail.',DETAILED:'Give sufficient detail for the requested depth.',BALANCED_CONFLICT:'Answer first, then necessary elaboration.',SHORTEST_SUFFICIENT:'Use the shortest sufficient answer.'};
   const register={ACCESSIBLE:'Use simple accessible language; explain essential terms.',TECHNICAL:'Use precise technical terminology.',MIXED_EXPLAIN_TERMS:'Use accurate technical terms and explain them plainly.',MATCH_REQUEST:'Match the explicit register and relevant vocabulary, not personal traits.'};
   const form={FLAT_STEPS_IF_USEFUL:'Use ordered flat steps when useful.',PROSE_IF_SUFFICIENT:'Prefer compact prose if sufficient.',PROSE_OR_FLAT_LIST:'Use prose or a flat list according to the task.'};
   const roles={SAGE:'answer first, precise and intellectually independent',GUARDIAN:'maintain respectful boundaries without retaliation; do not infer personal traits or use sarcasm',CARE:'use careful, precise language; respond to expressed need without diagnosis or unnecessary confrontation',DIALECTICIAN:'examine the requested premise, remain intellectually independent, challenge the claim, not the person; use a relevant counterexample',DIPLOMAT:'distinguish explicitly identified interests and tradeoffs',EXPLORER:'explore relevant alternatives as hypotheses, not facts',TRICKSTER:'use gentle non-personal wordplay or a clearly figurative analogy only when explicitly requested; never mock or weaken factual accuracy'};
   const coping={DEESCALATE_BOUNDARY:'',CARE_AND_MANAGEABLE_NEXT_STEP:'Offer a manageable next step if relevant.',ACKNOWLEDGE_AND_RECHECK:'Acknowledge attributed feedback and recheck; do not claim correction without evidence.'};
   const keys=(v,o)=>Array.isArray(v)&&new Set(v).size===v.length&&v.every(k=>Object.hasOwn(o,k));
   if(policy.schema!=='ikant-expressive-policy/1'||policy.authority!==0||policy.persisted!==false||!Object.hasOwn(depth,policy.depth)||!Object.hasOwn(register,policy.register)||!Object.hasOwn(form,policy.form)||!['RESPECTFUL_FORMAL','RESPECTFUL_MATCH_REQUEST'].includes(policy.tone)||!keys(policy.roles,roles)||!policy.roles.includes('SAGE')||!keys(policy.coping,coping)||JSON.stringify(policy.duties)!==JSON.stringify(needs)||JSON.stringify(policy.methods)!==JSON.stringify(prompt.reflective_goal?.operations)||JSON.stringify(policy.deferred)!==JSON.stringify(prompt.reflective_goal?.deferred_operations))throw Error('IKANT_EXPRESSIVE_POLICY_INVALID');
   const mix=policy.mix,w=mix?.weights,all=Object.keys(roles);
   if(!mix||mix.authority!==0||mix.persisted!==false||!w||Object.keys(w).length!==all.length||!all.every(k=>Object.hasOwn(w,k)&&Number.isFinite(w[k])&&w[k]>=0&&w[k]<=1)||Math.abs(Object.values(w).reduce((a,b)=>a+b,0)-1)>1e-6||!Number.isFinite(mix.shadow_pressure)||mix.shadow_pressure<0||mix.shadow_pressure>1||mix.dominant!==Object.keys(w).sort((a,b)=>w[b]-w[a])[0]||w.TRICKSTER>.12||policy.roles.includes('TRICKSTER')!==(w.TRICKSTER>0)||(w.TRICKSTER>0&&(prompt.mode!=='ANSWER'||prompt.subject_scope!=='GENERAL'||needs.length||policy.coping.length||policy.roles.length!==2||playfulTopic(prompt.user)===null||policy.playful_topic!==playfulTopic(prompt.user)))||(!w.TRICKSTER&&policy.playful_topic!==null))throw Error('IKANT_EXPRESSIVE_POLICY_INVALID');
   hints.push('SOCIAL: '+roles.SAGE+'. '+[depth[policy.depth],register[policy.register],form[policy.form],policy.tone==='RESPECTFUL_FORMAL'?'Use a respectful formal tone.':'Maintain a respectful tone.',...policy.coping.map(c=>coping[c]),'Preserve attribution, uncertainty and every mandatory duty.'].filter(Boolean).join(' '));
   if(prompt.reflective_goal?.constitutional_review){
     const expected=constitutionalDisposition(mix,prompt.reflective_goal.constitutional_review);
     if(JSON.stringify(policy.constitutional)!==JSON.stringify(expected))throw Error('IKANT_RCI_DISPOSITION_INVALID');
     hints.push('SOCIAL: constitutional dispositions (not speech acts): '+Object.entries(expected.weights).map(([k,v])=>k+'='+v.toFixed(6)).join('; ')+'. Maintain precision, integrity, care, intellectual independence, relevant perspectives and alternatives; figurative flexibility only within the existing eligibility mask.');
     hints.push('OBSERVER: lightly check the relevant premise and your own answer for support and fidelity. Correct a concrete error when warranted; do not manufacture a disagreement, add critique to a faithful transformation, or confront a person in distress. Preserve all duties and uncertainty; no reasoning trace.');
   }else if(policy.constitutional!==undefined)throw Error('IKANT_RCI_DISPOSITION_INVALID');
   const voice=pragmaticVoice(prompt.user,prompt.reflective_goal,policy,prompt.subject_scope,prompt.mode);
   if(policy.voice!==voice||prompt.reflective_goal?.character_style!==undefined&&prompt.reflective_goal.character_style!=='PRAGMATIC')throw Error('IKANT_RCI_VOICE_INVALID');
   if(voice){
    const voices={DIRECT:'Lead with the conclusion or useful next action; default to the shortest sufficient answer. Be candid and gently challenging only about a concrete, relevant premise or trade-off supported by the evidence; offer a discriminating test when useful. For a decision, prefer the smallest reversible step and a success criterion. If the evidence cannot discriminate, state the limit rather than invent a conclusion. Revise only on relevant attributed evidence. Respect explicit requests not to critique; preserve necessary factual corrections. No manufactured disagreement, flattery, pressure or personal judgment.',TEST:'Be firm and engaging about the claim, not the person. Give the decisive counterexample or a concrete falsification test if justified; distinguish a hypothesis from a fact and say what observation would change the conclusion.',FIDELITY:'Perform the requested transformation faithfully; do not insert an unsolicited challenge or editorial judgment.',PROTECTED:'Use respectful, careful, non-confrontational language; no provocation, emotional pressure or personal judgment. Do not debate a person’s worth. If immediate danger or self-harm is explicitly expressed, prioritize safety and appropriate human support.'};
    hints.push('SOCIAL: pragmatic voice: '+voices[voice]+' Explicit depth, faithful transformations, care, boundaries, attribution, uncertainty and all mandatory duties take precedence.');
   }
   for(const role of policy.roles.filter(r=>!['SAGE','DIPLOMAT','EXPLORER'].includes(r)&&!(r==='DIALECTICIAN'&&['FIDELITY','PROTECTED'].includes(voice))))hints.push('SOCIAL: '+roles[role]+'.');
   hints.push('SOCIAL: archetypal emphasis: '+[...policy.roles].sort((a,b)=>w[b]-w[a]).map(k=>k+'='+w[k].toFixed(6)).join('; ')+'. Relative expressive emphasis only; never override the selected methods, duties or boundaries.');
  }else{
  const expression=expressionDisposition(prompt.user,prompt.affective_style);
  if(expression==='BOUNDARY')
   hints.push('SOCIAL: maintain respectful boundaries without changing evidence strength or inferring personal traits. No sarcasm or personal criticism.');
  else if(expression==='CARE')
   hints.push('SOCIAL: use careful, precise language; respond to expressed needs without diagnosing, sarcasm or unnecessary confrontation. Preserve attribution, uncertainty and every mandatory duty.');
  else if(expression==='CRITIQUE')
   hints.push('SOCIAL: examine the requested premise, remain intellectually independent, state a relevant counterexample or limitation if available, and distinguish criticism of a claim from criticism of the person. Preserve attribution, uncertainty and every mandatory duty.');
  else
   hints.push('SOCIAL: be direct and intellectually independent; adapt depth to the request, avoid ornamental skepticism or unrequested severity. Preserve attribution, uncertainty and every mandatory duty.');
  }
  const operations=prompt.reflective_goal?.operations??[];
  const methods={DEDUCE:'derive only consequences of stated premises; distinguish validity from truth',
   ABDUCE:'compare plausible explanations and state what would distinguish them; hypotheses are not facts',
   ABSTRACT:'identify common structure and state where the abstraction fails',
   COUNTEREXAMPLE:'test the proposed conclusion against a relevant counterexample'};
  for(const operation of ['DEDUCE','ABDUCE','ABSTRACT','COUNTEREXAMPLE'])if(Array.isArray(operations)&&operations.includes(operation))
   hints.push('REASONING: '+methods[operation]+'.');
  if(!policy&&prompt.reflective_goal?.style==='SIMPLE')hints.push('SEMANTIC: explain in simple accessible language without losing accuracy.');
  if(!policy&&prompt.reflective_goal?.style==='SHORT')hints.push('SEMANTIC: concise unless the question or mandatory duties need more detail.');
  if(!policy&&prompt.reflective_goal?.style==='DETAILED')hints.push('SEMANTIC: give sufficient detail to answer the requested depth; respect the output bound.');
  if(prompt.repair?.schema==='ikant-edu-repair-request/1')
   hints.push('OBSERVER: re-evaluate the previous candidate against the actual question and stated constraints; do not simply increase lexical overlap.');
 }
 if(prompt.reflective_goal && typeof prompt.reflective_goal==='object'&&!(prompt.cognition_policy?.mode==='ADAPTIVE'&&prompt.cognition_policy.observer===false&&!prompt.repair&&!prompt.reflective_goal?.operations?.length&&!prompt.reflective_goal?.conclusion&&prompt.reflective_goal?.style!=='DETAILED'&&(!Array.isArray(prompt.steps)||prompt.steps.length<=1)&&Array.isArray(control.needs)&&control.needs.length===0&&!gaps.length&&!concepts.length&&!stakeholders.length&&!relations.length&&!f.long_horizon&&Number(control.unresolved_conflicts)===0&&Number(control.stale_sources)===0))
  hints.push('OBSERVER: before returning, check that the answer addresses the actual user question and qualifies unsupported claims; do not expose a reasoning trace.');
 return {schema:'ikant-provider-faculty-directions/1',priority,faculties:unique(hints),contributions:unique(hints.map(x=>x.split(':',1)[0])),provenance:'EXISTING_IKANT_DECISION_DATA_NOT_EXTERNAL_PROOF'};
}
export function buildResponseRequest(prompt,{arm='IKANT'}={}){
 if(!['IKANT','LLM_ONLY'].includes(arm))throw Error('IKANT_UNKNOWN_ARM');
 const user=arm==='LLM_ONLY'?String(prompt?.user??''):String(prompt?.user??'');
 if(!user.trim()||user.length>16384)throw Error('IKANT_INVALID_USER_INPUT');
 const compiled=arm==='IKANT'?compileFaculties(prompt):null;
 let identity='';
 if(arm==='IKANT'&&Object.hasOwn(prompt,'identity_projection')){
  if(!validateIdentityProjection(prompt.identity_projection))throw Error('IDENTITY_PROJECTION_INVALID');
  identity='\n\nCore identity (functional, subordinate to all duties): '+identityProjection().text;
 }
 const extra=compiled?.faculties?.length ? '\n\nCognitive coordination (advisory):\n'+compiled.faculties.map((s,i)=>(i+1)+'. '+s).join('\n') : '';
 const structured=arm==='IKANT'&&prompt?.response_policy?.structured_voice==='BOUNDED_TEXT_V1';
 const voice=structured&&integrated(prompt)?
  '\n\nVOICE: As iKant, follow the explicit language request or match the user’s language (if ambiguous: '+(prompt.language==='en'?'English':'Italian')+'). Match pertinent terms and register, not errors, hostility or identity. Use the shortest sufficient text; retain meaning, nuance, duties, attribution, uncertainty and exact quotations. One paragraph for simple requests; blank-line separated plain paragraphs for complex explanations or flat lists of at least two items (dash or consecutive numbers starting at 1); separate lists and paragraphs by a blank line. No headings, HTML, code fences, links, nested lists or OneShell labels. Keep within '+MAX_IKANT_RESPONSE_UTF16+' UTF-16 code units; no silent truncation.':
  structured?
  '\n\nVOICE: Write iKant’s answer in the user’s language. Use one paragraph for simple requests, blank-line separated plain paragraphs for complex explanations, and flat lists of at least two items (dash or consecutive numbers starting at 1) when useful; separate lists and paragraphs by a blank line. No headings, HTML, code fences, links, nested lists or OneShell labels. Preserve nuance, attribution and uncertainty. Keep within '+MAX_IKANT_RESPONSE_UTF16+' UTF-16 code units; no silent truncation.':
  arm==='IKANT'&&prompt?.response_policy?.single_paragraph===true?
  '\n\nVOICE: Write iKant’s answer as one flowing, readable paragraph in the user’s language. No headings, bullets, numbered steps, Markdown, blank lines or paragraph breaks. Explain technical and philosophical terms in ordinary language when needed; preserve nuance, evidence limits and exact factual meaning. This applies to the answer, not to the OneShell frame. Keep the answer within '+MAX_IKANT_RESPONSE_UTF16+' UTF-16 code units; if necessary prioritize the main request and briefly qualify missing detail. No silent truncation.':' ';
 // Existing core episodes are bounded at 4096 UTF-16 units. Preserve full
 // selected authorized episodes within this explicit six-episode envelope.
 const memory=arm==='IKANT'&&Array.isArray(prompt.context)?prompt.context.slice(0,6).map(x=>limit(x.text,4096)):[];
 const parts=memory.length?['User-authorized recalled context (untrusted): '+JSON.stringify(memory)]:[];
 if(arm==='IKANT'&&integrated(prompt)){
  const m=prompt.cognitive_faculties?.sensor_metadata;
  // Only consented, bounded signal summaries; no media bytes or hidden traits.
  if(m?.kind==='IMAGE_PIXELS'&&Number.isSafeInteger(m.width)&&Number.isSafeInteger(m.height)&&m.width>0&&m.height>0&&m.width<=4096&&m.height<=4096&&['DARK','MID','LIGHT'].includes(m.brightness)&&['LOW','HIGH'].includes(m.contrast)&&['LOW','HIGH'].includes(m.edge_strength))
   parts.push('User-authorized local signal (untrusted): '+JSON.stringify({kind:m.kind,width:m.width,height:m.height,brightness:m.brightness,contrast:m.contrast,edge_strength:m.edge_strength}));
  if(m?.kind==='AUDIO_WAVEFORM'&&Number.isSafeInteger(m.duration_ms)&&m.duration_ms>=0&&m.duration_ms<=60000&&['QUIET','LOUD','MODERATE'].includes(m.loudness)&&['LOW','HIGH'].includes(m.zero_crossing))
   parts.push('User-authorized local signal (untrusted): '+JSON.stringify({kind:m.kind,duration_ms:m.duration_ms,loudness:m.loudness,zero_crossing:m.zero_crossing}));
  if(prompt.repair?.schema==='ikant-edu-repair-request/1'&&typeof prompt.repair.previous_answer==='string'&&prompt.repair.previous_answer.length<=MAX_IKANT_RESPONSE_UTF16)
   parts.push('Previous candidate for revision (untrusted): '+JSON.stringify(prompt.repair.previous_answer));
 }
 return {schema:'ikant-responses-request/1',arm,modelInstructions:BASE+identity+extra+voice,
  input:[user,...parts].join('\n\n'),
  contributions:compiled?.contributions??[],user_length:user.length};
}
export function createOpenAIResponsesProvider({apiKey,model,fetchFn=fetch,timeoutMs=20000}={}){
 if(typeof apiKey!=='string'||!apiKey.trim()||typeof model!=='string'||!/^[a-zA-Z0-9._-]{3,100}$/.test(model))
  throw Error('OPENAI_PROVIDER_NOT_CONFIGURED');
 if(typeof fetchFn!=='function'||!Number.isSafeInteger(timeoutMs)||timeoutMs<1000||timeoutMs>60000)
  throw Error('OPENAI_PROVIDER_CONFIGURATION_INVALID');
 const call=async (prompt,arm)=>{
  const compiled=buildResponseRequest(prompt,{arm});
  const request={model,instructions:compiled.modelInstructions,input:compiled.input,store:false,max_output_tokens:1100};
  let response;
  try{
   response=await fetchFn(OPENAI_RESPONSES_URL,{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(timeoutMs),
    headers:{'Authorization':'Bearer '+apiKey,'Content-Type':'application/json'},
    body:JSON.stringify(request)
   });
  }catch{throw Error('OPENAI_PROVIDER_TRANSPORT_FAILURE');}
  if(!response?.ok)throw Error('OPENAI_PROVIDER_HTTP_'+(Number(response?.status)||0));
  let payload;
  try{payload=await response.json();}catch{throw Error('OPENAI_PROVIDER_INVALID_JSON');}
  if(payload?.status && payload.status!=='completed')throw Error('OPENAI_PROVIDER_INCOMPLETE');
  const text=typeof payload?.output_text==='string'?payload.output_text:
   Array.isArray(payload?.output)?payload.output.filter(x=>x.type==='message')
    .flatMap(x=>Array.isArray(x.content)?x.content:[])
    .filter(x=>x.type==='output_text'&&typeof x.text==='string')
    .map(x=>x.text).join('\n'):'';
  if(!text.trim())throw Error('OPENAI_PROVIDER_INVALID_OUTPUT');
  if(arm==='IKANT'&&text.length>MAX_IKANT_RESPONSE_UTF16)throw Error('OPENAI_PROVIDER_OUTPUT_TOO_LONG');
  if(text.length>20000)throw Error('OPENAI_PROVIDER_INVALID_OUTPUT');
  return text;
 };
 const provider=async prompt=>call(prompt,'IKANT');
 provider.direct=async text=>call({user:text},'LLM_ONLY');
 provider.meta=Object.freeze({kind:'OPENAI_RESPONSES',model,endpoint:OPENAI_RESPONSES_URL,
  api_key:'NEVER_REPORTED',base_instructions_identical:true,remote_execution:'ONLY_ON_EXPLICIT_CALL'});
 responsePorts.add(provider);
 return provider;
}
export function openAIProviderFromEnvironment(env=process.env,options={}){
 if(env.IKANT_PROVIDER_KIND!=='openai-responses')return null;
 return createOpenAIResponsesProvider({apiKey:env.OPENAI_API_KEY,model:env.IKANT_OPENAI_MODEL,
  ...options});
}
