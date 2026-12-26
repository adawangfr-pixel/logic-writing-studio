#!/usr/bin/env python3
"""Rebuilds CONTENT_REVIEW.md from review/author-review.json and datasets/_meta/gaps.json."""
import json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
J = lambda p: json.loads((R / p).read_text(encoding="utf-8"))
o = ["# Content review", "", "Nothing below has been corrected or filled in. The same list is in the app under **Content status**.", "", "## Decisions for the author", ""]
for r in J("review/author-review.json"):
    o += [f"### {r['id']}. {r['title']}", "", r["finding"], "", f"- Where: {r['where']}", f"- In the app: {r['app']}", f"- Decision: {r['question']}", ""]
o += ["## Blank and placeholder fields", "", "| Sheet | Field | State |", "| --- | --- | --- |"]
for g in J("datasets/_meta/gaps.json"):
    o.append(f"| {g['sheet']} | {g['field']} | " + (f"placeholder: {g['placeholder']}" if "placeholder" in g else f"phrase not found in the sentence: {g['phrase_not_in_sentence']}" if "phrase_not_in_sentence" in g else f"{g['blank']} of {g['of']} blank") + " |")
o += ["", "The sheets `1_index`, `2_3_article`, `4_flashcard`, `5_logic` and `6_corpus` in demo1.xlsx are empty.", ""]
(R / "CONTENT_REVIEW.md").write_text("\n".join(o), encoding="utf-8")
