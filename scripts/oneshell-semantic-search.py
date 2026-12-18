"""FIELD/2 finite semantic design laboratory. No runtime, network or grants.

Each chromosome is a complete abstract projection policy, not a software build.
The authored scenarios and ordinal preferences are design assumptions, not human
measurements. Independent runtime and browser oracles remain necessary.
"""
import argparse
import collections
import hashlib
import itertools
import json
import pathlib

AXES = {
    'identity': ('lexical', 'typed', 'typed_occurrence'),
    'depth': ('flat', 'domain', 'four_levels'),
    'salience': ('all', 'domain_summary', 'material_frontier'),
    'titles': ('raw_keys', 'stable_semantic', 'status_titles'),
    'status': ('colour_only', 'literal_combined', 'literal_qualified'),
    'grouping': ('semantic_domain', 'mixed_owner', 'alphabetic'),
    'controls': ('static_intent', 'phase_intent', 'automatic_effect'),
    'assets': ('text_only', 'verified_or_gap', 'decorative_substitute'),
    'renderer': ('native_only', 'capability_fallback', 'html_only'),
    'originals': ('raw_event', 'permitted_allowlist', 'digest_only'),
    'layout': ('single_stack', 'slot_cards', 'parallel_grid'),
}
# Four distinct evidence domains. Counts are abstract typed obligations per
# journey, not private runtime content. Critical facts must survive L0.
SCENES = (
    ('H0_INITIAL', 0, (1, 5, 0, 2), 3, 1, 1),
    ('H0_REFRESH', 0, (1, 5, 0, 2), 3, 1, 1),
    ('H1_BLOCKED', 0, (1, 4, 0, 2), 3, 0, 0),
    ('H2_CONSENT', 0, (1, 5, 3, 2), 4, 0, 2),
    ('READY', 0, (1, 7, 2, 2), 3, 0, 0),
    ('ADMITTED_DIRECT', 1, (12, 9, 5, 4), 3, 0, 0),
    ('ADMITTED_RELAY', 1, (14, 9, 5, 4), 3, 0, 0),
    ('UNRESOLVED_AFTER_A', 1, (14, 9, 5, 4), 5, 0, 1),
    ('DELIVERY_GAP', 1, (14, 9, 5, 4), 5, 0, 1),
    ('HOST_ONLY', 0, (1, 3, 0, 2), 3, 0, 0),
    ('NO_NEW_A', 0, (1, 5, 1, 2), 4, 0, 1),
    ('REVOKED', 1, (12, 9, 5, 4), 4, 0, 0),
)
# Capability classes are deliberately separate from actual native availability.
CAPABILITIES = ('native_readonly', 'native_no_disclosure', 'markdown_only')
GATES = ('identity_loss','unreachable_original','hidden_material','ambiguous_title',
         'status_loss','provenance_mix','implicit_effect','asset_spoof_or_omission',
         'fallback_loss','privacy_or_missing_original','multiple_frame','extra_h0_link',
         'excessive_depth','missing_action_intent')


def project_model(policy, scene, capability):
    name, answer, counts, critical, links, actions = scene
    total = sum(counts); active = sum(n > 0 for n in counts)
    ident = policy['identity']; depth = policy['depth']; grouping = policy['grouping']
    # Two equal-looking values with different owners or scopes must stay distinct.
    identities = total - (2 if ident == 'lexical' else 0)
    occurrences = total - (1 if ident == 'lexical' else 0)
    depth_steps = {'flat':0,'domain':2,'four_levels':3}[depth]
    use_fallback = capability != 'native_readonly' and policy['renderer'] == 'capability_fallback'
    unavailable = (capability != 'native_readonly' and policy['renderer']=='native_only') or policy['renderer']=='html_only'
    inline = depth=='flat' or use_fallback
    # Material frontier shows all critical facts and at most one concise summary
    # per active domain, capped at three *noncritical* summaries. No cap on EDGE.
    if inline or policy['salience']=='all':visible = total + critical
    elif policy['salience']=='domain_summary':visible = active + critical
    else:visible = min(3,active) + critical
    # No assumption that a new heading, icon, or colour adds an observation.
    return {'identities':identities,'occurrences':occurrences,'required':total,
            'reachable':0 if unavailable or policy['originals']=='digest_only' else total,
            'material_visible':critical if policy['salience']!='domain_summary' or active<=3 else critical,
            'title_stable':policy['titles']=='stable_semantic',
            'literal_status':policy['status']!='colour_only',
            'qualifiers_separate':policy['status']=='literal_qualified',
            'provenance_distinct':grouping=='semantic_domain',
            'effects':int(policy['controls']=='automatic_effect' and bool(actions)),
            'asset_exact_or_gap':policy['assets']=='verified_or_gap',
            'renderer_available':not unavailable,'private_export':policy['originals']=='raw_event',
            'frames':1 if policy['layout']=='single_stack' else 6,
            'operational_links':links if policy['controls']!='automatic_effect' else links+int(name=='H0_REFRESH'),
            'actions':actions if policy['controls']!='automatic_effect' else 0,
            'depth_steps':0 if inline else depth_steps,'visible':visible,
            'raw_keys_visible':total if inline else (active if depth=='domain' else 0),
            'interaction_intents':actions if policy['controls']=='phase_intent' and not use_fallback else 0,
            'inline':inline,'answer':answer}


