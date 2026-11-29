import test from 'node:test';
import assert from 'node:assert/strict';
import {cpSync,existsSync,mkdtempSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {relative,resolve,dirname,join,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';

const ROOT=fileURLToPath(new URL('../',import.meta.url));
const REG='docs/DOCUMENTATION_REGISTER.md';
const HEADINGS=['Start here','Normative references','Cognitive design','ChatGPT Project','MCP, plugin'];
const HUBS=['README.md','docs/INDEX.md','docs/DEVELOPMENT_TRAJECTORY.md',
 'docs/DOCUMENTATION_REGISTER.md','docs/MCP_FIRST_DEVELOPER.md',
 'docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md','docs/EDU_PROJECT_ACCEPTANCE.md',
 'docs/M1_TURN_PARITY.md','docs/MCP_RENDER_GATES.md'];
const read=(root,path)=>readFileSync(join(root,path),'utf8');
const isInside=(root,path)=>{const r=relative(root,path);return r!==''&&!r.startsWith('..'+sep)&&r!=='..'&&!r.startsWith(sep)};
export function markdownFiles(root){
 const found=[];
 function visit(dir){
  for(const item of readdirSync(dir,{withFileTypes:true})){
   if(['.git','node_modules','.next','dist','.cache'].includes(item.name))continue;
   const path=join(dir,item.name);
   if(item.isDirectory())visit(path);
   else if(item.isFile()&&item.name.endsWith('.md'))found.push(relative(root,path).split(sep).join('/'));
  }
 }
 visit(root);
 return found.sort();
}
export function inspectReticulum({root=ROOT}={}){
 const errors=[],registry=read(root,REG),md=markdownFiles(root);
 const found=new Map();
 for(const row of registry.matchAll(/^- \[([^\]]+)\]\(([^)]+)\) — (.+)$/gm)){
  const [,name,href,description]=row;
  if(found.has(name)){errors.push('DOC_DUPLICATE_ENTRY:'+name);continue;}
  found.set(name,{href,description});
  const to=resolve(root,'docs',decodeURIComponent(href.split('#')[0]));
  if(!isInside(root,to)||relative(root,to).split(sep).join('/')!==name)
    errors.push('DOC_WRONG_TARGET:'+name);
  if(!existsSync(to))errors.push('DOC_MD_TARGET_NOT_FOUND:'+name);
  if(description.trim().length<13)errors.push('DOC_MISSING_OWNER_DESCRIPTION:'+name);
 }
 for(const name of md)if(!found.has(name))errors.push('DOC_MISSING_ENTRY:'+name);
 for(const name of found.keys())if(!md.includes(name))errors.push('DOC_UNEXPECTED_ENTRY:'+name);
 for(const heading of HEADINGS)if(!registry.includes('## '+heading))
  errors.push('DOC_MISSING_CLASSIFICATION:'+heading);
 // The reader hub graph must make every specialist discoverable without
 // turning old dossiers or generated content into a new normative roadmap.
 for(const origin of HUBS){
  if(!md.includes(origin)){errors.push('DOC_MISSING_HUB:'+origin);continue;}
  const text=read(root,origin);
  for(const link of text.matchAll(/\]\(([^)]+)\)/g)){
   const url=link[1].split('#')[0].trim();
   if(!url||/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(url)||!url.toLowerCase().endsWith('.md'))continue;
   const target=resolve(root,dirname(origin),decodeURIComponent(url));
   if(!isInside(root,target)||!existsSync(target))
    errors.push('DOC_HUB_DANGLING_LINK:'+origin+':'+url);
  }
 }
 const intro=read(root,'README.md');
 if(intro.split(/\s+/).length>=1000)errors.push('DOC_ROOT_TOO_LONG');
 for(const p of ['docs/INDEX.md','docs/DEVELOPMENT_TRAJECTORY.md',
  'docs/DOCUMENTATION_REGISTER.md','docs/MCP_FIRST_DEVELOPER.md',
  'docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md']){
  if(!intro.includes(']('+p+')'))errors.push('DOC_MISSING_ROOT_PATH:'+p);
 }
 const index=read(root,'docs/INDEX.md');
 for(const p of ['DEVELOPMENT_TRAJECTORY.md','DOCUMENTATION_REGISTER.md',
  'K4_CHATGPT_PLUGIN_PROJECT_PARITY.md'])
  if(!index.includes(']('+p+')'))errors.push('DOC_MISSING_INDEX_PATH:'+p);
 const trajectory=read(root,'docs/DEVELOPMENT_TRAJECTORY.md');
 for(const pattern of ['PR1–5','PR6–16','PR17–21','PR22–29','PR30–32',
  'PR33–37','PR38–45','PR46','K1:R01_PUBLIC_RECEIPT',
  'K3 `NOT_DEPLOYED`','K4 `NOT_CONNECTED`','K5 `BLOCKED_EXTERNAL`']){
  if(!trajectory.includes(pattern))errors.push('DOC_TRAJECTORY_MISSING:'+pattern);
 }
 const k4=read(root,'docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md');
 if(!k4.includes('EXTERNAL ACCEPTANCE OPEN')||
    !k4.includes('NOT_ATTESTED')||
    !k4.includes('The generated `mcp.json` is **configuration data**, not an attestation.'))
  errors.push('DOC_EXTERNAL_PROMOTION');
 if(!registry.includes('**Discovery, not approval')||
    !index.includes('history')||
    !read(root,'docs/M1_TURN_PARITY.md').includes('historical snapshot'))
  errors.push('DOC_HISTORICAL_AUTHORITY_MISSING');
 return [...new Set(errors)];
}
test('DOC R01: exhaustive Markdown classification and durable reader/developer entrypoints',()=>{
 assert.deepEqual(inspectReticulum(),[]);
 const files=markdownFiles(ROOT);
 assert.ok(files.length>=45);
 assert.equal(files.filter(x=>x==='docs/ROADMAP.md').length,1);
 assert.ok(read(ROOT,'docs/DOCUMENTATION_REGISTER.md').includes('GENERATED'));
});
test('DOC R02: real temporary source lesions falsify omissions, duplicates, wrong targets and external promotion',()=>{
 const tmp=mkdtempSync(join(tmpdir(),'ikant-doc-reticulum-'));
 try{
  for(const p of markdownFiles(ROOT)){
   mkdirSync(dirname(join(tmp,p)),{recursive:true});
   cpSync(join(ROOT,p),join(tmp,p));
  }
  const path=join(tmp,REG),initial=readFileSync(path,'utf8');
  const removed=initial.replace(/^- \[docs\/M1_TURN_PARITY\.md\].*\n/m,'');
  assert.notEqual(removed,initial);
  writeFileSync(path,removed);
  assert.ok(inspectReticulum({root:tmp}).some(x=>x==='DOC_MISSING_ENTRY:docs/M1_TURN_PARITY.md'));
  const row=initial.match(/^- \[docs\/M1_TURN_PARITY\.md\].*$/m)?.[0];
  assert.ok(row);
  writeFileSync(path,initial+row+'\n');
  assert.ok(inspectReticulum({root:tmp}).some(x=>x==='DOC_DUPLICATE_ENTRY:docs/M1_TURN_PARITY.md'));
  writeFileSync(path,initial.replace('](../README.md) — primary landing','](../absent-readme.md) — primary landing'));
  assert.ok(inspectReticulum({root:tmp}).some(x=>x==='DOC_WRONG_TARGET:README.md'));
  writeFileSync(path,initial);
  const k4=join(tmp,'docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md');
  const pre=readFileSync(k4,'utf8');
  writeFileSync(k4,pre.replace('EXTERNAL ACCEPTANCE OPEN','EXTERNAL ACCEPTANCE PASS'));
  assert.ok(inspectReticulum({root:tmp}).includes('DOC_EXTERNAL_PROMOTION'));
  writeFileSync(k4,pre);
  const tr=join(tmp,'docs/DEVELOPMENT_TRAJECTORY.md');
  const orig=readFileSync(tr,'utf8');
  writeFileSync(tr,orig.replace('K3 `NOT_DEPLOYED`','K3 `DEPLOYED`'));
  assert.ok(inspectReticulum({root:tmp}).some(x=>x.includes('DOC_TRAJECTORY_MISSING')));
 }finally{rmSync(tmp,{recursive:true,force:true});}
});
