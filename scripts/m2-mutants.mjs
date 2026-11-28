#!/usr/bin/env node
// Physical source lesions; green named preimage then red target-owned negative oracle.
import {mkdtempSync,cpSync,copyFileSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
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
 ['occupied_slot_never_released','src/m2-loopback.mjs',"finally{active--;}","finally{active=active;}",'M2 P05']
];
function run(where,name){
 const r=spawnSync(process.execPath,['--test','--test-name-pattern='+name,'test/m2-loopback.test.mjs'],{cwd:where,encoding:'utf8',timeout:22000,maxBuffer:3000000});
 const output=(r.stdout??'')+(r.stderr??'');
 const appeared=output.split('\n').some(x=>(x.startsWith('ok ')||x.startsWith('not ok '))&&x.includes(name));
 const failed=output.split('\n').some(x=>x.startsWith('not ok ')&&x.includes(name));
 return {exit:r.status,appeared,failed,error:r.error?.message??null,tail:output.slice(-450)};
}
const results=[];
for(const [name,path,needle,change,oracle] of cases){
 const dir=mkdtempSync(join(tmpdir(),'ikant-m2-lesion-'));
 try{
  for(const name of ['src','assets','test'])cpSync(join(root,name),join(dir,name),{recursive:true});
  for(const file of ['ontology.json','package.json'])copyFileSync(join(root,file),join(dir,file));
  const before=run(dir,oracle);
  if(before.exit!==0||!before.appeared){results.push({name,outcome:'BROKEN_PREIMAGE',before});continue;}
  const source=readFileSync(join(dir,path),'utf8');
  if(source.split(needle).length!==2){results.push({name,outcome:'INVALID_ANCHOR',occurrences:source.split(needle).length-1});continue;}
  writeFileSync(join(dir,path),source.replace(needle,change));
  const syntax=spawnSync(process.execPath,['--check',path],{cwd:dir,encoding:'utf8',timeout:8000});
  if(syntax.status!==0){results.push({name,outcome:'INVALID_MUTANT_SYNTAX'});continue;}
  const after=run(dir,oracle);
  results.push({name,outcome:after.exit!==0&&after.failed?'KILLED':'SURVIVED',...(after.exit!==0&&after.failed?{}:{after})});
 }finally{rmSync(dir,{recursive:true,force:true});}
}
const killed=results.filter(x=>x.outcome==='KILLED').length;
console.log('RESULTS_JSON='+JSON.stringify({schema:'ikant-m2-physical-mutants/1',total:cases.length,killed,results}));
if(killed!==cases.length)process.exitCode=1;
