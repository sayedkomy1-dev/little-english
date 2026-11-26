from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import re, json, os
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
    browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}))
    ctx=browser.new_context(viewport={'width':390,'height':844},accept_downloads=True)
    page=ctx.new_page(); errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    page.add_init_script('''window.spoken=[]; Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],cancel:()=>{},addEventListener:()=>{},speak:u=>{window.spoken.push(u.text);setTimeout(()=>u.onend?.(),15)}}});''')
    page.goto(url);page.get_by_text('ماذا نتعلم اليوم؟').wait_for();page.evaluate('navigator.serviceWorker.ready');page.wait_for_function('!!navigator.serviceWorker.controller')
    page.screenshot(path=str(root/'tests'/'preview.png'),full_page=True)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.locator('[data-action=words]').first.click();page.locator('[data-action=open][data-id=w0]').click();page.wait_for_function("spoken.includes('Cat')")
    page.locator('[data-action=spell]').click();page.wait_for_function("spoken.includes('see') && spoken.includes('ay') && spoken.includes('tee')")
    page.locator('[data-action=stop]').click();page.locator('[data-action=settings]').click()
    a,b=map(int,re.findall(r'\d+',page.locator('#gate-prompt').inner_text()));page.locator('#gate-answer').fill(str(a+b));page.locator('#gate-submit').click()
    page.locator('#unit-name').fill('Unit test');page.locator('#newunit button').click();page.locator('#bulk-text').fill('Rabbit\nFish = سمكة\nRabbit');page.locator('#bulk button').click();page.get_by_text('تمت إضافة 2 عنصر.').wait_for();page.locator('[data-action=kind][data-value=sentences]').click();page.locator('#bulk-text').fill('I see a fish. = أرى سمكة.');page.locator('#bulk button').click();page.get_by_text('I see a fish.',exact=True).wait_for()
    page.locator('[data-action=kind][data-value=reading]').click();page.locator('#reading-title').fill('Test story');page.locator('#reading-text').fill('I see a fish. It is blue.');page.locator('#addreading button').click();page.get_by_text('Test story',exact=True).wait_for()
    page.locator('[data-action=parenttab][data-value=backup]').click();
    with page.expect_download() as download:page.locator('[data-action=export]').click()
    backup=json.loads(Path(download.value.path()).read_text());assert len(backup['items'])==13
    page.locator('[data-action=home]').first.click();page.locator('#unit-filter').select_option(label='Unit test');page.locator('[data-action=games]').click();page.locator('[data-action=startgame][data-value=meaning]').click();
    word=page.locator('.big-word').inner_text();page.locator('[data-action=answer]').filter(has_text={'Rabbit':'أرنب','Fish':'سمكة'}[word]).click();page.get_by_text('رائع! إجابة صحيحة ⭐').wait_for();assert page.locator('#star-count').inner_text()=='1'
    page.reload();page.get_by_text('ماذا نتعلم اليوم؟').wait_for();assert page.locator('#star-count').inner_text()=='1';assert page.locator('#unit-filter option:checked').inner_text()=='Unit test'
    ctx.set_offline(True);page.reload();page.get_by_text('ماذا نتعلم اليوم؟').wait_for();page.locator('[data-action=words]').first.click();page.get_by_text('Rabbit',exact=True).wait_for();assert not errors,errors
    ctx.set_offline(False);browser.close()
server.shutdown();print('PASS: mobile layout, mocked speech word/spelling, gate, add unit/words/sentence/reading, duplicate handling, backup export, game scoring, persistent state, offline reload; no JS exceptions.')
