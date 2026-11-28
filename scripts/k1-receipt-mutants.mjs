#!/usr/bin/env node
// Temporary physical core-file lesions. Each has a green named preimage.
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const original=readFileSync(resolve(root,'src/core.mjs'),'utf8');
const lesions=[
 ['public_digest_guard',"r.public_projection_sha256!==sha(stable(publicReceiptProjection(result)))",'false','PSYCHE'],
 ['impossible_native_actor',"result.native_chat_actor!=='NOT_ATTESTED'",'false','ACTOR'],
 ['material_permission',"result.permissions?.material_action!==false",'false','MATERIAL'],
 ['independent_benefit',"result.external_benefit!=='NOT_MEASURED'",'false','BENEFIT'],
 ['extra_receipt_claim',"Object.keys(r).sort().join('|')!==LOCAL_RECEIPT_FIELDS",'false','EXTRA'],
 ['privacy_honesty',"result.privacy?.raw_user_traits_persisted!==false",'false','PRIVACY'],
 ['fake_external_source_witness',"result.evidence?.verified_external!==0",'false','EVIDENCE']
];
function run(modulePath,mode){
 const code=[
  "import {cognitiveTurn,verifyLocalTurnReceipt} from "+JSON.stringify(modulePath)+";",
  "import {createHash} from 'node:crypto';",
  "const stable=v=>JSON.stringify(v,(k,x)=>x&&!Array.isArray(x)&&typeof x==='object'?Object.keys(x).sort().reduce((a,k)=>(a[k]=x[k],a),{}):x);",
  "const text='R01 source only, no authority';",
  "const a=await cognitiveTurn({text,principal:'k1_mut',session:'scope'});",
  "const x=structuredClone(a.result);",
  "const mode="+JSON.stringify(mode)+";",
  "if(mode==='PSYCHE')x.psyche.style='IMPOSTOR';",
  "if(mode==='ACTOR')x.native_chat_actor='REAL_CHATGPT';",
  "if(mode==='MATERIAL')x.permissions.material_action=true;",
  "if(mode==='BENEFIT')x.external_benefit='PROVEN';",
  "if(mode==='PRIVACY')x.privacy.raw_user_traits_persisted=true;",
  "if(mode==='EVIDENCE')x.evidence.verified_external=1;",
  "if(mode==='EXTRA')x.receipt.native_approval='APPROVED';",
  "if(mode!=='PSYCHE'&&mode!=='EXTRA'){",
  " const {receipt,...pub}=x;",
  " x.receipt.public_projection_sha256=createHash('sha256').update(stable(pub)).digest('hex');",
  "}",
  "const ok=verifyLocalTurnReceipt({state:a.state,result:a.result,text,principal:'k1_mut',session:'scope'});",
  "const negative=verifyLocalTurnReceipt({state:a.state,result:x,text,principal:'k1_mut',session:'scope'});",
  "if(ok!==true||negative!==false){console.error('K1A_LEGITIMATE_OR_NEGATIVE_FAILED '+mode+' '+String(ok)+' '+String(negative));process.exitCode=3;}"
 ].join('\n');
 return spawnSync(process.execPath,['--input-type=module','-e',code],{cwd:root,encoding:'utf8',timeout:25000,maxBuffer:500000});
}
const results=[];
for(let i=0;i<lesions.length;i++){
 const [name,anchor,replacement,oracle]=lesions[i],tmp=resolve(root,'src','.k1-r01-lesion-'+process.pid+'-'+i+'.mjs');
 try{
  const before=run('./src/core.mjs',oracle);
  if(before.status!==0){results.push({name,status:'BROKEN_GREEN_PREIMAGE',output:(before.stderr??'').slice(0,250)});continue;}
  if(original.split(anchor).length!==2){results.push({name,status:'INVALID_ANCHOR'});continue;}
  writeFileSync(tmp,original.replace(anchor,replacement));
  const syntax=spawnSync(process.execPath,['--check',tmp],{cwd:root});
  if(syntax.status!==0){results.push({name,status:'SYNTAX_INVALID_MUTANT'});continue;}
  const after=run('./src/'+tmp.split('/').at(-1),oracle);
  results.push({name,status:after.status===3&&after.stderr.includes('K1A_LEGITIMATE_OR_NEGATIVE_FAILED')?'KILLED':'SURVIVED',...(after.status===3?{}:{exit:after.status,output:(after.stderr??'').slice(0,250)})});
 }finally{try{unlinkSync(tmp);}catch{}}
}
const killed=results.filter(x=>x.status==='KILLED').length;
console.log('K1A_PHYSICAL_RESULTS='+JSON.stringify({total:lesions.length,killed,results}));
if(killed!==lesions.length)process.exitCode=1;
