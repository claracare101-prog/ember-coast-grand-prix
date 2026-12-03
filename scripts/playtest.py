"""Live play test: serve game/ over HTTP, open it in a headless browser, press
Enter to start, hold Up through the countdown and drive with the arrow keys,
and check the game moves menu -> countdown -> race with the player car moving
and no console or page errors.
"""
from pathlib import Path
import json
import subprocess
import sys
import time

sys.path.insert(0, '/home/hatch/workspace/browser-test/venv/lib/python3.12/site-packages')
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CHROMIUM = '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell'


def main():
    server = subprocess.Popen(
        ['node', 'serve.ts', '--port', '8931'], cwd=str(ROOT),
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.5)
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(headless=True, executable_path=CHROMIUM,
                args=['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'], timeout=15000)
            page = browser.new_page(viewport={'width': 1280, 'height': 800})
            errors = []
            page.on('pageerror', lambda e: (errors.append(str(e)), print('PAGE ERROR', e, flush=True)))
            page.on('console', lambda m: (errors.append(m.text), print('CONSOLE ERROR', m.text, flush=True)) if m.type == 'error' else None)
            page.goto('http://localhost:8931/', wait_until='load', timeout=15000)
            page.wait_for_timeout(500)
            print('menu:', page.evaluate("window.__ember.screen"), flush=True)
            page.keyboard.press('Enter')
            page.wait_for_timeout(300)
            print('after enter:', page.evaluate("window.__ember.screen"), flush=True)
            # Hold Up through the countdown (2.25s) and into the race.
            page.keyboard.down('ArrowUp')
            page.wait_for_timeout(3000)
            print('racing:', page.evaluate("window.__ember"), flush=True)
            # Steer a little and keep driving for 8 seconds.
            page.keyboard.down('ArrowLeft')
            page.wait_for_timeout(700)
            page.keyboard.up('ArrowLeft')
            page.keyboard.down('ArrowRight')
            page.wait_for_timeout(700)
            page.keyboard.up('ArrowRight')
            page.wait_for_timeout(6600)
            state = page.evaluate("window.__ember")
            print('after driving:', state, flush=True)
            assert state['screen'] == 'race', 'not racing'
            assert state['speed'] > 50, 'player car is not moving'
            assert state['raceTime'] > 8, 'race clock is not running'
            # Pause and resume.
            page.keyboard.press('KeyP')
            page.wait_for_timeout(300)
            print('paused:', page.evaluate("window.__ember.screen"), flush=True)
            assert page.evaluate("window.__ember.screen") == 'paused'
            page.keyboard.press('KeyP')
            page.wait_for_timeout(300)
            assert page.evaluate("window.__ember.screen") == 'race'
            page.keyboard.up('ArrowUp')
            # Restart from pause.
            page.keyboard.press('KeyP')
            page.wait_for_timeout(200)
            page.keyboard.press('KeyR')
            page.wait_for_timeout(300)
            print('after restart:', page.evaluate("window.__ember.screen"), flush=True)
            assert page.evaluate("window.__ember.screen") == 'countdown'
            print('ERRORS', json.dumps(errors), flush=True)
            browser.close()
            assert not errors, 'browser errors detected'
            print('PLAY TEST PASSED', flush=True)
    finally:
        server.terminate()


if __name__ == '__main__':
    main()
