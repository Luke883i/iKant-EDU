import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
// Validate the *contract*, never assert implementation readiness.
// The review-owned semantic baseline includes every leaf's meaning, owner,
// oracle and dependency, plus goals, budgets and provenance. Editorial metadata
// is intentionally excluded. This SHA is a change-control invariant, not a
// digital signature or an external human approval.
export function semanticV4(m){
 return JSON.stringify({schema:m.schema,baseline_repo:m.baseline_repo,baseline_commit:m.baseline_commit,
  baseline_tree:m.baseline_tree,status:m.status,a0:m.a0,boundary:m.boundary,
  global_and:m.global_and,inherited_v3_count_declared:m.inherited_v3_count_declared,
  inherited_v3_verified_here:m.inherited_v3_verified_here,budget:m.budget,
  previous_gold_ids:m.previous_gold_ids,
  leaves:(m.leaves??[]).map(x=>[x.id,x.kind,x.requirement,x.owner,x.oracle,x.depends_on,x.status])});
}
const EXPECTED_SEMANTIC_SHA256='b3be1b2504bf03f9d6dc2a12b0caf565b1a02c196514ca7dc7a514755611d6f9';

export function validateV4(m){
 if(m?.schema!=='ikant-edu-convergence-v4/1'||m.status!=='CONTRACT_ONLY_NOT_PRODUCT_ACCEPTANCE')throw Error('V4_WRONG_SCHEMA_OR_READINESS');
 if(m.inherited_v3_count_declared!==48||m.inherited_v3_verified_here!==false)throw Error('V4_INHERITED_DOD_UNATTESTED');
 const leaves=m.leaves??[],ids=leaves.map(x=>x.id),byId=new Map(leaves.map(x=>[x.id,x]));
 if(leaves.length!==26||byId.size!==26)throw Error('V4_MISSING_OR_DUPLICATE_LEAF');
 for(const x of leaves){
  if(!/^V4-[SRE][0-9]{2}$/.test(x.id)||!['SOURCE','TARGET_RUNTIME','EXTERNAL'].includes(x.kind)||!x.requirement||!x.owner||!x.oracle||x.status!=='UNPROVEN'||!Array.isArray(x.depends_on))throw Error('V4_FORGED_OR_MISSING_ORACLE');
  for(const d of x.depends_on)if(!byId.has(d)||d===x.id)throw Error('V4_BAD_DEPENDENCY');
 }
 const visited=new Set(),stack=new Set();
 function visit(id){if(stack.has(id))throw Error('V4_CYCLE');if(visited.has(id))return;stack.add(id);for(const d of byId.get(id).depends_on)visit(d);stack.delete(id);visited.add(id)}
 for(const id of ids)visit(id);
 const tally=kind=>leaves.filter(x=>x.kind===kind).length;
 if(tally('SOURCE')!==5||tally('TARGET_RUNTIME')!==16||tally('EXTERNAL')!==5)throw Error('V4_MISSING_CATEGORY');
 if(new Set(m.previous_gold_ids??[]).size!==17||m.budget?.writer_max!==1||m.budget?.revision_max!==1||m.budget?.stress_target_dialogues!==100000)throw Error('V4_GOLD_OR_BUDGET');
 if(createHash('sha256').update(semanticV4(m)).digest('hex')!==EXPECTED_SEMANTIC_SHA256)throw Error('V4_SEMANTIC_ORACLE_DRIFT');
 return {status:'VALID_CONTRACT_NOT_PRODUCT_PASS',leaf_count:leaves.length};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 const p=fileURLToPath(new URL('../contracts/v4-convergence-dod.json',import.meta.url));
 console.log(JSON.stringify(validateV4(JSON.parse(readFileSync(p,'utf8')))));
}
