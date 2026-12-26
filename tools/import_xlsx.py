#!/usr/bin/env python3
"""Import the teaching workbooks into /datasets as JSON.

    pip install openpyxl
    python3 tools/import_xlsx.py

Rules this script follows
  * The workbooks are opened for reading only. Nothing is ever written to /source.
  * Values are copied exactly as typed. Blank cells become null; nothing is filled in.
  * Every record keeps its Excel row number in `_row`.
  * Crossed-out rows get `_struck`, hidden rows get `_hidden`. They are kept, not dropped.
  * Anything worked out from formatting rather than typed in a cell is stored under a
    key starting with `_inferred`.
"""
import hashlib, json, pathlib
import openpyxl

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / "source", ROOT / "datasets"

# sheet -> output file. Folder layout follows the plan in the workbook's `recap` sheet.
TABLES = {"symbols": "logic/symbols", "relations": "logic/relations", "patterns": "logic/patterns",
          "topics": "writing/topics", "vocabulary": "expression/vocabulary"}
FIELD_SHEETS = {"sentences": "sentence/sentences", "graphs_S": "sentence/graphs",
                "passages": "reading/passages", "graphs_R": "reading/graphs", "questions": "reading/questions",
                "outlines": "writing/outlines", "graphs_W": "writing/graphs",
                "connectors": "expression/connectors", "templates": "expression/templates",
                "essays": "expression/essays"}
PLACEHOLDERS = {"......", "原文", "完整范文", "Why...?"}   # typed in the workbook as stand-ins
ARTICLE_IDS = {"Agricultural economics": "agriculture", "The Power of Music": "music",
               "Urbanization in the Nineteenth Century": "urbanization"}


def text(v):
    """Cell value as typed, or None when blank / whitespace only."""
    if v is None or str(v).strip() == "":
        return None
    return v if isinstance(v, (int, float)) else str(v)


def save(rel, data):
    p = OUT / f"{rel}.json"
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def read_table(ws):
    """Sheets with a Chinese header in row 1 and field names in row 2."""
    keys, seen = [], {}
    for c in ws[2]:
        k = str(c.value).strip() if c.value else None
        if k:
            seen[k] = seen.get(k, 0) + 1
            if seen[k] > 1:
                k = f"{k}_{seen[k]}"        # the sheets repeat the header `example`
        keys.append(k)
    rows = []
    for r in ws.iter_rows(min_row=3):
        if all(text(c.value) is None for c in r):
            continue
        rec = {k: text(c.value) for k, c in zip(keys, r) if k}
        rec["_row"] = r[0].row
        if any(c.font.strike for c in r if c.value is not None):
            rec["_struck"] = True
        if ws.row_dimensions[r[0].row].hidden:
            rec["_hidden"] = True
        rows.append(rec)
    return rows, [k for k in keys if k]


def read_fields(ws):
    """Sheets laid out as field | example, holding one example record."""
    rec = {}
    for a, b in ws.iter_rows(min_row=2, max_col=2):
        if a.value:
            rec[str(a.value).strip()] = text(b.value)
    ph = [k for k, v in rec.items() if v in PLACEHOLDERS]
    if ph:
        rec["_placeholder_fields"] = ph
    return [rec]


def role_from_colour(font):
    """The article text is colour-coded in three greens. The roles are inferred by matching
    them with the flashcard columns of Agricultural Economics."""
    c = getattr(font, "color", None)
    if c is None or c.type != "theme" or c.theme != 9:
        return None
    return "topic" if c.tint < 0 else "relation" if c.tint < 0.5 else "connector"


def split_lines(v):
    return [s.strip() for s in str(v).split("\n") if s.strip()] if text(v) else []


