"""Two local Chromium contexts with fake media, backed by live_fixture.mjs."""
import os
from functools import partial
from threading import Thread
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from focus_smoke import Static
import urllib.request
with ThreadingHTTPServer(("127.0.0.1",0),partial(Static,directory=os.getcwd())) as server,sync_playwright() as w:
    Thread(target=server.serve_forever,daemon=True).start()
    base=f"http://127.0.0.1:{server.server_port}/"
    b=w.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--allow-loopback-in-peer-connection","--disable-features=WebRtcHideLocalIpsWithMdns","--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream","--disable-background-timer-throttling","--disable-backgrounding-occluded-windows","--autoplay-policy=no-user-gesture-required"])
    errors=[]
    def route(r):
        req=r.request
        if req.url.startswith(base):return r.continue_()
        if 'site_tools' in req.url: return r.fulfill(json=[])
        assert 'supabase.co/' in req.url
        if req.method=='OPTIONS': return r.fulfill(status=200,headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*"})
        headers={'authorization':req.headers.get('authorization','')}
        with urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:38644/'+req.url.split('supabase.co/')[1],data=req.post_data_buffer,headers=headers)) as resp:
            r.fulfill(body=resp.read(),content_type='application/json',headers={"Access-Control-Allow-Origin":"*"})
    def page(auth=False):
        ctx=b.new_context(viewport={"width":390,"height":835},service_workers="block",permissions=["microphone","camera"])
        p=ctx.new_page()
        if auth:p.add_init_script("""sessionStorage.setItem("aytacabay.admin.session",JSON.stringify({access_token:"DEMO"}))""")
        p.add_init_script("""window.pcs=[];const Orig=RTCPeerConnection;window.RTCPeerConnection=class extends Orig{constructor(options){super({...options,iceServers:[]});pcs.push(this)}}""")
        p.on('pageerror',lambda e:errors.append(str(e)))

        p.set_default_timeout(8000);p.route("**/*",route)
        return p
    def click(p,t):p.bring_to_front();p.get_by_text(t,exact=True).first.click()
    a=page(True);g=page();c=page()
    def fits(p):

        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    try:
        for p in [g,a]:
            p.goto(base+"tools/games.html?lang=tr")
            p.wait_for_selector('.card')
        assert not g.locator('#live-link').is_visible()
        a.locator('#live-link').click()
        a.get_by_text("Görüntülü",exact=True).wait_for()
        fits(a)
        click(a,'Görüntülü');click(a,'Davet oluştur')
        a.wait_for_selector('.qr')
        link=a.locator('input[readonly]').input_value()
        fits(a)
        g.goto(link)
        g.locator('input[dir=auto]').fill('Ada')
        click(g,'Yalnızca ses');click(g,'Katılma isteği gönder')
        code=g.locator('.code').inner_text()
        c.goto(link)
        c.get_by_text("Oda kapalı veya davet geçersiz.").wait_for()
        assert not g.evaluate("location.hash")
        pin=a.locator('input[placeholder="000000"]')
        pin.fill('123456' if code!='123456' else '111111')
        click(a,"Onayla ve bağlan")
        assert 'eşleşmedi' in a.locator('#warning').inner_text()
        assert a.evaluate("pcs.length")==g.evaluate("pcs.length")==0
        pin.fill(code)
        click(a,"Onayla ve bağlan")
        for p in (a,g):
            p.wait_for_selector('#panels',timeout=31000)
            assert p.evaluate('pcs[0].connectionState')=='connected'
        print('owner, single claim, approval, RTC connected')
        for p in (a,g):
            p.wait_for_function("pcs[0].getStats().then(s=>[...s.values()].some(x=>x.type==='inbound-rtp'&& x.kind==='audio'&&x.bytesReceived>0))")
        g.wait_for_function("pcs[0].getStats().then(s=>[...s.values()].some(x=>x.type==='inbound-rtp'&& x.kind==='video'&&x.framesDecoded>0))")
        click(g,'Kamerayı aç')
        a.wait_for_function("pcs[0].getStats().then(s=>[...s.values()].some(x=>x.type==='inbound-rtp'&& x.kind==='video'&&x.framesDecoded>0))")
        print('audio and two-way video ok')
        a.locator('form input').fill('Hello <img>');click(a,'Gönder')
        assert g.locator('.chat div').inner_text()=='Hello <img>'
        for p in [g,a]:
            p.bring_to_front()
            p.wait_for_timeout(1000)
            p.wait_for_function("Array.from(document.querySelectorAll('.view video')).every(v=>!v.paused&&v.videoWidth>0)")
        fits(g)
        for p in (a,g):click(p,'Oyun')
        click(a,'Kim Daha Çok?')
        for p in (a,g):click(p,'Misafir')
        g.get_by_text('Partnerin ·',exact=True).first.wait_for()
        for p in (a,g):click(p,'Çizim')
        r=a.locator('canvas').bounding_box()
        a.mouse.move(r["x"]+7,r["y"]+8);a.mouse.down();a.mouse.move(r["x"]+90,r["y"]+51,steps=5);a.mouse.up()
        g.wait_for_function("document.querySelector('canvas').getContext('2d').getImageData(0,0,900,500).data.some(Boolean)")
        for p in (a,g):click(p,'Ortam')
        click(a,'Yağmur')
        g.wait_for_selector('.row button[aria-pressed=true]:has-text("Yağmur")')
        for p in (a,g):click(p,'Dosya')
        a.locator('#panels section:not([hidden]) input').set_input_files({"name":"hello.txt","mimeType":"text/plain","buffer":b'abc'*5700})
        click(a,"Dosyayı gönder")
        g.wait_for_selector('a[download]')
        with g.expect_download() as evt:
            g.locator('a[download]').click()
        assert evt.value.path().read_bytes()==b'abc'*5700
        print('text, game, drawing, file ok')
        for p in (a,g):p.evaluate("window.tracks=pcs[0].getSenders().flatMap(x=>x.track?[x.track]:[])")
        click(a,'Görüşmeyi bitir')
        for p in (a,g):
            p.wait_for_function('tracks.every(t=>t.readyState==="ended")')
        assert not errors,errors
        print('cleanup OK')
    except:
        print('errors',errors)
        for p in (a,g): print(p.locator("body").inner_text()[:240])
        raise
    finally:b.close();server.shutdown()
