// Frozen prospective local oracle. No labels are passed to candidate functions.
// The PR73 generator is retained byte-for-byte; this adds ranking and applicability labels.
import {root,mutation,expected,ROOTS,VARIANTS} from './semantic-study-protocol.mjs';
export const CAMPAIGNS=Object.freeze(['decision','retrieval','revision']);
export const SHARDS=4;
export {ROOTS,VARIANTS,root,mutation};
export function labels(campaign,r,m){
 if(campaign==='decision')return expected('decision',r,m);
 if(campaign==='revision')return m.truth==='EQUIVALENT'&&![2,3,4].includes(r.context);
 // Related means same typed referent AND relation, including opposing polarity.
 // First choice favors the same polarity, but opposition remains visible.
 switch(m.operator){
  case 'identity':case 'translation':case 'synonym':case 'natural_paraphrase':case 'extended_paraphrase':
   return {ids:['target','opposite'],first:['target']};
  case 'polarity':case 'natural_negation':
   return {ids:['target','opposite'],first:['opposite']};
  case 'entity':case 'entity_and_polarity':
   return {ids:['foreign'],first:['foreign']};
  case 'entity_type':return {ids:[],first:[]};
  case 'relation':return {ids:['different'],first:['different']};
  default:return null;
 }
}
export const HOLDOUT=Object.freeze([
 {q:'Verify the service atlas is operational?',kind:'BOUNDED',ids:['target','opposite'],first:'target'},
 {q:'RICORDA il servizio atlas non è operativo.',kind:'BOUNDED',ids:['target','opposite'],first:'opposite'},
 {q:'Explain account atlas is operational',kind:'BOUNDED',ids:[],first:null},
 {q:'Explain service atlas has withdrawn access',kind:'BOUNDED',ids:['different'],first:'different'},
 {q:'Verify service orion is operational',kind:'BOUNDED',ids:['foreign'],first:'foreign'},
 {q:'Explain service atlas is operational only next week',kind:'UNRESOLVED',ids:[],first:null},
 {q:'A witness said service atlas is available, without endorsing it',kind:'UNRESOLVED',ids:[],first:null},
 {q:'Explain service atlas is operational or is not available',kind:'UNRESOLVED',ids:[],first:null},
 {q:'Explain invoice atlas is overdue',kind:'UNRESOLVED',ids:[],first:null},
 {q:'Explain device atlas is calibrated',kind:'UNRESOLVED',ids:[],first:null},
 {q:'Explain shipment atlas has arrived',kind:'UNRESOLVED',ids:[],first:null},
 {q:'Explain policy atlas was superseded',kind:'UNRESOLVED',ids:[],first:null}
].map(Object.freeze));
