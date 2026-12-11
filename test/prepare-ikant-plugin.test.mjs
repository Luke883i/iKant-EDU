import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,existsSync,readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {prepareIkantPlugin,validateMcpEndpoint} from '../scripts/prepare-ikant-plugin.mjs';
const sample='https://mcp.example.org/mcp'; // Syntax fixture only; never publish it as a live endpoint.
test('PLUGIN P01: no guessed server URL, no implicit OAuth mode and no output on invalid input',()=>{
 const root=mkdtempSync(join(tmpdir(),'ikant-plugin-negative-'));
 try{
  for(const bad of [undefined,'','http://mcp.example.org/mcp',
   'https://localhost/mcp','https://127.0.0.1/mcp',
   'https://mcp.example.org/other','https://mcp.example.org/mcp?token=x',
   'https://user:secret@mcp.example.org/mcp','https://mcp.example.org/mcp#secret']){
   assert.throws(()=>validateMcpEndpoint(bad),/PLUGIN_CANDIDATE_/);
  }
  assert.throws(()=>prepareIkantPlugin({outputDirectory:join(root,'no_url'),oauthMode:'dcr'}),/ENDPOINT_REQUIRED/);
  assert.throws(()=>prepareIkantPlugin({endpoint:sample,outputDirectory:join(root,'no_mode')}),/OAUTH_CLIENT_MODE_REQUIRED/);
  assert.throws(()=>prepareIkantPlugin({endpoint:sample,outputDirectory:join(root,'no_client'),oauthMode:'provided'}),/CLIENT_ID_REQUIRED/);
  assert.throws(()=>prepareIkantPlugin({endpoint:sample,outputDirectory:join(root,'wrong_client'),oauthMode:'cimd',clientId:'oops'}),/CLIENT_ID_ONLY_FOR_PROVIDED/);
  assert.equal(existsSync(join(root,'no_url')),false);
  assert.equal(existsSync(join(root,'no_mode')),false);
  assert.equal(existsSync(join(root,'no_client')),false);
  assert.equal(existsSync(join(root,'wrong_client')),false);
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('PLUGIN P02: authorized operator may generate valid candidate metadata without inventing live evidence',()=>{
 const root=mkdtempSync(join(tmpdir(),'ikant-plugin-build-'));
 try{
  for(const mode of ['dcr','cimd','provided']){
   const out=join(root,mode);
   const receipt=prepareIkantPlugin({endpoint:sample,outputDirectory:out,
    oauthMode:mode,...(mode==='provided'?{clientId:'public-client-1'}:{})});
   assert.equal(receipt.status,'CANDIDATE_ONLY');
   assert.equal(receipt.endpoint_live,'NOT_ATTESTED');
   assert.equal(receipt.oauth_consent,'NOT_ATTESTED');
   assert.equal(receipt.chatgpt_connected,'NOT_ATTESTED');
   assert.equal(receipt.project_handoff,'INDEPENDENT_NOT_INSTALLED');
   const plugin=JSON.parse(readFileSync(join(out,'plugin.json'),'utf8'));
   const mcp=JSON.parse(readFileSync(join(out,'mcp.json'),'utf8'));
   const skill=readFileSync(join(out,'skills','ikant-cognitive-gateway','SKILL.md'),'utf8');
   assert.equal(plugin.$schema,'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json');
   assert.equal(mcp.$schema,'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json');
   assert.equal(mcp.mcpServers['ikant-edu'].url,sample);
   assert.equal(mcp.mcpServers['ikant-edu'].extensions['com.openai'].auth.client.mode,mode);
   assert.deepEqual(mcp.mcpServers['ikant-edu'].extensions['com.openai'].auth.baseScopes,['ikant:turn']);
   assert.ok(skill.startsWith('---\nname: ikant-cognitive-gateway\n'));
   assert.match(skill,/A.*exact returned answer|exact returned answer/);
   assert.throws(()=>prepareIkantPlugin({endpoint:sample,outputDirectory:out,
    oauthMode:mode,...(mode==='provided'?{clientId:'public-client-1'}:{})}),/OUTPUT_MUST_BE_NEW/);
  }
 }finally{rmSync(root,{recursive:true,force:true});}
});

// Distribution layout remains unchanged; source layout is not a second client.
test('PLUGIN P03: flat source and custom legacy layout produce identical bytes; invalid templates fail closed',()=>{
 const root=mkdtempSync(join(tmpdir(),'ikant-plugin-layout-'));
 try{
  const source=new URL('../assets/ikant-cognitive-gateway/',import.meta.url);
  const legacy=join(root,'legacy'),skill='skills/ikant-cognitive-gateway/SKILL.md';
  mkdirSync(join(legacy,'skills','ikant-cognitive-gateway'),{recursive:true});
  const manifest=readFileSync(new URL('plugin.json',source)),instructions=readFileSync(new URL('SKILL.md',source));
  writeFileSync(join(legacy,'plugin.json'),manifest);writeFileSync(join(legacy,skill),instructions);
  const flat=join(root,'flat'),nested=join(root,'nested');
  const args={endpoint:sample,oauthMode:'dcr'};
  prepareIkantPlugin({...args,outputDirectory:flat});
  prepareIkantPlugin({...args,outputDirectory:nested,sourceDirectory:legacy});
  for(const path of ['plugin.json','mcp.json',skill])assert.deepEqual(readFileSync(join(flat,path)),readFileSync(join(nested,path)),path);
  assert.deepEqual(readFileSync(join(flat,skill)),instructions);
  writeFileSync(join(legacy,skill),'invalid skill identity');
  const rejected=join(root,'rejected');
  assert.throws(()=>prepareIkantPlugin({...args,outputDirectory:rejected,sourceDirectory:legacy}),/TEMPLATE_IDENTITY_INVALID/);
  assert.equal(existsSync(rejected),false);
 }finally{rmSync(root,{recursive:true,force:true});}
});
