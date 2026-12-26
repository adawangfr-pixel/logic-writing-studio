#!/usr/bin/env python3
"""End-to-end check of the demo.   pip install playwright openpyxl && playwright install chromium
Usage: python3 tests/test_app.py            (starts its own server on port 5199)"""
import hashlib, json, pathlib, re, subprocess, sys, time
import openpyxl
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = "http://localhost:5199/"; fails = 0
def check(name, ok, extra=""):
    global fails; fails += not ok; print(("PASS  " if ok else "FAIL  ") + name, extra if not ok else "")
J = lambda p: json.loads((ROOT / p).read_text(encoding="utf-8"))

# --- 1. JSON is identical to the workbooks, cell by cell
wb = openpyxl.load_workbook(ROOT / "source/datasets.xlsx")
for sheet, f in {"symbols": "logic/symbols", "relations": "logic/relations", "patterns": "logic/patterns", "topics": "writing/topics", "vocabulary": "expression/vocabulary"}.items():
    ws, rows = wb[sheet], J(f"datasets/{f}.json"); keys = [k for k in rows[0] if not k.startswith("_")]
    diff = [(r["_row"], k) for r in rows for i, k in enumerate(keys) if (r[k] or None) != (ws.cell(r["_row"], i + 1).value or None)]
    check(f"{sheet}: {len(rows)} rows match the workbook", len(rows) == ws.max_row - 2 and not diff, diff[:3])
d1 = openpyxl.load_workbook(ROOT / "source/demo1.xlsx")["whole_page"]; arts = J("datasets/reading/articles.json")
check("articles: 36 sentences match the workbook", sum(len(a["sentences"]) for a in arts) == 36 and all(d1.cell(s["_row"], 1).value == s["article"] and d1.cell(s["_row"], 2).value == s["desc_pattern"] and d1.cell(s["_row"], 3).value == s["desc_icon"] for a in arts for s in a["sentences"]))
for f in J("datasets/_meta/sources.json")["files"]: check(f"{f['file']} unchanged since import", hashlib.sha256((ROOT / f["file"]).read_bytes()).hexdigest() == f["sha256"])

