# Functional responsibilities of iKant-EDU

The product declares **17 functional responsibilities**. These are engineering
responsibilities and checks, **not** 17 independent minds, autonomous agents,
proven cognition or separate trainable neural networks.

## Business-facing interpretation

- **Evidence and memory:** keep source family, provenance, freshness and
  selective withdrawal separate from unsupported factual claims.
- **Forecast commitment:** record a local prediction before a subsequently
  caller-attributed outcome is available; preserve the original forecast.
- **Belief-revision record:** represent an evidenced, reversible correction
  without rewriting the original statement or claiming objective world truth.
- **Decision impact:** test whether a permitted subsequent answer, refusal or
  request for verification actually changes after the revision.
- **Intent, social context and self-description:** apply scoped behavioral rules,
  not claims of subjective consciousness or authority.

The authoritative machine-readable source remains [`ontology.json`](../ontology.json).
The generated, version-bound technical view remains the
[17-responsibility reference (historical Gold Atlas)](REFERENCE_GOLD_ATLAS.md).
`gold`, `goldId`, `GOLD_IDS`, the `g_*` identifiers and the K2 source contracts are
**compatibility identifiers**, not a recommended naming scheme for people.
Renaming the wire schema without aliases requires a distinct producer/consumer
migration and native product acceptance.

## Verified entry points

| Business responsibility | Source-only check | Legacy CLI (compatible) |
| --- | --- | --- |
| Source provenance | `node scripts/source-provenance-check.mjs` | `node scripts/k2-lineage-check.mjs` |
| Forecast commitments | `node scripts/forecast-commitment-check.mjs` | `node scripts/k2-precommit-check.mjs` |
| Evidence-based belief revision | `node scripts/evidence-based-belief-revision-check.mjs` | `node scripts/k2-cognitive-delta-check.mjs` |
| Revision impact on decisions | `node scripts/revision-impact-on-decisions-check.mjs` | `node scripts/k2-cognitive-consumer-check.mjs` |

These checks attest only their declared source contracts. They do not prove
external epistemic superiority, independent human acceptance or deployment.
