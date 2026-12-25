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
const deterministicRules=[
  "Select the first eligible route in this exact order: Project image, verified ZIP, authorized pinned GitHub bytes",
  "Eligibility requires readable original bytes, exact SHA-256, applicable local-use rights and a supported compact image element",
  "Unknown rights never authorize display",
  "Preserve original alpha and antialiasing",
  "Skip a refuted route for the same Host, surface, asset and configuration until a material change is observed",
  "A different source alone does not repair a refuted renderer",
  "Record only observed failures; unknown capability is not observed failure",
  "No new redistribution or product-turn redispatch to repair graphics",
  "A display PASS requires a current frame-bound Host observation",
  "logo and border visibility and fidelity",
  "Without a current witness retain R0_RENDER_BLOCKED_EXTERNAL",
  "Preserve exact or empty A, H0 link, SAME-ID recovery, consent and diary"
];

function verifyProjectLogoContract({prompt,owner,guide,bytes}){
 assert.ok(Buffer.byteLength(prompt,'utf8')<=8000,'Canonical Project instructions byte ceiling');
 assert.equal(sha(bytes),expected,'Canonical PNG bytes must not drift');
 assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.equal(bytes.readUInt32BE(16),192);
 assert.equal(bytes.readUInt32BE(20),190);
 for(const value of ['project/ONESHELL_PRESENTATION.md','R0','ikant-oneshell.png',
   'image Project Source','ONESHELL_BRAND.logo_sha256','pre-Node too',
   'logo34px before title/ESITO','before title/ESITO','host-observed operations',
   'copy validated original A byte-for-byte','six regions only'])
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
   'assets/branding/ikant-oneshell.png','one optional image Project Source',
   'Repository visibility is PUBLIC','not reliable visual assets',expected])
  assert.ok(guide.includes(value),'Missing installation rule: '+value);
 assert.match(guide,/No Node execution or A authority follows from a logo/);
 for(const rule of deterministicRules)assert.ok(owner.includes(rule),'Missing deterministic R0 rule: '+rule);
 assert.match(prompt,/per owner; image Project Source first/);
 assert.match(guide,/Current Project display order ESITO, A, B, PROVA, EDGE, NEXT/);
 assert.match(guide,/sole storyboard R0 eligibility and recovery rule/);
 assert.match(guide,/four current Project setup documents \(five only for the historical profile\)/);
 assert.doesNotMatch(guide,/Current Project display order A, ESITO/);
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
 assert.match(prompt,/logo34px before title\/ESITO, avatar46px at A identity even empty A; pre-Node too/);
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
  {...initial,prompt:initial.prompt.replace('pre-Node too','only after Node')},
  {...initial,prompt:initial.prompt.replace('logo34px before title/ESITO','logo34px after ESITO')},
  {...initial,prompt:initial.prompt.replace('image Project Source','GitHub filename')},
  {...initial,owner:initial.owner.replace('including '+tick+'HOST_METHOD_ONLY'+tick,'only after a successful Node call')},
  {...initial,owner:initial.owner.replace('real Host image-capable visual element','repository-relative Markdown path')},
  {...initial,owner:initial.owner.replace(expected,'0'.repeat(64))},
  {...initial,guide:initial.guide.replace('upload the actual canonical','copy only the filename')},
  {...initial,guide:initial.guide.replace('one optional image Project Source','one Markdown file only')},
  {...initial,guide:initial.guide.replace('Repository visibility is PUBLIC','Repository visibility is PRIVATE')},
  {...initial,guide:initial.guide.replace('No Node execution or A authority follows from a logo','A is verified when the image appears')}
 ];
 for(const rule of deterministicRules)mutations.push({...initial,owner:initial.owner.replace(rule,'REMOVED')});
 mutations.push({...initial,prompt:initial.prompt.replace('per owner; image Project Source first','via image Project Source')},
  {...initial,guide:initial.guide.replace('Current Project display order ESITO, A','Current Project display order A, ESITO')},
  {...initial,guide:initial.guide.replace('sole storyboard R0 eligibility and recovery rule','any source')},
  {...initial,guide:initial.guide.replace('four current Project setup documents (five only for the historical profile)','five Project setup documents')});
 mutations[0].bytes[44]^=1;
 for(const [i,mutation] of mutations.entries()){
  assert.throws(()=>verifyProjectLogoContract(mutation),undefined,'R0 mutant '+i+' must fail');
 }
});