def read_articles(ws):
    articles = []
    for r in ws.iter_rows(min_row=3, max_col=8):
        a, label, icon, sym, rel, f_topic, f_rel, f_con = (c.value for c in r)
        if text(a) is None:
            continue
        if text(label) is None:             # a row with only column A is an article title
            title = str(a).strip()
            articles.append({"id": ARTICLE_IDS.get(title, f"article-row-{r[0].row}"),
                             "article_title": title, "_row": r[0].row, "sentences": []})
            continue
        s = {"article": str(a), "desc_pattern": str(label), "desc_icon": text(icon),
             "symbol_icon": split_lines(sym), "relation_icon": split_lines(rel),
             "flashcard_topic": split_lines(f_topic), "flashcard_relation": split_lines(f_rel),
             "flashcard_connector": split_lines(f_con), "_row": r[0].row}
        if type(a).__name__ == "CellRichText":
            runs = [{"text": str(b), "role": role_from_colour(getattr(b, "font", None))} for b in a]
            if any(x["role"] for x in runs):
                s["_inferred_highlights"] = runs
        articles[-1]["sentences"].append(s)
    return articles


def main():
    ds = openpyxl.load_workbook(SRC / "datasets.xlsx", read_only=False, rich_text=True)
    d1 = openpyxl.load_workbook(SRC / "demo1.xlsx", read_only=False, rich_text=True)
    gaps, sheets = [], []

    for name, rel in TABLES.items():
        rows, keys = read_table(ds[name])
        save(rel, rows)
        sheets.append({"workbook": "datasets.xlsx", "sheet": name, "file": f"datasets/{rel}.json", "records": len(rows)})
        for k in keys:
            n = sum(r[k] is None for r in rows)
            if n:
                gaps.append({"sheet": name, "field": k, "blank": n, "of": len(rows)})
    for name, rel in FIELD_SHEETS.items():
        rows = read_fields(ds[name])
        save(rel, rows)
        sheets.append({"workbook": "datasets.xlsx", "sheet": name, "file": f"datasets/{rel}.json", "records": len(rows),
                       "note": "one example record"})
        for k in rows[0].get("_placeholder_fields", []):
            gaps.append({"sheet": name, "field": k, "placeholder": rows[0][k], "of": 1})

    articles = read_articles(d1["whole_page"])
    save("reading/articles", articles)
    sheets.append({"workbook": "demo1.xlsx", "sheet": "whole_page", "file": "datasets/reading/articles.json",
                   "records": sum(len(a["sentences"]) for a in articles), "note": "3 articles"})
    for a in articles:
        for k in ("symbol_icon", "relation_icon", "flashcard_topic", "flashcard_relation", "flashcard_connector"):
            n = sum(not s[k] for s in a["sentences"])
            if n:
                gaps.append({"sheet": f"whole_page / {a['article_title']}", "field": k, "blank": n, "of": len(a["sentences"])})
        for s in a["sentences"]:
            for k in ("flashcard_topic", "flashcard_relation", "flashcard_connector"):
                for p in s[k]:
                    if p not in s["article"]:
                        gaps.append({"sheet": f"whole_page row {s['_row']}", "field": k, "phrase_not_in_sentence": p})
    sheets.append({"workbook": "datasets.xlsx", "sheet": "recap", "file": None, "records": 0,
                   "note": "three planning images, no cell data; used for the folder layout"})
    for n in d1.sheetnames[1:]:
        sheets.append({"workbook": "demo1.xlsx", "sheet": n, "file": None, "records": 0, "note": "empty in the workbook"})

    save("_meta/sources", {
        "files": [{"file": f"source/{f}", "sha256": hashlib.sha256((SRC / f).read_bytes()).hexdigest()}
                  for f in ("datasets.xlsx", "demo1.xlsx")], "sheets": sheets})
    save("_meta/gaps", gaps)
    for s in sheets:
        print(f"{s['sheet']:<14}{s['records']:>4}  {s['file'] or s['note']}")
    print(len(gaps), "gaps listed in datasets/_meta/gaps.json")


if __name__ == "__main__":
    main()
