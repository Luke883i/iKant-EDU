import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT=fileURLToPath(new URL('../',import.meta.url));
const OWNERS={
 readme:'README.md',
 runbook:'docs/MCP_RENDER_GATES.md',
 pilot:'docs/K3_POST44_RENDER_PILOT.md',
 plugin:'docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md',
 index:'docs/INDEX.md'
};
const ENDPOINT='https://ikant-edu-mcp-staging.onrender.com/';
const snapshot=()=>Object.fromEntries(Object.entries(OWNERS).map(([k,p])=>[k,readFileSync(resolve(ROOT,p),'utf8')]));
const required=(value,needle,code,errors)=>{if(!value.includes(needle))errors.push(code);};
export function auditRenderStagingDisclosure(d){
 const errors=[],{readme,runbook,pilot,plugin,index}=d;
 const manifest=readFileSync(resolve(ROOT,'render.yaml'),'utf8');
 const ingress=readFileSync(resolve(ROOT,'src/render-ingress.mjs'),'utf8');
 for(const [name,value] of Object.entries(d))
  if(name!=='index')required(value,name==='readme'?'[staging endpoint]('+ENDPOINT+')':ENDPOINT,'STAGING_URL_'+name,errors);
 required(readme,'### MCP — experimental','STAGING_ROOT_ENTRY',errors);
 required(readme,'Operator-reported staging; live operation not independently attested','STAGING_OPERATOR_REPORT_NOT_PROOF',errors);
 required(readme,'15 minutes without inbound traffic','STAGING_IDLE_WINDOW',errors);
 required(readme,'one minute','STAGING_WAKE_LATENCY',errors);
 required(readme,'A first MCP call may','STAGING_FIRST_CALL_FAILURE',errors);
 required(readme,'503 `MCP_NOT_ADMITTED`','STAGING_SEALED_503',errors);
 required(readme,'cross-restart state and replay are **not guaranteed**','STAGING_EPHEMERAL_STATE',errors);
 required(readme,'does **not** prove which Git SHA is running','STAGING_UNATTESTED_SHA',errors);
 required(readme,'independently verified OAuth','STAGING_NO_AUTO_OAUTH',errors);
 if(readme.trim().split(/\s+/).length>=2400)errors.push('STAGING_README_BUDGET');
 required(readme,'[Render Free limitations](https://render.com/docs/free)','STAGING_RENDER_CITATION',errors);
 required(runbook,'OPERATOR_REPORTED / LIVE_NOT_ATTESTED','STAGING_RUNBOOK_PROVENANCE',errors);
 required(runbook,'DEFAULT_SEALED_NOT_DEPLOYED','STAGING_HISTORICAL_INTEGRITY',errors);
 required(runbook,'Different 503 causes','STAGING_RUNBOOK_503',errors);
 required(runbook,'TIMEOUT_OR_COLD_START','STAGING_PROBE_UNKNOWN',errors);
 required(runbook,'SIGNED_LIVE_SOURCE','STAGING_EXTERNAL_GATE',errors);
 required(pilot,'STAGING_OPERATOR_REPORTED / LIVE_NOT_ATTESTED','STAGING_PILOT_PROVENANCE',errors);
 required(pilot,'CONNECTED_MCP_PILOT = SEALED_RENDER','STAGING_PILOT_AND',errors);
 required(pilot,'Sealed 503 is not a cold start','STAGING_PILOT_SEPARATION',errors);
 required(plugin,'not independently attested','STAGING_PLUGIN_UNVERIFIED',errors);
 required(plugin,'No plugin, OAuth or deployment is configured by this disclosure.','STAGING_PLUGIN_NO_GRANT',errors);
 required(index,'MCP remote delivery — operator-reported staging, live MCP acceptance open','STAGING_INDEX_STATUS',errors);
 required(index,'MCP_RENDER_GATES.md#current-operator-reported-staging-30-november-2026','STAGING_INDEX_ROUTE',errors);
 for(const [text,needle,code] of [
  [manifest,'plan: free','STAGING_SOURCE_FREE'],
  [manifest,'region: frankfurt','STAGING_SOURCE_REGION'],
  [manifest,'autoDeployTrigger: off','STAGING_SOURCE_MANUAL'],
  [ingress,"env.IKANT_RENDER_MCP_MODE??'sealed'",'STAGING_SEALED_DEFAULT_CODE'],
  [ingress,"error:'MCP_NOT_ADMITTED'",'STAGING_DENY_CODE']
 ])required(text,needle,code,errors);
 if(/(?:production[- ]ready|always[- ]on|real[- ]world[- ]verified|OAuth[- ]approved)/i.test(readme.slice(readme.indexOf('### MCP — experimental'),readme.indexOf('## Architecture'))))errors.push('STAGING_FALSE_PRODUCTION_PROMOTION');
 return [...new Set(errors)];
}
test('STAGING D0 SOURCE: root-first honest operator report and bounded MCP connection',()=>{
 assert.deepEqual(auditRenderStagingDisclosure(snapshot()),[]);
});
test('STAGING D1 physical temporary-file falsifiers and neutral restoration',()=>{
 const base=snapshot();
 const mutants=[
  ['readme','Operator-reported staging; live operation not independently attested','Live verified staging','STAGING_OPERATOR_REPORT_NOT_PROOF'],
  ['readme','[staging endpoint](https://ikant-edu-mcp-staging.onrender.com/)','[staging endpoint](https://other.invalid/)','STAGING_URL_readme'],
  ['readme','15 minutes without inbound traffic','perpetually running','STAGING_IDLE_WINDOW'],
  ['readme','one minute','instant startup','STAGING_WAKE_LATENCY'],
  ['readme','503 `MCP_NOT_ADMITTED`','200 MCP_ACTIVE','STAGING_SEALED_503'],
  ['readme','cross-restart state and replay are **not guaranteed**','state always persists','STAGING_EPHEMERAL_STATE'],
  ['readme','does **not** prove which Git SHA is running','proves the live release','STAGING_UNATTESTED_SHA'],
  ['runbook','OPERATOR_REPORTED / LIVE_NOT_ATTESTED','LIVE_PROVEN_AND_ACCEPTED','STAGING_RUNBOOK_PROVENANCE'],
  ['runbook','Different 503 causes','All 503 indicate cold start','STAGING_RUNBOOK_503'],
  ['pilot','STAGING_OPERATOR_REPORTED / LIVE_NOT_ATTESTED','STAGING_FULLY_ACCEPTED','STAGING_PILOT_PROVENANCE'],
  ['pilot','Sealed 503 is not a cold start','Sealed 503 is only a cold start','STAGING_PILOT_SEPARATION'],
  ['plugin','not independently attested','independently certified','STAGING_PLUGIN_UNVERIFIED'],
  ['index','MCP remote delivery — operator-reported staging, live MCP acceptance open','MCP remote delivery — connected','STAGING_INDEX_STATUS']
 ];
 const dir=mkdtempSync(join(tmpdir(),'ikant-staging-document-falsifiers-'));
 try{
  for(const [owner,before,after,expected] of mutants){
   assert.equal(base[owner].split(before).length,2,'MUTANT_ANCHOR_NOT_UNIQUE:'+owner+':'+before);
   const p=join(dir,owner+'.md');
   writeFileSync(p,base[owner].replace(before,after));
   const changed=readFileSync(p,'utf8');
   assert.ok(auditRenderStagingDisclosure({...base,[owner]:changed}).includes(expected),'SURVIVED:'+expected);
   writeFileSync(p,base[owner]);
   assert.deepEqual(auditRenderStagingDisclosure({...base,[owner]:readFileSync(p,'utf8')}),[],'RESTORE_FAILED:'+expected);
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});
