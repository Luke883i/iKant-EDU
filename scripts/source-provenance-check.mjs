#!/usr/bin/env node
// Source-only K2.1 normative DoD check; runtime oracles and physical lesions are separate.
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const base=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const rootFlag=process.argv.find(x=>x.startsWith('--root='));
const root=rootFlag?resolve(rootFlag.slice(7)):base;
const read=p=>readFileSync(resolve(root,p),'utf8');
export function checkK21(c,a,testText,core){
 const errors=[],locals=c?.local??[],ints=c?.intermediate??[],g=c?.global_and??{};
 const leafIds=['K21.L1','K21.L2','K21.L3','K21.L4','K21.L5','K21.L6','K21.L7','K21.L8'];
 if(c?.schema!=='ikant-k2-source-lineage-and-dod/1'||c?.authority!=='SUBORDINATE_TO_CANONICAL_K0_K5'||c?.status!=='NOT_ATTESTED_UNTIL_TARGET_NATIVE')errors.push('K21_CONTRACT_FALSE_STATUS');
 if(JSON.stringify(locals.map(l=>l.id))!==JSON.stringify(leafIds))errors.push('K21_AND_LEAF_LOSS');
 if(JSON.stringify(ints.map(i=>i.id))!==JSON.stringify(['K21.I1','K21.I2','K21.I3','K21.I4','K21.I5']))errors.push('K21_INTERMEDIATE_LOSS');
 const owners=ints.flatMap(i=>i.requires??[]);
 if(owners.length!==10||new Set(owners).size!==8||leafIds.some(l=>!owners.includes(l)))errors.push('K21_LEAF_COVERAGE_LOSS');
 if(JSON.stringify(g.source?.requires)!==JSON.stringify(['K21.I1','K21.I5'])||JSON.stringify(g.target?.requires)!==JSON.stringify(['K21.I2','K21.I3','K21.I4'])||JSON.stringify(g.external?.requires)!==JSON.stringify(['X08','K2.LINEAGE:E']))errors.push('K21_GLOBAL_AND_LOSS');
 if(g.external?.status!=='BLOCKED_EXTERNAL'||c?.acceptance?.overall!=='BLOCKED_EXTERNAL'||c?.acceptance?.release!=='NOT_AUTHORIZED'||c?.provenance_limits?.real_issuer!=='DEFERRED'||c?.provenance_limits?.physical_backup_erasure!=='NOT_ATTESTED')errors.push('K21_EXTERNAL_FALSE_PASS');
 if(JSON.stringify(c?.inherited_audit4?.target)!==JSON.stringify(['R07','R08','R21'])||JSON.stringify(c?.inherited_audit4?.external)!==JSON.stringify(['X08']))errors.push('K21_AUDIT_OWNER_DRIFT');
 const dod=new Set(a?.dod?.map(x=>x.id)??[]);
 if(['R07','R08','R21','X08'].some(x=>!dod.has(x)))errors.push('K21_AUDIT_OWNER_MISSING');
 for(const leaf of locals){
  if(!testText.includes("test('"+leaf.positive))errors.push('K21_MISSING_TARGET_ORACLE:'+leaf.id);
  if(typeof leaf.negative!=='string'||leaf.negative.length<23||typeof leaf.owner!=='string'||leaf.owner.length<15)errors.push('K21_FALSIFIER_UNDERDEFINED:'+leaf.id);
 }
 if(!testText.includes("test('K21 10 document bytes fingerprint"))errors.push('K21_CONTENT_BACKED_ORACLE_MISSING');
 if(!testText.includes("test('K21 12 revoked alias cannot be rebound"))errors.push('K21_REVOKED_ALIAS_ORACLE_MISSING');
 for(const name of ['addEvidence','retractSourceFamily','sourceFamilySummary','assessFreshness','cognitiveTurn']){
  if(!core.includes('export function '+name)&&!core.includes('export async function '+name))errors.push('K21_MISSING_EXISTING_CORE_CONSUMER:'+name);
 }
 if(c?.abstract_dod?.length<140||c?.global_engineering_dod?.length<230)errors.push('K21_ABSTRACT_OR_GLOBAL_DOD_MISSING');
 return [...new Set(errors)];
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const c=JSON.parse(read('contracts/k2-lineage-dod.json'));
 const a=JSON.parse(read('contracts/audit4-reflection2-source.json'));
 const errors=checkK21(c,a,read('test/k2-lineage.test.mjs'),read('src/core.mjs'));
 if(errors.length){console.error('K21_REFUTED '+errors.join(','));process.exitCode=1;}
 else console.log(JSON.stringify({schema:'ikant-k2-lineage-source-check/1',
  result:'PASS_SCOPED_SOURCE_ONLY',local_dod:8,intermediate_dod:5,
  global:'BLOCKED_EXTERNAL',oauth:'DEFERRED',privacy_review:'DEFERRED'}));
}
