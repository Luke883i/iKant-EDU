import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {deriveReflectiveFrame,deriveExpressivePolicy} from '../../../../src/faculties.mjs';
import {compileFaculties} from '../../../../src/openai-responses.mjs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {scenario,families} from './cases.mjs';
const parent=process.argv[3]?await import(pathToFileURL(resolve(process.argv[3],'src/faculties.mjs'))):null;
const parentCompiler=process.argv[3]?await import(pathToFileURL(resolve(process.argv[3],'src/openai-responses.mjs'))):null;
const counts={},seen=new Set(),errors=[],digest=createHash('sha256');
const start=process.hrtime.bigint(),cpu=process.cpuUsage();
for(const f of families){counts[f]={cases:0,voices:{},oldParity:0,parentParity:0,compiler:0};for(let i=0;i<10000;i++){
 const x=scenario(f,i),{text,needs,kind,mode,scope,expected}=x,c=counts[f];
 try{
 assert(!seen.has(text),'duplicate input');seen.add(text);c.cases++;
 const r=deriveReflectiveFrame(text,{kind,subject:scope,character:true});
 const args={text,reflection:r,needs,mode,scope};const old=deriveExpressivePolicy(args);
 if(parent){const pr=parent.deriveReflectiveFrame(text,{kind,subject:scope,character:true});assert.deepEqual(r,pr);assert.deepEqual(old,parent.deriveExpressivePolicy({...args,reflection:pr}));const oldPrompt={user:text,subject_scope:scope,mode,reflective_goal:r,expressive_policy:old,cognition_policy:{schema:'ikant-turn-cognition-policy/1',mode:'COMPLETE',mandatory:needs},public_cognitive_controls:{needs}};assert.deepEqual(compileFaculties(oldPrompt),parentCompiler.compileFaculties(oldPrompt));c.parentParity++;}
 const reflection={...r,character_style:'PRAGMATIC'},p=deriveExpressivePolicy({...args,reflection});
 const {voice,...rest}=p;assert.deepEqual(rest,old);c.oldParity++;
 assert.equal(voice,expected);c.voices[voice]=(c.voices[voice]??0)+1;
 assert.equal(p.authority,0);assert.equal(p.persisted,false);assert.equal(Object.keys(p.constitutional.weights).length,7);
 assert(Object.values(p.constitutional.weights).every(v=>v>0));assert.deepEqual(p.duties,needs);
 if(f==='arithmetic'){assert.equal(r.counterexample.remainder,r.counterexample.a%r.counterexample.b);assert.equal(r.constitutional_review,'BOUNDED_COUNTEREXAMPLE');}
 if(['quoted','translation','negation','care','boundary'].includes(f))assert.equal(r.counterexample,undefined);
 if(f==='detail')assert.equal(p.depth,'DETAILED');
 const prompt={user:text,subject_scope:scope,mode,reflective_goal:reflection,expressive_policy:p,cognition_policy:{schema:'ikant-turn-cognition-policy/1',mode:'COMPLETE',mandatory:needs},public_cognitive_controls:{needs}};
 const compiled=compileFaculties(prompt);const line=compiled.faculties.find(v=>v.startsWith('SOCIAL: pragmatic voice:'));
 assert(line&&line.includes('all mandatory duties take precedence'));
 if(voice==='PROTECTED')assert(line.includes('non-confrontational'));
 if(voice==='FIDELITY')assert(line.includes('faithfully'));
 if(voice==='TEST')assert(line.includes('claim, not the person'));
 if(voice==='DIRECT')assert(line.includes('shortest sufficient answer'));
 if(f==='duty')assert(compiled.faculties.some(v=>v.includes('Preserve this boundary')||v.includes('contradictory attributed claims'))||p.duties.includes('CONFLICT_RESOLUTION'));
 c.compiler++;digest.update(JSON.stringify([f,text,voice,p.depth,p.methods,p.duties,line])+'\n');
 }catch(e){if(errors.length<100)errors.push({f,i,text,message:e.message});}
}}
const out={total:100000,unique:seen.size,counts,errors,failed:100000-Object.values(counts).reduce((a,c)=>a+c.compiler,0),trace_sha256:digest.digest('hex'),cpu_ms:(()=>{const v=process.cpuUsage(cpu);return (v.user+v.system)/1000})(),wall_ms:Number(process.hrtime.bigint()-start)/1e6};writeFileSync(process.argv[2],JSON.stringify(out,null,2));console.log(JSON.stringify(out,null,2));if(out.failed)process.exitCode=1;
