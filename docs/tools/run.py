import asyncio,json,sys
from playwright.async_api import async_playwright
JS=open('/home/claude/work/audit/audit.js').read()
VIEWS=[
 ('home',"go('home')"),
 ('detail-video',"openProduct('hsk1')"),
 ('detail-combo',"openProduct('combo')"),
 ('detail-doc',"openProduct('bo-thu')"),
 ('detail-5000',"openProduct('tai-lieu-5000-tu')"),
 ('detail-kcn',"openProduct('tieng-trung-khu-cong-nghiep')"),
 ('cart',"openProduct('hsk2');addCurrentToCart();openCart()"),
 ('checkout',"closeCart&&closeCart();openProduct('hsk2');buyNow()"),
 ('auth-login',"login()"),
 ('auth-register',"register()"),
 ('policy-terms',"openPolicy('terms')"),
 ('policy-about',"openPolicy('about')"),
 ('learn',"go('learn')"),
 ('vocab',"go('vocab')"),
 ('admin',"go('admin')"),
]
async def main():
    only=sys.argv[1:] 
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        res={}
        for name,code in VIEWS:
            if only and name not in only: continue
            pg=await b.new_page(viewport={'width':1280,'height':900}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:120]))
            await pg.goto('http://localhost:8811/'); await pg.wait_for_timeout(1500)
            try: await pg.evaluate(f"try{{{code}}}catch(e){{console.log(e)}}")
            except Exception as e: errs.append(str(e)[:100])
            await pg.wait_for_timeout(1500)
            await pg.evaluate("document.querySelectorAll('.rv').forEach(e=>e.classList.add('in'));document.querySelectorAll('details').forEach(d=>d.open=true)")
            await pg.wait_for_timeout(900)
            r=await pg.evaluate(JS)
            await pg.screenshot(path=f'/home/claude/work/audit/{name}.png',full_page=True)
            res[name]=r
            print(f'== {name}: {len(r)} low-contrast', errs[:2])
            for x in sorted(r,key=lambda x:x['ratio'])[:40]: print('  ',x['ratio'],'|',x['sel'][:80],'|',x['txt'],'|',x['fg'],'on',x['bg'])
            await pg.close()
        json.dump(res,open('/home/claude/work/audit/res.json','w'),ensure_ascii=False)
        await b.close()
asyncio.run(main())
