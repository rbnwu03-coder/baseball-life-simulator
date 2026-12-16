'use strict';
// One-time, additive import. Never edits the source workspace or overwrites a file.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const target = path.resolve(__dirname, '../..');
const source = path.resolve(process.argv[2] || path.join(target, '../..'));
const docs = path.join(target, 'docs/game-design/behind-home-plate/integrated-match-alpha-v0-1');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const rows = [];
function copy(file) {
  const from = path.join(source, file), to = path.join(target, file);
  const bytes = fs.readFileSync(from);
  if (fs.existsSync(to) && sha(fs.readFileSync(to)) !== sha(bytes)) throw Error('IMPORT_TARGET_EXISTS_WITH_DIFFERENT_BYTES:' + file);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  if (!fs.existsSync(to)) fs.writeFileSync(to, bytes, { flag: 'wx' });
  rows.push({ file: file.replaceAll('\\', '/'), bytes: bytes.length, sha256: sha(bytes) });
}
function tree(rel) {
  for (const entry of fs.readdirSync(path.join(source, rel), { withFileTypes: true })) {
    const file = path.join(rel, entry.name);
    if (entry.isDirectory()) tree(file); else if (entry.isFile()) copy(file);
  }
}
const candidates = new Set();
function candidate(name) {
  if (candidates.has(name)) return;
  candidates.add(name);
  const dir = path.join('integration', name, 'candidate');
  for (const entry of fs.readdirSync(path.join(source, dir), { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.cjs')) continue;
    const text = fs.readFileSync(path.join(source, dir, entry.name), 'utf8');
    for (const m of text.matchAll(/\.\.\/\.\.\/([a-z0-9-]+)\/candidate/g)) candidate(m[1]);
  }
  tree(dir);
}
candidate('catcher-fast-match-v0-5a-2026-12-04');
const design = 'docs/game-design/behind-home-plate';
for (const name of ['README.md','GAME-DESIGN-MASTER.md','DESIGN-DECISIONS.md','SYSTEM-DEPENDENCIES.md','IMPLEMENTATION-STATUS.md','DESIGN-DOCS-REVIEW.md']) copy(design + '/' + name);
for (const dir of candidates) copy('integration/' + dir + '/README.md');
for (const dir of ['professional-integration-s4-7-consolidation-2026-11-24','professional-terminal-pa-s5-0a-3-2026-11-26','pc-catcher-review-s5-0b-1-2026-11-26','pc-catcher-perspective-grid-2026-11-27','professional-batter-read-s5-0c-r-2026-11-27','professional-catcher-observation-s5-0c-o-2026-11-27','professional-pitch-calling-s5-0c-pt-2026-11-28','professional-target-zone-s5-0c-z-2026-11-28','catcher-save-restore-v0-5d-2026-12-06','catcher-matchup-context-iteration01-2026-12-11']) copy('integration/' + dir + '/README.md');
for (const file of ['integration/catcher-matchup-context-iteration01-2026-12-11/candidate/matchup.cjs','integration/catcher-commentary-v0-5b-2026-12-05/candidate/commentary.cjs','integration/catcher-groundout-ready-v0-5a1-2026-12-05/candidate/public/director.mjs']) copy(file);
fs.mkdirSync(path.join(docs, 'evidence/reference'), { recursive: true });
const ref = 'integration/pc-catcher-four-screen-ui-s5-0c-ui1-2026-11-28/evidence/reference';
const metadata = JSON.parse(fs.readFileSync(path.join(source, ref, 'source.json')));
if (sha(fs.readFileSync(metadata.file)) !== metadata.sha256) throw Error('PDF_SOURCE_DRIFT');
const extraction = JSON.parse(fs.readFileSync(path.join(source, ref, 'extraction.json')));
for (const page of extraction.pages) {
  const bytes = fs.readFileSync(path.join(source, ref, page.filename));
  if (sha(bytes) !== page.sha256) throw Error('PDF_EXTRACT_DRIFT');
  const out = path.join(docs, 'evidence/reference', page.filename);
  if (fs.existsSync(out) && sha(fs.readFileSync(out)) !== sha(bytes)) throw Error('EXISTING_REFERENCE_DRIFT');
  if (!fs.existsSync(out)) fs.writeFileSync(out, bytes, { flag: 'wx' });
}
const git = args => cp.execFileSync('git', ['-c', 'safe.directory=' + source.replaceAll('\\','/'), ...args], { cwd: source, encoding: 'utf8', windowsHide: true });
const report = { at: '2026-12-16 Asia/Taipei', source, target, sourceBranch: git(['branch','--show-current']).trim(), baselineSHA: git(['rev-parse','HEAD']).trim(), originalStatus: git(['status','--short']), originalDiffSha: sha(git(['diff','--binary'])), originalStagedSha: sha(git(['diff','--cached','--binary'])), candidates: [...candidates], graph: 'Skill read; graph tools unavailable; bounded source fallback used. No exhaustive graph claims.', missingHistoricalLabel: 'No Stage 1.1 LIVE delivery found in the current integration inventory; actual 0.5-A Runtime and Iteration 01 manifests used.', pdf: { ...metadata, extraction, visuallyReadPages: [1,2,3,4] }, files: rows };
fs.writeFileSync(path.join(docs, 'evidence/baseline.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ importedFiles: rows.length, candidates: [...candidates], baseline: report.baselineSHA }));
