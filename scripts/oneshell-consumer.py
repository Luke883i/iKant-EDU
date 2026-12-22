"""OneShell 1.0.133 local reference consumer of OS/3.1 / FIELD/3.
Trusted Host observations only; never use pasted JSON as a receipt. No runtime
calls, grants, automatic navigation, script or native UI attestation. The local
HTML preview is a separate surface; the existing planner owns RAW selection.
"""
import base64, hashlib, html, importlib.util, json, pathlib
from copy import deepcopy

VERSION='1.0.133'
ORDER=('ESITO','A','B','PROVA','EDGE','NEXT')
LABELS={
 'challenge':('Metti alla prova la risposta','Cerca un controesempio alla conclusione.'),
 'sources':('Esamina le fonti della risposta','Distingui prove, attribuzioni e inferenze.'),
 'alternatives':('Confronta spiegazioni alternative','Valuta ipotesi e responsabilità differenti.'),
 'apply':('Applica la risposta a un caso','Chiedi un esempio concreto e i suoi limiti.'),
 'perspective':('Cambia prospettiva sulla risposta','Riformula per un diverso punto di vista.'),
 'revise':('Rivedi la conclusione','Indica cosa cambierebbe la conclusione.'),
 'inspect_evidence':('Esamina le prove disponibili','Distingui ricevute, fonti e osservazioni.'),
 'explain_boundary':('Comprendi i limiti attuali','Scopri cosa non si può ancora concludere.'),
 'compare_versions':('Confronta le versioni','Distingui il software storico da quello attuale.'),
 'read_recovery':('Leggi come recuperare','Consulta la procedura senza eseguirla.'),
 'review_sources':('Consulta il contratto','Esamina gli owner e le regole originali.'),
 'stop':('Fermati senza altri effetti','Concludi la diagnostica senza nuovi effetti.'),
 'reconcile_same_id':('Recupera la richiesta originale','Verifica lo stesso ID senza ripeterla.'),
 'recover_runner':('Verifica il runner originale','Recupera la continuità senza riavvio implicito.'),
 'resume_original_if_authorized':('Riprendi la domanda conservata','Rivalida la richiesta originale prima di inviarla.'),
 'handoff_transfer':('Acquisisci lo ZIP verificato','Scarica il pacchetto qualificato e allegalo.'),
 'recover_handoff_metadata':('Trova il pacchetto verificato','Recupera metadati e digest, non avviare.'),
 'verify_handoff':('Verifica il pacchetto','Controlla il digest indipendente prima di estrarre.'),
 'decide_diary':('Scegli se usare il diario','Distingui consenso, grant e modalità cognitiva.'),
 'await_diary_control':('Attendi il controllo del diario','Attendi la ricevuta esistente; nessun reinvio.'),
 'recover_diary_control':('Verifica il controllo diario originale','Controllo incerto: nessun ID cognitivo e nessun reinvio.')}

