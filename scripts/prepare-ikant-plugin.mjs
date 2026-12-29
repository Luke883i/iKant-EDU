/**
 * Stage a portable, PRIVATE plugin candidate for the EXISTING M2 gateway.
 * No guessed endpoint, invented OAuth issuer, token, deploy or ChatGPT install.
 */
import {existsSync,mkdirSync,writeFileSync,realpathSync,readFileSync} from 'node:fs';
import {resolve,join,dirname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
const SOURCE=join(ROOT,'assets','ikant-cognitive-gateway');
const SRC_SKILL='skills/ikant-cognitive-gateway/SKILL.md';
const fail=s=>{throw new Error('PLUGIN_CANDIDATE_'+s);};

export function validateMcpEndpoint(value){
 if(typeof value!=='string'||value.length>2048)fail('ENDPOINT_REQUIRED');
 let url;try{url=new URL(value);}catch{fail('ENDPOINT_INVALID');}
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||
    url.pathname!=='/mcp'||url.href!==value||
    !url.hostname.includes('.')||
    /(?:^localhost$|\.localhost$|\.local$|\.internal$|\.test$|\.example$)/i.test(url.hostname)||
    /^(?:127\.|10\.|192\.168\.|169\.254\.|0\.|::1$)/.test(url.hostname))
  fail('VERIFIED_PUBLIC_HTTPS_ENDPOINT_REQUIRED');
 return url.href;
}
export function prepareIkantPlugin({endpoint,outputDirectory,oauthMode,clientId=null,
 provider='pinned-eddsa',sourceDirectory=SOURCE}={}){
 const url=validateMcpEndpoint(endpoint);
 if(!['provided','dcr','cimd'].includes(oauthMode))fail('EXPLICIT_OAUTH_CLIENT_MODE_REQUIRED');
 if(!['pinned-eddsa','workos'].includes(provider))fail('AUTH_PROVIDER_INVALID');
 if(provider==='workos'&&(oauthMode!=='cimd'||
    url!=='https://ikant-edu-mcp-staging.onrender.com/mcp'))
  fail('WORKOS_CIMD_PINNED_ENDPOINT_REQUIRED');
 if(oauthMode==='provided'){
  if(typeof clientId!=='string'||!/^[-A-Za-z0-9._:]{1,200}$/.test(clientId))
   fail('PROVIDED_CLIENT_ID_REQUIRED');
 }else if(clientId!==null)fail('CLIENT_ID_ONLY_FOR_PROVIDED');
 if(typeof outputDirectory!=='string'||!outputDirectory.startsWith('/'))fail('ABSOLUTE_OUTPUT_REQUIRED');
 const out=resolve(outputDirectory);
 if(out===ROOT||out.startsWith(ROOT+sep)||existsSync(out))fail('OUTPUT_MUST_BE_NEW_OUTSIDE_REPO');
 const parent=dirname(out);
 if(!existsSync(parent)||realpathSync(parent)!==parent)fail('TRUSTED_OUTPUT_PARENT_REQUIRED');
 const manifest=JSON.parse(awaitRead(join(sourceDirectory,'plugin.json')));
 // Preserve the existing custom sourceDirectory package-layout interface.
 const skill=awaitRead(join(sourceDirectory,sourceDirectory===SOURCE?'SKILL.md':SRC_SKILL));
 if(manifest.name!=='ikant-cognitive-gateway'||!skill.startsWith('---\nname: ikant-cognitive-gateway\n'))
  fail('TEMPLATE_IDENTITY_INVALID');
 const scopes=provider==='workos'?['openid','offline_access']:['ikant:turn'];
 const auth={type:'oauth',client:{mode:oauthMode,...(oauthMode==='provided'?{clientId}:{})},
  baseScopes:scopes,defaultScopes:scopes};
 const mcp={
  $schema:'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json',
  mcpServers:{'ikant-edu':{type:'streamable-http',url,
   extensions:{'com.openai':{auth}}}}
 };
 mkdirSync(out,{mode:0o700});
 mkdirSync(join(out,'skills'),{mode:0o700});
 mkdirSync(join(out,'skills','ikant-cognitive-gateway'),{mode:0o700});
 writeFileSync(join(out,'plugin.json'),JSON.stringify(manifest,null,2)+'\n',{mode:0o600});
 writeFileSync(join(out,SRC_SKILL),skill,{mode:0o600});
 writeFileSync(join(out,'mcp.json'),JSON.stringify(mcp,null,2)+'\n',{mode:0o600});
 return Object.freeze({schema:'ikant-plugin-candidate-build/1',status:'CANDIDATE_ONLY',
  output_directory:out,tool_allowlist:['ikant_turn'],optional_ui_tool_allowlist:['ikant_render'],ui_tool_condition:'DISCOVERED_UI_CAPABILITY_AND_VALID_VIEW_REF',auth_provider:provider,endpoint_live:'NOT_ATTESTED',
  oauth_consent:'NOT_ATTESTED',chatgpt_connected:'NOT_ATTESTED',
  project_handoff:'INDEPENDENT_NOT_INSTALLED',deployment:'NOT_RUN'});
}
function awaitRead(path){
 // Keep template acquisition synchronous; no remote source or embedded secrets.
 return readFileSync(path,'utf8');
}

function args(argv){
 const map={};
 for(const item of argv){
  const m=/^--(endpoint|out|oauth-mode|client-id|provider)=(.+)$/.exec(item);
  if(!m||Object.hasOwn(map,m[1]))fail('CLI_ARGUMENT_INVALID');
  map[m[1]]=m[2];
 }
 return {endpoint:map.endpoint,outputDirectory:map.out,oauthMode:map['oauth-mode'],
  clientId:map['client-id']??null,provider:map.provider??'pinned-eddsa'};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 try{process.stdout.write(JSON.stringify(prepareIkantPlugin(args(process.argv.slice(2))))+'\n');}
 catch(e){console.error(String(e.message));process.exitCode=1;}
}
