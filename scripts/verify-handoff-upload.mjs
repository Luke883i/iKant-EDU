/** Source/CI-only check of GitHub upload-artifact@v4 outputs. An Actions
 * output is NOT proof that a human can download this ZIP in ChatGPT. */
import {fileURLToPath} from 'node:url';
export function verifyHandoffUpload({repository,head,runId,artifactId,digest,url}={}){
 const id=x=>/^[1-9][0-9]*$/.test(String(x??''))&&Number.isSafeInteger(Number(x));
 if(repository!=='Luke883i/iKant-EDU'||!(/^[a-f0-9]{40}$/.test(head??''))||
   !id(runId)||!id(artifactId)||!/^sha256:[a-f0-9]{64}$/.test(digest??'')||
   url!==`https://github.com/${repository}/actions/runs/${runId}/artifacts/${artifactId}`)
  throw new Error('HANDOFF_UPLOAD_METADATA_UNVERIFIED');
 return {schema:'ikant-handoff-upload-output/1',head,run_id:Number(runId),artifact_id:Number(artifactId),
  artifact_digest:digest,artifact_url:url,status:'CI_UPLOAD_OUTPUTS_CHECKED',
  human_download:'NOT_ATTESTED',native_chatgpt:'BLOCKED_EXTERNAL'};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 try{
  console.log(JSON.stringify(verifyHandoffUpload({repository:process.env.GITHUB_REPOSITORY,
   head:process.env.GITHUB_SHA,runId:process.env.GITHUB_RUN_ID,
   artifactId:process.env.IKANT_ARTIFACT_ID,digest:process.env.IKANT_ARTIFACT_DIGEST,
   url:process.env.IKANT_ARTIFACT_URL})));
 }catch(e){console.error(String(e.message));process.exitCode=1;}
}
