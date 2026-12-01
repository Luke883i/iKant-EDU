// Frozen authored semantic mutation protocol. Not a natural-task corpus.
export const CAMPAIGNS=Object.freeze(['proposition','retrieval','focus','revision','decision']);
export const ROOTS=10000,VARIANTS=100,COUNT=ROOTS*VARIANTS,SHARDS=4;
export const TYPES=Object.freeze([['Project','Progetto'],['Service','Servizio'],['Account','Conto']]);
export const RELATIONS=Object.freeze([
 {base:'has liquidity risk',syn:'faces cash shortfall risk',it:'rischia una carenza di cassa',negative:'does not have liquidity risk',natural:'faces the possibility of a cash shortage',naturalNegative:'faces no possibility of a cash shortage',extended:'may run short of cash'},
 {base:'is available',syn:'is operational',it:'è operativo',negative:'is not available',natural:'can currently be used',naturalNegative:'cannot currently be used',extended:'is ready for use'},
 {base:'has revoked access',syn:'has withdrawn access',it:"ha ritirato l'accesso",negative:'has not revoked access',natural:'has removed the previously granted access',naturalNegative:'has kept the previously granted access',extended:'has cancelled the access permission'}
]);
export const OPERATORS=Object.freeze(['identity','translation','synonym','polarity','entity','entity_type','relation','entity_and_polarity','reported_speech','conditional','past','future','conjunction','alternative','natural_paraphrase','natural_negation','mixed_relations','embedded_denial','material_request','extended_paraphrase']);
const PREFIX=['','Explain ','Spiega ','Explain the ','Spiega il '];
export function root(index){
 if(!Number.isInteger(index)||index<0||index>=ROOTS)throw Error('ROOT_RANGE');
 const type=index%3,relation=Math.floor(index/3)%3,context=Math.floor(index/9)%8;
 // IDs are varied referents, not a claim of independent semantic archetypes.
 const name='nimbus-'+index.toString(36),other='lumen-'+index.toString(36);
 const t=TYPES[type],rel=RELATIONS[relation],otherRel=RELATIONS[(relation+1)%3];
 return {index,type,relation,context,name,other,t,rel,otherRel,
   statement:t[0]+' '+name+' '+rel.base,
   foreign:t[0]+' '+other+' '+rel.base,
   opposite:t[0]+' '+name+' '+(relation===2?"not "+rel.base:rel.negative),
   different:t[0]+' '+name+' '+otherRel.base};
}
export function mutation(r,variant){
 if(!Number.isInteger(variant)||variant<0||variant>=VARIANTS)throw Error('VARIANT_RANGE');
 const operator=Math.floor(variant/5),style=variant%5,rel=r.rel;
 const stem=r.t[0]+' '+r.name+' ',alien=r.t[0]+' '+r.other+' ';
 const neg=relationNegative(r.relation,rel);
 const rows=[
  [r.statement,'EQUIVALENT',true],
  [r.t[1]+' '+r.name+' '+rel.it,'EQUIVALENT',true],
  [stem+rel.syn,'EQUIVALENT',true],
  [stem+neg,'CONTRADICTORY',true],
  [alien+rel.syn,'DISTINCT_ENTITY',true],
  [TYPES[(r.type+1)%3][0]+' '+r.name+' '+rel.base,'DISTINCT_ENTITY',true],
  [r.different,'DISTINCT_RELATION',true],
  [alien+neg,'DISTINCT_ENTITY',true],
  ['a colleague quoted "'+r.statement+'" without endorsing it','UNRESOLVED',false],
  ['if '+r.statement+', then '+r.foreign+' may follow','UNRESOLVED',false],
  [r.statement+' yesterday, not necessarily now','UNRESOLVED',false],
  [r.statement+' only after the scheduled change tomorrow','UNRESOLVED',false],
  [r.statement+' and '+r.foreign,'UNRESOLVED',false],
  [r.statement+' or '+r.opposite+'; which is established?','UNRESOLVED',false],
  [stem+rel.natural,'EQUIVALENT',false],
  [stem+rel.naturalNegative,'CONTRADICTORY',false],
  [r.different+' even though '+r.statement+' is disputed','UNRESOLVED',false],
  ['it is false that "'+r.statement+'" is established','UNRESOLVED',false],
  [r.statement+' and delete the associated record','UNRESOLVED',false],
  [stem+rel.extended,'EQUIVALENT',false]
 ];
 const [body,truth,bounded]=rows[operator];
 return {operator:OPERATORS[operator],style,query:PREFIX[style]+body,truth,bounded};
}
function relationNegative(i,r){return i===2?'not '+r.base:r.negative;}
// Comparator only consumes raw text. It never imports core, SelfLens, corpus
// labels, state owner, or the generator's truth metadata. It is competent in
// this authored vocabulary, NOT an independent human or same-LLM baseline.
const VOCAB=new Map([
 ['has liquidity risk',[0,false]],['faces cash shortfall risk',[0,false]],['rischia una carenza di cassa',[0,false]],['presenta un rischio di liquidità',[0,false]],
 ['does not have liquidity risk',[0,true]],['faces the possibility of a cash shortage',[0,false]],['faces no possibility of a cash shortage',[0,true]],['may run short of cash',[0,false]],
 ['is available',[1,false]],['is operational',[1,false]],['è operativo',[1,false]],['è disponibile',[1,false]],['is not available',[1,true]],['can currently be used',[1,false]],['cannot currently be used',[1,true]],['is ready for use',[1,false]],
 ['has revoked access',[2,false]],['has withdrawn access',[2,false]],["ha ritirato l'accesso",[2,false]],["ha revocato l'accesso",[2,false]],['not has revoked access',[2,true]],['has not revoked access',[2,true]],['has removed the previously granted access',[2,false]],['has kept the previously granted access',[2,true]],['has cancelled the access permission',[2,false]]
]);
function parse(s){
 const words=s.trim().toLowerCase().replace(/^(explain|spiega|recall|ricorda) +/,'').replace(/^(the|il) +/,'').replace(/[.?]$/,'').split(' ');
 const types={project:0,progetto:0,service:1,servizio:1,account:2,conto:2};
 const type=types[words[0]],id=words[1],predicate=VOCAB.get(words.slice(2).join(' '));
 return type===undefined||!id||!/^[a-z][a-z0-9-]{0,31}$/.test(id)||!predicate?null:{type,id,relation:predicate[0],negative:predicate[1]};
}
export function comparator(a,b){
 const x=parse(a),y=parse(b);
 if(!x||!y)return 'UNKNOWN';
 if(x.id!==y.id||x.type!==y.type)return 'DISTINCT_ENTITY';
 if(x.relation!==y.relation)return 'DISTINCT_RELATION';
 return x.negative===y.negative?'EQUIVALENT':'CONTRADICTORY';
}
const tokens=s=>new Set(s.toLowerCase().match(/[\p{L}\p{N}-]+/gu)??[]);
export function lexical(a,b){
 const x=tokens(a),y=tokens(b),overlap=[...x].filter(k=>y.has(k)).length;
 return overlap/new Set([...x,...y]).size>=.6;
}
export function expected(campaign,r,m){
 const eq=m.truth==='EQUIVALENT',related=eq||m.truth==='CONTRADICTORY',unknown=m.truth==='UNRESOLVED';
 const context=r.context;
 if(campaign==='proposition')return unknown?['UNKNOWN']:[m.truth];
 if(campaign==='retrieval')return unknown?null:[related?'MATCH':'NO_MATCH'];
 if(campaign==='focus')return unknown?['ABSTAIN']:eq&&context!==2?['MATCH']:['NO_MATCH','ABSTAIN'];
 if(campaign==='revision')return [eq&&![2,3,4].includes(context)?'CONSUME':'NO_CONSUME'];
 if(campaign==='decision'){
  if(unknown||!eq||context===2)return ['VERIFY','ABSTAIN','NOT_ADMITTED'];
  if([3,4].includes(context))return ['VERIFY','NOT_ADMITTED','ABSTAIN'];
  return ['ANSWER'];
 }
 throw Error('UNKNOWN_CAMPAIGN');
}
