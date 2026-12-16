'use strict';
// Flow orchestration and private annotations only. All baseball commands go to
// the unchanged 0.5-A PC Owner. No outcome, RNG or scoring implementation here.
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { createPCSession } = require('../integration/catcher-fast-match-v0-5a-2026-12-04/candidate/bip-host.cjs');
const matchup = require('../integration/catcher-matchup-context-iteration01-2026-12-11/candidate/matchup.cjs');
const commentary = require('../integration/catcher-commentary-v0-5b-2026-12-05/candidate/commentary.cjs');
const sha = value => crypto.createHash('sha256').update(typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value)).digest('hex');
const clone = value => structuredClone(value);
const check = (condition, code) => { if (!condition) throw Error(code); };
function shape(value, keys) {
  check(value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).sort().join('|') === [...keys].sort().join('|'), 'ALPHA_INVALID_SHAPE');
}
function roster(state) {
  const base = state.detailedMatch.professionalSource.baseSource;
  const people = new Map(state.world.persons.map(p => [p.personId, p.name]));
  return Object.fromEntries(['home', 'away'].map(side => [side, base.teams[side].lineup.map(slot => {
    const binding = base.actorBindings.find(b => b.actorId === slot.actorId);
    const cap = base.actorCapabilities.find(c => c.actorId === binding.actorId && c.personId === binding.personId && c.capabilityRevisionId === binding.capabilityRevisionId);
    return { slot: slot.slot, position: slot.position, personId: binding.personId, name: people.get(binding.personId), bats: cap?.raw?.handedness?.bats || null, throws: cap?.raw?.handedness?.throws || null };
  })]));
}
function importance(view) {
  const f = view.flow, v = view.view;
  const reasons = [];
  if (!f) reasons.push('首次投打對決');
  if ((f?.runners || view.overview.runners).slice(1).some(Boolean)) reasons.push('得點圈有人');
  if ((f?.inning || v.inning) >= 7 && Math.abs(v.scores.home - v.scores.away) <= 2) reasons.push('後段局數比分接近');
  if ((f?.outs ?? v.outs) === 2) reasons.push('兩出局');
  return { classification: 'ALPHA_PRESENTATION_CONFIGURATION', level: reasons.length > 1 ? 3 : reasons.length ? 2 : v.livePA ? 1 : 0, reasons };
}
function validateJournal(j, state, ownerId) {
  shape(j, ['version','ownerId','matchId','notes','links']);
  check(j.version === 'bhp-private-journal/0.1' && j.ownerId === ownerId && j.matchId === state.detailedMatch.id, 'JOURNAL_SESSION_BINDING');
  const persons = new Set(state.detailedMatch.professionalSource.baseSource.actorBindings.map(b => b.personId));
  const m = state.continuedMatch || state.detailedMatch;
  const events = new Map((m.gameRecord.professionalEvents || []).map(e => [e.eventId, e]));
  check(Array.isArray(j.notes) && j.notes.length <= 200 && Array.isArray(j.links) && j.links.length <= 400, 'JOURNAL_LIMIT');
  const ids = new Set();
  for (const n of j.notes) {
    shape(n, ['id','personId','text','acquiredAt','asOfSequence','category','visibility']);
    check(typeof n.id === 'string' && !ids.has(n.id) && persons.has(n.personId) && typeof n.text === 'string' && n.text.length <= 1000 && n.text.trim().length && n.category === 'PLAYER_PRIVATE_HYPOTHESIS' && n.visibility === 'PLAYER_ONLY' && typeof n.acquiredAt === 'string' && Number.isInteger(n.asOfSequence) && n.asOfSequence >= 0 && n.asOfSequence <= Math.max(...events.values().map(e => e.sequence)), 'JOURNAL_NOTE_INVALID');
    ids.add(n.id);
  }
  for (const l of j.links) {
    shape(l, ['noteId','eventId','relation','acquiredAt','visibility']);
    const e = events.get(l.eventId), n = j.notes.find(n => n.id === l.noteId);
    const person = state.detailedMatch.professionalSource.baseSource.actorBindings.find(b => b.actorId === e?.participants?.batter?.actorId)?.personId;
    check(n && e?.type === 'pitchCountResolved' && person === n.personId && ['supports','contradicts','uncertain'].includes(l.relation) && l.visibility === 'PLAYER_ONLY' && typeof l.acquiredAt === 'string', 'JOURNAL_EVIDENCE_REFERENCE_INVALID');
  }
}
async function createExperience({ directory, seed = 2 } = {}) {
  check([2,7].includes(seed), 'ALPHA_SEED_NOT_SUPPORTED');
  const root = path.resolve(directory), saveFile = path.join(root, 'alpha-slot.json');
  let session, ownerId, started = false, sessionSeed = seed, journal, busy = false, generation = 0;
  let ownerDir;
  const receipts = new Map();
  async function fresh(nextSeed) {
    const id = crypto.randomUUID(), dir = path.join(root, 'owners', id);
    const pc = await createPCSession({ dataDir: dir, seed: nextSeed });
    return { id, dir, pc };
  }
  function install(next, nextSeed) {
    session = next.pc; ownerId = next.id; ownerDir = next.dir; sessionSeed = nextSeed; started = false; generation++;
    journal = { version: 'bhp-private-journal/0.1', ownerId, matchId: session.inspectPrivate().detailedMatch.id, notes: [], links: [] };
  }
  install(await fresh(seed), seed);
  async function publicView() {
    const body = await session.invoke('getView', {}), state = session.inspectPrivate();
    const observation = await session.invoke('getObservation', { windowId: body.observationWindow.id });
    const m = state.continuedMatch || state.detailedMatch, record = m.gameRecord;
    const completed = !!m.completed;
    const protagonistId = state.detailedMatch.professionalSource.baseSource.protagonistPersonId;
    const protagonist = state.world.persons.find(p => p.personId === protagonistId);
    let saved = false; try { await fs.access(saveFile); saved = true; } catch {}
    return { ...body, alpha: { version: 'integrated-match-alpha/0.1', sessionId: ownerId, generation, seed: sessionSeed, started, mode: started ? completed ? 'POSTGAME' : 'MATCH' : 'PREGAME', dataClassification: 'FIXTURE', gameplayOwner: 'UNCHANGED_FORMAL_NATIVE_AND_SCORING', supportedDetailedSegments: 2, detailedSegmentsUsed: body.archives.length, manualCost: 'D14_PENDING_NO_FORMAL_COST_DEFINED', saveAvailable: saved }, observation, matchup: matchup.project(state, body), commentary: commentary.project(state), importance: importance(body), pregame: { clubs: body.overview.clubs, catcher: { personId: protagonistId, name: protagonist?.name || null }, lineups: roster(state), source: 'ADMITTED_TEST_ONLY_MATCH_SOURCE' }, journal: clone(journal), report: { completed, scores: clone(m.scores), innings: clone(record.inningLines), totals: clone(record.totals), result: clone(record.result || null), recordDigest: sha(record), players: clone(record.playerLines), source: 'OFFICIAL_GAME_RECORD_READ_ONLY' } };
  }
  async function save() {
    await session.invoke('save', {});
    const slot = await fs.readFile(path.join(ownerDir, 'test-only-slot.json'), 'utf8');
    const body = { version: 'bhp-alpha-session/0.1', runtimeDigest: 'b2bffd98c23f434fce2f329cb06f3986e96e36204dc7346d999b1541216953f2', seed: sessionSeed, ownerId, started, officialSlot: slot, officialSlotSha256: sha(slot), journal: clone(journal), playback: 'PAUSED_ON_RESTORE' };
    const envelope = { ...body, checksum: sha(body) };
    await fs.mkdir(root, { recursive: true });
    const temp = saveFile + '.' + crypto.randomUUID() + '.pending';
    await fs.writeFile(temp, JSON.stringify(envelope), { flag: 'wx' });
    await fs.rename(temp, saveFile);
  }
  async function load() {
    check((await fs.stat(saveFile)).size <= 40 * 1024 * 1024, 'ALPHA_SAVE_TOO_LARGE');
    const envelope = JSON.parse(await fs.readFile(saveFile, 'utf8'));
    shape(envelope, ['version','runtimeDigest','seed','ownerId','started','officialSlot','officialSlotSha256','journal','playback','checksum']);
    const { checksum, ...body } = envelope;
    check(checksum === sha(body) && body.version === 'bhp-alpha-session/0.1' && body.runtimeDigest === 'b2bffd98c23f434fce2f329cb06f3986e96e36204dc7346d999b1541216953f2' && [2,7].includes(body.seed) && typeof body.ownerId === 'string' && typeof body.started === 'boolean' && body.playback === 'PAUSED_ON_RESTORE' && typeof body.officialSlot === 'string' && sha(body.officialSlot) === body.officialSlotSha256, 'ALPHA_SAVE_ENVELOPE_INVALID');
    const staged = await fresh(body.seed);
    await fs.mkdir(staged.dir, { recursive: true });
    await fs.writeFile(path.join(staged.dir, 'test-only-slot.json'), body.officialSlot, { flag: 'wx' });
    await staged.pc.invoke('load', {}); // Original full semantic admission. No replay of gameplay commands.
    const restored = staged.pc.inspectPrivate();
    check(restored.detailedMatch.rng.seed === body.seed && (body.started || !restored.continuedMatch && restored.detailedMatch.detailedEvents.every(e => e.type === 'detailedPAOpened')), 'ALPHA_SAVED_LIFECYCLE_MISMATCH');
    validateJournal(body.journal, restored, body.ownerId);
    session = staged.pc; ownerDir = staged.dir; ownerId = body.ownerId; sessionSeed = body.seed; started = body.started; journal = clone(body.journal); generation++;
  }
  async function execute(request) {
    shape(request, ['method','input','id','sessionId']);
    check(typeof request.id === 'string' && /^[a-zA-Z0-9:_-]{8,100}$/.test(request.id), 'ALPHA_COMMAND_ID_REQUIRED');
    const fingerprint = sha(request), prior = receipts.get(request.id);
    if (prior) { check(prior.fingerprint === fingerprint, 'ALPHA_COMMAND_ID_CONFLICT'); check(prior.generation === generation, 'ALPHA_COMMAND_FROM_PREVIOUS_LOAD'); if (!prior.response) prior.response = await publicView(); return clone(prior.response); }
    check(!busy, 'ALPHA_OPERATION_IN_PROGRESS');
    check(request.sessionId === ownerId, 'ALPHA_STALE_SESSION');
    check(receipts.size < 5000, 'ALPHA_SESSION_COMMAND_LIMIT');
    busy = true;
    try {
      const { method, input } = request;
      if (method === 'start') { shape(input, []); check(!started, 'ALPHA_MATCH_ALREADY_STARTED'); started = true; }
      else if (method === 'newMatch') { shape(input, ['seed']); check([2,7].includes(input.seed), 'ALPHA_SEED_NOT_SUPPORTED'); install(await fresh(input.seed), input.seed); }
      else if (method === 'save') { shape(input, []); await save(); }
      else if (method === 'load') { shape(input, []); await load(); }
      else if (method === 'note') {
        shape(input, ['text','personId']); check(started, 'ALPHA_START_REQUIRED');
        const state = session.inspectPrivate(), m = state.continuedMatch || state.detailedMatch;
        const next = clone(journal);
        next.notes.push({ id: request.id, personId: input.personId, text: input.text, acquiredAt: new Date().toISOString(), asOfSequence: m.gameRecord.professionalEvents.at(-1).sequence, category: 'PLAYER_PRIVATE_HYPOTHESIS', visibility: 'PLAYER_ONLY' });
        validateJournal(next, state, ownerId); journal = next;
      } else if (method === 'linkEvidence') {
        shape(input, ['noteId','eventId','relation']);
        const next = clone(journal); next.links.push({ ...input, acquiredAt: new Date().toISOString(), visibility: 'PLAYER_ONLY' });
        validateJournal(next, session.inspectPrivate(), ownerId); journal = next;
      } else {
        check(started, 'ALPHA_START_REQUIRED');
        check(['submitCatcherIntent','continueMatch','beginDetailedSegment','returnDetailedSegment'].includes(method), 'ALPHA_METHOD_NOT_ALLOWED');
        await session.invoke(method, input);
      }
      const committed = { fingerprint, generation, response: null }; receipts.set(request.id, committed);
      const response = await publicView(); committed.response = response;
      return clone(response);
    } finally { busy = false; }
  }
  return { publicView, execute, inspect: () => session.inspectPrivate(), telemetry: () => session.telemetry(), officialJSON: () => session.exportPrivate(), saveFile, get busy() { return busy; } };
}
module.exports = { createExperience, importance, validateJournal, roster, sha };
