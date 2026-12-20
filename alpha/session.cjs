'use strict';
// Flow orchestration and private annotations only. All baseball commands go to
// the versioned 0.2 PC Owner. No outcome, RNG or scoring implementation here.
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { createPCSession } = require(require('./candidate.cjs')+'/bip-host.cjs');
const runtimeDigest = require(require('./candidate.cjs')+'/bip-runtime/integrity.cjs').digest();
const matchup = require('../integration/catcher-matchup-context-iteration01-2026-12-11/candidate/matchup.cjs');
const commentary = require('../integration/catcher-commentary-v0-5b-2026-12-05/candidate/commentary.cjs');
const sha = value => crypto.createHash('sha256').update(typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value)).digest('hex');
const clone = value => structuredClone(value);
const viewFields = ['version','revision','reentry','returnToken','archives','flow','targetOptions','repertoire','observationWindow','view','decision','overview','events','saveAvailable'];
const terminalCode = 'DETAILED_TERMINAL_SETTLEMENT_NOT_ADMITTED';
const inputErrors = new Set(['INVALID_PC_BROWSER_COMMAND','INVALID_REQUEST_ID','INVALID_VIEW_TOKEN','STALE_PC_CATCHER_WINDOW','UNAUTHORIZED_REQUESTED_PITCH_TYPE','UNSUPPORTED_REQUESTED_TARGET_ZONE','UNSUPPORTED_CATCHER_INTENT','PC_REQUEST_ID_PAYLOAD_CONFLICT','PC_COMMAND_ID_PAYLOAD_CONFLICT','STALE_PC_SEGMENT_WINDOW','STALE_PC_CONTINUATION_WINDOW','INVALID_PC_CONTINUATION','INVALID_SEGMENT_BROWSER_COMMAND']);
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
  let ownerDir, incomplete = null, stopped = false;
  const receipts = new Map();
  async function fresh(nextSeed) {
    const id = crypto.randomUUID(), dir = path.join(root, 'owners', id);
    const pc = await createPCSession({ dataDir: dir, seed: nextSeed });
    return { id, dir, pc };
  }
  function install(next, nextSeed) {
    session = next.pc; ownerId = next.id; ownerDir = next.dir; sessionSeed = nextSeed; started = false; stopped = false; generation++;
    journal = { version: 'bhp-private-journal/0.1', ownerId, matchId: session.inspectPrivate().detailedMatch.id, notes: [], links: [] };
  }
  install(await fresh(seed), seed);
  async function project(ownerView) {
    const body = Object.fromEntries(viewFields.map(key => [key, ownerView[key]])), state = session.inspectPrivate();
    const observation = await session.invoke('getObservation', { windowId: body.observationWindow.id });
    const m = state.continuedMatch || state.detailedMatch, record = m.gameRecord;
    const completed = !!m.completed;
    const protagonistId = state.detailedMatch.professionalSource.baseSource.protagonistPersonId;
    const protagonist = state.world.persons.find(p => p.personId === protagonistId);
    let saved = false; try { await fs.access(saveFile); saved = true; } catch {}
    return { ...body, alpha: { version: 'integrated-match-alpha/0.2', sessionId: ownerId, generation, seed: sessionSeed, started, ruleStop: stopped || body.flow?.sourceBlocker === terminalCode, mode: started ? completed ? 'POSTGAME' : 'MATCH' : 'PREGAME', dataClassification: 'FIXTURE', gameplayOwner: 'NATIVE_OUTFIELD_ADMISSION_02', supportedDetailedSegments: 2, detailedSegmentsUsed: body.archives.length, manualCost: 'D14_PENDING_NO_FORMAL_COST_DEFINED', saveAvailable: saved }, observation, matchup: matchup.project(state, body), commentary: commentary.project(state), importance: importance(body), pregame: { clubs: body.overview.clubs, catcher: { personId: protagonistId, name: protagonist?.name || null }, lineups: roster(state), source: 'ADMITTED_TEST_ONLY_MATCH_SOURCE' }, journal: clone(journal), report: { completed, scores: clone(m.scores), innings: clone(record.inningLines), totals: clone(record.totals), result: clone(record.result || null), recordDigest: sha(record), players: clone(record.playerLines), source: 'OFFICIAL_GAME_RECORD_READ_ONLY' } };
  }
  async function publicView() { return project(await session.invoke('getView', {})); }
  async function readPublic(reader) {
    check(!busy, 'ALPHA_OPERATION_IN_PROGRESS');
    busy = true;
    try { return await reader(); }
    finally { busy = false; }
  }
  async function save() {
    const view = await session.invoke('save', {});
    const slot = await fs.readFile(path.join(ownerDir, 'test-only-slot.json'), 'utf8');
    const body = { version: 'bhp-alpha-session/0.2', runtimeDigest, seed: sessionSeed, ownerId, started, officialSlot: slot, officialSlotSha256: sha(slot), journal: clone(journal), playback: 'PAUSED_ON_RESTORE' };
    const envelope = { ...body, checksum: sha(body) };
    await fs.mkdir(root, { recursive: true });
    const temp = saveFile + '.' + crypto.randomUUID() + '.pending';
    await fs.writeFile(temp, JSON.stringify(envelope), { flag: 'wx' });
    await fs.rename(temp, saveFile);
    return view;
  }
  async function load() {
    check((await fs.stat(saveFile)).size <= 40 * 1024 * 1024, 'ALPHA_SAVE_TOO_LARGE');
    const envelope = JSON.parse(await fs.readFile(saveFile, 'utf8'));
    shape(envelope, ['version','runtimeDigest','seed','ownerId','started','officialSlot','officialSlotSha256','journal','playback','checksum']);
    const { checksum, ...body } = envelope;
    check(checksum === sha(body) && body.version === 'bhp-alpha-session/0.2' && body.runtimeDigest === runtimeDigest && [2,7].includes(body.seed) && typeof body.ownerId === 'string' && typeof body.started === 'boolean' && body.playback === 'PAUSED_ON_RESTORE' && typeof body.officialSlot === 'string' && sha(body.officialSlot) === body.officialSlotSha256, 'ALPHA_SAVE_ENVELOPE_INVALID');
    const staged = await fresh(body.seed);
    await fs.mkdir(staged.dir, { recursive: true });
    await fs.writeFile(path.join(staged.dir, 'test-only-slot.json'), body.officialSlot, { flag: 'wx' });
    const view = await staged.pc.invoke('load', {});
    const restored = staged.pc.inspectPrivate();
    check(restored.detailedMatch.rng.seed === body.seed && (body.started || !restored.continuedMatch && restored.detailedMatch.detailedEvents.every(e => e.type === 'detailedPAOpened')), 'ALPHA_SAVED_LIFECYCLE_MISMATCH');
    validateJournal(body.journal, restored, body.ownerId);
    session = staged.pc; ownerDir = staged.dir; ownerId = body.ownerId; sessionSeed = body.seed; started = body.started; journal = clone(body.journal); stopped = view.flow?.sourceBlocker === terminalCode; generation++;
    return view;
  }
  function entryFor(request) {
    const entry = receipts.get(request.id);
    if (entry) {
      check(entry.fingerprint === sha(request), 'ALPHA_COMMAND_ID_CONFLICT');
      check(entry.generation === generation, 'ALPHA_COMMAND_FROM_PREVIOUS_LOAD');
    }
    return entry;
  }
  async function confirmedView(entry) {
    if (!entry.response) {
      entry.response = await publicView();
      if (incomplete === entry) incomplete = null;
    }
    return clone(entry.response);
  }
  async function commandStatus(request) {
    shape(request, ['method','input','id','sessionId']);
    const recorded = receipts.get(request.id);
    if ((recorded && recorded.generation !== generation) || (!recorded && request.sessionId !== ownerId)) {
      return {confirmation:'SUPERSEDED', view:await publicView()};
    }
    const entry = entryFor(request);
    if (!entry) {
      check(request.sessionId === ownerId, 'ALPHA_STALE_SESSION');
      return {confirmation:'UNKNOWN'};
    }
    if (entry.error) return {confirmation:entry.confirmation, error:publicError(entry.error), view:await publicView()};
    return {confirmation:'COMMITTED', view:await confirmedView(entry)};
  }
  async function execute(request) {
    shape(request, ['method','input','id','sessionId']);
    check(typeof request.id === 'string' && /^[a-zA-Z0-9:_-]{8,100}$/.test(request.id), 'ALPHA_COMMAND_ID_REQUIRED');
    check(!busy, 'ALPHA_OPERATION_IN_PROGRESS');
    const fingerprint = sha(request), prior = entryFor(request);
    if (prior) {
      if (prior.error) throw Object.assign(Error(prior.error), {confirmation:prior.confirmation});
      return readPublic(()=>confirmedView(prior));
    }
    check(request.sessionId === ownerId, 'ALPHA_STALE_SESSION');
    check(receipts.size < 5000, 'ALPHA_SESSION_COMMAND_LIMIT');
    busy = true;
    let dispatched = false, ownerView;
    try {
      // Finish projecting the preceding committed revision before admitting another write.
      if (incomplete) await confirmedView(incomplete);
      const { method, input } = request;
      if (method === 'start') { shape(input, []); check(!started, 'ALPHA_MATCH_ALREADY_STARTED'); started = true; }
      else if (method === 'newMatch') { shape(input, ['seed']); check([2,7].includes(input.seed), 'ALPHA_SEED_NOT_SUPPORTED'); install(await fresh(input.seed), input.seed); }
      else if (method === 'save') { shape(input, []); check(!stopped,'ALPHA_MATCH_STOPPED'); ownerView = await save(); }
      else if (method === 'load') { shape(input, []); ownerView = await load(); }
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
        check(!stopped, 'ALPHA_MATCH_STOPPED');
        dispatched = true;
        ownerView = await session.invoke(method, input);
      }
      const committed = { fingerprint, generation, response: null }; receipts.set(request.id, committed);
      incomplete = committed;
      const response = ownerView ? await project(ownerView) : await publicView(); committed.response = response;
      incomplete = null;
      return clone(response);
    } catch (error) {
      if (receipts.has(request.id)) throw error; // Projection can fail after commit.
      const pitch = dispatched && request.method === 'submitCatcherIntent';
      const receipt = pitch && session.inspectPrivate().detailedReceipts['browser:' + request.input.requestId];
      if (receipt && receipt.request.windowToken === request.input.viewToken &&
          receipt.request.catcherIntent === request.input.catcherIntent &&
          receipt.request.requestedPitchType === (request.input.requestedPitchType ?? null) &&
          receipt.request.requestedTargetZone === (request.input.requestedTargetZone ?? null)) {
        incomplete = {fingerprint,generation,response:null};
        receipts.set(request.id, incomplete);
      } else if (pitch && !receipt && error.message === terminalCode && error.nativeTerminal?.committed === false) {
        stopped = true;
        error.confirmation = 'RULE_STOP';
      } else if (!dispatched || inputErrors.has(error.message)) {
        error.confirmation = 'REJECTED';
      }
      if (error.confirmation) receipts.set(request.id, {fingerprint,generation,error:error.message,confirmation:error.confirmation});
      throw error;
    } finally { busy = false; }
  }
  return { publicView:()=>readPublic(publicView), commandStatus:request=>busy?Promise.resolve({confirmation:'UNKNOWN'}):readPublic(()=>commandStatus(request)), execute, inspect: () => session.inspectPrivate(), telemetry: () => session.telemetry(), officialJSON: () => session.exportPrivate(), saveFile, get busy() { return busy; } };
}
function publicError(message) {
  return /^[A-Z][A-Z0-9_]{0,120}$/.test(message) ? message : 'ALPHA_OPERATION_FAILED';
}
module.exports = { createExperience, importance, validateJournal, roster, sha, publicError };
