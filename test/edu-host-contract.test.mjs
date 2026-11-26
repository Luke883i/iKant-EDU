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
   c.a0.exclusions?.some(x=>x.includes('allow Host to write A'))||
   c.priority_coverage?.length!==8||
   c.priority_coverage.map(x=>x.id).join('|')!==
    'P0-HOST|P0-FACULTIES|P0-A-OWNER|P0-CONTINUITY|P1-QUALITY|P1-LATENCY|P1-UX-TELEMETRY|P2-FALLBACK'||
   c.priority_coverage.some(x=>!Array.isArray(x.leaves)||x.leaves.length<2||
     x.leaves.some(id=>!ids.includes(id))||!x.positive||!x.negative||!x.remaining)||
   c.priority_coverage.some((x,i)=>x.status!==['PARTIAL_EXTERNAL','PASS_SCOPED','PASS_SCOPED','PARTIAL_EXTERNAL','NOT_ATTESTED','PARTIAL_EXTERNAL','PARTIAL_EXTERNAL','DEFERRED_BY_DESIGN'][i])||
   c.priority_coverage[0].status!=='PARTIAL_EXTERNAL'||
   c.priority_coverage[4].status!=='NOT_ATTESTED'||
   c.priority_coverage[6].status!=='PARTIAL_EXTERNAL'||
   c.priority_coverage[7].status!=='DEFERRED_BY_DESIGN'||
   c.measured_gates?.native_chatgpt_hook!=='BLOCKED_EXTERNAL'||
   c.measured_gates?.target_quality_3_4!=='NOT_ATTESTED')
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

test('EDU eight priorities: no false completion of Host, UX artifact or semantic 3.4/4',()=>{
 const priorities=contract.priority_coverage;
 assert.equal(priorities.length,8);
 const labels=new Set(priorities.flatMap(x=>x.leaves));
 assert.ok(labels.has('E1')&&labels.has('E2')&&labels.has('E3'));
 for(const id of ['P0-HOST','P0-CONTINUITY','P1-LATENCY','P1-UX-TELEMETRY'])
  assert.notEqual(priorities.find(x=>x.id===id).status,'PASS_GLOBAL');
 for(const forbidden of ['native_chatgpt_hook','target_quality_3_4'])
  assert.notEqual(contract.measured_gates[forbidden],'PASS_SCOPED');
 const weaker=structuredClone(contract);weaker.priority_coverage[4].status='PASS_GLOBAL';
 assert.throws(()=>validate(weaker),/CONTRACT_WEAKENED/);
 const forged=structuredClone(contract);forged.priority_coverage[0].leaves=['R1'];
 assert.throws(()=>validate(forged),/CONTRACT_WEAKENED/);
});
