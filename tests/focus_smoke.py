"""Run locally against mocked API responses. Does not access the live site."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright


class Static(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def check(page, base):
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    api = {
        "/rest/v1/site_tools": [{"settings": [], "revision": "test"}],
        "/rest/v1/site_admins": [{"username": "demo", "user_id": "1"}],
        "/rest/v1/site_catalog": [{"apps": [{"name": "Test", "id": "test", "published": True}]}],
        "/rest/v1/site_editor": [{"apps": [], "updated_at": "now"}],
        "/auth/v1/user": {"id": "1", "email": "demo@example.com"},
    }

    def route(request):
        url = request.request.url
        if url.startswith(base):
            request.continue_()
        else:
            request.fulfill(json=api.get(urlparse(url).path, []), headers={"Access-Control-Allow-Origin": "*"})

    page.route("**/*", route)
    page.add_init_script("""{
      window.tracks = [];
      const original = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function(...args) {
        window.tracks.push(this);
        return original.apply(this, args);
      };
    }""")
    page.set_default_timeout(4000)
    page.goto(base+"tools/?tool=timer&lang=tr")
    page.wait_for_selector(".focus-time")
    page.evaluate("document.fonts.ready")
    page.locator("#theme").click()
    page.locator(".focus-panel input[type=number]").first.fill("1")
    assert page.evaluate("tracks.length") == 0
    page.locator(".focus-panel .btn-primary").click()
    page.wait_for_selector(".focus-time:text-is('00:59')")
    assert page.evaluate("tracks.length") == 2, page.locator(".mix-status").text_content()
    page.get_by_text("Ortam TV", exact=True).click()
    assert "tool=ambience" in page.url
    assert page.locator(".focus-panel").is_hidden()
    assert page.locator(".focus-clock").is_visible()
    assert page.evaluate("tracks.length") == 2
    page.locator(".lang-toggle").click()
    page.get_by_text("Show timer", exact=True).click()
    assert "tool=timer" in page.url and "lang=en" in page.url
    assert page.locator(".focus-time").inner_text().startswith("00:")
    assert page.locator(".sound-mix input").count() == 15
    assert page.locator("fieldset select").first.locator("option").count() == 10
    for scene in ["cafe","rain","fire","road","forest","aurora","snow","train","coast","storm"]:
        page.locator("fieldset select").first.select_option(scene)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), scene
    assert page.locator(".sound-mix input").nth(1).input_value()=="83"
    page.get_by_text("Reset scene",exact=True).click()
    for slider in page.locator(".sound-mix input").all():
        slider.fill("25")
    page.wait_for_selector(".mix-status:empty",state="attached")
    assert page.evaluate("tracks.filter(s=>s.context.state==='running' && s.loop && s.buffer.length>0).length") >= 15
    page.locator(".sound-mix input").nth(1).fill("71")
    page.locator("fieldset select").nth(1).select_option("snow")
    page.get_by_text("⛶ Full screen",exact=True).click()
    page.wait_for_selector(".theatre .focus-clock")
    page.locator(".focus-clock button").click()
    page.keyboard.press("Escape")
    page.wait_for_selector(".theatre",state="detached")
    assert page.locator(".focus-panel .btn-primary").inner_text()=="Resume"
    page.locator(".focus-panel .btn-primary").click()
    page.evaluate("Date.now=(()=>{const t=Date.now;return ()=>t()+61000})()")
    page.wait_for_selector(".focus-panel :text-is('Start break')")
    assert page.locator(".focus-time").inner_text()=="05:00"
    page.wait_for_timeout(500)
    assert page.evaluate("tracks[0].context.state") == "suspended"
    page.locator(".focus-panel input[type=checkbox]").uncheck()
    page.locator(".focus-panel .btn-primary").click()
    assert page.evaluate("tracks[0].context.state") == "suspended"
    page.locator(".scene-controls .btn-primary").click()
    page.locator(".focus-panel .btn-primary").click()
    assert page.evaluate("tracks[0].context.state") == "running"
    page.reload()
    page.wait_for_selector(".focus-time")
    assert page.locator(".sound-mix input").nth(1).input_value()=="71"
    assert page.locator("fieldset select").nth(1).input_value()=="snow"
    page.evaluate("sessionStorage.setItem('aytacabay.admin.session',JSON.stringify({access_token:'fake'}))")
    for path in ["tools/?tool=ambience","tools/credits.html","", "hakkimda.html", "uygulama.html?id=test",
                 "gizlilik.html?id=test","kosullar.html?id=test","admin.html","login.html"]:
        if path=="login.html":
            page.evaluate("sessionStorage.clear()")
        page.goto(base+path)
        page.wait_for_selector("#theme")
        page.evaluate("document.fonts.ready")
        assert page.locator("html").get_attribute("data-theme")=="dark", path
        page.locator("#theme").click()
        assert page.locator("html").get_attribute("data-theme")=="light"
        page.locator("#theme").click()
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), path
        if path=="admin.html":
            page.locator("#links-notebook-btn").click()
            form=page.locator("#sites-dialog form")
            form.locator("input").first.fill("Example")
            form.locator("input").last.fill("javascript:alert(1)")
            form.locator("button").first.click()
            assert not page.locator("#sites-dialog li a").count()
            form.locator("input").last.fill("example.com")
            form.locator("textarea").fill("<b>test</b>")
            form.locator("button").first.click()
            page.reload()
            page.locator("#links-notebook-btn").click()
            assert page.locator("#sites-dialog li a").get_attribute("href")=="https://example.com/"
            assert page.locator("#sites-dialog li p").inner_text()=="<b>test</b>"
            assert not page.locator("#sites-dialog li b").count()
            page.locator("#sites-dialog li button").first.click()
            form.locator("textarea").fill("Deneme")
            form.locator("button").first.click()
            with page.expect_download() as result:
                page.locator("#sites-dialog ul + .row button").first.click()
            backup=result.value.path()
            page.once("dialog",lambda dialog: dialog.accept())
            page.locator("#sites-dialog li button").last.click()
            assert not page.locator("#sites-dialog li a").count()
            page.locator("#sites-dialog input[type=file]").set_input_files(backup)
            page.wait_for_selector("#sites-dialog li a")
            assert page.locator("#sites-dialog li p").inner_text()=="Deneme"
    assert not errors, errors
    print("Timer, scenes, mixer, fullscreen, theme and admin bookmarks OK")


if __name__ == "__main__":
    handler=partial(Static, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(("127.0.0.1",0),handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        try:
            check(browser.new_page(viewport={"width":320,"height":810},color_scheme="light",service_workers="block"),
                  f"http://127.0.0.1:{server.server_port}/")
        finally:
            browser.close()
            server.shutdown()
