"""Local UI regression checks. Run with Python Playwright and Chromium."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright


class Static(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def test_catalog(page, url, folder):
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))

    def route(request):
        req = request.request
        if req.url.startswith(url) and req.method == "GET":
            request.continue_()
        elif (req.method == "GET" and urlparse(req.url).path == "/rest/v1/site_tools"
              and urlparse(req.url).query == "id=eq.1"):
            request.fulfill(json=[{"revision": "test", "settings": []}])
        elif req.method == "GET" and req.url == "https://api.frankfurter.dev/v1/latest":
            request.fulfill(json={"date": "2026-01-02", "base": "EUR",
                                  "rates": {"USD": 1.1, "TRY": 50, "GBP": 0.9}},
                            headers={"Access-Control-Allow-Origin": "*"})
        else:
            errors.append(f"Unexpected request {req.method} {req.url}")
            request.abort()

    page.route("**/*", route)
    page.goto(url + "tools/?lang=tr")
    page.wait_for_selector(".card")
    ids = page.evaluate("Toolbox.registry.map(tool => tool.id)")
    total = page.locator(".card").count()
    page.goto(url+"tools/games.html?lang=tr")
    page.wait_for_selector(".card")
    assert len(set(ids)) == len(ids) == total + page.locator(".card").count()
    page.locator(".star").first.click()
    page.locator("[data-key=stars]").click()
    assert page.locator(".card").count() == 1

    def open_tool(tool, lang="tr"):
        page.goto(f"{url}tools/?lang={lang}&tool={tool}")
        page.wait_for_selector("fieldset")
        page.evaluate("document.fonts.ready")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (tool, lang)

    for lang in ["tr", "en"]:
        for tool in ids:
            open_tool(tool, lang)

    def download(name):
        page.locator("fieldset .btn-primary").click()
        with page.expect_download() as saved:
            page.locator(".save").first.click()
        path = folder / name
        saved.value.save_as(path)
        assert path.stat().st_size
        return path

    open_tool("qr")
    message = "Kıbrıs · Aytaç 🌻"
    page.locator("textarea").fill(message)
    qr = download("qr.png")
    open_tool("scan")
    page.locator("input[type=file]").set_input_files(qr)
    page.locator("fieldset .btn-primary").click()
    assert page.locator(".result textarea").input_value() == message
    open_tool("photo-pdf")
    page.locator("input[type=file]").set_input_files(qr)
    assert download("photo.pdf").read_bytes().startswith(b"%PDF-")
    open_tool("json")
    page.locator("textarea").first.fill("{bad}")
    page.locator("fieldset .btn-primary").click()
    page.wait_for_selector(".feedback.error")
    assert page.locator(".save").count() == 0
    assert not errors, errors
    print(f"{len(ids)} tools in TR/EN, favorites, QR round trip, image PDF and invalid JSON passed.")


if __name__ == "__main__":
    handler = partial(Static, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, TemporaryDirectory() as tmp, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        try:
            test_catalog(browser.new_page(viewport={"width": 320, "height": 810}),
                         f"http://127.0.0.1:{server.server_port}/", Path(tmp))
        finally:
            browser.close()
            server.shutdown()
