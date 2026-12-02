// A local eligibility policy over supplied paired scores, not an attestation of them.
import {qualify,gateOracle} from './lab.mjs';
export function qualifyRefined(rows){
 const prior=qualify(rows);
 if(!prior.eligible)return prior;
 const epistemicGain=rows.some(r=>r.epiB>r.epiA);
 const net=rows.reduce((n,r)=>n+BigInt(r.costB)-BigInt(r.costA),0n);
 const preserved=rows.every(r=>r.qB>=r.qA);
 if(epistemicGain||(net<0n&&preserved))return prior;
 return {eligible:false,reason:'NO_NET_BENEFIT',authority:0,external:'BLOCKED_EXTERNAL'};
}
// Independent arithmetic orientation; the old gateOracle retains the original strata policy.
export function refinedOracle(rows){
 if(!gateOracle(rows))return false;
 const totals=rows.reduce((v,r)=>[v[0]+BigInt(r.epiA),v[1]+BigInt(r.epiB),v[2]+BigInt(r.costA),v[3]+BigInt(r.costB),v[4]+Number(r.qA>r.qB)],[0n,0n,0n,0n,0]);
 return totals[1]>totals[0]||(totals[3]<totals[2]&&totals[4]===0);
}
