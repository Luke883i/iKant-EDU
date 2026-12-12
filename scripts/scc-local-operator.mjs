// Trusted POSIX local operator only. Never invoke from a chat/model tool or
// redirect this terminal into an LLM transcript. No network or provider call.
import {execFileSync} from 'node:child_process';
import {openSync,closeSync,readSync,writeFileSync,fstatSync,lstatSync,realpathSync,linkSync,unlinkSync,fsyncSync,constants} from 'node:fs';
import {dirname,resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID,createHash} from 'node:crypto';
import {StateVault} from '../src/store.mjs';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {verifyLocalSource} from '../src/session-bootstrap.mjs';
import {inspectContinuityArchive} from '../src/cognitive-backlog.mjs';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const own=fileURLToPath(import.meta.url),digest=b=>createHash('sha256').update(b).digest('hex');
const fail=code=>{throw Error(code);};
function privateParent(p){const d=dirname(p),s=lstatSync(d);if(realpathSync(d)!==d||!s.isDirectory()||s.isSymbolicLink()||(s.mode&0o077)||s.uid!==process.getuid())fail('SCC_PRIVATE_DIRECTORY_REQUIRED');}
function privateFile(p){privateParent(p);const s=lstatSync(p);if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1||(s.mode&0o077)||s.uid!==process.getuid()||realpathSync(p)!==p)fail('SCC_PRIVATE_FILE_REQUIRED');return s;}
function boundedRead(path){const before=privateFile(path),fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);try{const st=fstatSync(fd);if(st.dev!==before.dev||st.ino!==before.ino||st.size>12*1024*1024||st.size<1)fail('SCC_FILE_BOUND');const b=Buffer.alloc(st.size);let at=0;while(at<b.length){const got=readSync(fd,b,at,b.length-at,null);if(!got)fail('SCC_FILE_CHANGED');at+=got;}const after=fstatSync(fd);if(after.size!==st.size||after.mtimeMs!==st.mtimeMs)fail('SCC_FILE_CHANGED');return b;}finally{closeSync(fd);}}
function writeArchive(path,bytes){privateParent(path);const tmp=join(dirname(path),'.scc-'+randomUUID());let fd;try{fd=openSync(tmp,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);writeFileSync(fd,bytes);fsyncSync(fd);closeSync(fd);fd=undefined;linkSync(tmp,path);unlinkSync(tmp);const dir=openSync(dirname(path),constants.O_RDONLY);try{fsyncSync(dir);}finally{closeSync(dir);}if(!boundedRead(path).equals(bytes))fail('SCC_ARTIFACT_READBACK');}finally{if(fd!==undefined)closeSync(fd);try{unlinkSync(tmp);}catch{}}}
function terminal(){if(!process.stdin.isTTY||!process.stderr.isTTY||typeof process.getuid!=='function')fail('SCC_TRUSTED_POSIX_TTY_REQUIRED');}
function secret(confirm){terminal();return execFileSync('python3',['-c',`import getpass,sys,warnings\nassert sys.stdin.isatty() and sys.stderr.isatty()\nwith warnings.catch_warnings():\n warnings.simplefilter('error',getpass.GetPassWarning)\n p=getpass.getpass('Passphrase: ',stream=sys.stderr)\n if ${confirm?'True':'False'} and p!=getpass.getpass('Repeat passphrase: ',stream=sys.stderr): sys.exit(2)\n b=p.encode('utf-8')\n if not 12<=len(b)<=1024: sys.exit(2)\n sys.stdout.buffer.write(b)`],{stdio:['inherit','pipe','inherit'],maxBuffer:2048});}
async function authorize(intent){terminal();process.stderr.write('Local SCC approval (historical archives may contain revoked text; move retains frozen source; not global exclusivity):\n'+JSON.stringify(intent,null,2)+'\n');const approved=execFileSync('python3',['-c',"import sys; sys.stderr.write('Type APPROVE to authorize this exact operation: '); sys.stderr.flush(); sys.stdout.write('YES' if sys.stdin.readline().rstrip('\\n')=='APPROVE' else 'NO')"],{stdio:['inherit','pipe','inherit'],maxBuffer:16}).toString();return approved==='YES';}
function sourceReceipt(){const git=(...args)=>execFileSync('git',['--no-replace-objects',...args],{cwd:ROOT,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();const head=git('rev-parse','HEAD');if(git('hash-object',own)!==git('rev-parse','HEAD:scripts/scc-local-operator.mjs'))fail('SCC_OPERATOR_SOURCE_DRIFT');return verifyLocalSource({expectedHead:head});}
let vault,password;try{
 terminal();const [operation,...args]=process.argv.slice(2);const receipt=sourceReceipt();
 if(operation==='prepare'&&args.length===1){const destination=resolve(args[0]);privateParent(destination);if(!await authorize({purpose:'SCC_PREPARE_EMPTY_DESTINATION',destination}))fail('SCC_DENIED');const fd=openSync(destination,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);closeSync(fd);vault=new StateVault({dbPath:destination});console.log(JSON.stringify({status:'EMPTY_NATIVE_STORE_PREPARED',new_turn:false}));}
 else if(operation==='inspect'&&args.length===1){password=secret(false);const x=inspectContinuityArchive(boundedRead(resolve(args[0])),password);console.log(JSON.stringify({status:x.status,source_head:x.source_head,snapshot_sha256:x.snapshot_sha256,seq:x.snapshot.row.seq,gaps:x.snapshot.gaps.length,resume:false,authority:'NONE'}));}
 else if((operation==='export'&&args.length===4)||(operation==='move'&&[6,7].includes(args.length))||(operation==='reconcile'&&args.length===6)){
  const [sourceArg,principal,session,artifactOrDestination,destinationOrId,idOrDigest,gaps]=args;const source=resolve(sourceArg);privateFile(source);vault=new StateVault({dbPath:source});const rt=createSessionChatRuntime({vault,principal,sourceReceipt:receipt,allowDurable:true,allowExport:true,allowContinuity:true,continuityAuthorizer:authorize});
  if(operation==='export'){const artifact=resolve(artifactOrDestination);privateParent(artifact);password=secret(true);const x=await rt.continuity('export',{session,password});writeArchive(artifact,x.bytes);console.log(JSON.stringify({status:x.status,artifact_sha256:x.artifact_sha256,snapshot_sha256:x.snapshot_sha256,new_turn:false}));}
  else if(operation==='move'){if(gaps!==undefined&&gaps!=='allow-gaps')fail('SCC_ARGUMENT');const destination=resolve(destinationOrId);privateFile(destination);password=secret(false);const x=await rt.continuity('move',{session,password,bytes:boundedRead(resolve(artifactOrDestination)),destination,transferId:idOrDigest,allowHistoricalGaps:gaps==='allow-gaps'});console.log(JSON.stringify(x));}
  else {const x=await rt.continuity('reconcile',{session,destination:resolve(artifactOrDestination),transferId:destinationOrId,snapshotSha256:idOrDigest});console.log(JSON.stringify(x));}
 }else fail('SCC_USAGE');
}catch{console.error('SCC_LOCAL_REJECTED_OR_COMMIT_UNCERTAIN_READBACK_REQUIRED');process.exitCode=1;}
finally{password?.fill(0);vault?.close();}
