import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,existsSync,readFileSync} from 'node:fs';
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
