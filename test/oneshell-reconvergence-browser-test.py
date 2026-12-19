import json,pathlib,base64,hashlib,copy,importlib.util
from playwright.sync_api import sync_playwright
import argparse
parser=argparse.ArgumentParser();parser.add_argument('--out',required=True,type=pathlib.Path);parser.add_argument('--candidate-root',required=True,type=pathlib.Path);args=parser.parse_args()
r=args.out.resolve(); rows=[]
spec=importlib.util.spec_from_file_location('projection',args.candidate_root/'scripts/oneshell-field-projection.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
def check(id,ok,detail=''):
 rows.append({'id':id,'status':'PASS_SCOPED' if ok else 'FAIL','detail':detail});print(id,ok,detail,flush=True);assert ok,id
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-background-networking','--disable-sync','--no-default-browser-check','--no-first-run'])
  context=browser.new_context(viewport={'width':1024,'height':1000},offline=True)
  page=context.new_page();page.set_content((r/'reference.html').read_text(),wait_until='load')
  visible=page.locator('.shell:not([hidden])');page.locator('#frame').select_option('0')
  check('browser-h0-order',visible.locator('section').evaluate_all('(xs)=>xs.map(x=>x.dataset.slot)')==['ESITO','A','B','PROVA','EDGE','NEXT'])
  def image_check(alt,digest,w,h):
   loc=visible.locator(f'img[alt="{alt}"]');data=loc.evaluate('(e)=>({src:e.src,w:e.naturalWidth,h:e.naturalHeight,visible:!!(e.offsetWidth&&e.offsetHeight)})');return data['visible'] and (data['w'],data['h'])==(w,h) and hashlib.sha256(base64.b64decode(data['src'].split(',',1)[1])).hexdigest()==digest
  check('browser-h0-logo',image_check('Logo iKant','8e8942acd7a3673bac453c4bedc50d73564e9c43e43a8995a8f07763bf47c15f',192,190))
  check('browser-h0-no-avatar',visible.locator('img[alt="iKant"]').count()==0 and visible.locator('[data-original-a]').text_content()=='')
  page.screenshot(path=str(r/'reference-h0-light.png'),full_page=True)
  page.locator('#frame').select_option('1');check('browser-admitted-avatar',image_check('iKant','2b1c46a61709c4a0f16f257563d57311ebeca0feb870ac998281c5541dafc245',112,112))
  a=visible.locator('[data-original-a]').text_content();check('browser-A-nonempty',bool(a.strip()))
  # A digest is in the actual original receipt, exposed in the reference DOM.
  check('browser-A-digest',hashlib.sha256(a.encode()).hexdigest() in visible.locator('section[data-slot="PROVA"]').text_content())
  check('browser-six-slots',visible.locator('section').evaluate_all('(xs)=>xs.map(x=>x.dataset.slot)')==['ESITO','A','B','PROVA','EDGE','NEXT'])
  check('browser-one-visible-frame',visible.count()==1)
  logo=visible.locator('header img[alt="Logo iKant"]');avatar=visible.locator('section[data-slot="A"] img[alt="iKant"]')
  check('browser-role-placement',logo.count()==1 and avatar.count()==1 and logo.is_visible() and avatar.is_visible())
  def box34(locator):
   b=locator.bounding_box();return b is not None and abs(b['width']-34)<.1 and abs(b['height']-34)<.1
  check('browser-R3-34px',box34(logo) and box34(avatar))
  for loc in (logo,avatar):
   loc.evaluate("(e)=>{e.style.width='28px';e.style.height='28px';e.style.flexBasis='28px'}")
   check('browser-size-physical-mutant',not box34(loc))
   loc.evaluate("(e)=>e.removeAttribute('style')")
   check('browser-size-restored',box34(loc))
  check('browser-slot-vertical',visible.locator('section').evaluate_all('(xs)=>xs.every((x,i)=>i===0||x.getBoundingClientRect().top>=xs[i-1].getBoundingClientRect().bottom-1)'))
  expected=json.loads((r/'capture-expected.json').read_text());expected.update(client_id='chromium-offline-reference',message_id='reference-frame-1')
  observed={**expected,'head':visible.get_attribute('data-source-head'),'turn':int(visible.get_attribute('data-turn')),'A_sha256':hashlib.sha256(a.encode()).hexdigest(),'plan_sha256':visible.get_attribute('data-plan-sha256'),'message_id':'reference-frame-'+visible.get_attribute('data-index')}
  check('browser-plan-binding',all(observed[k]==expected[k] for k in expected))
  pixels=page.screenshot(path=str(r/'reference-admitted-light.png'),full_page=True)
  observed['capture_sha256']=hashlib.sha256(pixels).hexdigest()
  positive=m.compare_capture_context(expected,observed,pixels)
  check('capture-context-positive',positive['status']=='MATCHED_CAPTURE_CONTEXT_ONLY' and not positive['native_ui_attested'])
  for key,val in [('turn',2),('message_id','reference-frame-0'),('head','a'*40),('plan_sha256','b'*64),('A_sha256','c'*64),('request_id','different'),('epoch','different'),('session','different')]:
   bad={**observed,key:val};check('capture-wrong-'+key,m.compare_capture_context(expected,bad,pixels)['status']=='CAPTURE_CONTEXT_MISMATCH')
  check('capture-screenshot-swapped',m.compare_capture_context(expected,observed,(r/'reference-h0-light.png').read_bytes())['status']=='CAPTURE_CONTEXT_MISMATCH')
  check('capture-unknown-field-denied',m.compare_capture_context(expected,{**observed,'native_ui_attested':True},pixels)['status']=='CAPTURE_CONTEXT_MISMATCH')
  (r/'capture-observation.json').write_text(json.dumps({'expected':expected,'observation':observed,'result':positive},indent=2))
  def contrast():
   return page.evaluate("""()=>{const lum=x=>{let v=x.match(/[\d.]+/g).slice(0,3).map(Number).map(c=>c/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722};let min=100,n=0;for(let e of document.querySelectorAll('body *')){if(!e.getClientRects().length||!Array.from(e.childNodes).some(t=>t.nodeType===3&&t.textContent.trim()))continue;let c=getComputedStyle(e),b=e;while(b&&getComputedStyle(b).backgroundColor==='rgba(0, 0, 0, 0)')b=b.parentElement;let l1=lum(c.color),l2=lum(b?getComputedStyle(b).backgroundColor:getComputedStyle(document.documentElement).backgroundColor);min=Math.min(min,(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05));n++}return {min,n}}""")
  for d in visible.locator('details').all():d.evaluate('(e)=>e.open=true')
  c=contrast();check('browser-light-text-contrast',c['n']>10 and c['min']>=4.5,str(c))
  check('browser-original-B-reachable',visible.get_by_text('Slot macchina originali (A visibile sopra):',exact=True).is_visible() and 'B' in visible.get_by_text('Slot macchina originali (A visibile sopra):',exact=True).locator('..').text_content())
  for d in visible.locator('details').all():d.evaluate('(e)=>e.open=false')
  page.set_viewport_size({'width':360,'height':850});page.locator('#theme').click();check('browser-dark',page.locator('html').get_attribute('data-theme')=='dark')
  check('browser-mobile-no-overflow',page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
  summary=visible.locator('details > summary').first;summary.focus();page.keyboard.press('Enter');check('browser-keyboard-disclosure',summary.locator('..').get_attribute('open') is not None)
  check('browser-disclosure-A-preserved',visible.locator('[data-original-a]').text_content()==a)
  for d in visible.locator('details').all():d.evaluate('(e)=>e.open=true')
  c=contrast();check('browser-dark-text-contrast',c['n']>10 and c['min']>=4.5,str(c))
  check('browser-expanded-no-overflow',page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
  page.set_viewport_size({'width':320,'height':700});check('browser-320-reflow',page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
  check('browser-names',page.get_by_role('button',name='Tema chiaro').count()==1 and page.get_by_label('Scenario').count()==1 and visible.get_by_role('img',name='iKant',exact=True).count()==1)
  check('browser-no-hidden-A-change',visible.locator('[data-original-a]').text_content()==a)
  for d in visible.locator('details').all():d.evaluate('(e)=>e.open=false')
  page.screenshot(path=str(r/'reference-admitted-dark-mobile.png'),full_page=True)
  browser.close()
finally:
 (r/'browser-results.json').write_text(json.dumps(rows,indent=2))
