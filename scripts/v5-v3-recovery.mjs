import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const sha = x=>createHash('sha256').update(x).digest('hex');
const EXPECTED_12=['ABS-SRC-01','ABS-RUN-01','ABS-RUN-02','ABS-RUN-03','ABS-RUN-04','ABS-RUN-05','ABS-RUN-06','ABS-RUN-07','ABS-RUN-08','ABS-RUN-09','ABS-EXT-01','ABS-EXT-02'];
const COUNTS={SOURCE:6,TARGET_RUNTIME:34,EXTERNAL:8};
const EXPECTED_TITLES=["Unico metodo negli owner esistenti","Obiettivo astratto e obblighi per ogni input","Deduzione sotto premesse","Abduzione dichiarata e disambiguata","Astrazione con supporto e confini","Analogia senza falsa identità","Confutazione con effetto reale","Budget adattivo e prompt naturale","Osservatore verifica risposta vera nel consumer","Voce naturale per qualunque tema ammissibile","Valutazione semantica cieca su casi nuovi","Parità reale fra chat EDU e MCP"];
const EXPECTED_KINDS=["SOURCE","TARGET_RUNTIME","TARGET_RUNTIME","TARGET_RUNTIME","TARGET_RUNTIME","TARGET_RUNTIME","TARGET_RUNTIME","TARGET_RUNTIME","TARGET_RUNTIME","TARGET_RUNTIME","EXTERNAL","EXTERNAL"];
export function auditV3Recovery(m,{candidate=null,gitEvidence=null}={}){
 if(m?.schema!=='ikant-v3-recovery-evidence/1'||m.truth_status!=='PARTIAL_SOURCE_ONLY'||
    m.source_type!=='RESEARCH_MEMO_NOT_ORIGINAL_JSON'||m.source_sha256!=='289febadf3df076a4cf629a4b2983319b313c73c783634a212ee2e65bb433da3'||
    m.declared?.v2_inherited!==36||m.declared?.v3_added!==12||m.declared?.v3_total!==48||
    m.declared?.categories?.SOURCE!==6||m.declared.categories.TARGET_RUNTIME!==34||m.declared.categories.EXTERNAL!==8||
    m.acceptance!=='BLOCKED_SOURCE'||m.exact_preservation_claim!==false)throw Error('V3_PROVENANCE_MUTATION');
 const known=m.recovered_added_12??[];
 if(known.length!==12||known.some((x,i)=>x.id!==EXPECTED_12[i]||x.kind!==EXPECTED_KINDS[i]||x.title!==EXPECTED_TITLES[i]||x.provenance!=='USER_SUPPLIED_RESEARCH_MEMO'))throw Error('V3_KNOWN_LEAVES_MUTATED');
 if(m.missing_v2_original_json?.count!==36||m.missing_v2_original_json?.ids?.length!==0||
    m.missing_v2_original_json?.status!=='UNAVAILABLE_DO_NOT_INVENT'||
    m.missing_v3_original_json?.status!=='UNAVAILABLE_DO_NOT_INVENT'||
    m.missing_v3_original_json?.sha!==null||m.missing_v3_original_json?.git_commit!==null||
    m.missing_v2_original_json?.sha!==null||m.missing_v2_original_json?.git_commit!==null)throw Error('V3_FAKE_ORIGINAL');
 if(candidate===null)return {status:'BLOCKED_SOURCE',known_ids:EXPECTED_12,known:12,missing:36,total_claimed:48,
   source:'RESEARCH_MEMO_ONLY',source_sha256:m.source_sha256,authentic_identity:'NOT_ATTESTED'};
 const leaves=candidate?.leaves;
 if(!Array.isArray(leaves)||leaves.length!==48||new Set(leaves.map(x=>x.id)).size!==48)
    throw Error('V3_NOT_48_DISTINCT_LEAVES');
 const tally=Object.fromEntries(Object.keys(COUNTS).map(k=>[k,leaves.filter(x=>x.kind===k).length]));
 if(Object.keys(COUNTS).some(k=>tally[k]!==COUNTS[k]))throw Error('V3_CATEGORY_MISMATCH');
 for(const expected of known){
  const x=leaves.find(y=>y.id===expected.id);
  if(!x||x.kind!==expected.kind||!String(x.requirement??x.title??'').trim()||x.owner==null||x.oracle==null)
    throw Error('V3_EXPECTED_NEW_LEAF_MISSING');
 }
 // A candidate's self-declared SHA, filename and title are never enough.
 if(gitEvidence?.kind!=='GIT_OBJECT_REPLAYED'||gitEvidence.verified!==true||
    !/^[a-f0-9]{40}$/.test(gitEvidence.commit??'')||!/^[a-f0-9]{40}$/.test(gitEvidence.blob??''))
  return {status:'CANDIDATE_STRUCTURE_ONLY',known:12,total:48,authentic_identity:'NOT_ATTESTED'};
 return {status:'PROVENANCE_RECHECK_REQUIRED',known:12,total:48,authentic_identity:'NEEDS_INDEPENDENT_SOURCE_AND_SEMANTIC_REVIEW'};
}
export function tryReadOriginalGit({commit,gitPath}={}){
 if(!/^[a-f0-9]{40}$/.test(commit??'')||!/^[-a-zA-Z0-9_./]+\.json$/.test(gitPath??'')||
    gitPath.includes('..')||gitPath.startsWith('/'))throw Error('V3_UNSAFE_GIT_REF');
 try{
  const data=execFileSync('git',['show',commit+':'+gitPath],{encoding:'utf8',timeout:4000,maxBuffer:1024*1024});
  const object=JSON.parse(data);
  const blob=execFileSync('git',['rev-parse',commit+':'+gitPath],{encoding:'utf8',timeout:4000}).trim();
  return {status:'GIT_BLOB_READ',commit,path:gitPath,blob,bytes_sha256:sha(data),object};
 }catch{return {status:'ORIGINAL_GIT_OBJECT_NOT_AVAILABLE',commit,path:gitPath};}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const m=JSON.parse(readFileSync(new URL('../contracts/v3-recovery-accounting.json',import.meta.url)));
 const result=auditV3Recovery(m);
 process.stdout.write(JSON.stringify(result,null,2)+'\n');
 // Informational command succeeds; passing source acceptance is a separate gate.
}
