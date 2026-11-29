/** Source/CI-only check of GitHub upload-artifact@v4 outputs. An Actions
 * output is NOT proof that a human can download this ZIP in ChatGPT. */
import {fileURLToPath} from 'node:url';
import {appendFileSync} from 'node:fs';
export function verifyHandoffUpload({repository,head,runId,artifactId,digest,url}={}){
 const id=x=>/^[1-9][0-9]*$/.test(String(x??''))&&Number.isSafeInteger(Number(x));
 // Classify a failure without reflecting untrusted workflow output into GitHub
 // job names. Fail closed as before; these codes only diagnose the first leaf.
 const invalid=reason=>{throw new Error(`HANDOFF_UPLOAD_METADATA_UNVERIFIED:${reason}`);};
 if(repository!=='Luke883i/iKant-EDU')invalid('REPOSITORY');
 if(!/^[a-f0-9]{40}$/.test(head??''))invalid('HEAD');
 if(!id(runId))invalid('RUN_ID');
 if(!id(artifactId))invalid('ARTIFACT_ID');
 // upload-artifact@v4 emits bare hex; GitHub's REST artifact digest uses sha256:hex.
 if(!/^(?:sha256:)?[a-f0-9]{64}$/.test(digest??''))invalid('DIGEST');
 if(url!==`https://github.com/${repository}/actions/runs/${runId}/artifacts/${artifactId}`)
  invalid('URL');
 return {schema:'ikant-handoff-upload-output/1',head,run_id:Number(runId),artifact_id:Number(artifactId),
  artifact_digest:digest.startsWith('sha256:')?digest:`sha256:${digest}`,artifact_url:url,status:'CI_UPLOAD_OUTPUTS_CHECKED',
  human_download:'NOT_ATTESTED',native_chatgpt:'BLOCKED_EXTERNAL'};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 try{
  console.log(JSON.stringify(verifyHandoffUpload({repository:process.env.GITHUB_REPOSITORY,
   head:process.env.GITHUB_SHA,runId:process.env.GITHUB_RUN_ID,
   artifactId:process.env.IKANT_ARTIFACT_ID,digest:process.env.IKANT_ARTIFACT_DIGEST,
   url:process.env.IKANT_ARTIFACT_URL})));
 }catch(e){
  const issue=String(e.message).split(':')[1]??'UNKNOWN';
  if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,`first_issue=${issue}\n`);
  console.error(String(e.message));process.exitCode=1;}
}
