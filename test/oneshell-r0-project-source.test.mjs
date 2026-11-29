import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const utf8=path=>read(path).toString('utf8');
const expected='8e8942acd7a3673bac453c4bedc50d73564e9c43e43a8995a8f07763bf47c15f';
const tick=String.fromCharCode(96);
const paths={
 image:'assets/branding/ikant-oneshell.png',
 prompt:'project/PROMPT.md',
 owner:'project/ONESHELL_PRESENTATION.md',
 guide:'project/INSTALL_SESSION_CHAT.md'
};
const sha=b=>createHash('sha256').update(b).digest('hex');

function verifyProjectLogoContract({prompt,owner,guide,bytes}){
 assert.ok(Buffer.byteLength(prompt,'utf8')<=8000,'Canonical Project instructions byte ceiling');
 assert.equal(sha(bytes),expected,'Canonical PNG bytes must not drift');
 assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.equal(bytes.readUInt32BE(16),192);
 assert.equal(bytes.readUInt32BE(20),190);
 for(const value of ['project/ONESHELL_PRESENTATION.md','R0','ikant-oneshell.png',
   'image Project Source','ONESHELL_BRAND.logo_sha256','even without Node',
   'render it beside','before ESITO','host-observed operations',
   'copy validated original A byte-for-byte','no seventh semantic slot'])
  assert.ok(prompt.includes(value),'Missing Host reference: '+value);
 for(const value of ['### R0 — actual Project image (independent of Node)',
   'Install once per ChatGPT Project','assets/branding/ikant-oneshell.png',
   'image **Project Source**','including '+tick+'HOST_METHOD_ONLY'+tick,
   'compute/validate SHA-256','real Host image-capable visual element',
   'not** proof that Node executed','EXTERNAL = BLOCKED_EXTERNAL',expected])
  assert.ok(owner.includes(value),'Missing storyboard owner rule: '+value);
 assert.match(owner.split('\n').find(x=>x.startsWith('| **R0**'))??'',/Project image Source/);
 assert.match(owner,/A, canonical status, software B and full receipts are not subject to a word cap/);
 for(const value of ['**One-time R0 setup','upload the actual canonical',
   'assets/branding/ikant-oneshell.png','two distinct Project Sources',
   'Repository visibility is PUBLIC','not reliable visual assets',expected])
  assert.ok(guide.includes(value),'Missing installation rule: '+value);
 assert.match(guide,/No Node execution or A authority follows from a logo/);
 assert.match(owner,/text-only header and report the specific limitation in EDGE/);
 assert.match(prompt,/Private URLs\/Base64 are not images/);
}

test('R0 project image contract: exact canonical PNG and actual Project Source reference',()=>{
 verifyProjectLogoContract({
  prompt:utf8(paths.prompt),
  owner:utf8(paths.owner),
  guide:utf8(paths.guide),
  bytes:read(paths.image)
 });
});

test('R0 no-run boundary: presentation independent of cognitive execution',()=>{
 const prompt=utf8(paths.prompt),owner=utf8(paths.owner),guide=utf8(paths.guide);
 assert.match(prompt,/before ESITO, even without Node/);
 assert.match(owner,/including .HOST_METHOD_ONLY./);
 assert.match(owner,/R0 is presentation only: a visible logo is \*\*not\*\* proof that Node executed/);
 assert.match(guide,/this is not a second handoff ZIP each turn/i);
 assert.match(owner,/a human verifies the image on screen/);
 assert.doesNotMatch(prompt,/logo verified => PASS_SCOPED/);
});

test('R0 falsification: source drift, phantom image, missing Host rule and false runtime identity are rejected',()=>{
 const initial={prompt:utf8(paths.prompt),owner:utf8(paths.owner),
  guide:utf8(paths.guide),bytes:read(paths.image)};
 const mutations=[
  {...initial,bytes:Buffer.from(initial.bytes)},
  {...initial,prompt:initial.prompt.replace('even without Node','only after Node')},
  {...initial,prompt:initial.prompt.replace('render it beside','mention it beside')},
  {...initial,prompt:initial.prompt.replace('image Project Source','GitHub filename')},
  {...initial,owner:initial.owner.replace('including '+tick+'HOST_METHOD_ONLY'+tick,'only after a successful Node call')},
  {...initial,owner:initial.owner.replace('real Host image-capable visual element','repository-relative Markdown path')},
  {...initial,owner:initial.owner.replace(expected,'0'.repeat(64))},
  {...initial,guide:initial.guide.replace('upload the actual canonical','copy only the filename')},
  {...initial,guide:initial.guide.replace('two distinct Project Sources','one Markdown file only')},
  {...initial,guide:initial.guide.replace('Repository visibility is PUBLIC','Repository visibility is PRIVATE')},
  {...initial,guide:initial.guide.replace('No Node execution or A authority follows from a logo','A is verified when the image appears')}
 ];
 mutations[0].bytes[44]^=1;
 for(const [i,mutation] of mutations.entries()){
  assert.throws(()=>verifyProjectLogoContract(mutation),undefined,'R0 mutant '+i+' must fail');
 }
});
