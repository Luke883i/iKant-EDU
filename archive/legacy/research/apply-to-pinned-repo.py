#!/usr/bin/env python3
"""Offline source overlay for a *future* PR, not a local target checkout.

Applies only to the exact PR64 source blobs. Refuses any changed HEAD/blob,
pre-existing edits, unexpected consumers or missing target files. Does not
commit, merge, or alter a live deployment. Before applying: independently
checkout the pinned PR64 commit in a permitted runner and review new owners.
"""
from pathlib import Path
import hashlib,sys,subprocess,re,json,argparse
HERE=Path(__file__).resolve().parents[3]
BASE='fb6a9b6b5d813976199f5d47d0cb8464fa337ccc'
LOCKS={
 'src/core.mjs':'8cb21c176d4e8d2c349b0b9b5ccf5a9196167faa',
 'src/store.mjs':'ca9e82ce85bfe7f451c803bc6a63620d09c2b524',
 'src/session-bootstrap.mjs':'cb374bf6059b90f5e2605fb732097f3f04bc1b03',
 'src/cognitive-backlog.mjs':'8b0e3d54159865bf8e1899c6f3a64305c625c083',
 'test/session-handoff.test.mjs':'7a9b68967206c26ccc4d9d1c714d1b5d30169df6',
 'project/PROMPT.md':'31707ebf44ea52d27b8f5e1bcc044c7b08ea79bf',
 'project/INSTALL_SESSION_CHAT.md':'f669f490c692591fb4af97da50513a2ba5af8cd3',
 'scripts/build-session-handoff.mjs':'155ec0771acb0af4a95b07719c9832bab015a208'
}
def blob_sha(data):return hashlib.sha1(f'blob {len(data)}\0'.encode()+data).hexdigest()
def once(text,old,new,path):
 if text.count(old)!=1:raise RuntimeError('ANCHOR_CHANGED:'+path+':'+repr(old[:100])+':'+str(text.count(old)))
 return text.replace(old,new,1)
def patch_core(s):
 p='src/core.mjs'
 s=once(s,"import { readFileSync } from 'node:fs';",
        "import { readFileSync } from 'node:fs';\nimport {selectCoreControl} from './decision-control-admission.mjs';\nimport {readOperatorTrustWitnesses, readOperatorFocusContext, deploymentMode} from './focus-trust-policy.mjs';",p)
 s=once(s,'ablateFaculties={},allowReflectiveRepair=false}={}) {','ablateFaculties={},allowReflectiveRepair=false,decisionFocus=null}={}) {',p)
 old='  const control=evaluateCausalLesion(input,{ablateReticulum,ablateFaculties,ablateCognitiveDelta});'
 new='''  const baselineControl=evaluateCausalLesion(input,{ablateReticulum,ablateFaculties,ablateCognitiveDelta});
  // Central self-projection is observational: a unique EXACT claim mention may
  // select a read-only shadow hypothesis, but never a permission. Chat/MCP do
  // not accept a client-selected release flag, issuer, or trust root.
  const focusMode=deploymentMode();
  const shadowCandidates=(focusMode==='SHADOW'||focusMode==='CANARY')&&decisionFocus===null?
    Object.values(next.claims).filter(c=>typeof c.statement==='string'&&c.statement.length>0&&msg.includes(c.statement)).slice(0,2):[];
  const operatorFocus=focusMode==='CANARY'?readOperatorFocusContext():null;
  const scopedFocus=focusMode==='CANARY'?(shadowCandidates.length===1&&operatorFocus?.claimId===shadowCandidates[0].id?operatorFocus:null):
    (decisionFocus??(shadowCandidates.length===1?{claimId:shadowCandidates[0].id}:null));
  const trusted=focusMode==='CANARY'?readOperatorTrustWitnesses():null;
  const authoritativePreTurn=focusMode==='CANARY'&&scopedFocus?
    deriveSelfLens(base,{principal,session,now,focusClaimId:scopedFocus.claimId,query:msg}):null;
  const control=selectCoreControl({baseline:baselineControl,input,focus:scopedFocus,
    sourceHead:process.env.IKANT_RUNNING_SOURCE_HEAD??null,now,
    authorizationStateSha256:authoritativePreTurn?.state_sha256??null,
    authorizationStateSeq:authoritativePreTurn?.seq??null,
    revocations:trusted?.revocations??null,reservation:trusted?.reservation??null,
    measureFocus:()=>{
      const lens=deriveSelfLens(next,{principal,session,now,focusClaimId:scopedFocus.claimId,query:msg});
      return evaluateFocusGateHypothesis(input,{focusClaimId:scopedFocus.claimId,localBinding:lens.focus.local_binding});
    }});'''
 return once(s,old,new,p)
