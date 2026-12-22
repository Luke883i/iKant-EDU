"""Physically alter candidate source copies; require the targeted native control to fail."""
import argparse, concurrent.futures, hashlib, json, pathlib, py_compile, re, subprocess, sys, tempfile

ROOT=pathlib.Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--archive');p.add_argument('--sha256');p.add_argument('--checkout');p.add_argument('--head',required=True);p.add_argument('--report',required=True);p.add_argument('--workers',type=int,default=3);args=p.parse_args()
source=ROOT/'scripts/session-host-carrier.py';original=source.read_text();baseline_sha=hashlib.sha256(source.read_bytes()).hexdigest()
base=[sys.executable,str(ROOT/'test/session-host-carrier-test.py'),'--head',args.head]
if args.archive:base+=['--archive',args.archive,'--sha256',args.sha256]
else:base+=['--checkout',args.checkout]
mutants=[
 ('PENDING_GATE','test_no_second_dispatch_and_bad_candidate',[("self.boot and self.diary_ready and self.focus_query is None and not self.pending and not self.failed","self.boot and self.diary_ready and self.focus_query is None and not self.failed")]),
 ('PREWRITE','test_prewrite_is_durable_before_send',[("self._save()\n            self._send(self.pending)","self._send(self.pending)")]),
 ('TERMINAL_CLOSURE','test_positive_closure_and_second_turn',[("self._terminal(e['turn'], e['status'], e.get('reason'))","pass")]),
 ('OWNER_A_EQUALITY','test_tampered_owner_never_delivered',[("and visual.get('slots') == slots and visual.get('machine_order') == list(KEYS)","and visual.get('machine_order') == list(KEYS)")]),
 ('FALSE_UI','test_forged_native_UI_attestation_rejected',[("            and plan.get('native_ui_attested') is False\n","")]),
 ('ENVELOPE_PIN','test_foreign_envelope_rejected',[("and e.get('source_head') == self.head and e.get('requestId') == self.pending['requestId']","and e.get('requestId') == self.pending['requestId']")]),
 ('DIARY_ID','test_tampered_diary_keeps_pending',[("and e.get('request_id') == self.pending['requestId'] and e.get('turn') == self.owner['turn']","and e.get('turn') == self.owner['turn']")]),
 ('READBACK_ID','test_mismatched_readback_retains_pending',[("and t.get('request_id') == e['request_id'] and t.get('session') == self.session","and t.get('session') == self.session")]),
 ('DEADLINE','test_local_deadline_blocks_send',[("            require(time.monotonic() < self.deadline, 'DEADLINE_EXPIRED_NO_COMPLETION')\n",""),("'answer': answer}, deadline=self.deadline)","'answer': answer})")]),
 ('CONSENT_GATE','test_diary_ungranted_and_explicit_choice',[("self.boot and self.diary_ready and self.focus_query is None and not self.pending and not self.failed","self.boot and self.focus_query is None and not self.pending and not self.failed")]),
 ('ARTIFACT_HASH','test_diary_revoke_and_artifact_eligibility',[("len(data) == st.st_size and hashlib.sha256(data).hexdigest() == a['sha256']","len(data) == st.st_size")]),
 ('REVOCATION_DELIVERY','test_diary_revoke_and_artifact_eligibility',[("if self.diary_mode != 'ACTIVE' or not self.diary_directory:","if not self.diary_directory:")]),
 ('DELIVERY_GAP','test_delivery_gap_is_not_replay_authority',[("and not self.closed and not self.delivery_gap and not self.out","and not self.closed and not self.out")]),
 ('DUPLICATE_ID','test_positive_closure_and_second_turn',[("request_id not in self.used_ids and len(self.used_ids) < 4096","len(self.used_ids) < 4096")]),
 ('UNKNOWN_CLOSED','test_native_timeout_and_unknown_readback',[("            else:\n                self._unresolved()\n        elif schema == OWNER","            else:\n                self._terminal(1, 'DOCUMENT_NOT_CREATED', 'invented', readback=True)\n        elif schema == OWNER")]),
 ('DIARY_READBACK_RACE','test_diary_readback_race_no_second_terminal',[("if readback:\n            self.reconciling = False\n            self.reconcile_id = None","if True:\n            self.reconciling = False\n            self.reconcile_id = None")]),
 ('READBACK_SEQUENCE','test_mismatched_readback_sequence',[("and self.owner['seq'] == e['state_seq']", "")]),
 ('READBACK_REASON','test_mismatched_readback_reason',[("and (t['diary_status'] == 'CREATED_SCOPED' and t.get('diary_reason') is None\n                         or t['diary_status'] == 'DOCUMENT_NOT_CREATED' and isinstance(t.get('diary_reason'), str))", "")]),
 ('OWNER_SEQUENCE','test_foreign_turn_sequence_rejected',[("require(owner['turn'] == expected_turn, 'OWNER_TURN_SEQUENCE_INVALID')", "pass")]),
 ('MULTIPLE_CARDS','test_multiple_slot_cards_rejected',[("and plan.get('separate_slot_cards') is False and plan.get('stack_axis') == 'VERTICAL'", "and plan.get('stack_axis') == 'VERTICAL'")]),
 ('ARTIFACT_PROVENANCE','test_artifact_observation_and_pending_revocation',[("if self.last_diary != json.dumps(event, sort_keys=True, ensure_ascii=True):", "if False:")]),
 ('SOCKET_PUBLICATION_RACE','test_private_socket_and_no_raw_event_injection',[("staging = carrier.directory / '.p'", "staging = path")]),
 ('PENDING_REVOCATION','test_artifact_observation_and_pending_revocation',[("if self.diary_command == 'revoke':\n                return {'eligible': False, 'reason': 'REVOCATION_PENDING'}", "if False:\n                return {'eligible': False, 'reason': 'REVOCATION_PENDING'}")]),
 ('R3_JOURNAL_TYPED','test_r3_typed_journal_and_terminal_eligibility',[("same = json.dumps(row, sort_keys=True, allow_nan=False) == json.dumps(expected, sort_keys=True, allow_nan=False)","same = row == expected")]),
 ('R3_TERMINAL_GATE','test_r3_typed_journal_and_terminal_eligibility',[("snapshot.get('journal_readback') != 'MATCHED_LOCAL_READBACK'","False")]),
]

