"""Takes the share image (og-home.jpg) from the live home page on every deploy.
Desktop view, cork board only (the top bar is hidden in the shot, not on the site)."""
import asyncio
import os
from playwright.async_api import async_playwright

URL = os.environ.get("SHOT_URL", "http://localhost:8080/")
OUT = "assets/brand/og-home.jpg"


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=os.environ.get("CHROME_PATH") or None)
        page = await browser.new_page(viewport={"width": 1600, "height": 840}, device_scale_factor=0.75)
        await page.goto(URL, wait_until="networkidle")
        await page.add_style_tag(content=".bar{display:none!important}main{padding-top:0!important}")
        await page.wait_for_timeout(4000)  # let the board entrance animation finish
        await page.screenshot(path=OUT, type="jpeg", quality=85)  # 1200x630
        await browser.close()


asyncio.run(main())