def patch_bootstrap(s):
 p='src/session-bootstrap.mjs'
 s=once(s,"'src/session-bootstrap.mjs','src/store.mjs','src/witness-fence.mjs','src/cognitive-backlog.mjs',",
 "'src/session-bootstrap.mjs','src/store.mjs','src/witness-fence.mjs','src/cognitive-backlog.mjs',\n 'src/focus-trust-policy.mjs','src/decision-control-admission.mjs',",p)
 s=once(s," const receipt=verifyLocalSource({directory,expectedHead:head,sourceLock:lock});",
 " const receipt=verifyLocalSource({directory,expectedHead:head,sourceLock:lock});\n // Prevent a caller-controlled environment from contradicting the verified local source.\n if(process.env.IKANT_RUNNING_SOURCE_HEAD&&process.env.IKANT_RUNNING_SOURCE_HEAD!==head)fail('RUNNING_SOURCE_HEAD_MISMATCH');\n process.env.IKANT_RUNNING_SOURCE_HEAD=head;",p)
 return s
def patch_test(s):return once(s,'assert.equal(SOURCE_FILES.length,13);','assert.equal(SOURCE_FILES.length,15);','test/session-handoff.test.mjs')
def patch_prompt(s):
 add='''
## Central SelfLens integration — scoped local software only

SelfLens is a bounded **functional** self-model over state-owned claims, memory,
forecast, CognitiveDelta and the existing cognitive frame. It is not phenomenal
awareness or a world-truth oracle. This Project prompt is **not** a trusted
issuer, consent authority, release signer, or canary flag. The installed Node
runtime owns any `IKANT_FOCUS_MODE`; default `OFF`. Shadow can compute a
same-state candidate without changing the user-visible A, real `cognitiveTurn`
mode, StateVault, source receipts or OneShell. Never assert a canary is active
without independently verified runtime execution, an externally approved
release, trusted issuer/consent/revocation/replay evidence and field witness.
If a future core imports focus modules, verify the **complete** transitive
`SOURCE_FILES` closure and fresh signed/hashed manual ZIP on the exact new
HEAD. Existing ZIP links and Project prompts do not auto-upgrade.
'''
 return s+add

def patch_install(s):
 return s+'''

## Decision relevance runtime closure (new exact-HEAD installation required)

The pinned runtime source addition `src/focus-trust-policy.mjs` plus
`src/decision-control-admission.mjs` is **not** a new MCP tool, Project
permission, StateVault writer, or a new chat auto-hook. Both files must appear
in `src/session-bootstrap.mjs::SOURCE_FILES` and the transitive closure tested
by `scripts/build-session-handoff.mjs`. Build a **new** HEAD-pinned ZIP; never
reuse a prior revision's ZIP, source lock, or manual Project prompt.

Before any real ChatGPT Project experiment, have an authorized Node runner
verify the exact source SHA, source-lock, release configuration, and
`cognitiveTurn` original-A parity. Local `SHADOW` must not rewrite OneShell A;
`CANARY` requires a separately signed release, subject consent, signed trust
configuration, fresh revocation witness, durable nonce reservation, and an
independent field reviewer. Project text cannot set these properties, and a
local synthetic fixture is not production authorization. No automatic
installation, merge, deployment, or persistent memory is implied.
'''
PATCHES={'src/core.mjs':patch_core,'src/session-bootstrap.mjs':patch_bootstrap,'test/session-handoff.test.mjs':patch_test,
         'project/PROMPT.md':patch_prompt,'project/INSTALL_SESSION_CHAT.md':patch_install}
