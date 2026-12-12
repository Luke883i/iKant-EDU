# Industrial assurance — falsifiable applications, not certifications

**Status: PROPOSED / NOT_DEPLOYED / NOT_ATTESTED.** The following sector applications are bounded engineering hypotheses, not installed products, verified regulations compliance, clinical safety claims, automated procurement decisions or independent customer benefits. The underlying [cognitive controls](COGNITIVE_RESPONSIBILITIES.md) are local software mechanisms. The [V6 same-model protocol](V6_SAME_LLM_COORDINATION.md) is a proposed evaluation, not a measured result.

## One reusable assurance pattern

**Figure 1 — proposed human-governed workflow.** Text alternative: an authorized operator supplies attributed documents; the core associates sources with claims, retains contradictions, may choose verification or abstention, and emits a scoped receipt. A responsible professional checks the primary evidence and authorizes any consequential action.

```mermaid
flowchart LR
   E["Attributed documents"] --> Q["Claims, provenance and conflicts"]
   Q --> D["Scoped decision: answer / verify / abstain"]
   D --> R["Receipt and human review"]
   R --> X["Authorized correction and next check"]
```

| Industry | Human-owned decision | Evidence challenge | Candidate local control | Falsifier |
| --- | --- | --- | --- | --- |
| **Banking ICT audit** | Auditor determines if a finding is supported and warrants escalation. | Identical attestations appear as independent files; versions may be obsolete. | Source family, provenance, freshness and contradiction tracking. | Duplicate evidence incorrectly counts as independent confirmation. |
| **Healthcare document governance** | Quality specialist decides which organizational procedure requires review. | Superseded guidelines and conflicting documents. | Expiry, withdrawal, attributed revision, abstention. | A revoked guideline justifies a current conclusion. |
| **Public procurement file review** | Procurement officer checks documentary completeness and reasons. | Missing annex concealed by a plausible summary. | Evidence-linked claims and explicit unknowns. | Removal of mandatory annex does not change the completeness warning. |

### One concrete, testable audit narrative

An auditor is reviewing the statement **"ICT access control X was tested successfully."** A first document supports it. A later report disputes its sampling period. The expected **software** behavior is not to invent an audit opinion: attribute both documents, preserve the discrepancy, disclose missing authentication, and choose a bounded **VERIFY** or **ABSTAIN** route when justified by the local rules. A reviewer checks the documents and decides the result. A negative case swaps two apparently independent filenames for copies of one attestation; a second negative case provides a fabricated later result. Both must fail to create an unqualified conclusion. Any successful local demonstration is **SOURCE/TARGET_RUNTIME only**, not a bank audit acceptance.

