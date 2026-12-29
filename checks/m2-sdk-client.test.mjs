// Independent official TypeScript MCP SDK v2 consumer, installed only in CI.
import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {Client,StreamableHTTPClientTransport} from '@modelcontextprotocol/client';
import {createPinnedEdDsaVerifier} from '../src/m2-identity.mjs';
import {runM2Loopback} from '../src/m2-loopback.mjs';
const kp=generateKeyPairSync('ed25519'),at=1900000000;
const issuer='https://sdk-issuer.example.test',aud='https://sdk-resource.example.test/mcp',keyId='sdk-test';
const verifier=createPinnedEdDsaVerifier({issuer,audience:aud,keyId,publicKeyPem:kp.publicKey.export({type:'spki',format:'pem'}),now:()=>at*1000});
const b=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
function testToken(){
 const h=b({alg:'EdDSA',typ:'at+jwt',kid:keyId}),p=b({iss:issuer,aud,sub:'sdk-student',iat:at-2,nbf:at-2,exp:at+240,scope:'ikant:turn'});
 return h+'.'+p+'.'+sign(null,Buffer.from(h+'.'+p),kp.privateKey).toString('base64url');
}
test('M2 SDK01: official v2 SDK negotiates modern era, discovers one tool and receives one verified text answer', {timeout:30000}, async()=>{
 const fixture=runM2Loopback({verifyAccessToken:verifier});
 await new Promise(resolve=>fixture.server.once('listening',resolve));
 const url=new URL('http://127.0.0.1:'+fixture.server.address().port+'/mcp');
 const cli=new Client({name:'ikant-m2-official-check',version:'1.0.0'},
  {versionNegotiation:{mode:{pin:'2026-07-28'}}});
 let phase='connect';
 try{
  const transport=new StreamableHTTPClientTransport(url,{requestInit:{headers:{Authorization:'Bearer '+testToken()}}});
  await cli.connect(transport);
  assert.equal(cli.getProtocolEra(),'modern');
  phase='listTools';
  const tools=await cli.listTools();
  assert.deepEqual(tools.tools.map(x=>x.name),['ikant_turn']);
  phase='callTool';
  const turn=await cli.callTool({name:'ikant_turn',arguments:{text:'Quali sono i limiti delle prove?',requestId:'m2_sdk_001',session:'edu'}});
  // The official SDK unwraps wire resultType; the separate raw-HTTP oracle checks it.
  assert.ok(Array.isArray(turn.content)&&turn.content.length>0);
  assert.equal(turn.structuredContent?.status,'PASS_SCOPED');
  assert.equal(typeof turn.structuredContent?.answer,'string');
  phase='retry';
  const retry=await cli.callTool({name:'ikant_turn',arguments:{text:'Quali sono i limiti delle prove?',requestId:'m2_sdk_001',session:'edu'}});
  assert.equal(retry.structuredContent?.status,'ALREADY_APPLIED');
  assert.equal(retry.structuredContent?.answer,null);
 }catch(e){process.stderr.write('M2_SDK_DIAGNOSTIC='+phase+':'+String(e?.message??e).replace(/[^A-Za-z0-9:_ -]/g,' ').slice(0,130)+'\n');throw e;}
 finally{await cli.close().catch(()=>{});await new Promise(resolve=>fixture.server.close(resolve));}
});

test('M2 SDK02: official v2 SDK negotiates UI, reads canonical resource and renders only the current original', {timeout:30000}, async()=>{
 const fixture=runM2Loopback({verifyAccessToken:verifier});
 await new Promise(resolve=>fixture.server.once('listening',resolve));
 const url=new URL('http://127.0.0.1:'+fixture.server.address().port+'/mcp');
 const mime='text/html;profile=mcp-app',extension='io.modelcontextprotocol/ui';
 const cli=new Client({name:'ikant-m2-official-ui-check',version:'1.0.0'},
  {versionNegotiation:{mode:{pin:'2026-07-28'}},capabilities:{extensions:{[extension]:{mimeTypes:[mime]}}}});
 let phase='connect';
 try{
  await cli.connect(new StreamableHTTPClientTransport(url,{requestInit:{headers:{Authorization:'Bearer '+testToken()}}}));
  assert.equal(cli.getProtocolEra(),'modern');
  phase='catalog';
  const tools=await cli.listTools();
  assert.deepEqual(tools.tools.map(x=>x.name),['ikant_turn','ikant_render']);
  const [turnTool,renderTool]=tools.tools;
  assert.ok(turnTool.outputSchema&&renderTool.outputSchema);
  assert.deepEqual(turnTool._meta.ui.visibility,['model']);
  assert.equal(turnTool._meta.ui.resourceUri,undefined);
  assert.deepEqual(renderTool._meta.ui.visibility,['model']);
  const uri=renderTool._meta.ui.resourceUri;
  assert.match(uri,/^ui:\/\/ikant\/oneshell-[a-f0-9]{64}\.html$/);
  phase='resources';
  const listed=await cli.listResources();
  assert.deepEqual(listed.resources.map(x=>[x.uri,x.mimeType]),[[uri,mime]]);
  const resource=await cli.readResource({uri});
  assert.equal(resource.contents.length,1);
  assert.equal(resource.contents[0].uri,uri);
  assert.equal(resource.contents[0].mimeType,mime);
  assert.match(resource.contents[0].text,/data:image\/png;base64,/);
  assert.ok(resource.contents[0].text.includes('HOST_REPORTED'));
  await assert.rejects(()=>cli.readResource({uri:'ui://ikant/unknown'}));
  phase='turn';
  const args={text:'Quali sono i limiti delle prove?',requestId:'m2_sdk_ui_001',session:'edu'};
  const turn=(await cli.callTool({name:'ikant_turn',arguments:args})).structuredContent;
  assert.equal(turn.status,'PASS_SCOPED');
  assert.equal(turn.new_turn,true);
  assert.ok(turn.view_ref&&turn.answer);
  const {view_ref,...original}=turn;
  phase='render';
  const renderArgs={viewRef:view_ref,requestId:args.requestId,session:args.session,host:{B:'Host note'}};
  const first=(await cli.callTool({name:'ikant_render',arguments:renderArgs}));
  assert.equal(first.structuredContent.render_only,true);
  assert.equal(first.structuredContent.new_turn,false);
  assert.deepEqual(first.structuredContent.original,original);
  assert.deepEqual(first.structuredContent.host_reported,renderArgs.host);
  assert.equal(first._meta['ikant/oneshell'].answer_sha256,original.receipt.answer_sha256);
  const retry=await cli.callTool({name:'ikant_render',arguments:renderArgs});
  assert.deepEqual(retry.structuredContent,first.structuredContent);
  phase='supersession';
  const second=(await cli.callTool({name:'ikant_turn',arguments:{...args,requestId:'m2_sdk_ui_002'}})).structuredContent;
  assert.equal(second.receipt.seq,original.receipt.seq+1);
  await assert.rejects(()=>cli.callTool({name:'ikant_render',arguments:renderArgs}));
 }catch(e){process.stderr.write('M2_SDK_DIAGNOSTIC=UI:'+phase+':'+String(e?.message??e).replace(/[^A-Za-z0-9:_ -]/g,' ').slice(0,130)+'\n');throw e;}
 finally{await cli.close().catch(()=>{});await new Promise(resolve=>fixture.server.close(resolve));}
});
