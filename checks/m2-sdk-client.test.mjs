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
