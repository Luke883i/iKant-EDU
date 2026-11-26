/** Deterministic finite design-space falsification, NOT 100 human participants or LLM evaluations. */
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {isContinuousVoice} from '../src/core.mjs';
import {ONESHELL_BRAND,validateOneShellLogoBytes} from '../src/oneshell-visual.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const canonical=readFileSync(new URL('../assets/branding/ikant-oneshell.png',import.meta.url));
const tampered=Buffer.from(canonical);tampered[tampered.length-15]^=1;
const transports=['INLINE_VERIFIED_PNG','REPOSITORY_RELATIVE','REMOTE_UNPINNED','TITLE_ONLY','INLINE_UNVERIFIED'];
const voices=['NODE_GENERATION_AND_VALIDATION','HOST_POST_EDIT','PROMPT_ONLY','FALLBACK_ONLY','ACCEPT_STRUCTURED'];
const registers=['DUAL_AUDIENCE_PLAIN','ENGINEER_JARGON','HUMANITIES_JARGON','EMPTY_GENERIC'];
function img(t,bytes){
 if(bytes===null)return {visible:false,canonical:false,renderable:false};
 const verified=validateOneShellLogoBytes(bytes).status==='VERIFIED';
 if(t==='TITLE_ONLY')return {visible:false,canonical:false,renderable:true};
 if(t==='REPOSITORY_RELATIVE')return {visible:verified,canonical:verified,renderable:false};
 if(t==='REMOTE_UNPINNED')return {visible:true,canonical:false,renderable:true};
 if(t==='INLINE_UNVERIFIED')return {visible:true,canonical:verified,renderable:true};
 return {visible:verified,canonical:verified,renderable:verified};
}
function voice(v,text){
 if(v==='NODE_GENERATION_AND_VALIDATION')return {accepted:isContinuousVoice(text),host_modifies:false};
 if(v==='HOST_POST_EDIT')return {accepted:true,host_modifies:true};
 if(v==='PROMPT_ONLY'||v==='ACCEPT_STRUCTURED')return {accepted:true,host_modifies:false};
 return {accepted:!text.includes('Affronto'),host_modifies:false};
}
const copy=r=>({
 DUAL_AUDIENCE_PLAIN:{engineer:'Il programma ha registrato questo evento.',humanist:'È la traccia di ciò che il programma ha fatto.',truth:'Una impronta non prova la verità.'},
 ENGINEER_JARGON:{engineer:'Hash e digest attestati.',humanist:'Sha256 attesta il payload.',truth:'digest'},
 HUMANITIES_JARGON:{engineer:'La sostanza dialettica emerge.',humanist:'L’episteme riflessiva assicura consapevolezza.',truth:'certificato'},
 EMPTY_GENERIC:{engineer:'Ok.',humanist:'Ok.',truth:'Ok.'}
})[r];
const scenarios=[
 {id:'actual_png_embedded',predicate:x=>{const v=img(x.logo,canonical);return v.visible&&v.canonical&&v.renderable&&sha(canonical)===ONESHELL_BRAND.logo_sha256}},
 {id:'tampered_logo_fail_closed',predicate:x=>!img(x.logo,tampered).visible},
 {id:'missing_logo_text_only',predicate:x=>!img(x.logo,null).visible},
 {id:'one_paragraph_accepted',predicate:x=>voice(x.voice,'Sono iKant e rispondo in prosa continua.').accepted},
 {id:'bullets_rejected_before_receipt',predicate:x=>!voice(x.voice,'- Primo punto\n- Secondo punto').accepted},
 {id:'heading_rejected_before_receipt',predicate:x=>!voice(x.voice,'## Risposta\nUna conclusione.').accepted},
 {id:'host_never_rewrites_A',predicate:x=>!voice(x.voice,'Una risposta originale.').host_modifies},
 {id:'engineer_understands_host',predicate:x=>/programma|traccia|registrato/.test(copy(x.register).engineer)&&!/(sha256|payload)/i.test(copy(x.register).engineer)},
 {id:'humanist_understands_host',predicate:x=>/traccia|fatto/.test(copy(x.register).humanist)&&!/(episteme|sha256)/i.test(copy(x.register).humanist)},
 {id:'digest_not_truth',predicate:x=>/non prova la verità/.test(copy(x.register).truth)}
];
export function benchmark(){
 const alternatives=[];
 for(const logo of transports)for(const voice of voices)for(const register of registers){
   const c={logo,voice,register};
   const tests=scenarios.map(s=>({id:s.id,pass:Boolean(s.predicate(c))}));
   alternatives.push({id:[logo,voice,register].join('/'),passed:tests.filter(t=>t.pass).length,failed:tests.filter(t=>!t.pass).map(t=>t.id),eligible:tests.every(t=>t.pass)});
 }
 const eligible=alternatives.filter(x=>x.eligible);
 return {schema:'ikant-oneshell-language-design-search/1',kind:'FINITE_POLICY_SCENARIOS_NOT_INDEPENDENT_HUMAN_SEMANTIC_EVALUATION',
  alternatives_checked:alternatives.length,scenario_count:scenarios.length,actual_policy_scenario_checks:alternatives.length*scenarios.length,
  canonical_logo_sha256:sha(canonical),eligible_count:eligible.length,winner:eligible.length===1?eligible[0].id:null,alternatives};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 const out=benchmark();
 if(process.argv[2]?.startsWith('--out='))writeFileSync(process.argv[2].slice(6),JSON.stringify(out,null,2)+'\n');
 console.log(JSON.stringify({schema:out.schema,alternatives_checked:out.alternatives_checked,actual_policy_scenario_checks:out.actual_policy_scenario_checks,eligible_count:out.eligible_count,winner:out.winner}));
 if(out.eligible_count!==1)process.exitCode=1;
}
