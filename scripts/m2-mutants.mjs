#!/usr/bin/env node
// M2 mutations and named oracles remain owned by the M2 contract.
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {runNativePhysicalMutants} from './physical-counterexample-laboratory.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const cases=[
 ['wrong_alg','src/m2-identity.mjs',"header.alg!=='EdDSA'","false&&header.alg!=='EdDSA'",'M2 I01'],
 ['foreign_audience','src/m2-identity.mjs',"aud!==audience",'false','M2 I01'],
 ['expired_token','src/m2-identity.mjs',"claims.exp<=seconds",'false','M2 I01'],
 ['shared_principal','src/m2-identity.mjs',"update(issuer+'\\0'+claims.sub)","update(issuer+'\\0'+'everyone')",'M2 I02'],
 ['origin_guard','src/m2-loopback.mjs',"if(origin&&!allowedOrigins.includes(origin))","if(false&&origin&&!allowedOrigins.includes(origin))",'M2 P03'],
 ['method_header_guard','src/m2-loopback.mjs',"if(!req.headers['mcp-method']||req.headers['mcp-method']!==body.method)","if(false)",'M2 P02'],
 ['tool_filter','src/m2-loopback.mjs',"if(body.params.name!=='ikant_turn')","if(false)",'M2 T01'],
 ['undeclared_flags','src/m2-loopback.mjs',"Object.keys(a).some(k=>!Object.hasOwn(M2_TOOL.inputSchema.properties,k))","false",'M2 T01'],
 ['retry_answer_spoof','src/m2-loopback.mjs',"status:'ALREADY_APPLIED',answer:null,new_turn:false","status:'ALREADY_APPLIED',answer:'replayed',new_turn:false",'M2 T02'],
 ['mime_validation_disabled','src/m2-loopback.mjs',"if(!m2JsonContentType(req.headers['content-type']))","if(false)",'M2 P04'],
 ['accept_negotiation_disabled','src/m2-loopback.mjs',"if(!m2AcceptsJsonAndEvents(req.headers.accept))","if(false)",'M2 P04'],
 ['q_zero_admitted','src/m2-loopback.mjs',"if(quality<=0)return false;","if(quality<0)return false;",'M2 P04'],
 ['absolute_deadline_extended','src/m2-loopback.mjs',"const bytes=await readBoundedM2Body(req,bodyReadDeadlineMs);","const bytes=await readBoundedM2Body(req,15000);",'M2 P05'],
 ['concurrency_limit_disabled','src/m2-loopback.mjs',"if(active>=maxInFlight){send(429);return;}","if(false){send(429);return;}",'M2 P05'],
 ['occupied_slot_never_released','src/m2-loopback.mjs',"finally{active--;}","finally{active=active;}",'M2 P05'],
 ['preauth_slot_not_reserved','src/m2-loopback.mjs',"  active++;","  active+=0;",'M2 P06'],
 ['ui_resource_uri_unbound','src/m2-loopback.mjs',"if(body.params.uri!==ui.uri)","if(false)",'M2 UI01'],
 ['ui_headless_render_bypass','src/m2-loopback.mjs',"body.params.name==='ikant_render'&&ui","body.params.name==='ikant_render'",'M2 UI01'],
 ['ui_host_A_overwrite','src/m2-loopback.mjs',"!['B','PROVA','EDGE','NEXT'].includes(k)","!['A','B','PROVA','EDGE','NEXT'].includes(k)",'M2 UI01']
];

const mutants=cases.map(([id,path,anchor,change,expect])=>({id,path,anchor,change,expect}));
const survivors=runNativePhysicalMutants({root,mutations:mutants,
 oracleTest:'test/m2-loopback.test.mjs',folders:['src','assets','test'],
 files:['ontology.json','package.json'],tempPrefix:'ikant-m2-lesion-',
 patterned:true,timeoutMs:22000,maxBuffer:3000000});
const results=mutants.map(m=>({name:m.id,outcome:survivors.find(s=>s.id===m.id)?.status??'KILLED'}));
const killed=results.filter(x=>x.outcome==='KILLED').length;
console.log('RESULTS_JSON='+JSON.stringify({schema:'ikant-m2-physical-mutants/1',total:cases.length,killed,results}));
if(killed!==cases.length)process.exitCode=1;
