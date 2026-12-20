'use strict';
const fs = require('node:fs'), path = require('node:path'), { sha } = require('./session.cjs');
function verify() {
  const root = path.resolve(__dirname, '..');
  const manifest = require('../docs/game-design/behind-home-plate/integrated-match-alpha-v0-1/evidence/baseline.json');
  for (const row of manifest.files) {
    const f = path.resolve(root, row.file);
    if (!f.startsWith(root + path.sep)) throw Error('IMPORTED_BASELINE_PATH');
    let bytes = fs.readFileSync(f);
    if (['docs/game-design/behind-home-plate/README.md','docs/game-design/behind-home-plate/SYSTEM-DEPENDENCIES.md'].includes(row.file)) {
      const appendix='\n2026-12-20　[第二階段試玩與集中驗收](match-career-expansion-v1-0/README.md)\n';
      const current=bytes.toString('utf8');
      if(current.endsWith(appendix))bytes=current.slice(0,-appendix.length);
    }
    if (row.file === 'docs/game-design/behind-home-plate/IMPLEMENTATION-STATUS.md') {
      bytes = bytes.toString('utf8').replace(/^## 2026-12-19 後三局與跨場職涯[\s\S]*?(?=^> \*\*資料性質)/m,'');
    }
    if (row.file === 'docs/game-design/behind-home-plate/GAME-DESIGN-MASTER.md') {
      // Verify the historical design text independently of the living status section.
      bytes = bytes.toString('utf8').replace(/^## 2026-12-19 現行交付與系統關係[\s\S]*?(?=^> 狀態)/m,'');
      if (sha(bytes) !== 'cceef6611a8ec2b9fd1b49cfea3451f55861e2c5b5a9257d6415b74e80e1f27d') throw Error('DESIGN_REVISION_DRIFT');
      bytes = bytes.toString('utf8').replace(/\*\*配球核心循環[\s\S]*?兩段限制。\r?\n\r?\n/,'');
    }
    if (sha(bytes) !== row.sha256) throw Error('IMPORTED_BASELINE_DRIFT:' + row.file);
  }
  const integrity = require('../integration/catcher-fast-match-v0-5a-2026-12-04/candidate/bip-runtime/integrity.cjs');
  integrity.verify();
  return { verifiedImportedFiles: manifest.files.length, baselineDigest: integrity.digest(), runtimeDigest: require(require('./candidate.cjs')+'/bip-runtime/integrity.cjs').digest() };
}
module.exports = { verify };
if (require.main === module) console.log(JSON.stringify(verify()));