def load(name):
 p=pathlib.Path(__file__).with_name(name+'.py');s=importlib.util.spec_from_file_location(name,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m

def esc(s):
 if not isinstance(s,str) or '\x00' in s: raise ValueError('CONSUMER_TEXT_INVALID')
 return html.escape(s,quote=True).replace('\r','&#13;')

def raw(v):return json.dumps(v,ensure_ascii=False,sort_keys=True,indent=2,allow_nan=False)
def digest(s):return hashlib.sha256(s.encode()).hexdigest()
def pre(v,ident=''):return '<pre'+(' id="'+ident+'"' if ident else '')+'>'+esc(raw(v))+'</pre>'
def details(title,body):return '<details><summary>'+esc(title)+'</summary>'+body+'</details>'
def block(title,short,desc,value):
 return '<div class="object"><strong>'+esc(title)+'</strong><p>'+esc(short)+'</p>'+details('Descrizione', '<p>'+esc(desc)+'</p>'+details('Dati esatti',pre(value)))+'</div>'
def section(key,title,body):return '<section data-region="'+key+'" aria-labelledby="h-'+key+'"><h2 id="h-'+key+'">'+title+'</h2>'+body+'</section>'
def exact(s,ident):return '<div class="exact" id="'+ident+'">'+esc(s if s is not None else '')+'</div>'
CSS='''*{box-sizing:border-box}html{color-scheme:light dark;--bg:#fff;--fg:#20242a;--sub:#4b5563;--line:#c5cbd2;--panel:#f5f7f9}html[data-theme=dark]{--bg:#15181c;--fg:#f0f3f6;--sub:#c0c9d2;--line:#616a75;--panel:#242a30}@media(prefers-color-scheme:dark){html:not([data-theme]){--bg:#15181c;--fg:#f0f3f6;--sub:#c0c9d2;--line:#616a75;--panel:#242a30}}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.5 system-ui,sans-serif}main{max-width:980px;margin:12px auto;padding:12px}article{border:1px solid var(--line);border-radius:14px;overflow:hidden}header,section{padding:12px 16px;border-bottom:1px solid var(--line)}section:last-child{border:0}header,h2{display:flex;align-items:center;gap:10px}h1{font-size:1.05rem;margin:0}h2{font-size:1rem;margin:0 0 8px}p{margin:4px 0 8px}small,.muted{color:var(--sub)}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.object{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:8px;min-width:0}.object p{font-size:.875rem}details{margin-top:5px;min-width:0}summary{cursor:pointer;font-size:.875rem;min-height:28px;padding:3px 0}summary:focus-visible,a:focus-visible{outline:2px solid #3378c7;outline-offset:3px}.exact,pre{white-space:pre-wrap;overflow-wrap:anywhere;word-break:normal}pre{font:12px/1.45 ui-monospace,monospace;margin:6px 0}img{flex:none;object-fit:contain;background:#fff;border-radius:50%}.host-mark{display:inline-flex;flex:none;width:28px;height:28px;border:1px solid var(--line);border-radius:50%;align-items:center;justify-content:center;font-size:12px}.identity-gap{border:1px dashed var(--line);display:inline-flex;align-items:center;justify-content:center;flex:none;font-size:10px;overflow:hidden}.limits{padding-left:20px;margin:5px 0 10px}.limits li{overflow-wrap:anywhere}.gate{border:2px solid var(--fg)}a{color:inherit;overflow-wrap:anywhere}.exact{min-height:1em}.lab{font-size:12px;color:var(--sub);margin-bottom:8px} @media(max-width:600px){main{margin:0;padding:6px}header,section{padding:10px}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:360px){.grid{grid-template-columns:1fr}}'''

def local_image_reason(row,data,authorized,brand):
 """Explain the actual local omission, never reuse a positive RAW disposition."""
 if not row['uri'] and row.get('local_embedded') is not True:return row['reason']
 if not authorized:return 'LOCAL_PREVIEW_PERMISSION_NOT_OBSERVED'
 if data is None:return 'LOCAL_ASSET_BYTES_NOT_OBSERVED'
 if type(data) is not bytes or not brand.checked(row['role'],data):return 'LOCAL_ASSET_BYTES_INVALID'
 return 'LOCAL_IMAGE_SELECTED'

def render_field(field, *, local_preview_authorized=False, editorial=None, **scope):
 """Compile once from original FIELD and return an HTML preview + exact recipe.
 local_preview_authorized is an independent caller observation, not a grant.
 No image is embedded if the original planner did not select that role.
 Editorial reconstructions can only be supplied as labelled B data, never A.
 """
 if type(local_preview_authorized) is not bool:raise ValueError('LOCAL_PREVIEW_PERMISSION_INVALID')
 planner=load('host-brand-plan'); recipe=planner.prepare_v31_frame(field,**scope);v=recipe['view']
 if tuple(v['order'])!=ORDER or v['authority']!=0 or v['new_turn'] is not False or v['native_visibility']!='NOT_ATTESTED':raise ValueError('CONSUMER_CONTRACT_INVALID')
 if editorial is not None and (type(editorial) is not dict or set(editorial)!={'text','provenance'} or editorial['provenance'] not in ('SYNTHETIC_RECONSTRUCTION','HISTORICAL_EDITORIAL') or type(editorial['text']) is not str or v['A']):raise ValueError('EDITORIAL_SCOPE_INVALID')
 props=v['NEXT']['proposals'];ids=[p['id'] for p in props]
 if len(ids)!=6 or len(set(ids))!=6 or any(i not in LABELS for i in ids) or any(p['dispatch'] is not False or p['revalidate'] is not True for p in props) or (v['NEXT']['gate'] and ids[0]!=v['NEXT']['gate']):raise ValueError('NEXT_INVALID')
 def image(role):
  row=next(r for r in recipe['roles'] if r['role']==role);px=row['display_px'];data=scope['assets'].get(role)
  if local_preview_authorized and row.get('local_embedded') is True and type(data) is bytes and planner.brand.checked(role,data):
   return '<img data-role="'+role+'" alt="'+esc(row['alt'])+'" width="'+str(px)+'" height="'+str(px)+'" src="data:image/png;base64,'+base64.b64encode(data).decode()+'">'
  if local_preview_authorized and row['uri'] and type(data) is bytes and planner.brand.checked(role,data):
   return '<img data-role="'+role+'" alt="'+esc(row['alt'])+'" width="'+str(px)+'" height="'+str(px)+'" src="data:image/png;base64,'+base64.b64encode(data).decode()+'">'
  reason=local_image_reason(row,data,local_preview_authorized,planner.brand)
  return '<span class="identity-gap" data-missing-role="'+role+'" data-gap-reason="'+esc(reason)+'" style="width:'+str(px)+'px;height:'+str(px)+'px" aria-label="'+esc(row['alt']+' non visualizzato: '+reason)+'">—</span>'
 head='<header>'+image('logo')+'<h1>OneShell v'+VERSION+' — Ambiente: iKant-EDU</h1></header>'
 a=section('A',image('voice')+'<span>A · iKant</span>',exact(v['A'],'a-original'))
 b=v['B'];ed='' if editorial is None else '<aside id="editorial"><strong>Ricostruzione editoriale — non attribuita al Core</strong>'+exact(editorial['text'],'editorial-text')+ '<small>'+esc(editorial['provenance'])+'</small></aside>'
 bbody=exact(b['host'],'b-host')+ed+'<div class="grid">'+block('Attività svolte','Osservazioni Host','Testo originale, non un nuovo evento.',b['host'])+block('Stato della sessione',v['phase'],'Fase del piano, non una conferma di processo vivo.',{'phase':v['phase'],'source_head':v['source_head']})+block('Modalità e controllo','Autorità invariata','Nessun invio o grant dalla lettura.',{'authority':v['authority'],'reading_effect':v['reading_effect']})+'</div>'+details('B macchina originale',exact(b['machine_original'],'b-machine'))
 proof=v['PROVA'];link=proof['link'];n=v['NEXT'];ln=''
 if link:
  ln='<p id="handoff">'+('<a href="'+esc(link['url'])+'">'+esc(link['title'])+'</a>' if n['link_disposition']=='QUALIFIED_TRANSFER' and n['operational_links_max']==1 else esc(link['title']+' — '+link['url']))+'</p>'
 pbody=ln+'<div class="grid">'+block('Risposta e ricevuta','Evidenza Core','Originale macchina, se disponibile.',proof['machine_original'])+block('Controlli osservati','Atomi e riepiloghi','Dati tipizzati del piano.',{'atoms':proof['atoms'],'summaries':proof['summaries']})+block('Software e pacchetto','Identità sorgente','HEAD e digest del piano.',{'head':v['source_head'],'plan_sha256':v['source_plan_sha256'],'link':link})+'</div>'+details('PROVA macchina originale',exact(proof['machine_original'],'prova-machine'))
 edge=v['EDGE'];ebody='<ul class="limits">'+''.join('<li>'+esc(x)+'</li>' for x in edge['material'])+'</ul><div class="grid">'+block('Cosa non è provato','Limiti materiali','Conservati integralmente sopra.',edge['material'])+block('Cosa comporta','Confine di attribuzione','La visibilità nativa non è attestata.',{'freshness':edge['freshness'],'presentation':edge['presentation']})+block('Cosa serve ancora','Azione condizionata','Il gate non conferisce autorità.',{'gate':n['gate'],'observed':n['observed']})+'</div>'+details('EDGE macchina originale',exact(edge['machine_original'],'edge-machine'))
 cards=[]
 for p in props:
  i=p['id'];title,short=LABELS[i];cards.append('<div class="object'+(' gate' if i==n['gate'] else '')+'" data-intent="'+i+'" data-kind="'+esc(p['kind'])+'" data-dispatch="false" data-revalidate="true"><strong>'+esc(title)+'</strong><p>'+esc(short)+'</p>'+details('Descrizione','<p>Proposta in sola lettura. Prima di ogni azione, rivalidare la sessione e le autorizzazioni.</p>'+details('Dati esatti',pre(p)))+'</div>')
 nxt=exact(n['observed'],'next-observed')+'<div class="grid">'+''.join(cards)+'</div>'+details('Scelte diario e NEXT macchina',pre(n['diary_intents'],'diary-intents')+exact(n['original'],'next-machine'))
 body=head+section('ESITO','ESITO · Stato della sessione',exact(v['ESITO'],'status-original'))+a+section('B','<span class="host-mark" aria-hidden="true">H</span>B · Host',bbody)+section('PROVA','PROVA · Evidenze verificabili',pbody)+section('EDGE','EDGE · Limiti e conseguenze',ebody)+section('NEXT','NEXT · Azioni da valutare',nxt+details('Contratto completo in sola lettura',pre(recipe,'recipe-exact')))
 page='<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>OneShell '+VERSION+'</title><style>'+CSS+'</style></head><body><main><p class="lab">Riferimento HTML locale — visibilità ChatGPT non attestata; nessun collegamento al runtime.</p><article>'+body+'</article></main></body></html>'
 return {'schema':'ikant-oneshell-local-consumer/1','version':VERSION,'recipe':deepcopy(recipe),'html':page,'html_sha256':digest(page),'authority':0,'native_visibility':'NOT_ATTESTED','new_turn':False}