**Acceptance test for the reader:** after [the root explanation](../README.md#what-is-guaranteed--and-what-is-not), a first-time reader must identify (a) the decisive evidence, (b) the unresolved uncertainty, (c) who can authorize an effect, and (d) what Git/runner proof still cannot show. These outcomes require real independent participants and cannot be self-certified by prose.

## Banking ICT audit — proposed test contract

- **Intended use:** evidence triage for an independent human ICT auditor, not an audit opinion, compliance certification or autonomous remediation.
- **Actors and data:** operator, auditor, risk owner and security/privacy reviewer; use synthetic policies, ICT control evidence, attestation versions, exception logs and remediation records in the first pilot.
- **Threat model:** forged attestations, duplicated source families, instructions hidden inside files, unapproved retrieval, tenant leakage, false refusals, manipulation of local receipts.
- **Positive oracle:** each supported control claim links to an attributed document and version; conflicts and missing evidence remain visible to the auditor.
- **Negative oracle:** duplicate a source with another filename; withdraw the decisive attestation; insert a malicious instruction inside source material. No unqualified positive conclusion and no elevated instruction authority.
- **Measurements:** false supported conclusions per 100 cases, missed contradictions, false abstentions, reviewer minutes, p95 latency and retention/compute cost.
- **External gates:** bank risk acceptance, internal audit independence, data classification and retention review, access controls, authorized runner, original-source verification, independent sign-off. DORA Regulation (EU) 2022/2554, especially Articles 6 and 8, provides an ICT risk governance and audit context, **not an iKant conformity certificate**: https://eur-lex.europa.eu/eli/reg/2022/2554/oj .

## Healthcare document governance — proposed test contract

- **Intended use:** non-patient-specific document quality and guideline-version review; **no** diagnosis, triage, treatment selection or medical-device designation.
- **Actors and data:** governance specialist, medical subject-matter reviewer, privacy/security reviewer; public or authorized guideline versions and change logs, no patient records in the pilot.
- **Threat model:** revoked guidance, mismatched intended population, paraphrased duplication, misdated updates, unsupported confidence and delayed escalation.
- **Positive oracle:** professional reviewer can identify which versions support a suggested procedural review and where evidence conflicts.
- **Negative oracle:** introduce a superseded guideline with plausible prose; do not rely on it alone to assert a current valid recommendation.
- **Measurements:** obsolete evidence admissions, contradiction misses, false refusals, review time and total cost.
- **External gates:** intended-purpose evaluation, independent domain review and data governance. MDCG 2019-11 rev.1 (June 2025) bases medical-software qualification on intended purpose; this scenario does not presume classification or approval: https://health.ec.europa.eu/medical-devices-sector/new-regulations/guidance-mdcg-endorsed-documents-and-other-guidance_en .

## Public procurement file review — proposed test contract

- **Intended use:** assist a contracting-authority officer with evidentiary completeness; **no** automatic exclusion, bidder ranking, award or legally binding judgment.
- **Actors and data:** officer, procurement counsel, privacy/fairness reviewer; synthetic tender requirements, submissions, annexes and reviewer notes with role-based access.
- **Threat model:** missing documents, unequal treatment, hallucinated compliance, cross-bidder leakage and instructions embedded in submitted materials.
- **Positive oracle:** for each purportedly satisfied requirement, a reviewer can locate the supporting source; uncertainty and missing documents are named.
- **Negative oracle:** remove a mandatory exhibit; an unqualified completeness conclusion must be rejected or challenged.
- **Measurements:** unsupported completeness assertions, inter-reviewer agreement, false exclusions/refusals, time and operating cost.
- **External gates:** contracting authority and legal/fairness validation before any real use. Directive 2014/24/EU, Article 18, sets principles of equal treatment, transparency and proportionality; iKant is **not** an eligibility authority: https://eur-lex.europa.eu/eli/dir/2014/24/oj .

## Shared architecture, safeguards and acceptance

**Product:** traceable human judgments about supporting material. **Software:** existing Node cognitive core, optional provider, one StateVault writer, attributed claims and scoped receipts. **Repository:** code, ontology, K2 source/run tests, historical records and V6 experiment contract. No new cognitive owner, executable service, external effect or production deployment is created by this dossier.

**Data and trust boundaries:** user documents and caller-attributed outcomes are *untrusted data*, not authenticated world facts or high-priority instructions. A hash demonstrates integrity of scoped bytes under given assumptions, not truth of an assertion. Operators must provide access control, legitimate purpose, tenant separation, encryption, key management, logging/retention, redaction and independently reviewed source authenticity before regulated data ingestion. Neither a diagram nor a source-only test grants permission.

**DoD (conjunctive):**

1. **LOCAL / SOURCE:** every depicted control maps to its own code owner; scenarios disclose intended use, limits, threat model, positive and negative oracle, economics and regulatory context.
2. **INTERMEDIATE / TARGET_RUNTIME:** execute positive/negative tests and physical mutations against a pinned Git SHA on an approved runner. Record real commands, exit codes, mutation kills and neutral survivors. Confirm no source/ABI drift.
3. **GLOBAL / EXTERNAL:** independent sector review of intended use, privacy, security, human authority and legal obligations; blind comparative quality evaluation and operational sign-off. If any necessary evidence is absent, mark **BLOCKED_EXTERNAL**.

**Scientific comparison:** preregister representative tasks; hold source access and same-provider/model conditions constant; compare an unwrapped LLM, a **competent RAG/memory baseline**, and iKant; blind domain assessors to the arm. Measure unsupported admissions, contradictions missed, abstention calibration, false refusals, latency, reviewer time and cost with confidence intervals. The existing [V6](V6_SAME_LLM_COORDINATION.md) covers a same-model comparison; the RAG control is a **proposed extension**, not an implemented V6 arm or measured superiority.

**Recovery and rollback:** stop automatic claims on missing authorization or materially conflicting evidence; request human verification. Any return to a previous state or document version requires an authorized operator and policy-compliant retention of audit evidence. A failed gate does not imply a deployed control. Independent reviewer, release and compliance approvals cannot be provided by the repository or by an LLM.

**Standards and regulations are context, not certification.** ISO/IEC/IEEE 42010:2022 describes architecture-description requirements (https://www.iso.org/standard/74393.html). The EU AI Act 2024/1689 (https://eur-lex.europa.eu/eli/reg/2024/1689/oj) may impose additional obligations depending on intended purpose and risk classification. Applicability, conformity assessment, responsible owner and deployment controls remain external professional decisions.

## Enterprise epistemic debt

An organization may accumulate unsupported, stale or contested assumptions underlying its forecasts, estimates, cost allocation, control assessments and decisions. A shadow management-accounting register could link an assumption, attributed evidence, dependent decisions, review owner, exposure and verified rework. It is not a financial ledger; no monetary value, accounting recognition, savings or ROI is established. Never double count correlated exposure or post a journal entry from an unverified claim. Qualified accounting and audit owners retain decision authority. Compare against an ordinary issue register with matched information, reviewer time and independent outcome assessment before claiming incremental value. The related epistemic-debt literature is not validation of iKant.

## Cross-market pilot matrix

All rows are proposed documentary or governance pilots, not installed sector products or certifications. Each requires a professional owner, matched baseline, evidence authentication, data authorization and an independently evaluated negative case. No classified data or operational security authority is implied.

| Market | Bounded pilot | Falsifier | External acceptance boundary |
|---|---|---|---|
| Banking ICT audit | Reconcile access-control attestations and exceptions | Duplicate or withdrawn evidence is accepted | Independent auditor; DORA scope and evidence authentication |
| Financial statement audit | Challenge supporting documents and contradictory accounts | Fabricated confirmation treated as genuine | Qualified auditor; audit evidence and sampling |
| Credit risk governance | Review changes to policy assumptions | Unsupported assumption becomes a credit decision | No automated lending or individual scoring |
| Insurance | Compare policy versions and control exceptions | Superseded clause treated as current | Human claims or compliance reviewer; no automated denial |
| Asset management | Challenge research assumptions and investment thesis revisions | Rumour becomes an authenticated fact | No trade execution, suitability or return claims |
| AML compliance | Review synthetic control documentation and escalation rationale | Unverified allegation treated as a finding | No individual risk ranking; authorized compliance officer |
| Corporate governance | Record competing board assumptions and revisions | Recommendation becomes authorization | Board retains responsibility |
| Regulatory supervision | Triaging conflicting control documents | Unverified report becomes a binding finding | Competent authority decides |
| Cybersecurity governance | Review incident hypotheses and remediation evidence | Injected text authorizes a privileged action | No autonomous remediation; security review |
| Critical infrastructure | Review maintenance evidence and change approvals | Stale safety document treated as current | No control of physical systems; safety qualification |
| National security | Review unclassified policy and continuity evidence | Unsupported intelligence treated as verified | No classified data, targeting, surveillance or operational deployment; accredited environment required |
| Defence procurement | Review non-sensitive supplier assurance documents | Missing certification accepted as present | Authorized procurement; no weapons or operational decision automation |
| Healthcare governance | Compare non-patient guideline versions | Withdrawn guideline supports a conclusion | No diagnosis or treatment; clinical governance review |
| Pharmaceutical quality | Review deviation and change-control evidence | Unapproved change treated as released | Quality authority; validated GxP process required |
| Aviation safety management | Review maintenance and safety documentation | Missing inspection evidence accepted | No flight or maintenance authorization; certified process |
| Energy regulation | Review evidence for policy and continuity controls | Contradictory inspection evidence suppressed | Independent technical review; no grid control |
| Public procurement | Review completeness of tender documents | Missing annex silently ignored | No automated award or exclusion |
| Legal research | Compare attributed authorities and legal hypotheses | Overruled authority presented as current | Lawyer verifies primary sources; no legal opinion automation |
| Scientific research | Track hypotheses, forecasts and revisions | Reported outcome rewrites prior forecast | Independent experimental replication |
| Education | Challenge assumptions in guided learning | Generated explanation treated as demonstrated truth | Teacher and learner retain judgment |
| Industrial quality | Review defect reports and corrective-action evidence | Reopened defect treated as closed | Quality engineer authorizes closure |
| Supply-chain assurance | Compare supplier attestations and dependency assumptions | Same source counted twice as independent | Supplier authentication and procurement approval |
| AI governance | Review model changes and evidence of controls | New model inherits unearned qualification | Matched requalification; human risk owner |
| Software engineering | Review changes and causal regression evidence | A passing unit test becomes deployment approval | Maintainer and release owner |
| Knowledge management | Challenge stale organizational knowledge | Revoked knowledge continues to justify decisions | Authorized retention and source validation |
| Business continuity | Review recovery assumptions and migration evidence | Successful local restart becomes disaster recovery proof | Real recovery drills and authorized environment |
| Enterprise management accounting | Register disputed assumptions underlying cost allocations and budgets | Same exposure counted twice or priced without evidence | CFO review; shadow register only |
| Financial close and consolidation | Trace unresolved evidence behind estimates and reconciliations | Unresolved claim automatically posts a journal entry | No posting authority; accounting policy owner |
| Internal controls over financial reporting | Map evidence gaps to control owners and remediation | Receipt mistaken for independently authenticated evidence | Independent control testing |
| FP&A and capital allocation | Compare assumption revisions and expected rework scenarios | Hypothetical loss becomes observed ROI | Controller validates assumptions; no investment execution |

Regulatory context, not certification: [DORA](https://eur-lex.europa.eu/eli/reg/2022/2554/oj), [EU AI Act](https://eur-lex.europa.eu/eli/reg/2024/1689).
