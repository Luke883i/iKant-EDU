// iKCP/0: experimental, read-only contract negotiation. Not a trust root or runtime route.
import {createHash} from 'node:crypto';
const hex=(s,n)=>typeof s==='string'&&s.length===n&&/^[a-f0-9]+$/.test(s);
const token=s=>typeof s==='string'&&/^[A-Za-z0-9_.:-]{1,128}$/.test(s);
const exact=(x,keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
export const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const contractKeys=['head','owner','session','surface','configuration','challenge','profile'];
const pinKeys=['contract_sha256','adapter','implementation','pin_sha256'];
const frameKeys=['pin_sha256','challenge','frame_id','recipe_sha256','outcome'];
const contractValid=c=>exact(c,contractKeys)&&hex(c.head,40)&&hex(c.owner,40)&&token(c.session)&&token(c.surface)&&token(c.configuration)&&hex(c.challenge,64)&&c.profile==='iKCP/0';
const contractDigest=c=>digest(contractKeys.map(k=>c[k]));
const pinDigest=p=>digest(pinKeys.slice(0,3).map(k=>p[k]));
export function bind(c,adapter,implementation){
 if(!contractValid(c)||!token(adapter)||!(implementation==='OPAQUE'||hex(implementation,64)))throw Error('CONTRACT_INVALID');
 const p={contract_sha256:contractDigest(c),adapter,implementation};return {...p,pin_sha256:pinDigest(p)};
}
// All three expected inputs originate outside the untrusted report. Caller owns provenance,
// freshness and continuity; this helper does not persist or authorize a session.
export function assess(c,p,expected,report){
 const out=status=>({status,authority:0,effect:'NONE',native_visibility:'NOT_ATTESTED',implementation_assurance:'SELF_DECLARED',recovery:'NO_RETRY'});
 if(!contractValid(c)||!exact(p,pinKeys)||!token(p.adapter)||!(p.implementation==='OPAQUE'||hex(p.implementation,64))||p.contract_sha256!==contractDigest(c)||p.pin_sha256!==pinDigest(p))return out('PIN_MISMATCH');
 if(!exact(expected,['pin_sha256','challenge','frame_id','recipe_sha256','uncertain'])||expected.pin_sha256!==p.pin_sha256||!hex(expected.challenge,64)||!token(expected.frame_id)||!hex(expected.recipe_sha256,64)||typeof expected.uncertain!=='boolean')return out('EXPECTED_SCOPE_INVALID');
 if(expected.uncertain)return out('RECONCILE_SAME_ID');
 if(report===null)return out('REPORT_NOT_OBSERVED');
 if(!exact(report,frameKeys)||frameKeys.slice(0,4).some(k=>report[k]!==expected[k]))return out('REPORT_MISMATCH');
 if(report.outcome==='ADVERSE')return out('HOST_REPORTED_ADVERSE');
 if(report.outcome==='UNAVAILABLE')return out('HOST_REPORTED_UNAVAILABLE');
 if(report.outcome!=='AUTHORED')return out('REPORT_INVALID');
 return out('HOST_REPORT_MATCHED_OBSERVER_UNATTESTED');
}
