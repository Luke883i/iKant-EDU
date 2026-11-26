import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {auditV3Recovery} from './v5-v3-recovery.mjs';
const V3_KNOWN=Object.freeze(['ABS-SRC-01','ABS-RUN-01','ABS-RUN-02','ABS-RUN-03','ABS-RUN-04','ABS-RUN-05','ABS-RUN-06','ABS-RUN-07','ABS-RUN-08','ABS-RUN-09','ABS-EXT-01','ABS-EXT-02']);
const asSet=a=>new Set(a);
export function crosswalkAudit({hardening,v3,v4}={}){
 if(hardening?.schema!=='ikant-cora-v5-hardening/1'||hardening.status!=='QUALIFICATION_NOT_PRODUCT_PASS'||
    hardening.source?.v3_declared!==48||hardening.source?.v3_unverified!==36||
    hardening.source?.crosswalk_kind!=='TRACE_LINKS_NOT_IDENTITY'||
    hardening.leaves?.length!==14||new Set(hardening.leaves?.map(x=>x.id)).size!==14||
    hardening.root!=='AND(S1..S3,R1..R7,E1..E4,48v3,26v4)')
   throw Error('V5H_CONTRACT_MUTATED');
 const recovered=auditV3Recovery(v3);
 if(recovered.status!=='BLOCKED_SOURCE'||recovered.known!==12)throw Error('V5H_V3_FAKE_ACCEPTANCE');
 const v4ids=asSet(v4?.leaves?.map(x=>x.id)??[]);
 if(v4ids.size!==26||v4?.inherited_v3_verified_here!==false)throw Error('V5H_V4_SOURCE_MUTATED');
 const mapping=hardening.source.mapping;
 if(Object.keys(mapping??{}).length!==12||V3_KNOWN.some(x=>!Array.isArray(mapping[x])||!mapping[x].length||
    mapping[x].some(target=>!v4ids.has(target))))throw Error('V5H_CROSSWALK_INCOMPLETE');
 if(Object.keys(mapping).some(x=>!V3_KNOWN.includes(x)))throw Error('V5H_FABRICATED_SOURCE_LEAF');
 const kinds={SOURCE:0,TARGET_RUNTIME:0,EXTERNAL:0};
 for(const leaf of hardening.leaves){
  if(!/V5H-(S[1-3]|R[1-7]|E[1-4])$/.test(leaf.id)||!leaf.requirement||
     !leaf.owner||!leaf.oracle||leaf.acceptance!=='UNPROVEN'||!Object.hasOwn(kinds,leaf.kind))
     throw Error('V5H_LEAF_MUTATED');
  kinds[leaf.kind]++;
 }
 if(kinds.SOURCE!==3||kinds.TARGET_RUNTIME!==7||kinds.EXTERNAL!==4)throw Error('V5H_KIND_MISMATCH');
 return {schema:'ikant-v5h-crosswalk-audit/1',status:'BLOCKED_SOURCE',
  v3_declared:48,v3_documented:12,v3_missing:36,v4_leaf_ids:v4ids.size,
  mapping_links:Object.values(mapping).reduce((a,x)=>a+x.length,0),
  original_v3_exact_identity:'NOT_ATTESTED',unknown_v2_ids:'NOT_INVENTED',
  source_sha256:v3.source_sha256,external_approval:'NOT_ATTESTED'};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const input=(p)=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
 console.log(JSON.stringify(crosswalkAudit({
  hardening:input('../contracts/v5-hardening-dod.json'),
  v3:input('../contracts/v3-recovery-accounting.json'),
  v4:input('../contracts/v4-convergence-dod.json')}),null,2));
}
