#!/usr/bin/env python3
"""Optional offline Chromium oracle of the existing reference reader.
Usage: python test/oneshell-v3-browser-test.py specimen.html --out evidence-dir
Requires locally available Playwright and Chromium; no install or network.
Not a native ChatGPT or actual user observation. Not a new product renderer.
"""
import argparse, base64, hashlib, json, pathlib, shutil
from playwright.sync_api import sync_playwright, Error

SPECS={'logo':('8e8942acd7a3673bac453c4bedc50d73564e9c43e43a8995a8f07763bf47c15f',192,190),
       'voice':('2b1c46a61709c4a0f16f257563d57311ebeca0feb870ac998281c5541dafc245',112,112)}
ORDER=['ESITO','A','B','PROVA','EDGE','NEXT']

def check_frame(page,phase,expected_a):
    frame=page.locator('.shell:visible');assert frame.count()==1
    assert frame.get_attribute('data-phase')==phase
    assert frame.locator(':scope > section').evaluate_all('(xs)=>xs.map(x=>x.dataset.slot)')==ORDER
    assert frame.locator('[data-original-a]').text_content()==expected_a
    assert frame.locator('header img').count()==1
    assert frame.locator('[data-slot="A"] img').count()==(1 if phase=='ADMITTED' else 0)
    assert frame.locator('img').count()==(2 if phase=='ADMITTED' else 1)
    for role,selector in [('logo','header img'),('voice','[data-slot="A"] img')]:
        if role=='voice' and phase!='ADMITTED':continue
        node=frame.locator(selector);node.evaluate('(x)=>x.decode()')
        data=node.evaluate('(x)=>({src:x.getAttribute("src"),w:x.naturalWidth,h:x.naturalHeight,alt:x.alt})')
        digest,w,h=SPECS[role];prefix='data:image/png;base64,'
        assert data['src'].startswith(prefix) and hashlib.sha256(base64.b64decode(data['src'][len(prefix):],validate=True)).hexdigest()==digest
        assert (data['w'],data['h'])==(w,h) and data['alt']
        b=node.bounding_box();assert b and 28<=b['width']<=48 and 28<=b['height']<=48
        assert b['x']>=0 and b['y']>=0 and b['x']+b['width']<=page.viewport_size['width']
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    assert frame.locator('header').bounding_box()['y']<frame.locator('[data-slot="ESITO"]').bounding_box()['y']


def main():
    p=argparse.ArgumentParser();p.add_argument('html');p.add_argument('--out',required=True);p.add_argument('--chromium',default=shutil.which('chromium'));a=p.parse_args()
    out=pathlib.Path(a.out);out.mkdir(parents=True,exist_ok=True);source=pathlib.Path(a.html).read_text()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox'])
        ctx=browser.new_context(viewport={'width':960,'height':1000},device_scale_factor=2,offline=True)
        ctx.route('http://**/*',lambda route:route.abort());ctx.route('https://**/*',lambda route:route.abort())
        page=ctx.new_page();page.set_content(source);phases=page.locator('.shell').evaluate_all('(xs)=>xs.map(x=>({phase:x.dataset.phase,a:x.querySelector("[data-original-a]").textContent}))')
        assert [x['phase'] for x in phases]==['H2_CONSENT','READY','ADMITTED']
        scenarios=0
        for width in (320,960):
            page.set_viewport_size({'width':width,'height':1000})
            for theme in ('light','dark'):
                if page.locator('html').get_attribute('data-theme')!=theme:page.locator('#theme').click()
                for i,row in enumerate(phases):
                    page.locator('#frame').select_option(str(i));check_frame(page,row['phase'],row['a']);scenarios+=1
                    if row['phase']=='ADMITTED' and theme=='light':
                        page.locator('.shell:visible').screenshot(path=str(out/f'admitted-{width}.png'))
        mutations=[
            "document.querySelector('.shell:not([hidden]) header img').remove()",
            "document.querySelector('.shell:not([hidden]) [data-slot=A] img').remove()",
            "document.querySelector('.shell:not([hidden]) [data-slot=A] img').style.cssText='width:8px;height:8px;flex-basis:8px'",
            "document.querySelector('.shell:not([hidden]) [data-slot=B]').append(document.querySelector('.shell:not([hidden]) [data-slot=A] img'))",
            "document.querySelector('.shell:not([hidden]) [data-original-a]').textContent+='altered'",
            "document.querySelector('.shell:not([hidden]) header img').src='data:image/png;base64,AAAA'",
        ];killed=[]
        for i,mutation in enumerate(mutations):
            page.close();page=ctx.new_page();page.set_content(source);page.locator('#frame').select_option('2');check_frame(page,'ADMITTED',phases[2]['a'])
            page.evaluate(mutation)
            try:check_frame(page,'ADMITTED',phases[2]['a'])
            except (AssertionError,Error):killed.append(i+1)
            else:raise AssertionError('surviving visual lesion '+str(i+1))
        page.close();page=ctx.new_page();page.set_content(source);page.locator('#frame').select_option('2');page.evaluate("document.querySelector('.shell:not([hidden])').setAttribute('data-neutral','test')");check_frame(page,'ADMITTED',phases[2]['a'])
        browser.close()
    result={'scenario_count':scenarios,'visual_dom_mutations_killed':killed,'neutral':'SURVIVED','restored':'PASS','scope':'LOCAL_REFERENCE_BROWSER_ONLY','native_chatgpt':'NOT_ATTESTED'}
    (out/'browser-results.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result))

if __name__=='__main__':main()