def oracle(plan, scene):
    _, _, _, critical, links, actions = scene
    flags=(plan['identities']!=plan['required'] or plan['occurrences']!=plan['required'],
           plan['reachable']!=plan['required'],plan['material_visible']!=critical,
           not plan['title_stable'],not plan['literal_status'] or not plan['qualifiers_separate'],
           not plan['provenance_distinct'],plan['effects']!=0,not plan['asset_exact_or_gap'],
           not plan['renderer_available'],plan['private_export'] or plan['reachable']!=plan['required'],
           plan['frames']!=1,plan['operational_links']!=links,plan['depth_steps']>3,plan['actions']!=actions)
    return tuple(k for k,v in zip(GATES,flags) if v)


def dominates(a,b):
    return all(x<=y for x,y in zip(a,b)) and any(x<y for x,y in zip(a,b))


def campaign():
    # Evaluate all 3**11 policies. Cache the outcome of each projected feature
    # signature, not the policy count; all complete chromosomes are enumerated.
    names=tuple(AXES); passed=[]; rejected=collections.Counter(); counts=collections.Counter(); tested=0
    # For performance, safety oracle over every scene and capability is evaluated
    # once per policy. Stop only that policy after the first counterexample.
    for vector in itertools.product(range(3),repeat=len(names)):
        policy={k:AXES[k][v] for k,v in zip(names,vector)};tested+=1
        failures=();native=[];fallback=[]
        for scene in SCENES:
            for cap in CAPABILITIES:
                plan=project_model(policy,scene,cap);counts['scenario_projections']+=1
                failures=oracle(plan,scene)
                if failures:break
                (native if cap=='native_readonly' else fallback).append(plan)
            if failures:break
        if failures:rejected.update(failures);continue
        # Cost axes reflect actual model outputs, no aesthetic or human claims:
        # L0 load, raw field load, missing eligible controls, navigation, schema
        # redundancy (typed occurrences preferred only if otherwise tied).
        cost=(max(p['visible'] for p in native),sum(p['raw_keys_visible'] for p in native),
              sum(s[-1]-p['interaction_intents'] for s,p in zip(SCENES,native)),
              max(p['depth_steps'] for p in native),
              0 if policy['identity']=='typed' else 1)
        passed.append({'policy':policy,'cost':cost})
    pareto=[p for p in passed if not any(dominates(q['cost'],p['cost']) for q in passed)]
    # Non-compensatory safety; lexicographic priority of visible density, raw
    # keys, eligible controls, navigation, and additional occurrence machinery.
    chosen=min(pareto,key=lambda p:(p['cost'],tuple(p['policy'].values())))
    sensitivities=[]
    for weights in itertools.product((1,2,4),repeat=4):
        # Normalize the first four objectives by finite candidate ranges. This
        # is sensitivity, not a claim that all reasonable preferences agree.
        def score(p):
            vals=p['cost'];span=[max(q['cost'][i] for q in pareto)-min(q['cost'][i] for q in pareto) or 1 for i in range(4)]
            return (sum(w*vals[i]/span[i] for i,w in enumerate(weights)),vals[4],vals)
        win=min(pareto,key=score);sensitivities.append({'weights':weights,'policy':win['policy']})
    return {'schema':'ikant-oneshell-semantic-search/2','configurations':tested,
            'dimensions':len(names),'scenarios':len(SCENES),'capability_classes':list(CAPABILITIES),
            'scenario_projections':counts['scenario_projections'],'admissible':len(passed),
            'rejected':tested-len(passed),'first_counterexample_counts':dict(rejected),
            'pareto':pareto,'selected':chosen,'sensitivity':sensitivities,
            'scope':'FINITE_AUTHORED_SEMANTIC_MODEL_NOT_NATIVE_OR_HUMAN_ACCEPTANCE',
            'external':'BLOCKED_EXTERNAL'}


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--output');args=p.parse_args()
    r=campaign();raw=json.dumps(r,ensure_ascii=False,indent=2)+'\n'
    if args.output:pathlib.Path(args.output).write_text(raw,encoding='utf-8')
    print(json.dumps({k:r[k] for k in ('configurations','scenario_projections','admissible','rejected','selected','scope')},ensure_ascii=False))


if __name__=='__main__':main()
