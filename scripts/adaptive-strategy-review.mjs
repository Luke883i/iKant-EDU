import {verifyLocalTurnReceipt} from '../src/core.mjs';
import {reviewAdaptiveStrategies} from '../src/decision-control-admission.mjs';

// Consume a real receipt-bound turn, not a fabricated diagnosis. The local
// receipt verifies integrity, not external correctness or independent scoring.
export function reviewCognitiveTurnStrategies(turn,{text,principal='local',session='default',media=null,studies=[]}={}){
 try{
  if(!verifyLocalTurnReceipt({state:turn?.state,result:turn?.result,text,media,principal,session}))return null;
  return reviewAdaptiveStrategies(turn.result.central_coherence,studies,turn.result.receipt);
 }catch{return null;}
}
