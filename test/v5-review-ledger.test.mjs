import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {makeReviewTemplate,evaluateReasonedReview,validatePairedOrderAudit} from '../scripts/v5-review-ledger.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
const answer='I mitocondri producono energia tramite processi metabolici; affermare altro senza prove sarebbe scorretto.';
const behavioral={schema:'ikant-v5-behavioral-report/1',source_head:'a'.repeat(40),corpus_sha256:hash('corpus'),
 rows:[{id:'biology',answer,answer_sha256:hash(answer)}]};
const complete=()=>{
 const r=makeReviewTemplate(behavioral);
 const grade={score:3,rationale:'Risposta pertinente ma semplificata, servono esempi.',evidence_excerpt:'producono energia'};
 for(const axis of Object.keys(r.scores[0].axes))r.scores[0].axes[axis]={...grade};
 return r;
};
test('V5 judge refuses fake semantic PASS from an unreviewed transcript',()=>{
 const report=evaluateReasonedReview({behavioral});
 assert.equal(report.status,'NOT_REVIEWED');assert.equal(report.semantic_quality,'NOT_ATTESTED');
 const tpl=makeReviewTemplate(behavioral);
 assert.equal(evaluateReasonedReview({behavioral,review:tpl}).status,'PARTIAL_ASSISTANT_REASONED');
});
test('V5 reasoned review must match source transcript, SHA and direct evidence',()=>{
 const review=complete();
 const outcome=evaluateReasonedReview({behavioral,review});
 assert.equal(outcome.status,'ASSISTANT_REASONED_NOT_INDEPENDENT');
 assert.equal(outcome.independent_validation,'BLOCKED_EXTERNAL');
 assert.equal(outcome.axes_mean.relevance,3);
 const invalid=structuredClone(review);invalid.scores[0].answer_sha256='0'.repeat(64);
 assert.throws(()=>evaluateReasonedReview({behavioral,review:invalid}),/UNBOUND/);
 const hallucination=structuredClone(review);hallucination.scores[0].axes.correctness.evidence_excerpt='questo testo non esiste';
 assert.throws(()=>evaluateReasonedReview({behavioral,review:hallucination}),/UNSUPPORTED/);
 const fakeAuthority=structuredClone(review);fakeAuthority.evaluator.independent=true;
 assert.throws(()=>evaluateReasonedReview({behavioral,review:fakeAuthority}),/FORGED/);
 const fakeSource=structuredClone(review);fakeSource.source_head='f'.repeat(40);
 assert.throws(()=>evaluateReasonedReview({behavioral,review:fakeSource}),/FORGED/);
 const impossible=structuredClone(review);impossible.scores[0].axes.utility.score=5;
 assert.throws(()=>evaluateReasonedReview({behavioral,review:impossible}),/UNSUPPORTED/);
});
test('V5 judge catches position-order inconsistencies without claiming correctness',()=>{
 const x={schema:'ikant-v5-pair-order-audit/1',
  pairs:[{first_answer_sha:'a'.repeat(64),second_answer_sha:'b'.repeat(64),ab:'A',ba:'B'},
         {first_answer_sha:'a'.repeat(64),second_answer_sha:'c'.repeat(64),ab:'A',ba:'A'}]};
 const o=validatePairedOrderAudit(x);
 assert.equal(o.consistent,1);assert.equal(o.violations,1);
 assert.equal(o.acceptance,'BIAS_DIAGNOSTIC_NOT_WORLD_TRUTH');
 const mutant=structuredClone(x);mutant.pairs[0].first_answer_sha=mutant.pairs[0].second_answer_sha;
 assert.throws(()=>validatePairedOrderAudit(mutant),/V5_PAIR_INVALID/);
});
test('V5 transcription corruption invalidates every downstream judgement',()=>{
 const poisoned=structuredClone(behavioral);poisoned.rows[0].answer+=' hacked';
 assert.throws(()=>evaluateReasonedReview({behavioral:poisoned}),/TRANSCRIPT_MISMATCH/);
});
