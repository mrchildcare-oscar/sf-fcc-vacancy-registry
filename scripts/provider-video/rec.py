import os, shutil
from playwright.sync_api import sync_playwright
OUT = r"C:\Users\oscar\AppData\Local\Temp\claude\02694a2fb8d14783\119f778b-46b8-49f5-b393-0b5fb845814b\scratchpad\video"
os.makedirs(OUT, exist_ok=True)
BASE = "https://familychildcaresf.com"
BLOCK = ("posthog", "_vercel/insights", "vitals", "page_views")
HL = """el => { el.scrollIntoView({block:'center'}); el.style.transition='box-shadow .2s'; el.style.boxShadow='0 0 0 4px #f59e0b, 0 0 0 9px rgba(245,158,11,.35)'; setTimeout(()=>el.style.boxShadow='', 1400); }"""

def scene(p, name, fn):
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 720}, record_video_dir=OUT, record_video_size={"width": 1280, "height": 720}, locale="zh-TW")
    ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=BASE)
    ctx.route(lambda u: any(x in u for x in BLOCK), lambda r: r.abort())
    pg = ctx.new_page(); fn(pg)
    path = pg.video.path(); ctx.close(); b.close()
    shutil.move(path, os.path.join(OUT, name + ".webm")); print(name, "ok")

def s1(pg):
    pg.goto(BASE + "/?lang=zh", wait_until="networkidle"); pg.wait_for_timeout(1500)
    for _ in range(14): pg.mouse.wheel(0, 120); pg.wait_for_timeout(500)
    pg.wait_for_timeout(1500)

def s2(pg):
    pg.goto(BASE + "/zh/providers/", wait_until="networkidle"); pg.wait_for_timeout(1500)
    pg.eval_on_selector("h1", HL); pg.wait_for_timeout(2000)
    pg.eval_on_selector("#list", "el => el.scrollIntoView({block:'start', behavior:'smooth'})"); pg.wait_for_timeout(1500)
    pg.eval_on_selector("#list a.tool-btn", HL); pg.wait_for_timeout(2500)
    pg.eval_on_selector("#list .tool-note a", HL); pg.wait_for_timeout(2500)

def s3(pg):
    pg.goto(BASE + "/zh/providers/", wait_until="networkidle")
    pg.eval_on_selector("#website", "el => el.scrollIntoView({block:'start'})"); pg.wait_for_timeout(1200)
    pg.eval_on_selector("#widget-license", HL); pg.click("#widget-license"); pg.type("#widget-license", "000000000", delay=160); pg.wait_for_timeout(600)
    pg.eval_on_selector("#widget-lang", HL); pg.select_option("#widget-lang", "zh"); pg.wait_for_timeout(1200)
    pg.eval_on_selector("#widget-form button[type=submit]", HL); pg.wait_for_timeout(500); pg.click("#widget-form button[type=submit]")
    pg.wait_for_selector("#widget-preview .fcc-widget-single-status", timeout=15000); pg.wait_for_timeout(500)
    pg.eval_on_selector("#widget-preview", HL); pg.wait_for_timeout(2500)
    pg.eval_on_selector("#widget-copy", HL); pg.wait_for_timeout(600); pg.click("#widget-copy"); pg.wait_for_timeout(2500)

def s5(pg):
    pg.goto(BASE + "/zh/providers/", wait_until="networkidle")
    pg.eval_on_selector("#widget-result", "el => el.scrollIntoView({block:'center'})")
    pg.wait_for_timeout(500); pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(4000)

with sync_playwright() as p:
    for n, f in [("s1", s1), ("s2", s2), ("s3", s3), ("s5", s5)]: scene(p, n, f)
