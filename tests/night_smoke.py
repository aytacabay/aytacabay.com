"""Offline checks for game night, without real accounts or sensors."""
import os
import re
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright
from focus_smoke import Static


def check(page, base):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base)
               else r.fulfill(json=[{"settings": [], "revision": "test"}]))
    page.set_default_timeout(5000)
    loc = page.locator
    body = loc(".n-content")
    primary = body.locator(".btn-primary").first

    def start(game, lang="tr"):
        page.goto(base+"tools/?lang="+lang+"&tool="+game)
        loc(".n-menu .btn-primary").click()
        body.wait_for()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), game

    page.goto(base+"tools/?group=games&lang=tr")
    loc(".cover").first.wait_for()
    assert loc(".card").count() == 19
    loc('[data-key="couple"]').click()
    assert loc(".card").count() == 6
    loc('[data-key="all"]').click()
    loc('input[type="search"]').fill("pisti")
    assert loc(".card").count() == 1
    for game in ("who", "never"):
        start(game)
        for _ in range(8):
            for _ in range(5):
                primary.click()
        assert "8 " in body.inner_text()

    start("know", "en")
    for idx in range(2):
        primary.click()
        if idx:
            assert "secret" not in body.inner_text()
        body.locator("input").fill("secret")
        primary.click()
    assert body.inner_text().count("secret") == 2
    primary.click()
    assert "Player 2 · 1" in loc(".n-score").inner_text()

    start("dare")
    for i in range(8):
        body.locator(".btn-primary").nth(i % 2).click()
        primary.click()
    assert "Sekiz" in body.inner_text()

    start("pisti")
    page.evaluate("""() => {
      const root = document.querySelector('.n-content');
      for(let i=0;i<48;i++){
        root.querySelector('.btn-primary').click();
        const cards = root.querySelectorAll('button:has(.pip)');
        if(cards.length!==4-Math.floor(i/2)%4)throw Error('Bad hand size');
        cards[0].click();
        if(root.querySelector('button:has(.pip)'))throw Error('Hand exposed');
      }
    }""")
    tallies = [list(map(int, re.findall(r"\d+", line)[-3:]))
               for line in loc(".tally p").all_text_contents()]
    assert sum(row[0] for row in tallies) == 52
    assert sum(row[2]-row[1] for row in tallies) == (13 if tallies[0][0] == 26 else 16)

    start("mystery")
    loc(".suspects button").first.click()
    assert loc(".suspects .out").count() == 1
    body.locator("select").select_option(index=1)
    primary.click()
    assert "Cevap" in body.inner_text()

    for game in ("mime", "forehead", "forbidden"):
        start(game)
        primary.click()
        prompt = loc(".cue h2").inner_text()
        if game == "forbidden":
            assert len(loc(".cue p").inner_text().split(" · ")) == 5
        primary.click()
        assert prompt != loc(".cue h2").inner_text()
        body.get_by_text("Duraklat").click()
        assert loc(".cue").count() == 0
        primary.click()
        assert loc(".n-time").is_visible()

    start("five", "en")
    primary.click()
    body.get_by_text("Yes", exact=True).click(timeout=7500)
    assert "Player 1 · 1" in loc(".n-score").inner_text()

    page.set_viewport_size({"width": 740, "height": 350})
    start("sketch")
    primary.click()
    primary.click()
    assert loc(".cue").count() == 0
    loc(".night>.row button").last.click()
    page.wait_for_timeout(220)
    canvas = loc("canvas.drawing")
    rect = canvas.bounding_box()
    assert rect["y"] > 0 and rect["y"]+rect["height"] <= 350
    x,y = rect["x"]+100,rect["y"]+50
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+40,y+30,steps=8)
    page.mouse.up()
    ink = "c => c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(Boolean)"
    assert canvas.evaluate(ink)
    body.get_by_text("Sil", exact=True).click()
    assert not canvas.evaluate(ink)
    primary.click()
    assert loc(".cue").count() == 1
    loc(".night>.row button").last.click()
    start("hockey")
    primary.click()
    rect = loc(".rink").bounding_box()
    session = page.context.new_cdp_session(page)
    touches = [dict(x=rect["x"]+rect["width"]*p, y=rect["y"]+rect["height"]/2, id=i)
               for i,p in enumerate((.33,.67))]
    session.send("Input.dispatchTouchEvent", {"type":"touchStart","touchPoints":touches})
    page.wait_for_function("""() => {
      const ctx=document.querySelector('.rink').getContext('2d');
      return [317,643].every(x=>ctx.getImageData(x,250,1,1).data[0]>45);
    }""")
    session.send("Input.dispatchTouchEvent", {"type":"touchEnd","touchPoints":[]})
    primary.click()
    assert not errors, errors
    print("Game catalog, private turns, scoring, prompts, timer, drawing and simultaneous touch passed.")


if __name__ == "__main__":
    handler = partial(Static, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(("127.0.0.1",0),handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        try:
            check(browser.new_page(viewport={"width":390,"height":850},service_workers="block",
                                   has_touch=True,is_mobile=True), f"http://127.0.0.1:{server.server_port}/")
        finally:
            browser.close()
            server.shutdown()
