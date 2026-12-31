"""Local fake media and live_fixture.mjs. Set WEBKIT_HOST=1 for a WebKit to Chromium call."""
import os, subprocess, tempfile
from pathlib import Path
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
    wk=w.webkit.launch(executable_path=w.webkit.executable_path) if os.getenv('WEBKIT_HOST')=='1' else None
    video_url="https://media.example.org/sample.webm"
    video_requests=[]
    with tempfile.TemporaryDirectory() as work:
        clip=Path(work)/'sample.webm'
        subprocess.run(["ffmpeg","-v","error","-f","lavfi","-i","color=size=128x72:rate=5:duration=12","-c:v","libvpx","-g","5",str(clip)],check=True)
        video_file={"name":clip.name,"mimeType":"video/webm","buffer":clip.read_bytes()}
    errors=[]
    def route(r):
        req=r.request
        if req.url==video_url:
            video_requests.append(req.url)
            data=video_file['buffer']
            headers={"Accept-Ranges":"bytes"}
            if "range" in req.headers:
                start,end=req.headers["range"].split("=")[1].split("-")
                left,right=int(start or 0),min(int(end or len(data)-1),len(data)-1)
                headers["Content-Range"]=f"bytes {left}-{right}/{len(data)}"
                return r.fulfill(status=206,body=data[left:right+1],content_type='video/webm',headers=headers)
            return r.fulfill(body=data,content_type='video/webm',headers=headers)
        if req.url.startswith((base,"blob:"+base)):return r.continue_()
        if 'site_editor' in req.url: return r.fulfill(json=[{"apps":[{"id":"example","name":"Demo app"}],"updated_at":"now"}],headers={"Access-Control-Allow-Origin":"*"})
        if 'site_tools' in req.url: return r.fulfill(json=[])
        assert 'supabase.co/' in req.url
        if req.method=='OPTIONS': return r.fulfill(status=200,headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*"})
        headers={'authorization':req.headers.get('authorization','')}
        with urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:38644/'+req.url.split('supabase.co/')[1],data=req.post_data_buffer,headers=headers)) as resp:
            r.fulfill(body=resp.read(),content_type='application/json',headers={"Access-Control-Allow-Origin":"*"})
    def page(auth=False):
        ctx=(wk if wk and auth else b).new_context(viewport={"width":390,"height":835},service_workers="block",permissions=["microphone","camera"])
        p=ctx.new_page()
        if auth:p.add_init_script("""sessionStorage.setItem("aytacabay.admin.session",JSON.stringify({access_token:"DEMO"}))""")
        p.add_init_script("""window.pcs=[];const Orig=RTCPeerConnection;window.RTCPeerConnection=class extends Orig{constructor(options){super({...options,iceServers:[]});pcs.push(this)}}""")
        p.add_init_script("""{
            window.sources=[];
            const start=AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start=function(...args){sources.push(this);return start.apply(this,args);};
        }""")
        p.on('pageerror',lambda e:errors.append(str(e)))

        p.set_default_timeout(8000);p.route("**/*",route)
        return p
    def click(p,t):p.bring_to_front();p.get_by_text(t,exact=True).first.click()
    a=page(True);g=page();c=page()
    # Simulate the rear camera and a display on a single-device test browser.
    g.add_init_script("""{
        const devices=navigator.mediaDevices, capture=devices.getUserMedia.bind(devices);
        devices.getDisplayMedia=async opts=>window.display=await capture({video:true,audio:!!opts.audio});
        window.captures=0;
        devices.getUserMedia=async options=>{
            captures++;
            const facing=options.video?.facingMode?.exact;
            if(!facing)return capture(options);
            const stream=await capture({video:true}), track=stream.getVideoTracks()[0];
            const settings=track.getSettings.bind(track);
            track.getSettings=()=>({...settings(),facingMode:facing});
            return stream;
        };
    }""")
    def until(p, expression):
        for _ in range(80):
            if p.evaluate(expression): return
            p.wait_for_timeout(100)
        raise AssertionError(expression)
    def fits(p):
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    try:
        a.goto(base+"admin.html?lang=tr")
        a.wait_for_selector('#live-link')
        for width in (1440,390):
            a.set_viewport_size({"width":width,"height":880})
            fits(a)
            rects=a.locator(".admin-list-panel > .btn:not(.btn-primary)").evaluate_all("els=>els.map(e=>e.getBoundingClientRect().toJSON())")
            assert len(rects)==5 and len({(r["x"],r["width"]) for r in rects})==1
            assert all(r["top"]-prev["bottom"]>=8 for prev,r in zip(rects,rects[1:]))
        for p in [g,a]:
            p.goto(base+"tools/games.html?lang=tr")
            p.wait_for_selector('.card')
        assert not g.locator('#live-link').is_visible()
        a.locator('#live-link').click()
        a.get_by_text("Görüntülü",exact=True).wait_for()
        fits(a)
        click(a,'Görüntülü')
        assert not a.locator('.preview').count()
        click(a,'Devam')
        a.wait_for_selector('.view .mirror')
        until(a,"document.querySelector('.view .mirror')?.videoWidth>0")
        a.evaluate("window.firstTrack=document.querySelector('.view video').srcObject.getVideoTracks()[0]")
        click(a,'Davet oluştur')
        a.wait_for_selector('.qr')
        link=a.locator('input[readonly]').input_value()
        decoded=a.locator(".qr").evaluate("""async canvas=>{
            const {default:read}=await import('../tools/vendor/reader.mjs');
            const {width,height}=canvas;
            return read(canvas.getContext('2d').getImageData(0,0,width,height).data,width,height).data;
        }""")
        assert decoded==link
        room=a.locator('.steps .seal').first.inner_text()
        assert room.split()[-1]==link.split("#")[1][:8].upper()
        fits(a)
        click(a,'Kameraya dön')
        assert not a.locator('.qr').is_visible()
        assert a.evaluate("document.querySelector('.mirror').srcObject.getVideoTracks()[0]===firstTrack && firstTrack.readyState==='live'")
        click(a,'Daveti göster')
        assert link==a.locator('input[readonly]').input_value()
        click(a,'Kamerayı kapat')
        assert a.evaluate("firstTrack.readyState==='ended'")
        click(a,'Kamerayı aç')
        a.wait_for_selector('.mirror')
        until(a,"document.querySelector('.mirror')?.videoWidth>0")
        click(a,'Kameraya dön')
        c.goto(link.split("#")[0])
        c.locator('input[type=url]').fill(link)
        click(c,'Daveti aç')
        c.get_by_text(room,exact=True).wait_for()
        g.goto(decoded)
        g.get_by_text(room,exact=True).wait_for()
        g.reload()
        g.get_by_text(room,exact=True).wait_for()
        print("buttons, mirror, camera return, QR, link recovery and reload ok")
        click(g,'Devam')
        assert g.evaluate('captures===0') and 'adını' in g.locator('#warning').inner_text()
        g.locator('input[dir=auto]').fill('Ada')
        click(g,'Yalnızca ses')
        assert g.locator('input[value=voice]').is_checked()
        click(g,'Görüntülü')
        assert g.locator('input[value=video]').is_checked()
        click(g,'Yalnızca ses')
        assert g.evaluate('captures===0') and not g.locator('.preview').count()
        click(g,'Devam')
        g.locator('.steps input').fill("Selam <img>")
        assert g.evaluate("captures===1 && !document.querySelector('.view video').srcObject.getVideoTracks().length")
        click(g,'Geri')
        assert g.locator('input[value=voice]').is_checked() and g.locator('input[dir=auto]').input_value()=='Ada'
        click(g,'Devam')
        assert g.locator('.steps input').input_value()=="Selam <img>"
        click(g,'Görüşmeye katıl')
        g.get_by_text("Aytaç’ın onayı bekleniyor",exact=True).wait_for()
        c.reload()
        c.get_by_text("Davet artık geçerli değil").wait_for()
        assert not g.evaluate("location.hash")
        a.get_by_text('Kabul et ve başlat',exact=True).wait_for()
        assert a.locator('.request h2').inner_text()=='Ada'
        assert a.locator('.request p').inner_text()=='Selam <img>' and not a.locator('.request img').count()
        assert not a.locator('.steps input').count()
        assert not a.locator('.code').is_visible() and not g.locator('.code').is_visible()
        for p in (a,g):
            click(p,'Güvenlik kodu (isteğe bağlı)')
            fits(p)
        code=g.locator('.code').inner_text()
        assert code.isdigit() and len(code)==6 and a.locator('.code').inner_text()==code
        assert a.locator('.steps .seal').first.inner_text()==g.locator('.steps .seal').first.inner_text()==room
        assert a.locator('.view video.mirror').is_visible()
        assert a.evaluate("pcs.length")==g.evaluate("pcs.length")==0
        click(a,"Kabul et ve başlat")
        for p in (a,g):
            p.wait_for_selector('#panels',timeout=31000)
            assert p.evaluate('pcs[0].connectionState')=='connected'
        print('owner, single claim, approval, RTC connected')
        for p in (a,g):
            until(p,"pcs[0].getStats().then(s=>[...s.values()].some(x=>x.type==='inbound-rtp'&& x.kind==='audio'&&x.bytesReceived>0))")
        until(g,"pcs[0].getStats().then(s=>[...s.values()].some(x=>x.type==='inbound-rtp'&& x.kind==='video'&&x.framesDecoded>0))")
        mirrored="getComputedStyle(document.querySelector('.view video:not(.self)')).transform.startsWith('matrix(-1,')"
        until(g,mirrored)
        assert not a.evaluate(mirrored)
        click(g,'Kamerayı aç')
        until(a,"pcs[0].getStats().then(s=>[...s.values()].some(x=>x.type==='inbound-rtp'&& x.kind==='video'&&x.framesDecoded>0))")
        for p in (a,g):
            assert p.locator('.view video.self.mirror').is_visible()
            until(p,mirrored)
        click(g,'Kamerayı çevir')
        until(a,"!"+mirrored)
        assert not g.locator('.view video.self.mirror').count()
        click(g,'Kamerayı çevir')
        until(a,mirrored)
        click(g,'Ekranı paylaş')
        until(a,"!"+mirrored)
        assert g.locator('.view video.self.mirror').is_visible()
        click(g,'Paylaşımı durdur')
        until(a,mirrored)
        click(g,'Kamerayı kapat')
        until(a,"!"+mirrored)
        click(g,'Kamerayı aç')
        until(a,mirrored)
        print('audio, front mirror, rear camera, display sharing and video restart ok')
        a.locator('form input').fill('Hello <img>');click(a,'Gönder')
        assert g.locator('.chat div').inner_text()=='Hello <img>'
        for p in [g,a]:
            p.bring_to_front()
            p.wait_for_timeout(1000)
            until(p,"document.querySelectorAll('.view video').length===2 && Array.from(document.querySelectorAll('.view video')).every(v=>!v.paused&&v.videoWidth>0)")
        fits(g)
        for p in (a,g):click(p,'Oyun')
        assert a.locator('button.game-choice').count()==9
        assert not g.locator('button.game-choice').count()
        for p in (a,g):fits(p)
        def select_game(name):
            click(a,'Oyunlar')
            g.locator('.game-list').wait_for()
            click(a,name)
            g.locator('.game-card').wait_for()
        def same_card():
            question=a.locator('.game-card h2').inner_text()
            g.locator('.game-card h2').get_by_text(question,exact=True).first.wait_for()
        click(a,'Kim Daha Çok?')
        for p in (a,g):click(p,'Misafir')
        g.get_by_text('Partnerin ·',exact=True).first.wait_for()
        select_game('Hiç Yapmadım')
        click(g,'Yaptım');click(a,'Yapmadım')
        a.get_by_text('Farklı seçimler',exact=True).wait_for()
        for p in (a,g):p.wait_for_selector('.game-card[data-result=draw]')
        for name in ('Sessiz Sinema','Yasaklı Kelimeler'):
            select_game(name)
            assert not g.locator('.game-card h2').count()
            click(a,'Bildi!')
            same_card()
            click(a,'Yeni tur')
            click(g,'Bildi!')
            a.get_by_text('Bildiniz!',exact=True).wait_for()
            same_card()
            click(a,'Yeni tur')
            click(a,'Bilemedi')
            for p in (a,g):p.wait_for_selector('.game-card[data-result=loss]')
        select_game('Bu mu, Şu mu?')
        for p in (a,g):p.locator('.game-card button').first.click()
        g.get_by_text('Aynı seçim!',exact=True).wait_for()
        select_game('Beni Tanıyor musun?')
        for p in (g,a):
            p.locator('.game-card input').fill('Deniz <img>')
            click(p,'Yanıtla')
            if p==g:
                assert 'Deniz <img>' not in a.locator('.game-card').inner_text()
        until(g,"document.querySelectorAll('.game-card bdi').length===2")
        assert not g.locator('.game-card img').count()
        for p in (a,g):p.wait_for_selector('.game-card[data-result=win]')
        click(a,'Yeni tur')
        for p,answer in ((a,'Mavi'),(g,'Yeşil')):
            p.locator('.game-card input').fill(answer)
            click(p,'Yanıtla')
        for p in (a,g):p.wait_for_selector('.game-card[data-result=loss]')
        select_game('Doğruluk mu Cesaret mi?')
        click(a,'Doğruluk')
        same_card()
        click(a,'Tamamladım')
        for p in (a,g):p.wait_for_selector('.game-card[data-result=win]')
        click(a,'Yeni tur')
        click(g,'Cesaret')
        same_card()
        click(g,'Pas')
        for p in (a,g):p.wait_for_selector('.game-card[data-result=draw]')
        select_game('Taş Kâğıt Makas')
        click(g,'Makas');click(a,'Taş')
        a.get_by_text('Kazandın!',exact=True).wait_for()
        g.get_by_text('Partnerin kazandı',exact=True).wait_for()
        for p,color in ((a,"rgb(131, 237, 177)"),(g,"rgb(255, 146, 149)")):
            assert p.locator('.game-score').evaluate('el=>getComputedStyle(el).backgroundColor')==color
        click(a,'Yeni tur')
        click(a,'Kâğıt');click(g,'Kâğıt')
        a.get_by_text('Berabere',exact=True).wait_for()
        for p in (a,g):
            p.wait_for_selector('.game-card[data-result=draw]')
            assert p.locator('.game-score').evaluate('el=>getComputedStyle(el).backgroundColor')=="rgb(255, 220, 105)"
        assert '1 – 0' in a.locator('.game-score').inner_text()
        select_game('XOX')
        assert g.locator('.xo-grid button:enabled').count()==0
        for p,i in ((a,0),(g,3),(a,1),(g,4),(a,2)):
            p.bring_to_front();p.locator('.xo-grid button').nth(i).click()
        g.get_by_text('Partnerin kazandı',exact=True).wait_for()
        assert a.locator('.game-card').get_attribute('data-result')=='win'
        assert g.locator('.game-card').get_attribute('data-result')=='loss'
        assert all(p.locator('.xo-grid .win').count()==3 for p in (g,a))
        click(a,'Yeni tur')
        g.locator('.xo-grid button:enabled').first.wait_for()
        assert not a.locator('.xo-grid button:enabled').count()
        for p in (g,a):fits(p)
        print('all nine games, alternating turns and synchronized results OK')
        for p in (a,g):click(p,'Çizim')
        r=a.locator('canvas').bounding_box()
        a.mouse.move(r["x"]+7,r["y"]+8);a.mouse.down();a.mouse.move(r["x"]+90,r["y"]+51,steps=5);a.mouse.up()
        until(g,"document.querySelector('canvas').getContext('2d').getImageData(0,0,900,500).data.some(Boolean)")
        for p in (a,g):click(p,'Ortam')
        def slider(p,name,value):
            p.locator('input[aria-labelledby="mix-'+name+'"]').fill(str(value))
        assert a.locator('.mix-channel').count()==15
        click(a,'Yağmur')
        g.wait_for_selector('#mix-rain[aria-pressed=true]')
        assert not g.evaluate("sources.length")
        click(g,"Dinle")
        slider(g,'wind',55)
        slider(a,'thunder',100)
        for p in (a,g):
            until(p,"document.querySelector('#mix-thunder + output').textContent==='100%' && document.querySelector('#mix-wind + output').textContent==='55%'")
            until(p,"sources.length>=3")
            fits(p)
        g.locator('.mix-volume input').fill("8")
        assert a.locator('.mix-volume input').input_value()=="35"
        click(g,'Fırtına')
        until(a,"document.querySelector('#mix-rumble + output').textContent==='40%'")
        click(a,'Tüm sesleri sıfırla')
        for p in (a,g):
            until(p,"[...document.querySelectorAll('.mix-channel input')].every(el=>el.value==='0')")
        print("15 sounds, consent, shared mix and local volume OK")
        for p in (a,g):click(p,'Birlikte izle')
        a.locator('#panels input[type=url]').fill('javascript:alert(1)')
        click(a,'Bağlantıyı paylaş')
        a.get_by_text("Geçerli bir HTTPS video veya site bağlantısı gir.",exact=True).wait_for()
        assert not g.locator('.watch-link').is_visible()
        a.locator('#panels input[type=url]').fill("https://cinema.example.org/watch/1")
        click(a,'Bağlantıyı paylaş')
        g.get_by_text('cinema.example.org',exact=True).wait_for()
        assert g.locator('.watch-link a').get_attribute('rel')=='noopener noreferrer'
        assert not g.locator('#panels video').get_attribute('src')
        g.evaluate("window.originalMic=pcs[0].getSenders().find(s=>s.track?.kind==='audio').track")
        click(g,'Sekmeyi sesli paylaş')
        until(a,'!'+mirrored)
        until(g,"pcs[0].getSenders().some(s=>s.track?.kind==='audio'&&s.track!==originalMic)")
        click(g,'Mikrofonu kapat')
        assert not g.evaluate("originalMic.enabled")
        click(g,'Mikrofonu aç')
        click(g,'Paylaşımı durdur')
        until(a,mirrored)
        assert g.evaluate("pcs[0].getSenders().some(s=>s.track===originalMic)&&display.getTracks().every(t=>t.readyState==='ended')")
        print('link safety, tab sharing, microphone restore OK')
        a.locator('#panels input[type=url]').fill(video_url)
        click(a,'Bağlantıyı paylaş')
        g.get_by_text('media.example.org',exact=True).wait_for()
        assert not video_requests
        for p in (a,g):
            fits(p)
            click(p,'Oynatıcıda aç')
        for p in (a,g):until(p,"document.querySelector('#panels video').readyState>0")
        click(g,'Oynatmayı eşitle')
        a.evaluate("document.querySelector('#panels video').currentTime=3")
        until(g,"Math.abs(document.querySelector('#panels video').currentTime-3)<.4")
        a.evaluate("document.querySelector('#panels video').play()")
        until(g,"!document.querySelector('#panels video').paused")
        a.evaluate("document.querySelector('#panels video').pause()")
        until(g,"document.querySelector('#panels video').paused")
        for p in (a,g):
            click(p,'Videoyu kapat')
            click(p,'Cihazdan video seç')
            p.locator('.watch-source input').set_input_files(video_file)
            until(p,"document.querySelector('#panels video').readyState>0")
        click(g,'Oynatmayı eşitle')
        a.evaluate("document.querySelector('#panels video').currentTime=2")
        until(g,"Math.abs(document.querySelector('#panels video').currentTime-2)<.4")
        print('remote and local media sync OK')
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
            until(p,'tracks.every(t=>t.readyState==="ended")')
            until(p,'sources.every(s=>s.context.state==="closed")')
        # A guest can omit the message. Neither device connects when declined.
        a.goto(base+"live/?lang=en")
        click(a,'Video');click(a,'Continue')
        click(a,'Create invitation')
        g.goto(a.locator('input[readonly]').input_value())
        g.locator('input[dir=auto]').fill('Alex')
        click(g,'Video');click(g,'Continue')
        click(g,'Join call')
        a.locator('.request h2').wait_for()
        assert not a.locator('.request p').count()
        for p in (a,g):
            p.evaluate("window.tracks=document.querySelector('.view video').srcObject.getTracks()")
        click(a,'Decline and close')
        g.get_by_text('The room closed before the call started.',exact=True).wait_for()
        for p in (a,g):
            assert p.evaluate('!pcs.length && tracks.every(t=>t.readyState==="ended")')
        assert not errors,errors
        print('decline and cleanup OK')
    except:
        print('errors',errors)
        for p in (a,g): print(p.locator("body").inner_text()[:800])
        raise
    finally:
        if wk:wk.close()
        b.close();server.shutdown()