srv = subprocess.Popen(["node", str(ROOT / "tools/serve.mjs"), "5199"], stdout=subprocess.DEVNULL); time.sleep(1)
try:
  with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 1366, "height": 850}); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    def go(h): pg.goto(URL + "#" + h); pg.wait_for_selector(".view"); pg.wait_for_timeout(80)
    st = lambda: pg.evaluate("JSON.parse(localStorage.getItem('logic-writing-studio-demo-v1')||'{}')")
    # --- 2. every page, desktop and phone
    ids = ["home", "learn", "writing", "progress", "teacher", "content-status", "lab-builder"] + [f"layer-{i}" for i in range(1, 5)] + [f"article-{a['id']}" for a in arts] + [f"lab-{x}" for x in ("symbols", "relations", "patterns", "topics", "vocabulary")]
    ids += [f"symbol-{s['id_symbol']}" for s in J("datasets/logic/symbols.json")] + [f"relation-{r['id_relation']}" for r in J("datasets/logic/relations.json")] + [f"pattern-{x['id_pattern']}" for x in J("datasets/logic/patterns.json")]
    for w in (1366, 360):
        pg.set_viewport_size({"width": w, "height": 800}); bad = []
        for h in ids:
            go(h)
            if pg.evaluate("document.documentElement.scrollWidth>innerWidth") or re.search(r"undefined|NaN|\[object", pg.inner_text("#main")): bad.append(h)
        check(f"{len(ids)} pages render at {w}px without overflow", not bad, bad)
    pg.set_viewport_size({"width": 1366, "height": 850})
    # --- 3. libraries
    go("lab-symbols"); check("symbol library lists all 39", pg.locator("#out li").count() == 39)
    pg.fill("#q", "原因"); check("Chinese search works", pg.locator("#out li").count() == 1 and "Cause" in pg.inner_text("#out"))
    pg.fill("#q", ""); pg.select_option("select >> nth=1", "advanced"); check("difficulty filter works", 0 < pg.locator("#out li").count() < 39)
    go("symbol-S01"); check("blank definition is labelled, not invented", "Content to be added" in pg.inner_text("dl"))
    # --- 4. every exercise can be answered, right and wrong, from source answers
    pg.evaluate("localStorage.clear()"); pg.reload()
    for s, conf in J("config/exercises.json").items():
        if s.startswith("_"): continue
        go(("" if s.startswith("layer") else "article-") + s); ok = True
        for i, c in enumerate(conf):
            q = pg.evaluate("async([s,c])=>{const m=await import('./app/exercises.js');const q=m.getExercise(s,c);return {type:q.type,answer:q.answer,tiles:q.tiles,items:q.items}}", [s, c]); P = pg.locator(".practice")
            def answer(right):
                if q["type"] == "choice":
                    o = P.locator(".opt"); vals = o.evaluate_all("e=>e.map(x=>x.dataset.arg)"); ok1 = q["answer"] in vals
                    o.nth(vals.index(q["answer"]) if right else next(k for k, v in enumerate(vals) if v != q["answer"])).click(); return ok1
                if q["type"] == "order":
                    seq = list(range(len(q["tiles"])))
                    if not right: seq = seq[1:] + seq[:1]
                    for k in seq: P.locator(f"[data-do=place][data-arg='{k}']").click()
                else:
                    for n, it in enumerate(q["items"]): P.locator(f"[data-arg='{n}|{it['r'] if right else ('Connector' if it['r'] != 'Connector' else 'Topic')}']").click()
                return True
            if i == 0: answer(False); P.locator("[data-do=check]").click(); ok &= "Not yet" in P.inner_text(); P.locator("[data-do=retry]").click()
            ok &= answer(True); P.locator("[data-do=check]").click(); t = P.locator(".fb").inner_text(); ok &= "Correct." in t and len(t) > 16
            P.locator("[data-do=next]").click()
        check(f"practice set {s}: {len(conf)} questions", ok and "Set finished" in pg.inner_text(".practice"))
    n = len(st()["attempts"]); check("attempts are stored with attempt numbers", n == sum(len(v) + 1 for k, v in J("config/exercises.json").items() if k[0] != "_") and any(a["attempt_number"] == 2 for a in st()["attempts"]))
    # --- 5. lesson decoder → builder
    go("article-agriculture"); pg.click(".article li:nth-child(13) button"); t = pg.inner_text("#dec"); check("sentence 13 shows pattern, relations and phrases", all(x in t for x in ("Problem–Cause–Solution", "Cause", "Solve", "robust economic policies")))
    pg.fill("#at", "Better roads improve trade."); pg.click("[data-do=saveApp]"); check("own sentence is checked and saved", len(st()["applications"]) == 1)
    pg.click("[data-do=build]"); pg.wait_for_selector("#cv .node"); check("sentence opens as a map", pg.locator("#cv .node").count() == 3 and pg.locator("#cv .edge").count() == 2)
    # --- 6. Relation Builder
    pg.select_option("#start", "blank"); check("empty map", pg.locator("#cv .node").count() == 0)
    for name, sym in (("Cheap transport", "S16"), ("City growth", "S18")):
        pg.click("[data-do=add]"); pg.wait_for_timeout(60); pg.fill("#nl", name); pg.select_option("#ns", sym)
    pg.click("#rels [data-arg=R02]"); pg.click("[data-do=link]"); pg.locator("#cv .node").nth(0).click(); pg.locator("#cv .node").nth(1).click()
    check("two ideas connected", pg.locator("#cv .edge").count() == 1); check("template sentence", "Cheap transport leads to City growth." in pg.inner_text("#read")); check("matches Cause–Effect", "Cause–Effect" in pg.inner_text("#chk"))
    pg.click("#rels [data-arg=R08]"); check("changing the relation updates the drawing", "Achieve" in pg.locator("#cv .pill").text_content()); pg.select_option("#ev", "enables"); check("relation word updates the sentence", "Cheap transport enables City growth." in pg.inner_text("#read"))
    a = pg.locator("#cv .edge title").text_content(); pg.click("[data-do=swap]"); check("direction reverses", a != pg.locator("#cv .edge title").text_content())
    pg.evaluate("document.querySelector('#cv').scrollIntoView({block:'center'})")
    box = pg.locator("#cv .node").nth(0).locator(".hit").bounding_box(); x, y = box["x"] + box["width"] / 2, box["y"] + 20; before = pg.locator("#cv .node").nth(0).get_attribute("transform")
    pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + 60, y + 90, steps=5); pg.mouse.up(); check("dragging moves an idea", before != pg.locator("#cv .node").nth(0).get_attribute("transform"))
    h = pg.locator("#cv .handle circle").nth(1).bounding_box(); pg.mouse.move(h["x"] + 8, h["y"] + 8); pg.mouse.down(); s = pg.locator("#cv").bounding_box(); pg.mouse.move(s["x"] + s["width"] / 2, s["y"] + s["height"] - 60, steps=6); pg.mouse.up(); pg.wait_for_timeout(60)
    check("dragging the dot creates a connected idea", pg.locator("#cv .node").count() == 3 and pg.locator("#cv .edge").count() == 2)
    pg.click("[data-do=undo]"); check("undo", pg.locator("#cv .node").count() == 2); pg.click("[data-do=redo]"); check("redo", pg.locator("#cv .node").count() == 3)
    pg.locator("#cv .node").nth(2).focus(); pg.keyboard.press("Enter"); t0 = pg.locator("#cv .node").nth(2).get_attribute("transform"); pg.keyboard.press("ArrowUp"); moved = t0 != pg.locator("#cv .node").nth(2).get_attribute("transform"); pg.keyboard.press("Delete"); check("keyboard moves and deletes", moved and pg.locator("#cv .node").count() == 2)
    pg.click("[data-do=tidy]"); pg.fill("#mt", "Test map"); pg.click("[data-do=save]"); pg.reload(); pg.wait_for_selector("#cv .node"); check("map survives reload", "Test map" in pg.inner_text("#saved") and pg.locator("#cv .node").count() == 2)
    bad = []
    for q in J("datasets/logic/patterns.json"):
        if q.get("_hidden"): continue
        pg.select_option("#start", q["id_pattern"])
        got = pg.locator("#chk a").evaluate_all("e=>e.map(x=>x.hash.slice(9))")
        same = [x["id_pattern"] for x in J("datasets/logic/patterns.json") if x["icon_pattern"].replace(" ", "") == q["icon_pattern"].replace(" ", "")]
        if sorted(got) != sorted(same): bad.append((q["id_pattern"], got))
    check("every pattern loads and is recognised as itself only", not bad, bad)
    # --- 7. Writing Studio
    go("writing"); pg.fill("#prompt", "My prompt"); pg.fill("#claim", "Education builds useful knowledge"); pg.fill("[data-r='0'][data-k=text]", "Students practise explaining"); pg.fill("[data-r='0'][data-k=evidence]", "Weekly class discussion")
    check("outline follows the plan", pg.locator("#outline .node").count() == 3); pg.fill("#draft", "Education builds useful knowledge because students practise explaining their ideas."); pg.click("[data-do=check]"); t = pg.inner_text("#fb"); check("checks find what is missing", "Evidence for reason 1 is planned but hard to find" in t and "because" in t)
    pg.click("[data-do=version]"); pg.fill("#draft", "Education builds useful knowledge because students practise explaining their ideas. A weekly class discussion supports this."); pg.click("[data-do=version]"); pg.click("[data-do=cmp]"); check("versions compare", pg.locator("#vers ins").count() > 0)
    pg.reload(); pg.wait_for_selector("#draft"); check("draft survives reload", "weekly class" in pg.input_value("#draft"))
    pg.click("[data-do=toBuilder]"); pg.wait_for_selector("#cv .node"); check("plan opens as a map", pg.locator("#cv .node").count() == 3)
    # --- 8. dashboards
    pg.click("[data-mode=teacher]"); pg.wait_for_selector("#ft"); check("sample learner is labelled illustrative", "Illustrative data" in pg.inner_text("#body")); pg.click("[data-do=pick][data-arg=me]"); check("teacher sees this browser's writing", "version 2" in pg.inner_text("#body"))
    pg.fill("#ft", "Add a second reason."); pg.click("[data-do=send]"); pg.click("[data-mode=student]"); pg.wait_for_selector(".skills"); check("feedback reaches the student", "Add a second reason." in pg.inner_text("#body"))
    pg.click("#zh"); check("Chinese labels can be hidden", pg.locator("#nav .zh").first.is_hidden()); pg.click("#zh")
    pg.click("#resetBtn"); pg.click("dialog [value=yes]"); pg.wait_for_timeout(100); check("reset clears demo data", not st().get("attempts"))
    # --- 9. touch, single-file build
    c = b.new_context(viewport={"width": 390, "height": 800}, has_touch=True, is_mobile=True).new_page(); c.goto(URL + "#lab-builder"); c.wait_for_selector("#cv .node"); c.tap("[data-do=link]"); c.locator("#cv .node").nth(1).tap(); c.locator("#cv .node").nth(0).tap(); check("connect works by touch", c.locator("#cv .edge").count() == 2)
    one = ROOT / "dist/logic-writing-studio.html"
    if one.exists(): c.goto(one.as_uri()); c.wait_for_selector(".hero"); c.goto(one.as_uri() + "#lab-patterns"); c.wait_for_selector("#out li"); check("single-file version opens without a server", c.locator("#out li").count() == 30)
    check("no script errors", not errs, errs[:3]); b.close()
finally: srv.terminate()
print("\nAll checks passed." if not fails else f"\n{fails} check(s) failed."); sys.exit(bool(fails))
