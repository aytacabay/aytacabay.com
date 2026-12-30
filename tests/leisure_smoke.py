"""Offline UI checks with fake auth, microphone and storage API."""
import io
import os
import wave
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
from focus_smoke import Static


def check(page, base):
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.set_default_timeout(4500)
    api = {
        "/rest/v1/site_tools": [{"revision": "test", "settings": [{"id": "timer"}]}],
        "/rest/v1/site_admins": [{"username": "demo", "user_id": "1"}],
        "/rest/v1/site_editor": [{"apps": [], "updated_at": "now"}],
        "/auth/v1/user": {"id": "1", "email": "demo@example.com"},
    }

    def mock(route):
        request = route.request
        if request.url.startswith(base):
            return route.continue_()
        path = urlparse(request.url).path
        if request.method == "PATCH":
            assert path == "/rest/v1/site_tools"
            assert "revision=eq."+api[path][0]["revision"] in request.url
            api[path] = [request.post_data_json]
        route.fulfill(json=api.get(path, []), headers={"Access-Control-Allow-Origin": "*"})

    page.route("**/*", mock)
    loc = page.locator

    def fits():
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), page.url

    def tool(key, selector):
        page.goto(base+"tools/?tool="+key+"&lang=tr")
        page.wait_for_selector(selector)
        page.evaluate("document.fonts.ready")
        fits()
        assert not errors, errors

    tool("links", ".directory-card")
    cards = loc(".directory-card")
    assert cards.count() == 12
    loc("fieldset input[type=search]").fill("beyaz tahta")
    assert cards.count() == 1
    cards.locator("button").click()
    page.reload()
    page.wait_for_selector(".directory-card")
    loc("fieldset input[type=checkbox]").check()
    assert cards.count() == 1 and "Excalidraw" in cards.inner_text()
    loc("fieldset input[type=checkbox]").uncheck()
    loc("fieldset select").first.select_option("build")
    assert cards.count() == 3
    dates = loc("fieldset input[type=date]")
    page.get_by_text("Bugün", exact=True).click()
    assert dates.first.input_value() == dates.last.input_value() != ""
    page.get_by_text("Son 7 gün", exact=True).click()
    assert dates.last.evaluate("el=>el.valueAsNumber") - dates.first.evaluate("el=>el.valueAsNumber") == 6*86400000
    dates.first.fill("")
    dates.last.fill("2026-12-29")
    assert cards.count() == 0
    dates.first.fill("2026-12-31")
    assert "olamaz" in loc(".link-results").inner_text()
    page.get_by_text("Temizle", exact=True).click()
    loc("fieldset select").last.select_option("az")
    assert "Can I use" in cards.first.inner_text()
    page.evaluate("sessionStorage.setItem('aytacabay.admin.session',JSON.stringify({access_token:'fake'}))")
    page.goto(base+"admin.html?lang=tr")
    loc("#public-links").click()
    form = loc("#directory-dialog form")
    form.locator("input").first.fill("Test")
    form.locator("input").last.fill("https://example.org/")
    form.locator("textarea").first.fill("<b>Örnek</b>")
    form.locator("button").first.click()
    page.wait_for_selector("#directory-dialog li:nth-child(13)")
    fits()
    assert api["/rest/v1/site_tools"][0]["settings"][0] == {"id": "timer"}
    tool("links", ".directory-card")
    assert cards.count() == 13
    loc("fieldset input[type=search]").fill("ornek")
    assert cards.locator("p").first.inner_text() == "<b>Örnek</b>"
    print("Directory and admin OK")

    tool("ambience", ".mix-level")
    for width in (320, 390, 720, 1200):
        page.set_viewport_size({"width": width, "height": 810})
        for _ in range(2):
            assert loc(".mix-level").count() == 16
            assert page.evaluate("""() => [...document.querySelectorAll('.mix-level')].every(label=>{
                const slider=label.parentElement.querySelector('input'), out=label.querySelector('output');
                const positions=[0,9,10,99,100].map(n=>{
                  slider.value=n;slider.dispatchEvent(new Event('input'));
                  const r=out.getBoundingClientRect();
                  if(out.textContent!==n+'%'||out.scrollWidth>out.clientWidth+1)throw Error(label.innerText);
                  return [r.top,r.height,slider.getBoundingClientRect().top].join(',');
                });
                return new Set(positions).size===1;
            })"""), width
            fits()
            loc(".lang-toggle").click()
    print("Mixer OK")

    for key in ("clouds", "rally"):
        page.set_viewport_size({"width": 320, "height": 810})
        tool(key, ".duo-board")
        page.set_viewport_size({"width": 760, "height": 350})
        loc(".play-stage .btn").last.click()
        page.wait_for_selector(".expanded")
        loc(".play-stage .btn-primary").click()
        page.keyboard.down("ArrowUp")
        page.wait_for_timeout(270)
        page.keyboard.up("ArrowUp")
        page.keyboard.press("p")
        assert loc(".play-stage .btn-primary").inner_text() == "Devam"
        loc(".play-stage .btn").last.click()
        page.wait_for_selector(".expanded",state="detached")
        loc(".play-stage .btn").nth(1).click()
        assert loc(".play-stage .btn-primary").inner_text() == "Başlat"
    page.set_viewport_size({"width": 320, "height": 810})
    tool("pairs", ".pair-board")
    deck = loc(".pair-board button")
    assert deck.count() == 16
    deck.first.click()
    deck.nth(1).click()
    page.wait_for_timeout(1000)
    assert loc(".pair-board button:disabled").count() in (0,2)
    tool("match", ".choice-stage")
    for _ in range(8*4):
        loc(".choice-stage button").first.click()
    assert "8 doğru" in loc(".choice-stage").inner_text()
    print("Games OK")

    tool("karaoke", ".sing-stage")
    buf = io.BytesIO()
    with wave.open(buf,"wb") as wav:
        wav.setparams((2,2,22050,0,"NONE","NONE"))
        wav.writeframes(bytes(22050*4*6))
    loc(".drop input").first.set_input_files({"name":"test.wav","mimeType":"audio/wav","buffer":buf.getvalue()})
    loc("fieldset textarea").fill("[00:00.00]alpha\n[00:02.00]beta")
    loc("fieldset input[type=checkbox]").first.check()
    loc(".sing-stage audio").evaluate("el=>el.currentTime=2.5")
    page.wait_for_selector(".sing-stage h2:text-is('beta')")
    assert "Solist 2" in loc(".sing-stage strong").inner_text()
    with page.expect_download() as dl:
        page.get_by_text("LRC indir", exact=True).click()
    assert "[00:02.00]beta" in dl.value.path().read_text()
    loc("fieldset input[type=checkbox]").last.check()
    loc(".sing-stage .btn-primary").click()
    page.wait_for_selector(".sing-stage :text-is('■ Kaydı bitir')")
    page.wait_for_timeout(1250)
    loc(".sing-stage .btn-primary").click()
    page.wait_for_selector("a[download^=karaoke-]")
    with page.expect_download() as dl:
        loc("a[download^=karaoke-]").click()
    assert dl.value.path().stat().st_size > 0
    fits()
    assert not errors, errors
    print("Duet and fake microphone capture OK")


if __name__ == "__main__":
    handler = partial(Static, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(("127.0.0.1",0),handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
            args=["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"])
        try:
            check(browser.new_page(viewport={"width":320,"height":810},service_workers="block"),
                  f"http://127.0.0.1:{server.server_port}/")
        finally:
            browser.close()
            server.shutdown()
