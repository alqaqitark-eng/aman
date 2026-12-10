# Screenshots of the demo for docs and update videos. Needs: node scripts/serve.mjs 8099 ; toolkit venv (playwright).
import sys
from playwright.sync_api import sync_playwright
shots = [("usdc", "ar", "usdc-ar"), ("approve", "ar", "approve-ar"), ("swap", "en", "swap-en"), ("nonce", "ar", "nonce-ar")]
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 1100, "height": 900}, device_scale_factor=1)
    for ex, lang, name in shots:
        pg.goto(f"http://localhost:8099/web/?example={ex}&lang={lang}"); pg.wait_for_timeout(700)
        pg.screenshot(path=f"docs/img/{name}.png", full_page=True)
    b.close()
print("ok")