def run(cmd):
    return subprocess.run(cmd,text=True,capture_output=True,timeout=90)

def one(row):
    name,case,edits=row;code=original
    for a,b in edits:
        if code.count(a)!=1:raise RuntimeError('MUTATION_ANCHOR_NOT_UNIQUE '+name)
        code=code.replace(a,b,1)
    with tempfile.TemporaryDirectory(prefix='mdec-mutant-') as tmp:
        target=pathlib.Path(tmp)/'carrier.py';target.write_text(code)
        py_compile.compile(str(target),doraise=True)
        r=run(base+['--carrier-module',str(target),'--case',case])
        # A compile/import/checkout failure is not a killed behavioral mutant.
        killed=r.returncode==1 and ('FAIL: '+case+' ') in r.stderr and 'Ran 1 test' in r.stderr and 'FAILED (failures=1)' in r.stderr
        return {'id':name,'test':case,'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'status':'KILLED' if killed else 'SURVIVED_OR_UNQUALIFIED','exit':r.returncode,'failure':next((x for x in r.stderr.splitlines() if x.startswith('AssertionError:')),None)}

positive=run(base)
if positive.returncode!=0:print(positive.stderr,file=sys.stderr);sys.exit('POSITIVE_CONTROL_FAILED')
with concurrent.futures.ThreadPoolExecutor(max_workers=min(max(args.workers,1),4)) as pool:
    rows=list(pool.map(one,mutants))
restored=run(base)
report={'schema':'ikant-host-carrier-physical-campaign/1','source_head':args.head,'candidate_sha256':baseline_sha,'positive_exit':positive.returncode,'positive_tests':re.search(r'Ran (\d+) tests?',positive.stderr).group(1),'mutants':rows,'restored_exit':restored.returncode,'restored_tests':re.search(r'Ran (\d+) tests?',restored.stderr).group(1) if 'Ran ' in restored.stderr else None,'candidate_unchanged':hashlib.sha256(source.read_bytes()).hexdigest()==baseline_sha,'scope':'Candidate carrier + actual isolated Node source. Observer faults synthetic. No external UI, Git history, live session or independent acceptance.'}
pathlib.Path(args.report).write_text(json.dumps(report,indent=2)+'\n')
for row in rows:print(row['id'],row['status'],row['failure'])
print('POSITIVE',report['positive_tests'],'RESTORED',report['restored_tests'],'KILLED',sum(x['status']=='KILLED' for x in rows),'/',len(rows))
sys.exit(0 if all(x['status']=='KILLED' for x in rows) and restored.returncode==0 and report['candidate_unchanged'] else 1)
