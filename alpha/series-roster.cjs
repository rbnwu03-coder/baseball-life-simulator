'use strict';

const path = require('node:path');
const candidate = path.join(__dirname, '../integration/catcher-fast-match-v0-5a-2026-12-04/candidate');
const baseline = path.join(candidate, 'runtime/baseline/baseline/upstream/baseline');
const fixture = require(path.join(baseline, 'test-support/capabilities.json'));
const {PITCHERS, CATCHERS, TEAMS} = require('./team-fixture.cjs');
const positions = ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'];

const opponentNames = ['何岳','林兆安','白恆','莊青','蘇昱','羅志平','蔡禹','許元','陳季','劉凱',
  '石川','程宇','王海文','沈方','高柏','葉朔','江子宏','秦逸','紀明','洪瑞'];
const stormNames = ['雷嶋 極','雲間 迅','港崎 悠','潮崎 蓮','霧野 昴','嵐田 修','白波 介','港原 篤','雲崎 朔'];
const crowsNames = ['烏森 響','夜羽 巡','梟谷 朔','墨田 直','黑川 樹','森澤 駿','城島 凜','電光 界','燈野 透'];
const awayProfiles = fixture.entries.filter(row => row.fixturePersonRef.startsWith('away-'));

function athlete(id, name, teamId, row, position) {
  const groups = Object.fromEntries(Object.entries(fixture.fields).map(([group, fields]) =>
    [group, Object.fromEntries(fields.map((field, i) => [field, row[group][i]]))]));
  return {id, name, teamId, position, profile:row.sourceEntryId, handedness:{bats:'R',throws:'R'}, ...groups};
}

function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let n = Math.imul(state ^ state >>> 15, state | 1);
    n ^= n + Math.imul(n ^ n >>> 7, n | 61);
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}

// Stable fixture identities: one playerId belongs to exactly one team.
const tidesTemplate = fixture.entries.filter(row => ['pitcher','catcher','home-1B','home-2B','home-3B','home-SS','home-LF','home-CF','home-RF'].includes(row.fixturePersonRef));
const tideNames = ['江越','林衡','邱立','周遠','曹淳','陸彥','謝恩','馮洋','梁旭'];
const tides = tideNames.map((name, i) => {
  const ref = i === 0 ? 'pitcher' : i === 1 ? 'catcher' : 'home-' + positions[i];
  const row = fixture.entries.find(v => v.fixturePersonRef === ref) || fixture.entries[i];
  const id = i === 0 ? 'pitcher' : i === 1 ? 'catcher' : 'tides-' + positions[i];
  const player = athlete(id, name, 'tides', row, positions[i]);
  if (i === 0) Object.assign(player, {handedness:{bats:'R',throws:'R'}, repertoire:['fastball','slider'], role:'starter', profile:PITCHERS.pitcher.profile});
  if (i === 1) Object.assign(player, {handedness:{bats:'R',throws:'R'}, role:'catcher', profile:'candidate-catcher'});
  return player;
});

const hawks = opponentNames.map((name, i) => athlete('hawk-' + (i + 1), name, 'hawks',
  awayProfiles[i] || fixture.entries[i % fixture.entries.length], i === 0 ? 'P' : i === 1 ? 'C' : positions[i]));

const storm = stormNames.map((name, i) => athlete('storm-' + (i + 1), name, 'storm',
  awayProfiles[i % awayProfiles.length] || fixture.entries[i], i === 0 ? 'P' : i === 1 ? 'C' : positions[i]));

const crows = crowsNames.map((name, i) => athlete('crow-' + (i + 1), name, 'crows',
  awayProfiles[(i + 3) % awayProfiles.length] || fixture.entries[i], i === 0 ? 'P' : i === 1 ? 'C' : positions[i]));

