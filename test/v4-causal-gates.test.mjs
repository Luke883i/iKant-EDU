import test from 'node:test';
import assert from 'node:assert/strict';
import {cognitiveTurn,labCausalComparison,initialState} from '../src/core.mjs';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {createMcpRuntime} from '../src/server.mjs';
import {StateVault} from '../src/store.mjs';

test('V4 matched controlled repair ablation has a final-answer effect but never external truth',async()=>{
 const question='Spiega la fotosintesi';
 const provider=async prompt=>prompt.repair?
   'La fotosintesi converte energia solare in energia chimica utilizzabile dalle piante.':
   'La Luna e fatta di formaggio.';
 const baseline=await cognitiveTurn({text:question,provider,allowReflectiveRepair:false});
 const intervention=await cognitiveTurn({text:question,provider,allowReflectiveRepair:true});
 assert.notEqual(baseline.result.answer,intervention.result.answer);
 assert.equal(baseline.result.response_observation.repair_attempts,0);
 assert.equal(intervention.result.response_observation.repair_attempts,1);
 assert.equal(intervention.result.receipt.external_truth,'NOT_ATTESTED');
 assert.equal(intervention.result.external_benefit,'NOT_MEASURED');
});
test('V4 MCP and EDU wrappers use same core and same deterministic provider behavior, not shared transport authority',async()=>{
 const question='Che cosa e una rete neurale?';
 const provider=async()=>'Una rete neurale e un modello statistico che apprende relazioni da esempi.';
 const m=createMcpRuntime({vault:new StateVault(),principal:'mcp',provider});
 const e=createSessionChatRuntime({vault:new StateVault(),principal:'edu',provider});
 const r=await m.callTool('ikant_turn',{text:question,requestId:'m1-v4'});
 const s=await e.turn({text:question,requestId:'one'});
 assert.equal(r.answer,s.answer);
 assert.equal(r.receipt.native_chat_delivery,'NOT_ATTESTED');
 assert.equal(s.native_chat_delivery,'NOT_ATTESTED');
 m.vault.close();e.close();
});
test('V4 long sequence with archival opt-in is an actual durable replay, not a fabricated autobiography',async()=>{
 const vault=new StateVault({dbPath:':memory:'}),rt=createSessionChatRuntime({vault,principal:'owner',allowDurable:true});
 for(let i=0;i<20;i++){
   const r=await rt.turn({text:'Turno '+i+' tema '+(i%2?'identita':'memoria'),session:'journal',requestId:'r'+i,persist:true});
   assert.equal(r.new_turn,true);
 }
 const x=rt.exportSession({session:'journal',approved:true});
 assert.equal(x.events.length,20);assert.equal(x.gaps.length,0);assert.equal(x.state.turns,20);
 assert.equal(x.state.recent.length<=6,true); // bounded state is NOT the complete history
 assert.equal(x.events[0].record.text,'Turno 0 tema memoria');
 assert.equal(x.events[19].record.text,'Turno 19 tema identita');
 rt.close();
});
test('V4 lab effects and self-reports never certify emergence or consciousness',()=>{
 const x=labCausalComparison(initialState(),'Chi sei?',()=>1);
 assert.equal(x.real_world_control,'NOT_ATTESTED');
 assert.equal(x.level,'LAB_COMPARISON_ONLY');
});
