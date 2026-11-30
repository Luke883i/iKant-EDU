#!/usr/bin/env node
// M1 mutations and named oracles remain owned by the M1 contract.
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {runNativePhysicalMutants} from './physical-counterexample-laboratory.mjs';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const CASES=[
 ['id_required_schema','src/server.mjs',"['text','requestId'])},","['text'])},",'M1 S1'],
 ['mcp_required_id_guard','src/server.mjs',"if(typeof a.requestId!=='string'||!M1_ID.test(a.requestId))",'if(false)','M1 R5'],
 ['mcp_common_fingerprint','src/server.mjs',"commonTextFingerprint({text:a.text,session,persist:a.persist===true})","commonTextFingerprint({text:a.text,session:'drifted',persist:a.persist===true})",'M1 R1-R2'],
 ['session_common_fingerprint','src/session-chat.mjs','const fingerprint=a=>commonTextFingerprint(a);',"const fingerprint=a=>commonTextFingerprint({...a,session:'drifted'});",'M1 R1-R2'],
 ['mcp_replay_disabled','src/server.mjs','if(known){','if(false&&known){','M1 R3'],
 ['mcp_persist_archive_lost','src/server.mjs','archive:a.remember===true||a.persist===true?', 'archive:a.remember===true?', 'M1 R4'],
 ['mcp_operator_consent_disabled','src/server.mjs','if(a.persist===true && (!allowPersistentWrites||!vault.db))','if(a.persist===true && false)', 'M1 R5'],
 ['mcp_mixed_persist_memory_guard','src/server.mjs',"if(a.persist===true&&a.remember===true)","if(false)",'M1 R4'],
 ['durable_refresh_bypassed','src/store.mjs','if(durable)this.refreshDurableSnapshot(principal,session);','if(false&&durable)this.refreshDurableSnapshot(principal,session);','M1 R7'],
 ['ephemeral_fork_not_tracked','src/store.mjs','if(this.db && !durable)this.ephemeralBranches.add(scope);','if(false&&this.db && !durable)this.ephemeralBranches.add(scope);','M1 R8'],
 ['direct_writer_fork_guard_off','src/store.mjs','if(durable && this.ephemeralBranches.has(scope))','if(false&&durable && this.ephemeralBranches.has(scope))','M1 R8']
];

const mutants=CASES.map(([id,path,anchor,change,expect])=>({id,path,anchor,change,expect}));
const survivors=runNativePhysicalMutants({root:ROOT,mutations:mutants,
 oracleTest:'test/m1-parity.test.mjs',folders:['src','test','contracts','docs','project','.github'],
 files:['ontology.json','package.json','scripts/m1-parity-contract-check.mjs'],
 tempPrefix:'ikant-m1-mut-',patterned:true,timeoutMs:25000,maxBuffer:2000000});
const results=mutants.map(m=>({name:m.id,status:survivors.find(s=>s.id===m.id)?.status??'KILLED'}));
const report={schema:'ikant-m1-physical-mutations/1',total:results.length,
 killed:results.filter(x=>x.status==='KILLED').length,
 survivors:results.filter(x=>x.status!=='KILLED'),results};
console.log('RESULTS_JSON='+JSON.stringify(report));
if(report.survivors.length)process.exitCode=1;
