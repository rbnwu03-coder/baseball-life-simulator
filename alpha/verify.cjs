'use strict';
const fs = require('node:fs'), path = require('node:path'), { sha } = require('./session.cjs');
function verify() {
  const root = path.resolve(__dirname, '..');
  const manifest = require('../docs/game-design/behind-home-plate/integrated-match-alpha-v0-1/evidence/baseline.json');
  for (const row of manifest.files) {
    const f = path.resolve(root, row.file);
    if (!f.startsWith(root + path.sep) || sha(fs.readFileSync(f)) !== row.sha256) throw Error('IMPORTED_BASELINE_DRIFT:' + row.file);
  }
  const integrity = require('../integration/catcher-fast-match-v0-5a-2026-12-04/candidate/bip-runtime/integrity.cjs');
  integrity.verify();
  return { verifiedImportedFiles: manifest.files.length, runtimeDigest: integrity.digest() };
}
module.exports = { verify };
if (require.main === module) console.log(JSON.stringify(verify()));
