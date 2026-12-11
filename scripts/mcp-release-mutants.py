#!/usr/bin/env python3
"""Finite physical source mutations of the R10 gates; not attack automation.
Only execute the read-only static audit in isolated temp source copies.
"""
from pathlib import Path
import subprocess, tempfile, shutil, json
ROOT=Path(__file__).resolve().parents[1]
CASES=[
 ('root_not_and','archive/legacy/contracts/mcp-release-roadmap-r10.json','"GLOBAL_MCP_CONNECTED": [','"GLOBAL_FALSE": [','AND_GATE_DRIFT'),
 ('external_group_removed','archive/legacy/contracts/mcp-release-roadmap-r10.json','"EXTERNAL_CONNECTION"\n    ],','"NO_EXTERNAL"\n    ],','AND_GATE_DRIFT'),
 ('external_false_pass','archive/legacy/contracts/mcp-release-roadmap-r10.json','"id": "E00",\n      "kind": "EXTERNAL",\n      "owner": "workspace admin",','"id": "E00",\n      "kind": "EXTERNAL",\n      "owner": "",','MISSING_OWNER_OR_ORACLE'),
 ('release_status_forged','archive/legacy/contracts/mcp-release-roadmap-r10.json','"positive": "real ChatGPT plugin connected with tool discovery and two-turn evidence",\n      "negative": "ChatGPT instruction alone or URL alone falsely claims connected",\n      "depends_on": [\n        "R07"\n      ],\n      "status": "BLOCKED_EXTERNAL"','"positive": "real ChatGPT plugin connected with tool discovery and two-turn evidence",\n      "negative": "ChatGPT instruction alone or URL alone falsely claims connected",\n      "depends_on": [\n        "R07"\n      ],\n      "status": "PASS_GLOBAL"','FALSE_EXTERNAL_PASS'),
 ('duplicate_node','archive/legacy/contracts/mcp-release-roadmap-r10.json','"id": "H",\n      "name": "ChatGPT Host and workspace"','"id": "U",\n      "name": "ChatGPT Host and workspace"','DUPLICATE_GRAPH_NODE'),
 ('dangling_edge','archive/legacy/contracts/mcp-release-roadmap-r10.json','"source": "U",\n      "target": "H"','"source": "NOWHERE",\n      "target": "H"','DANGLING_GRAPH_EDGE'),
 ('missing_oracle','archive/legacy/contracts/mcp-release-roadmap-r10.json','"positive": "main/tree W4 merge authenticated and clean"','"positive": ""','MISSING_OWNER_OR_ORACLE'),
 ('wrong_protocol','src/server.mjs',"export const MCP_PROTOCOL_VERSION='2025-06-18'","export const MCP_PROTOCOL_VERSION='2001-01-01'",'PROTOCOL_CHANGE_REQUIRES_REBASE'),
 ('tool_name_missing','src/server.mjs',"name:'ikant_memory_view'","name:'ikant_zombie'",'MISSING_ikant_memory_view'),
 ('no_local_only_guard','src/server.mjs',"if(!['127.0.0.1','::1'].includes(host))throw","if(false)throw",'AUDIT_SOURCE_DRIFT_server_host_loopback_only'),
 ('health_auth_guard_removed','src/server.mjs',"if(!client){res.writeHead(401","if(false){res.writeHead(401",'AUDIT_SOURCE_DRIFT_health_behind_bearer'),
 ('mcp_required_id_erased','src/server.mjs',"required:['correct','turn'],additionalProperties:false}},['text','requestId'])},","required:['correct','turn'],additionalProperties:false}},['text'])},",'AUDIT_SOURCE_DRIFT_mcp_id_required'),
 ('session_id_guard_erased','src/session-chat.mjs',"if(typeof requestId!=='string'||!SESSION.test(requestId))","if(false)",'AUDIT_SOURCE_DRIFT_session_id_required'),
 ('precommit_erased','src/server.mjs',"MCP_PRECOMMIT_TURN_RECEIPT_MISMATCH","MCP_PRECOMMIT_ERASED",'AUDIT_SOURCE_DRIFT_mcp_precommit'),
 ('postcommit_erased','src/server.mjs',"MCP_TURN_RECEIPT_MISMATCH","MCP_POSTCOMMIT_ERASED",'AUDIT_SOURCE_DRIFT_mcp_postcommit'),
 ('readme_native_lie','README.md','**not** automatically connected to ChatGPT','**is** automatically connected to ChatGPT','AUTHORITY_BOUNDARY_DOC_DRIFT_README'),
 ('readiness_deployed_lie','docs/MCP_RELEASE_READINESS.md','NOT_DEPLOYED / NOT_ATTESTED','DEPLOYED / VERIFIED','AUTHORITY_BOUNDARY_DOC_DRIFT_docs/MCP_RELEASE_READINESS.md'),
 ('guide_hook_lie','docs/MCP_FIRST_DEVELOPER.md','not ChatGPT installation','is ChatGPT installation','AUTHORITY_BOUNDARY_DOC_DRIFT_docs/MCP_FIRST_DEVELOPER.md'),
 ('runbook_live_lie','docs/MCP_RENDER_GATES.md','DEFAULT_SEALED_NOT_DEPLOYED','MCP_DEPLOYED_AND_ACCEPTED','AUTHORITY_BOUNDARY_DOC_DRIFT_docs/MCP_RENDER_GATES.md')]

def audit(path):
 r=subprocess.run(['node','scripts/mcp-release-audit.mjs','--check'],cwd=path,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,timeout=8)
 return r.returncode,r.stdout+r.stderr

base_rc,base_out=audit(ROOT)
if base_rc:raise SystemExit('BASELINE_AUDIT_RED:'+base_out[-900:])
results=[]
for name,path,needle,repl,expected in CASES:
 with tempfile.TemporaryDirectory(prefix='ikant-mcp-mut-') as tmp:
  run=Path(tmp)
  for p in ['src','contracts','docs','scripts']:
   shutil.copytree(ROOT/p,run/p,ignore=shutil.ignore_patterns('*.pyc','__pycache__'))
  for p in ['README.md','ontology.json','package.json']:
   shutil.copy2(ROOT/p,run/p)
  target=run/path
  s=target.read_text()
  n=s.count(needle)
  if n!=1:
   results.append({'name':name,'outcome':'INVALID_MUTATION','reason':f'anchor={n}'});continue
  target.write_text(s.replace(needle,repl))
  rc,out=audit(run)
  results.append({'name':name,'outcome':'KILLED' if rc!=0 and expected in out else 'SURVIVED',
                  'exit':rc,'expected':expected,'observed':expected in out})
report={'schema':'ikant-mcp-finite-physical-mutants-r10/1','kind':'PHYSICAL_FILE_CHANGES_IN_ISOLATED_TEMP_TREES',
        'total':len(results),'killed':sum(x['outcome']=='KILLED' for x in results),
        'survivors':[x for x in results if x['outcome']!='KILLED'],'results':results}
print(json.dumps(report,indent=2))
if report['survivors']:raise SystemExit(1)
