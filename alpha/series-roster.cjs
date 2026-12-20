'use strict';

const path = require('node:path');
const candidate = path.join(__dirname, '../integration/catcher-fast-match-v0-5a-2026-12-04/candidate');
const baseline = path.join(candidate, 'runtime/baseline/baseline/upstream/baseline');
const fixture = require(path.join(baseline, 'test-support/capabilities.json'));
const positions = ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'];
const opponentNames = ['何岳','林兆安','白恆','莊青','蘇昱','羅志平','蔡禹','許元','陳季','劉凱',
  '石川','程宇','王海文','沈方','高柏','葉朔','江子宏','秦逸','紀明','洪瑞'];
const homeNames = ['江越','林衡','邱立','周遠','曹淳','陸彥','謝恩','馮洋','梁旭'];
const homeRefs = ['pitcher','catcher', ...positions.slice(2).map(p => 'home-' + p)];
const awayProfiles = fixture.entries.filter(row => row.fixturePersonRef.startsWith('away-'));
function athlete(id, name, row) {
  const groups = Object.fromEntries(Object.entries(fixture.fields).map(([group, fields]) =>
    [group, Object.fromEntries(fields.map((field, i) => [field, row[group][i]]))]));
  return { id, name, profile:row.sourceEntryId, ...groups };
}
const opponents = opponentNames.map((name, i) => athlete('hawk-' + (i+1), name,
  awayProfiles[i] || fixture.entries[i-awayProfiles.length]));
const home = homeRefs.map((ref, i) => athlete(ref, homeNames[i], fixture.entries.find(row => row.fixturePersonRef === ref)));
function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let n = Math.imul(state ^ state >>> 15, state | 1);
    n ^= n + Math.imul(n ^ n >>> 7, n | 61);
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}
function lineups(seed) {
  const pool = opponents.slice(), draw = random(seed);
  for (let i = pool.length-1; i > 0; i--) {
    const j = Math.floor(draw() * (i+1));
    [pool[i],pool[j]] = [pool[j],pool[i]];
  }
  // Assign the nine exhibition positions once. The best pitcher of the draw starts.
  const nine = pool.slice(0,9);
  const ranked = [...nine].sort((a,b) => b.pitchingProfile.effectiveness-a.pitchingProfile.effectiveness);
  const away = nine.map(p => ({...p, position:positions[ranked.indexOf(p)]}));
  return {home:{lineup:home.map((p,i) => ({...p,position:positions[i]}))}, away:{lineup:away}};
}
module.exports = {candidate, baseline, opponents, lineups, random};
