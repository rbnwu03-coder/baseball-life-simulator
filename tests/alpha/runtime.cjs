'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs/promises'), path = require('node:path'), crypto = require('node:crypto');
// Historical byte-for-byte comparison. The 0.2 sealed envelope has its own tests.
process.env.BHP_HISTORICAL_TEST='1';
const { createExperience, sha } = require('../../alpha/session.cjs');
const { createPCSession } = require('../../integration/catcher-fast-match-v0-5a-2026-12-04/candidate/bip-host.cjs');
const evidence = path.resolve(process.argv[2] || path.join(__dirname, '../../docs/game-design/behind-home-plate/integrated-match-alpha-v0-1/evidence'));
async function main() {
  const run = crypto.randomUUID(), dir = path.resolve('.alpha/test-' + run), x = await createExperience({ directory: dir, seed: 2 });
  const baseline = await createPCSession({ dataDir: dir + '-baseline', seed: 2 });
  let v = await x.publicView(), index = 0, commands = [], exact = 0;
  const readHash = sha(x.inspect());
  await x.publicView(); await x.publicView(); assert.equal(sha(x.inspect()), readHash);
  assert.equal(v.alpha.mode, 'PREGAME');
  await assert.rejects(x.execute({ method: 'continueMatch', input: {}, id: 'prestart:invalid', sessionId: v.alpha.sessionId }), /ALPHA_START_REQUIRED/);
  async function command(method, input, official = true) {
    const request = { method, input, id: 'alpha:outer:' + (++index), sessionId: v.alpha.sessionId };
    v = await x.execute(request); commands.push(request);
    if (official) { await baseline.invoke(method, input); assert.deepEqual(x.inspect(), baseline.inspectPrivate()); exact++; }
    const before = sha(x.inspect()); const replay = await x.execute(request); assert.deepEqual(replay, v); assert.equal(sha(x.inspect()), before);
    return v;
  }
  await command('start', {}, false);
  const id = v.matchup.batter.personId;
  await command('note', { personId: id, text: '先看速球的回應，再決定是否改投外角。' }, false);
  assert.equal(sha(x.inspect()), readHash);
  const stale = v.decision.viewToken;
  await command('submitCatcherIntent', { requestId: 'alpha:pitch:0001', viewToken: stale, catcherIntent: 'challenge', requestedPitchType: 'fastball', requestedTargetZone: 'middle-middle' });
  assert.equal(v.view.livePA, false);
  const pitch = v.observation.pitches.at(-1);
  assert.equal(pitch.typeCalling.requestedPitchType, 'fastball'); assert.equal(pitch.typeCalling.acceptedPitchType, 'fastball');
  assert.equal(pitch.targetCalling.requested.targetZone, 'middle-middle');
  await command('linkEvidence', { noteId: v.journal.notes[0].id, eventId: pitch.eventId, relation: 'uncertain' }, false);
  const stable = sha(x.inspect());
  await assert.rejects(x.execute({ method: 'submitCatcherIntent', input: { requestId: 'alpha:stale:0001', viewToken: stale, catcherIntent: 'challenge', requestedPitchType: 'curveball', requestedTargetZone: 'middle-middle' }, id: 'alpha:invalid:0001', sessionId: v.alpha.sessionId }));
  assert.equal(sha(x.inspect()), stable);
  await command('save', {}, false);
  const saved = sha(x.inspect()), savedNotes = clone(v.journal), envelope = await fs.readFile(x.saveFile, 'utf8');
  await command('load', {}, false); assert.equal(sha(x.inspect()), saved); assert.deepEqual(v.journal, savedNotes);
  // Re-sealed private-evidence forgery must fail after original Save admission,
  // without installing a new official owner or overwriting the good envelope.
  const bad = JSON.parse(envelope); bad.journal.links[0].eventId = 'future:event'; const { checksum, ...body } = bad; bad.checksum = sha(body);
  await fs.writeFile(x.saveFile, JSON.stringify(bad));
  await assert.rejects(x.execute({ method: 'load', input: {}, id: 'alpha:badload:0001', sessionId: v.alpha.sessionId }), /JOURNAL_EVIDENCE_REFERENCE_INVALID/);
  assert.equal(sha(x.inspect()), saved); await fs.writeFile(x.saveFile, envelope);
  let tookSecond = false, step = 0;
  while (!v.report.completed) {
    if (v.flow?.canReturnAutomatic) await command('returnDetailedSegment', { requestId: 'alpha:return:' + step, windowToken: v.returnToken });
    else if (v.view.livePA) {
      await command('submitCatcherIntent', { requestId: 'alpha:pitch:' + step, viewToken: v.decision.viewToken, catcherIntent: 'challenge', requestedPitchType: 'fastball', requestedTargetZone: 'middle-middle' });
    } else if (!tookSecond && v.reentry.available && v.view.inning >= 3) {
      await command('beginDetailedSegment', { requestId: 'alpha:takeover:' + step, windowToken: v.reentry.token }); tookSecond = true;
    } else {
      assert.equal(v.flow?.canContinue, true, JSON.stringify(v.flow));
      await command('continueMatch', { requestId: 'alpha:continue:' + step, flowToken: v.flow.token });
    }
    step++; if (step % 10 === 0) console.log(JSON.stringify({ step, inning: v.view.inning, half: v.view.half, exact }));
    assert.ok(step < 593);
  }
  // The pinned 0.5-A factory finalizes GameRecord, not the Stage 3 World result
  // consumer. Match completion must be checked at that actual owner boundary.
  assert.equal(tookSecond, true); assert.equal(v.report.completed, true);
  assert.deepEqual(x.inspect().world.results, baseline.inspectPrivate().world.results);
  const finalRecord = x.inspect().continuedMatch.gameRecord;
  assert.equal(finalRecord.status, 'final');assert.ok(finalRecord.result);assert.ok(finalRecord.finalizedAtEventId);
  assert.equal(finalRecord.professionalEvents.filter(e=>e.type==='gameEnd').length,1);
  assert.deepEqual(v.report.scores, x.inspect().continuedMatch.scores);
  assert.equal(v.report.recordDigest, sha(x.inspect().continuedMatch.gameRecord));
  assert.equal(await x.officialJSON(), await baseline.exportPrivate());
  const done = sha(x.inspect());
  await assert.rejects(x.execute({ method: 'continueMatch', input: { requestId: 'alpha:final:continue', flowToken: 'invalid' }, id: 'alpha:final:0001', sessionId: v.alpha.sessionId }));
  assert.equal(sha(x.inspect()), done);
  const publicText = JSON.stringify(v); assert.doesNotMatch(publicText, /"(?:rng|draws|pitcherRuntimeState|recognition|propensity|psychologicalState)"\s*:/);
  await fs.mkdir(evidence, { recursive: true });
  await fs.writeFile(path.join(evidence, 'package-a.json'), JSON.stringify({ status: 'PASS', run, normalInitialization: 'Original fixture.initialize seed 2; no checkpoints or outcome injection', officialCommandsCompared: exact, commands, firstResult: pitch.pitchResult, detailedSegments: v.archives.length, scores: v.report.scores, completed: true, worldResultCount: v.overview.worldResultCount, worldWriteback: 'Not invoked; unchanged from original Owner; no Stage 3 integration claimed', uniqueFormalGameEnd: true, recordSha: v.report.recordDigest, fullOfficialStateAndSaveBytesExact: true, readDoesNotMutate: true, notesDoNotMutateMatch: true, duplicateCommandsIdempotent: true, originalSaveLoadExact: true, resealedEvidenceForgeryRejectedWithoutInstallation: true, finalNoMoreCommands: true, publicHiddenFieldsAbsent: true, runtimeDigest: 'b2bffd98c23f434fce2f329cb06f3986e96e36204dc7346d999b1541216953f2', remaining: ['two detailed segments','RHB only','unadmitted terminal fail closed','fixture data','restore latency'] }, null, 2));
  console.log('PASS_ALPHA_FULL_MATCH_EXACT_NATIVE');
}
const clone = x => structuredClone(x);
main().catch(error => { console.error(error); process.exitCode = 1; });