function withPitcher(lineup, teamId, pitcherId) {
  const spec = Object.values(PITCHERS).find(p => p.id === pitcherId);
  if (!spec) throw Error('SERIES_UNKNOWN_STARTING_PITCHER');
  const oldPitcher = lineup.find(p => p.position === 'P');
  if (!oldPitcher) throw Error('SERIES_PITCHER_SLOT_MISSING');
  const replacement = {...oldPitcher,
    id:spec.id, name:spec.name, teamId, position:'P', role:spec.role,
    handedness:{bats:oldPitcher.handedness?.bats || 'R', throws:spec.throws},
    throws:spec.throws, repertoire:[...spec.types], profile:spec.profile,
    skills:{...oldPitcher.skills, control:spec.id==='tides_young'?10:(spec.id==='tides_reliever'?14:12), baseballIQ:spec.id==='tides_reliever'?15:13},
    pitchingProfile:{...oldPitcher.pitchingProfile,
      control:spec.id==='tides_young'?10:(spec.id==='tides_reliever'?14:12),
      stuff:spec.id==='tides_reliever'?16:(spec.id==='tides_young'?14:12)}};
  return lineup.map(p => p.position === 'P' ? replacement : {...p, teamId});
}

function stableTeamLineup(teamId, seed) {
  if (teamId === 'tides') return tides.map(p => ({...p, skills:{...p.skills}, traits:{...p.traits},
    pitchingProfile:{...p.pitchingProfile}, roster:{...p.roster}}));
  const pool = teamId === 'hawks' ? [...hawks] : teamId === 'storm' ? [...storm] : [...crows];
  const draw = random(seed);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(draw() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const nine = pool.slice(0, 9).map(p => ({...p, skills:{...p.skills}, traits:{...p.traits},
    pitchingProfile:{...p.pitchingProfile}, roster:{...p.roster}}));
  nine.forEach((p,i)=>{p.position=positions[i];});
  const starterId = teamId === 'hawks' ? 'hawks-pitcher' : teamId === 'storm' ? 'storm-pitcher' : 'crows-pitcher';
  return withPitcher(nine, teamId, starterId);
}

function lineups(seed) {
  // Historical exhibition fixture. It remains independent and may keep its old behavior.
  const pool = hawks.slice(), draw = random(seed);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(draw() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const nine = pool.slice(0,9);
  const ranked = [...nine].sort((a,b) => b.pitchingProfile.effectiveness-a.pitchingProfile.effectiveness);
  const away = nine.map(p => {
    const position=positions[ranked.indexOf(p)];
    return {...p, position, teamId:'hawks',
      ...(position==='P'?{repertoire:['fastball','slider'],handedness:{bats:p.handedness?.bats||'R',throws:'R'}}:{})};
  });
  return {home:{lineup:tides.map(p => ({...p,position:p.position}))}, away:{lineup:away}};
}

function fixtureLineups(seed, scheduleGame) {
  if (!scheduleGame) return lineups(seed);
  const home = stableTeamLineup(scheduleGame.homeTeamId, seed);
  const away = stableTeamLineup(scheduleGame.awayTeamId, seed);
  const homeWithPitcher = withPitcher(home, scheduleGame.homeTeamId,
    scheduleGame.homeTeamId === 'tides' ? scheduleGame.startingPitcherId :
    scheduleGame.homeTeamId === 'hawks' ? 'hawks-pitcher' :
    scheduleGame.homeTeamId === 'storm' ? 'storm-pitcher' : 'crows-pitcher');
  const awayWithPitcher = withPitcher(away, scheduleGame.awayTeamId,
    scheduleGame.awayTeamId === 'tides' ? scheduleGame.startingPitcherId :
    scheduleGame.awayTeamId === 'hawks' ? 'hawks-pitcher' :
    scheduleGame.awayTeamId === 'storm' ? 'storm-pitcher' : 'crows-pitcher');
  return {home:{lineup:homeWithPitcher},away:{lineup:awayWithPitcher}};
}

module.exports = {candidate, baseline, opponents:hawks, lineups, fixtureLineups, random, tides, hawks, storm, crows};
