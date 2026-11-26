import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const file=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const contract=JSON.parse(file('contracts/edu-host-language-dod.json'));
function validate(c){
 const ids=['S1','S2','S3','R1','R2','R3','R4','R5','R6','E1','E2','E3'];
 if(c.schema!=='ikant-edu-host-language-dod/1'||c.mode!=='EDU_HOST_LANGUAGE_RELAY'||
   c.leaves?.length!==12||c.leaves.map(x=>x.id).join('|')!==ids.join('|')||
   c.a0?.acceptance!=='AND(SOURCE,TARGET_RUNTIME,EXTERNAL); no averaging and no false host claim'||
   c.current_global!=='NOT_SATISFIED_UNTIL_EXTERNAL_WITNESS'||
   c.leaves.slice(9).some(x=>x.kind!=='EXTERNAL'||!['BLOCKED_EXTERNAL','NOT_ATTESTED'].includes(x.status))||
   c.a0.exclusions?.some(x=>x.includes('allow Host to write A')))
  throw Error('EDU_HOST_DOD_CONTRACT_WEAKENED');
 return true;
}
test('EDU host reticulum: historical core and 12 AND leaves distinguish source/target from external',()=>{
 assert.equal(validate(contract),true);
 const types=contract.leaves.reduce((a,x)=>(a[x.kind]=(a[x.kind]??0)+1,a),{});
 assert.deepEqual(types,{SOURCE:3,TARGET_RUNTIME:6,EXTERNAL:3});
 const prompt=file('project/PROMPT.md');
 assert.ok(Buffer.byteLength(prompt)<=8000);
 for(const x of ['--host-language','host_completion','Host chooses HOW','NO NATIVE CHATGPT HOOK','BLOCKED_EXTERNAL','A=""'])
  assert.ok(prompt.includes(x),'Missing Host language boundary '+x);
 const docs=file('docs/EDU_HOST_LANGUAGE_BRIDGE.md');
 for(const x of ['cognitiveTurn','StateVault','Challenge','NOT_ATTESTED','BLOCKED_EXTERNAL','host_language_request'])
  assert.ok(docs.toLowerCase().includes(x.toLowerCase()),x);
 assert.match(file('README.md'),/docs\/EDU_HOST_LANGUAGE_BRIDGE.md/);
});
test('EDU host reticulum negative: cannot downgrade EXTERNAL or turn copied answer into platform proof',()=>{
 const x=structuredClone(contract);x.leaves[9].status='PASS_SCOPED';assert.throws(()=>validate(x),/CONTRACT_WEAKENED/);
 const y=structuredClone(contract);y.current_global='PASS';assert.throws(()=>validate(y),/CONTRACT_WEAKENED/);
 const z=structuredClone(contract);z.leaves.pop();assert.throws(()=>validate(z),/CONTRACT_WEAKENED/);
});
