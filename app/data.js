// Loads the content files. The app never contains teaching content itself.
const FILES = {
  symbols:'datasets/logic/symbols.json', relations:'datasets/logic/relations.json', patterns:'datasets/logic/patterns.json',
  topics:'datasets/writing/topics.json', vocabulary:'datasets/expression/vocabulary.json',
  connectors:'datasets/expression/connectors.json', templates:'datasets/expression/templates.json', essays:'datasets/expression/essays.json',
  sentences:'datasets/sentence/sentences.json', graphsS:'datasets/sentence/graphs.json',
  passages:'datasets/reading/passages.json', graphsR:'datasets/reading/graphs.json', questions:'datasets/reading/questions.json',
  articles:'datasets/reading/articles.json', outlines:'datasets/writing/outlines.json', graphsW:'datasets/writing/graphs.json',
  sources:'datasets/_meta/sources.json', gaps:'datasets/_meta/gaps.json',
  review:'review/author-review.json',            // observations that need the author's decision
  tasks:'config/writing-tasks.json',             // editable writing prompts
  exercises:'config/exercises.json',             // which source rows are used for practice
  samples:'demo-data/sample-students.json',      // ILLUSTRATIVE students, not real people
};
export const D = {};
export async function loadData() {
  await Promise.all(Object.entries(FILES).map(async ([k, path]) => {
    // The single-file build (dist/) embeds the same JSON files instead of fetching them.
    if (globalThis.__STUDIO_FILES__) { D[k] = globalThis.__STUDIO_FILES__[path]; return; }
    const r = await fetch(path);
    if (!r.ok) throw new Error(`Could not load ${path} (${r.status})`);
    D[k] = await r.json();
  }));
  D.symbol = Object.fromEntries(D.symbols.map(s => [s.id_symbol, s]));
  D.relation = Object.fromEntries(D.relations.map(r => [r.id_relation, r]));
  D.relationByName = Object.fromEntries(D.relations.map(r => [r.name_relation, r]));
  D.pattern = Object.fromEntries(D.patterns.map(p => [p.id_pattern, p]));
  // Article rows name patterns by their Chinese label; every label matches CN_pattern exactly.
  D.patternByCN = Object.fromEntries(D.patterns.map(p => [p.CN_pattern, p]));
}
export const vocabFor = relName => D.vocabulary.filter(v => v.name_relation === relName);
export const verb = v => v.voc_relation.replace(/_/g, ' ');

/* Colour groups for symbols follow the teaching video, where each thinking question has its own
   colour: black, yellow, red, blue, green. Only presentation; the workbook has no colour field. */
export const tone = s => s.thinking_process === 'Understanding' ? 'amber' : s.thinking_process === 'Reasoning' ? 'red'
  : s.thinking_process === 'Supporting' ? 'blue' : s.thinking_process === 'Interpreting' ? 'green' : 'ink';
/* Relation colours follow the three background fills used in the `relations` sheet. */
export const relTone = r => ['Cause','Solve','Achieve'].includes(r.name_relation) ? 'red'
  : ['Support','Debate'].includes(r.name_relation) ? 'amber' : 'blue';
export const HEX = {ink:'#000000', amber:'#C28A00', red:'#D5141A', blue:'#1438D6', green:'#0A8A35'};