ADDITIONS=['src/focus-trust-policy.mjs','src/decision-control-admission.mjs']
def render(existing,mode):
 result={}
 for path,transform in PATCHES.items():
  if path not in existing:raise RuntimeError('TARGET_FILE_MISSING:'+path)
  raw=existing[path]
  if mode=='target' and blob_sha(raw)!=LOCKS[path]:raise RuntimeError('SOURCE_BLOB_DRIFT:'+path)
  result[path]=transform(raw.decode('utf8')).encode('utf8')
 # Re-pin the original six-role cognitive backlog to the actual NEW core blob.
 # This owner self-verifies core bytes on each call, so leaving its old pin
 # would break existing session-chat and diary flows even under OFF.
 pinPath='src/cognitive-backlog.mjs'
 oldPin="'src/core.mjs':'"+LOCKS['src/core.mjs']+"'"
 if existing[pinPath].decode('utf8').count(oldPin)!=1:raise RuntimeError('COGNITIVE_BACKLOG_CORE_PIN_DRIFT')
 newPin="'src/core.mjs':'"+blob_sha(result['src/core.mjs'])+"'"
 result[pinPath]=existing[pinPath].decode('utf8').replace(oldPin,newPin,1).encode('utf8')
 for path in ADDITIONS:
  if path in existing:raise RuntimeError('TARGET_OBJECT_COLLISION:'+path)
  result[path]=(HERE/path).read_bytes()
 return result

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--repo');ap.add_argument('--fixture',action='store_true');ap.add_argument('--write',action='store_true');ap.add_argument('--manifest');ap.add_argument('--staged-workflow');args=ap.parse_args()
 if not args.repo:ap.error('--repo required')
 root=Path(args.repo).resolve()
 if not args.fixture:
  actual=subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()
  if actual!=BASE:
   # GitHub Actions only: a single, as-yet-unexecuted bootstrap workflow commit
   # may sit atop the verified merged PR64 SHA. Any other difference fails.
   expected='.github/workflows/central-self-materialize.yml'
   if args.staged_workflow!=expected:raise SystemExit('PINNED_PR64_SHA_REQUIRED:'+actual)
   parent=subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD^'],text=True).strip()
   names=subprocess.check_output(['git','-C',str(root),'diff','--name-only',BASE,'HEAD'],text=True).splitlines()
   if parent!=BASE or names!=[expected]:raise SystemExit('PINNED_STAGING_COMMIT_NOT_EXACT:'+actual)

  if subprocess.check_output(['git','-C',str(root),'status','--porcelain'],text=True).strip():raise SystemExit('DIRTY_TREE_DENIED')
 files={p:(root/p).read_bytes() for p in LOCKS if (root/p).exists()}
 files.update({p:(root/p).read_bytes() for p in ADDITIONS if (root/p).exists()})
 changes=render(files,'fixture' if args.fixture else 'target')
 summary={'schema':'ikant-prepr65-source-overlay/1','pinned_pr64_head':BASE,'target_verified':not args.fixture,
          'changed_files':sorted(changes),'new_import_closure':ADDITIONS,'evidence':'CANDIDATE_PATCH_NOT_RUNTIME_WITNESS'}
 if args.write:
  for p,body in changes.items():
   dest=root/p;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(body)
 if args.manifest:Path(args.manifest).write_text(json.dumps(summary,indent=2)+'\n')
 print(json.dumps(summary))
if __name__=='__main__':main()
