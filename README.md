# Logic & Writing Studio

A working demo of a logic-based academic writing platform for Chinese TOEFL candidates. It runs in the browser, needs no account, and keeps a visitor's work on their own device.

## Launch

**Quickest:** double-click `dist/logic-writing-studio.html`. It is the whole app in one file.

**From the source code** (use this when you edit anything):

1. Install [Node.js](https://nodejs.org) 18 or later.
2. Open a terminal in this folder and run `node tools/serve.mjs`.
3. Go to <http://localhost:5173>. Stop the server with Ctrl+C.

There is nothing to install or build. Opening the source `index.html` by double-click does not work, because browsers block pages from reading data files that way.

## Try it in five minutes

1. **Home**: point at a symbol in the diagram to see what it connects to.
2. **Start the sample lesson**: choose sentences, filter by pattern, then answer a practice question wrongly and read the feedback.
3. **Map this sentence**: opens the sentence in the Relation Builder. Drag ideas, drag from the blue dot to connect, change the relation, then undo.
4. **Writing Studio**: type a claim and a reason and watch the outline appear. Write a draft, check it, save two versions and compare them.
5. **Teacher demo** (top right): open "You (this browser)", leave feedback, and return to **Student demo** to see it.
6. **Reset demo data** (bottom of every page) clears everything you did.

## Pages

| Area | What works |
| --- | --- |
| Home | Teaching approach, interactive symbol diagram, thinking questions, five-layer model, one decoded sentence |
| Learning Studio | Four concept layers and three article lessons. Each has concept, visual, examples or decoding, practice and application |
| Logic Lab | Relation Builder; searchable symbols, relations, patterns, topics and vocabulary; a page for every symbol, relation and pattern |
| Writing Studio | Editable prompt, plan, automatic logic outline, draft, rule-based checks, versions with comparison and restore |
| Progress | Your own activity, or a labelled sample learner |
| Teacher demo | Three labelled sample learners plus this browser's own work, with feedback that reaches the student side |
| Content status | Blank fields and decisions for the author |

## How it is built

Plain HTML, CSS and JavaScript modules, with no framework and no runtime dependencies. Each page is one file that returns HTML and handles its own clicks, so it can be read from top to bottom. The `recap` sheet mentions React and Next.js. That is a reasonable later step, and the data files would carry over unchanged.

```
source/       the two workbooks, exact copies, never written to
datasets/     teaching content as JSON, generated from source/
  logic/  sentence/  reading/  writing/  expression/    folder plan from the recap sheet
  _meta/      where each file came from, and what is blank
config/       which rows are used for practice; writing prompts
demo-data/    invented sample learners, kept apart from teaching content
review/       observations that need the author's decision
app/          the application code
  main.js     start-up and page addresses      data.js      loads the JSON
  notation.js reads "○ ▶ ◎ + ◎"                glyph.js     draws the symbols
  graph.js    draws logic diagrams             exercises.js questions and feedback
  store.js    saved work (localStorage)        views/       one file per area
tools/        importer, server, single-file build
tests/        automatic checks
dist/         single-file version
```

## Changing the content

**Teaching content.** Edit the workbook, replace the copy in `source/`, then run:

```
pip install openpyxl
python3 tools/import_xlsx.py
python3 tools/write_review.py
```

The importer reads by sheet name and header row, so keep those. The five sheets laid out as tables can grow freely. The example sheets (field | example) hold one record each; more records need a table layout and a small importer change.

**Writing prompts.** Fill in `prompt` in `config/writing-tasks.json`. The `word_target` and `time_minutes` fields are reserved and not shown yet.

**Practice.** `config/exercises.json` lists the rows used. Answers are read from the workbook data and are never typed there.

**Single-file version.** After any change: `npm install --no-save esbuild`, then `node tools/build_standalone.mjs`.

## Source mapping

| Sheet | Used for |
| --- | --- |
| symbols, relations, patterns | Libraries, Home diagram, layers 1–3, Relation Builder, practice |
| topics, vocabulary | Libraries; vocabulary also supplies relation words and draft checks |
| connectors, templates | Layer 4; the Cause template writes the Relation Builder sentence |
| sentences, graphs_S | Layer 1 visual, a layer 2 question, the starting map |
| graphs_W | Writing task W001 |
| graphs_R, questions | One question, labelled as a draft |
| passages, outlines, essays | Imported but not shown as lessons, because they hold placeholders |
| recap | Folder layout only |
| demo1 whole_page | The three article lessons |
| demo1, other five sheets | Empty |

**Worked out by the app rather than stated in a sheet:** which relation a pattern uses (from its icons), phrase roles in the music article (from text colours), symbol colours (from the wide video), relation colours (from the cell shading), and the five-layer path (from the brief). Interface text, including the short Chinese labels, was written for this demo and should be reviewed.

**Videos.** Both were used as visual references only: construction circles and coloured links from the square one, thinking questions and symbol colours from the wide one. Neither is embedded.

## Testing

```
pip install playwright openpyxl
playwright install chromium
python3 tests/test_app.py
```

This compares the JSON with the workbooks, opens every page at desktop and phone width, answers every practice question, and walks through the builder, writing, teacher and reset journeys.

## Known limits

- Work is saved in one browser. There are no accounts and no server.
- Writing checks compare words in the plan and draft and look for the workbook's relation words. They do not judge grammar or quality, and they are not a score.
- Practice follows the workbook's labels. Some sentences could reasonably fit another pattern.
- Tested in Chromium only. Safari and Firefox still need a check.

## Next steps

1. Settle the items in `CONTENT_REVIEW.md`, starting with D1 to D4.
2. Add symbol definitions, writing prompts and the other nine connector sets.
3. Try the sample lesson with a few learners before adding features.
4. Add accounts and a database only when real students need them.

The Host Grotesk typeface is included under the SIL Open Font License (`app/fonts`).
