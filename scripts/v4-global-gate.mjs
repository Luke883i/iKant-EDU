import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {validateV4} from './v4-contract-check.mjs';
export function evaluateV4Global(contract){
 const c=validateV4(contract);
 const unresolved=contract.leaves.map(x=>x.id);
 if(contract.inherited_v3_verified_here!==true)unresolved.unshift('V3-48-UNVERIFIED');
 return {schema:'ikant-cora-v4-global-acceptance/1',status:'BLOCKED_EXTERNAL',
  root_and:'NOT_SATISFIED',source_contract:c.status,leaf_count:c.leaf_count,
  unresolved,explanation:'No independent external approval, inherited v3 exact-readback or source-pinned semantic acceptance. Green source CI is not global acceptance.'};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 const contract=JSON.parse(readFileSync(new URL('../contracts/v4-convergence-dod.json',import.meta.url)));
 const out=evaluateV4Global(contract);console.log(JSON.stringify(out,null,2));process.exitCode=out.root_and==='SATISFIED'?0:2;
}
