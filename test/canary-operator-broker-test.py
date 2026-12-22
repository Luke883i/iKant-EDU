#!/usr/bin/env python3
"""No grants or signatures. Real Unix peer transport, durable attempt, native deny."""
import argparse, copy, importlib.util, json, os, pathlib, socket, subprocess, tempfile, threading, time
ROOT=pathlib.Path(__file__).resolve().parents[1]

def load(path):
    s=importlib.util.spec_from_file_location('candidate',path);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m

def suite(m):
    checks=0
    def ck(ok,label):
        nonlocal checks
        assert ok,label;checks+=1
    with tempfile.TemporaryDirectory(prefix='ikant-broker-negative-') as tmp:
        root=pathlib.Path(tmp);cfg={'source_head':'a'*40,'principal':'session-chat-local','session':'lab','host_uid':os.geteuid(),'issuer_uid':os.geteuid()}
        for k in ('attempt','issuer','listen'):(root/k).mkdir(mode=0o700)
        cfg.update(attempt_directory=str(root/'attempt'),issuer_socket=str(root/'issuer'/'port'),listen_socket=str(root/'listen'/'port'))
        def make(i):
            q={'schema':'ikant-focus-publication-request/1','source_head':cfg['source_head'],'request_id':'q'+str(i),'principal':cfg['principal'],'session':cfg['session'],'claimId':'claim','requestSha256':format(i,'064x'),'stateSha256':'b'*64,'stateSeq':2}
            q['address']=m.digest({k:q[k] for k in ('principal','session','claimId','requestSha256','stateSha256','stateSeq')});return q
        q=make(1);ck(m.binding_ok(q,cfg),'binding shape')
        for k in q:
            x=dict(q);del x[k];ck(not m.binding_ok(x,cfg),'missing '+k)
        for k,v in {'schema':'bad','source_head':'c'*40,'principal':'other','session':'other','request_id':'../bad','claimId':'!','requestSha256':'z'*64,'stateSha256':'d'*64,'stateSeq':True,'address':'a'*64}.items():
            ck(not m.binding_ok({**q,k:v},cfg),'wrong '+k)
        ck(not m.binding_ok({**q,'ticket':{}},cfg),'extra authority field')
        for k,v in [('claimId','!'),('requestSha256','z'*64),('stateSeq',True)]:
            x={**q,k:v};x['address']=m.digest({k:x[k] for k in ('principal','session','claimId','requestSha256','stateSha256','stateSeq')})
            ck(not m.binding_ok(x,cfg),'recomputed malformed '+k)

        # Valid recomputed foreign scope must still fail; checks independent of address.
        for k in ('principal','session'):
            x={**q,k:'other'};x['address']=m.digest({k:x[k] for k in ('principal','session','claimId','requestSha256','stateSha256','stateSeq')});ck(not m.binding_ok(x,cfg),'foreign '+k)
        calls=[]
        def upstream(status):
            def run(port,request,uid,timeout):
                calls.append((port,request,uid));return m.reply(request,status)
            return run
        env={'PATH':os.environ.get('PATH',''),'IKANT_FOCUS_MODE':'CANARY','IKANT_RUNNING_SOURCE_HEAD':cfg['source_head']}
        run=lambda q,fn:m.handle(q,cfg,env,fn,time.monotonic()+3)
        ck(run(q,upstream('DENIED'))['status']=='DENIED','denied');ck(len(calls)==1,'one issuer call')
        ck(run(q,upstream('DENIED'))['status']=='UNAVAILABLE','same id denied');ck(len(calls)==1,'no repeat')
        ck(run({**q,'request_id':'other'},upstream('DENIED'))['status']=='UNAVAILABLE','same address denied');ck(len(calls)==1,'no address replay')
        try:m.attempt_matches({**q,'request_id':'other'},cfg);ok=False
        except ValueError:ok=True
        ck(ok,'address belongs to original ID even after collision')

        ck(run(make(2),upstream('REQUIRES_SUBJECT_CONSENT'))['status']=='REQUIRES_SUBJECT_CONSENT','real consent remains separate')
        ck(run(make(3),upstream('PUBLICATION_REPORTED'))['status']=='UNAVAILABLE','report without real signed delivery')
        native=m.node_readback
        try:
            # Hypothetical readback SHAPES only; neither case is a grant or signature.
            m.node_readback=lambda *a,**k:{'preflight':'PREFLIGHT_SCOPED','delivery':False}
            ck(run(make(30),upstream('PUBLICATION_REPORTED'))['status']=='UNAVAILABLE','delivery absent despite preflight')
            m.node_readback=lambda *a,**k:{'preflight':'OPERATOR_CONFIGURATION_MISSING','delivery':True}
            ck(run(make(31),upstream('PUBLICATION_REPORTED'))['status']=='UNAVAILABLE','preflight absent despite delivery')
        finally:m.node_readback=native

        ck(run(make(4),lambda *a:{'status':'PUBLICATION_REPORTED'})['status']=='UNAVAILABLE','malformed response')
        ck(run(make(5),lambda p,q,u,t:{**m.reply(q,'PUBLICATION_REPORTED'),'address':'f'*64})['status']=='UNAVAILABLE','reply mismatch')
        ck(run(make(6),lambda p,q,u,t:{**m.reply(q,'DENIED'),'grant':True})['status']=='UNAVAILABLE','reply extra')
        ck(run(make(7),upstream('AUTHORIZED'))['status']=='UNAVAILABLE','no authorization reply')
        def lost(*a):raise TimeoutError('fixture no reply')
        ck(run(make(8),lost)['status']=='UNAVAILABLE','uncertain issuer');ck(run(make(8),upstream('DENIED'))['status']=='UNAVAILABLE','uncertain no retry')
        readback={**make(8),'schema':'ikant-focus-publication-readback-request/1'}
        before=set((root/'attempt').iterdir());count=len(calls)
        ck(m.attempt_matches(make(8),cfg),'same ID attempt readback')
        marker=root/'attempt'/('address-'+make(8)['address']+'.attempt');old=marker.read_bytes();marker.write_bytes(old.replace(b'q8',b'z8'))
        try:
            try:m.attempt_matches(make(8),cfg);ok=False
            except ValueError:ok=True
            ck(ok,'same-length corrupt attempt rejected')
        finally:marker.write_bytes(old)

        ck(m.reconcile_publication(readback,cfg,env,time.monotonic()+2)['status']=='UNAVAILABLE','missing signed publication')
        ck(m.reconcile_publication({**readback,'request_id':'unknown'},cfg,env,time.monotonic()+2)['status']=='UNAVAILABLE','missing attempt')
        ck(len(calls)==count and set((root/'attempt').iterdir())==before,'readback has no issuer call or write')
        native=m.node_readback
        try:
            # Shape-only adversary: absence of a fence must dominate even a claimed delivery.
            m.node_readback=lambda *a,**k:{'preflight':'PREFLIGHT_SCOPED','delivery':True}
            ck(m.reconcile_publication({**readback,'request_id':'unknown'},cfg,env,time.monotonic()+2)['status']=='UNAVAILABLE','readback cannot bypass missing fence')
        finally:m.node_readback=native


        before=set((root/'attempt').iterdir());ck(m.handle(make(9),cfg,env,upstream('DENIED'),time.monotonic()-1)['status']=='UNAVAILABLE','expired request');ck(set((root/'attempt').iterdir())==before,'no attempt on expired request')
        ck(all(x.stat().st_mode&0o777==0o600 for x in before),'private fence')
        ck(not any('ticket' in x.read_text() or 'grant' in x.read_text() for x in before),'no authority material')
        # Actual socket exchange, no signing service or valid grant.
        host=load(ROOT/'scripts/host-continuity.py');port=cfg['issuer_socket'];seen=[]
        with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as server:
            server.bind(port);os.chmod(port,0o600);server.listen(1)
            def serve():
                c,_=server.accept()
                with c:
                    r=m.receive(c,time.monotonic()+2);seen.append(r);c.sendall(m.canonical(m.reply(r,'DENIED'))+b'\n')
            t=threading.Thread(target=serve);t.start()
            r=run(make(10),host._private_exchange);t.join(3)
            ck(not t.is_alive() and r['status']=='DENIED','real socket negative');ck(seen==[make(10)],'exact minimized envelope')
            ck(m.private_socket(port,os.geteuid())==pathlib.Path(port),'socket private')
            os.chmod(port,0o666)
            try:m.private_socket(port,os.geteuid());ok=False
            except ValueError:ok=True
            ck(ok,'public socket rejected');os.chmod(port,0o600)
            cfgpath=root/'operator.json';cfgpath.write_text(json.dumps(cfg));cfgpath.chmod(0o600)
            ck(m.load_config(cfgpath)==cfg,'operator config')
            cfgpath.chmod(0o644)
            try:m.load_config(cfgpath);ok=False
            except ValueError:ok=True
            ck(ok,'public config rejected');cfgpath.chmod(0o600)
            cfgpath.write_text(json.dumps({**cfg,'issuer_key':'no'}))
            try:m.load_config(cfgpath);ok=False
            except ValueError:ok=True
            ck(ok,'arbitrary key rejected')
        ck(m.node_readback(env)=={'preflight':'OPERATOR_CONFIGURATION_MISSING','delivery':False},'native owner missing config')
        report=lambda status:{'status':status,'authority':0,'turn_authorization':'NOT_ATTESTED','new_turn':False,'automatic_retry':False}
        plan=lambda status:host.plan_focus_dispatch(report(status),continuity_observed=True,pending_text_matches=True)
        for status in ('BASELINE_ONLY','NO_BINDING','DENIED','OPERATOR_SHARING_NOT_AUTHORIZED','PUBLICATION_REPORTED_CORE_RECHECK_REQUIRED'):
            ck(plan(status)=='ONE_ORIGINAL_TURN_CANDIDATE_CONFIGURED_PROFILE','configured mode '+status)
        for status in ('UNAVAILABLE','PUBLICATION_NOT_ATTESTED','BINDING_CHANGED_OR_UNAVAILABLE','BINDING_UNAVAILABLE','SESSION_BLOCKED','AUTHORIZED'):
            ck(plan(status)=='STOP_RECONCILE_PUBLICATION_SAME_ID','uncertain '+status)
        ck(plan('REQUIRES_SUBJECT_CONSENT')=='EXPLICIT_SUBJECT_CONSENT_OR_STOP','human consent')
        ck(host.plan_focus_dispatch(report('NO_BINDING'),continuity_observed=False,pending_text_matches=True)=='RECONCILE_SAME_ID_OR_STOP','continuity gate')
        ck(host.plan_focus_dispatch(report('NO_BINDING'),continuity_observed=True,pending_text_matches=False)=='RECONCILE_SAME_ID_OR_STOP','pending text gate')
        ck(host.plan_focus_dispatch({**report('NO_BINDING'),'authority':True},continuity_observed=True,pending_text_matches=True)=='STOP_UNATTESTED_PUBLICATION','authority type')

        # Exercise source provenance and real Host -> broker -> issuer negative path.
        # The lab handler is called directly, never bypassing startup in production.
        cfg['source_head']=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip()
        m.source_check(cfg);ck(True,'exact source check')
        try:m.source_check({**cfg,'source_head':'f'*40});ok=False
        except ValueError:ok=True
        ck(ok,'wrong source pin rejected')
        pathlib.Path(port).unlink()
        with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as issuer, socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as broker:
            issuer.bind(port);os.chmod(port,0o600);issuer.listen(1)
            broker.bind(cfg['listen_socket']);os.chmod(cfg['listen_socket'],0o600);broker.listen(1)
            seen.clear();errors=[]
            def run_issuer():
                try:
                    c,_=issuer.accept()
                    with c:
                        r=m.receive(c,time.monotonic()+2);seen.append(r);c.sendall(m.canonical(m.reply(r,'DENIED'))+b'\n')
                except Exception as e:errors.append(str(e))
            def run_broker():
                try:
                    c,_=broker.accept()
                    with c:m.serve_request(c,cfg,env,host._private_exchange)
                except Exception as e:errors.append(str(e))
            ts=[threading.Thread(target=run_issuer,daemon=True),threading.Thread(target=run_broker,daemon=True)]
            for t in ts:t.start()
            r=host._private_exchange(cfg['listen_socket'],make(11),os.geteuid(),3)
            for t in ts:t.join(3)
            ck(not errors and all(not t.is_alive() for t in ts) and r['status']=='DENIED','real two-hop negative')
            ck(seen==[make(11)],'exact two-hop envelope')

    return checks

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--module',default=str(ROOT/'scripts/focus-operator-broker.py'));a=p.parse_args()
    print(json.dumps({'assertions':suite(load(pathlib.Path(a.module))),'real_grant':'NOT_RUN','scope':'LOCAL_NEGATIVE_NO_SIGNING'}))
