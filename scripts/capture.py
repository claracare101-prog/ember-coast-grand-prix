"""Capture the four Ember Coast Grand Prix screenshots with Playwright.

Serves game/ from disk through route interception (no network at all), opens
each ?shot= scene at 1280x800, waits for documentElement.dataset.ready, then
saves the canvas as a JPEG into screenshots/. Fails loudly on any page or
console error so a broken build never ships a screenshot.
"""
from pathlib import Path
import base64
import json
import mimetypes
import sys
from urllib.parse import unquote, urlsplit

sys.path.insert(0, '/home/hatch/workspace/browser-test/venv/lib/python3.12/site-packages')
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SHOTS = json.loads((ROOT / 'shots.json').read_text())
CHROMIUM = '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell'
FIREFOX = '/home/hatch/.cache/ms-playwright/firefox-1572/firefox/firefox'


def main():
    with sync_playwright() as playwright:
        try:
            browser = playwright.chromium.launch(headless=True, executable_path=CHROMIUM,
                args=['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'], timeout=15000)
            print('ENGINE chromium', flush=True)
        except Exception as error:
            print('CHROMIUM UNAVAILABLE:', str(error).splitlines()[0], flush=True)
            browser = playwright.firefox.launch(headless=True, executable_path=FIREFOX, timeout=20000)
            print('ENGINE firefox', flush=True)
        page = browser.new_page(viewport={'width': 1280, 'height': 800}, device_scale_factor=1)

        def serve(route):
            url = urlsplit(route.request.url)
            if url.hostname != 'embercoast.local':
                raise RuntimeError('Unexpected external request: ' + route.request.url)
            rel = unquote(url.path).lstrip('/') or 'index.html'
            target = (ROOT / 'game' / rel).resolve()
            if not target.is_relative_to(ROOT / 'game') or not target.is_file():
                route.fulfill(status=404, body='Not found')
                return
            mime = 'text/javascript' if target.suffix == '.js' else (mimetypes.guess_type(str(target))[0] or 'application/octet-stream')
            route.fulfill(status=200, body=target.read_bytes(), content_type=mime)

        page.route('**/*', serve)
        errors = []
        page.on('pageerror', lambda error: (errors.append(str(error)), print('PAGE ERROR', error, flush=True)))
        page.on('console', lambda msg: (errors.append(msg.text), print('CONSOLE ERROR', msg.text, flush=True)) if msg.type == 'error' else None)
        (ROOT / 'screenshots').mkdir(exist_ok=True)
        for shot in SHOTS:
            name = shot['name'].split('-', 1)[1].removesuffix('.jpg')
            print('Opening', name, flush=True)
            page.goto('http://embercoast.local/' + shot['query'], wait_until='load', timeout=15000)
            page.wait_for_function("document.documentElement.dataset.ready === 'true'", timeout=30000)
            page.wait_for_timeout(350)
            info = page.evaluate("({ready:document.documentElement.dataset.ready, shotReady:window.__shotReady})")
            print(name, info, flush=True)
            image = page.evaluate("document.getElementById('game').toDataURL('image/jpeg',0.88).split(',')[1]")
            output = ROOT / 'screenshots' / shot['name']
            output.write_bytes(base64.b64decode(image))
            print(output.name, output.stat().st_size, flush=True)
        print('ERRORS', json.dumps(errors), flush=True)
        browser.close()
        if errors:
            raise SystemExit('Browser errors detected')


if __name__ == '__main__':
    main()
