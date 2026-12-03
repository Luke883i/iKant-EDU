/**
 * K3.RELEASE_CANDIDATE: strictly local entrypoint for the existing K1 source
 * artifact and M2 gateway. It cannot enable public ingress, OAuth, signing,
 * durable recovery, or deployment. The operator must first independently
 * verify the K1 artifact, including its external signed attestation.
 */
import {createHash} from 'node:crypto';
import {readFileSync,lstatSync} from 'node:fs';
import {resolve,isAbsolute,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {runM2Loopback} from './m2-loopback.mjs';
import {createPinnedEdDsaVerifier} from './m2-identity.mjs';

const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const hex40=/^[0-9a-f]{40}$/;
const pathIsSafe=path=>typeof path==='string'&&
 (/^(?:src|project|assets)\/[A-Za-z0-9_.\/-]+$|^(?:ontology\.json|package\.json|package-lock\.json)$/.test(path)||['README.md','docs/COGNITIVE_RESPONSIBILITIES.md','docs/MCP_FIRST_DEVELOPER.md','docs/ROADMAP.md','contracts/documentation-reader-dod.json'].includes(path))&&
 !path.split('/').some(part=>part===''||part==='.'||part==='..');
const fail=reason=>{throw new Error('K3_RELEASE_'+reason);};
const exactKeys=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&
 Object.keys(value).sort().join('|')===[...keys].sort().join('|');

/** Checks source bytes against K1's manifest and an independently supplied pin.
 * These local hashes do not verify the manifest signature or issuer identity. */
export function verifyPinnedCandidate({root,expectedHead,expectedTree}={}){
 if(typeof root!=='string'||!isAbsolute(root)||!hex40.test(expectedHead??'')||
    !hex40.test(expectedTree??''))fail('PIN_REQUIRED');
 const stage=resolve(root),manifestPath=join(stage,'release/manifest.json');
 let manifest;
 try{const meta=lstatSync(manifestPath);if(!meta.isFile()||meta.isSymbolicLink())fail('MANIFEST_UNSAFE');
  const raw=readFileSync(manifestPath);if(raw.length>200000)fail('MANIFEST_SIZE');
  manifest=JSON.parse(raw.toString('utf8'));
 }catch(e){if(e.message.startsWith('K3_RELEASE_'))throw e;fail('MANIFEST_MISSING');}
 if(manifest.schema!=='ikant-k1-runtime-source-manifest/1'||
    manifest.source?.repository!=='Luke883i/iKant-EDU'||
    manifest.source?.head!==expectedHead||manifest.source?.tree!==expectedTree||
    manifest.signature!=='NOT_ATTESTED_BY_BUILDER'||
    manifest.artifact_kind!=='DETERMINISTIC_TRACKED_SOURCE_RUNTIME_BUNDLE_NOT_DEPLOYED')
  fail('MANIFEST_PIN_DRIFT');
 const files=manifest.files;
 if(!Array.isArray(files)||files.length<15||files.length>128||
    new Set(files.map(f=>f.path)).size!==files.length||
    !['src/k3-release-candidate.mjs','src/m2-loopback.mjs','src/m2-identity.mjs',
      'src/store.mjs','src/core.mjs','package.json','ontology.json','README.md','docs/COGNITIVE_RESPONSIBILITIES.md','docs/MCP_FIRST_DEVELOPER.md','docs/ROADMAP.md','contracts/documentation-reader-dod.json'].every(p=>files.some(f=>f.path===p)))
  fail('SOURCE_INVENTORY');
 for(const f of files){
  if(!pathIsSafe(f.path)||!/^[0-9a-f]{64}$/.test(f.sha256??'')||
     !Number.isSafeInteger(f.size)||f.size<0||f.size>4_000_000)fail('SOURCE_INVENTORY');
  try{
   const at=join(stage,f.path),metadata=lstatSync(at);
   if(!metadata.isFile()||metadata.isSymbolicLink()||metadata.size!==f.size||
      sha256(readFileSync(at))!==f.sha256)fail('SOURCE_BYTES_DRIFT');
  }catch(e){if(e.message.startsWith('K3_RELEASE_'))throw e;fail('SOURCE_BYTES_DRIFT');}
 }
 const sbom=manifest.sbom;
 if(sbom?.path!=='release/sbom.cdx.json'||!/^[a-f0-9]{64}$/.test(sbom.sha256??''))fail('SBOM_METADATA');
 try{if(sha256(readFileSync(join(stage,sbom.path)))!==sbom.sha256)fail('SBOM_BYTES_DRIFT');}
 catch(e){if(e.message.startsWith('K3_RELEASE_'))throw e;fail('SBOM_BYTES_DRIFT');}
 return Object.freeze({source_head:expectedHead,source_tree:expectedTree,
  source_inventory:files.length,scope:'LOCAL_BYTES_ONLY_NOT_SIGNED_PROVENANCE'});
}

const configKeys=['schema','host','port','issuer','audience','keyId','publicKeyPem'];
export function validateLocalReleaseConfig(config){
 if(!exactKeys(config,configKeys)||config.schema!=='ikant-k3-local-release-config/1'||
    config.host!=='127.0.0.1'||!Number.isSafeInteger(config.port)||
    config.port<0||config.port>65535||
    typeof config.issuer!=='string'||!/^https:\/\/[^\s/]+/.test(config.issuer)||
    typeof config.audience!=='string'||!/^https:\/\/[^\s/]+/.test(config.audience)||
    typeof config.keyId!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(config.keyId)||
    typeof config.publicKeyPem!=='string'||config.publicKeyPem.length>4096||
    !config.publicKeyPem.startsWith('-----BEGIN PUBLIC KEY-----'))fail('LOCAL_CONFIG_DENIED');
 return Object.freeze({...config});
}

export function startK3LocalCandidate({config,root,expectedHead,expectedTree}={}){
 const checked=verifyPinnedCandidate({root,expectedHead,expectedTree});
 const policy=validateLocalReleaseConfig(config);
 let verifier;
 try{verifier=createPinnedEdDsaVerifier({issuer:policy.issuer,audience:policy.audience,
   keyId:policy.keyId,publicKeyPem:policy.publicKeyPem});}
 catch{fail('VERIFIER_CONFIG_DENIED');}
 let draining=false;
 const server=runM2Loopback({port:policy.port,host:policy.host,verifyAccessToken:verifier,
  allowedOrigins:[],readinessProbe:true,readinessCheck:()=>!draining,maxClients:64,
  maxInFlight:4,bodyReadDeadlineMs:5000});
 return Object.freeze({server:server.server,source:checked,close:async()=>{
  draining=true;
  await new Promise((res,rej)=>server.server.close(error=>error?rej(error):res()));
 },mode:'LOCAL_CANDIDATE_ONLY',auth:'PINNED_PUBLIC_KEY_NOT_OAUTH_ATTESTATION'});
}

async function main(){
 const args=process.argv.slice(2),argKeys=['--config=','--root=','--expected-head=','--expected-tree='];
 if(args.length!==argKeys.length||argKeys.some(key=>args.filter(arg=>arg.startsWith(key)).length!==1)||
    args.some(arg=>!argKeys.some(key=>arg.startsWith(key))))fail('CLI_ARGUMENTS');
 const param=key=>args.find(arg=>arg.startsWith(key)).slice(key.length);
 const configPath=param('--config=');
 if(!isAbsolute(configPath))fail('CONFIG_PATH');
 let config;
 try{const file=lstatSync(configPath);
  if(!file.isFile()||file.isSymbolicLink()||file.size>8192)fail('CONFIG_FILE_UNSAFE');
  config=JSON.parse(readFileSync(configPath,'utf8'));
 }catch(e){if(e.message.startsWith('K3_RELEASE_'))throw e;fail('CONFIG_FILE_UNAVAILABLE');}
 const runtime=startK3LocalCandidate({config,root:param('--root='),
  expectedHead:param('--expected-head='),expectedTree:param('--expected-tree=')});
 await new Promise((res,rej)=>{if(runtime.server.listening)return res();
  runtime.server.once('listening',res);runtime.server.once('error',rej);});
 process.stdout.write(JSON.stringify({schema:'ikant-k3-local-release-candidate/1',
  status:'RUNNING_LOCAL_ONLY',host:'127.0.0.1',port:runtime.server.address().port,
  source_head:runtime.source.source_head,source_tree:runtime.source.source_tree,
  oauth:'NOT_ATTESTED',render:'NOT_DEPLOYED',recovery:'EPHEMERAL'})+'\n');
 let closing=false;
 const finish=()=>{if(closing)return;closing=true;runtime.close()
  .then(()=>{process.exitCode=0;}).catch(()=>{process.exitCode=1;});};
 process.on('SIGTERM',finish);process.on('SIGINT',finish);
}
if(process.argv[1]===fileURLToPath(import.meta.url))main().catch(()=>{
 // Never echo untrusted config, authorization headers or cryptographic material.
 console.error('K3_RELEASE_STARTUP_DENIED');process.exitCode=1;
});
