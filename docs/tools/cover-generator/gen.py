import asyncio,json
from playwright.async_api import async_playwright
C=json.load(open('data.json'))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':1200,'height':900})
        await pg.goto('http://localhost:8820/tpl.html'); await pg.wait_for_timeout(1500)
        for d in C:
            await pg.evaluate('d=>render(d)',d); await pg.wait_for_timeout(250)
            await pg.screenshot(path=f'out/cover-{d[0]}.jpg',type='jpeg',quality=86)
        await b.close()
asyncio.run(main())
