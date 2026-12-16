'use strict';

// Versioned source adaptation. The verified Native owners remain the executable
// owners; this file extends their actor/provenance boundary, never their math.
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const Integrity = require('../runtime/baseline/baseline/upstream/baseline/shared/source-integrity.cjs');
const {createEngine} = require('../runtime/baseline/baseline/upstream/baseline/runtime/engine.cjs');
const VERSION = 'professional-same-ball-safe-first-native-source/0.1';
const POLICY = 's2-safe-first-v1';
const sha = value => createHash('sha256').update(value).digest('hex');
const copy = value => JSON.parse(JSON.stringify(value));
// Receipt verification reuses only these exact, verified original expressions.
// It does not invoke the RNG owner, advance a Match or issue a bridge ticket.
let receiptVerifier;
function verifyMatchRandomReceipt(seed, cursor, sample) {
  if (!receiptVerifier) {
    const source = Integrity.readVerified('engine/script.js').toString('utf8');
    const start = source.indexOf('function nextHighSchoolMatchSimulationRandom(match) {');
    if (start < 0) throw Error('GROUNDOUT_RNG_RECEIPT_SOURCE_MISSING');
    const body = source.slice(start, source.indexOf('\n}', start));
    const statements = ['const cursor = ', 'const seed = ', 'const sample='].map(prefix => {
      const lines = body.split(/\r?\n/).map(line => line.trim()).filter(line => line.startsWith(prefix));
      if (lines.length !== 1) throw Error('GROUNDOUT_RNG_RECEIPT_ANCHOR:' + prefix);
      return lines[0];
    });
    receiptVerifier = new vm.Script('(function(match){' + statements.join('\n') + '\nreturn sample;})').runInNewContext();
  }
  return Number.isSafeInteger(seed) && seed > 0 && Number.isSafeInteger(cursor) && cursor >= 0
    && receiptVerifier({simulationSeed: seed, simulationCursor: cursor}) === sample;
}
function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

function derive(file, transform) {
  const original = Integrity.readVerified('engine/' + file);
  let source = original.toString('utf8');
  const changes = [];
  const replace = (id, before, after, expected = 1) => {
    const newline = source.includes('\r\n') ? '\r\n' : '\n';
    before = before.replace(/\r?\n/g, newline);
    after = after.replace(/\r?\n/g, newline);
    const count = source.split(before).length - 1;
    if (count !== expected) throw Error('SAFE_FIRST_DERIVATION_ANCHOR:' + id + ':' + count);
    source = source.split(before).join(after);
    changes.push({id, count, before, after});
  };
  transform(replace);
  // Parsing is required before this derived owner enters the existing VM.
  new vm.Script(source, {filename: VERSION + '/' + file});
  return {source, evidence: {file: 'engine/' + file, originalSha256: sha(original),
    derivedSha256: sha(source), changes}};
}

function deriveDecision() {
  return derive('defensive-decision-throw-foundation.js', replace => {
    replace('classification-professional-admission',
      'const admission = ctx.admission, caps = ctx.capabilities, actors = caps?.actors, pitch = truth?.executionEvidence?.actualPitch;\n      if (!admission || admission.authority !== "originalPlayerDetailedPA" || admission.lockedAt !== "beforeFirstPitch"',
      'const admission = ctx.admission, caps = ctx.capabilities, actors = caps?.actors, pitch = truth?.executionEvidence?.actualPitch;\n      const professional = typeof globalThis.__professionalContextAccepted === "function" && globalThis.__professionalContextAccepted(ctx);\n      if (!admission || (admission.authority !== "originalPlayerDetailedPA" && !professional) || admission.lockedAt !== "beforeFirstPitch"');
    replace('classification-real-batter',
      '|| ctx.batterId !== "player" || actors?.batterId !== ctx.batterId || ctx.offenseTeam === ctx.defenseTeam',
      '|| (ctx.batterId !== "player" && !professional) || actors?.batterId !== ctx.batterId || ctx.offenseTeam === ctx.defenseTeam');
    replace('classification-professional-defensive-source',
      '|| !["simulation-roster", "team-roster-foundation"].includes(actor.source)\n          || snapshot.source !== (key === "pitcher" ? "activeRoster.pitchingProfile.control" : "activeRoster.defense/arm/speed")) return reject("CAPABILITY_ACTOR_SOURCE");',
      '|| (professional ? actor.source !== "professional-world-capability" || snapshot.source !== "professional-world-capability"\n            : !["simulation-roster", "team-roster-foundation"].includes(actor.source)\n              || snapshot.source !== (key === "pitcher" ? "activeRoster.pitchingProfile.control" : "activeRoster.defense/arm/speed"))) return reject("CAPABILITY_ACTOR_SOURCE");');
    replace('classification-full-defensive-capability',
      'if (!same(snapshot.raw, { defense: actor.defense, arm: actor.arm, speed: actor.speed })\n            || snapshot.consumed?.defenderId !== actor.id) return reject("STALE_NPC_CAPABILITY");',
      'if ((professional ? !same(snapshot.raw, actor.capability)\n              || !same(snapshot.consumed, { defenderId: actor.id, ...actor.capability?.defense })\n              || !same({ defense: actor.defense, arm: actor.arm, speed: actor.speed }, { defense: snapshot.raw?.raw?.roster?.defense, arm: snapshot.raw?.raw?.roster?.arm, speed: snapshot.raw?.raw?.roster?.speed })\n            : !same(snapshot.raw, { defense: actor.defense, arm: actor.arm, speed: actor.speed }))\n            || snapshot.consumed?.defenderId !== actor.id) return reject("STALE_NPC_CAPABILITY");');
    replace('classification-seven-original-aliases',
      'snapshot.consumed[skill] !== snapshot.raw[source]) return reject("CAPABILITY_ALIAS_PROVENANCE");',
      'snapshot.consumed[skill] !== (professional ? snapshot.raw.raw.roster[source] : snapshot.raw[source])) return reject("CAPABILITY_ALIAS_PROVENANCE");');
    replace('classification-full-batter-capability',
      'if (caps.batter?.actorId !== ctx.batterId || caps.batter.fallback !== false || caps.batter.source !== "livePlayer+existingOffensiveAdapter"\n        || !Number.isFinite(caps.batter.raw?.baseRunning) || !Number.isFinite(caps.batter.consumed?.speed)) return reject("BATTER_CAPABILITY_PROVENANCE");',
      'if (caps.batter?.actorId !== ctx.batterId || caps.batter.fallback !== false\n        || (professional ? caps.batter.source !== "professional-world-capability"\n          || !caps.batter.raw?.plateApproach || !Number.isFinite(caps.batter.raw?.baserunning?.speed)\n          || !same(caps.batter.consumed, { ...caps.batter.raw.plateApproach, speed: caps.batter.raw.baserunning.speed })\n          : caps.batter.source !== "livePlayer+existingOffensiveAdapter" || !Number.isFinite(caps.batter.raw?.baseRunning))\n        || !Number.isFinite(caps.batter.consumed?.speed)) return reject("BATTER_CAPABILITY_PROVENANCE");');
  });
}

function deriveContract() {
  return derive('contracts/match-vnext-execution-v0.1.cjs', replace => {
    replace('contract-professional-gate',
      'const OUT_ONLY_POLICY = "s1-out-only", SAFE_FIRST_POLICY = "s2-safe-first-v1", RECOVERY_POLICY = "s2-recovery-facts-v1";',
      'const OUT_ONLY_POLICY = "s1-out-only", SAFE_FIRST_POLICY = "s2-safe-first-v1", RECOVERY_POLICY = "s2-recovery-facts-v1";\n  const professional = context => context?.coveragePolicy === SAFE_FIRST_POLICY && typeof globalThis.__professionalContextAccepted === "function" && globalThis.__professionalContextAccepted(context);');
    replace('contract-professional-admission',
      'check(context.admission?.authority === "originalPlayerDetailedPA"\n      && context.admission.lockedAt',
      'check((context.admission?.authority === "originalPlayerDetailedPA" || professional(context))\n      && context.admission.lockedAt');
    replace('contract-real-batter',
      'check(context.batterId === "player" && context.offenseTeam !== context.defenseTeam, "BATTER_TEAM");',
      'check((context.batterId === "player" || professional(context)) && context.offenseTeam !== context.defenseTeam, "BATTER_TEAM");');
    replace('contract-four-real-actors',
      'actors && actors.batterId === "player" && new Set(["player",actors.pitcherId,actors.shortstopId,actors.receiverId]).size === 4',
      'actors && actors.batterId === context.batterId && new Set([context.batterId,actors.pitcherId,actors.shortstopId,actors.receiverId]).size === 4');
    replace('contract-real-batter-capability',
      'caps.batter.actorId === "player", "CAPABILITY_ACTOR"',
      'caps.batter.actorId === context.batterId, "CAPABILITY_ACTOR"');
    replace('contract-real-throw-runner', 'thrown.targetRunnerId === "player"', 'thrown.targetRunnerId === context.batterId');
    replace('contract-real-timing-runner', 'timing.targetRunnerId === "player"', 'timing.targetRunnerId === context.batterId');
    replace('contract-real-retired-runner', 'force.outRunnerIds[0] === "player"', 'force.outRunnerIds[0] === context.batterId');
  });
}

function deriveAdapter() {
  return derive('match-vnext-same-ball-execution-adapter.js', replace => {
    replace('adapter-private-professional-sampling',
      'C.check(typeof resolveThirdOut==="function","CANONICAL_THIRD_OUT_REQUIRED");\n    for(const key of ["reach","secure","strength","accuracy","receive"])',
      'C.check(typeof resolveThirdOut==="function","CANONICAL_THIRD_OUT_REQUIRED");\n    const professional=typeof globalThis.__professionalSampleBagAccepted==="function"&&globalThis.__professionalSampleBagAccepted(context,samples);\n    C.check(!(typeof globalThis.__professionalContextAccepted==="function"&&globalThis.__professionalContextAccepted(context))||professional,"PROFESSIONAL_SAMPLING_AUTHORITY");\n    if(!professional)for(const key of ["reach","secure","strength","accuracy","receive"])');
    replace('adapter-default-reach-sample-and-stage',
      'const reach=Reach.resolveReach({...base,roll:samples.reach});',
      'const reach=Reach.resolveReach({...base,roll:samples.reach});\n    if(professional)globalThis.__professionalCaptureStage(context,physicalTruth,samples,"reach",reach);');
    replace('adapter-default-secure-sample-and-stage',
      'const secure=Reach.resolveSecure({...base,reachResult:reach,roll:samples.secure});',
      'const secure=Reach.resolveSecure({...base,reachResult:reach,roll:samples.secure});\n    if(professional)globalThis.__professionalCaptureStage(context,physicalTruth,samples,"secure",secure);');
    replace('adapter-default-throw-samples-and-receive-boundary',
      'rolls:{strength:samples.strength,accuracy:samples.accuracy},transferState:"ready"});\n    const received=',
      'rolls:{strength:samples.strength,accuracy:samples.accuracy},transferState:"ready"});\n    if(professional){globalThis.__professionalCaptureStage(context,physicalTruth,samples,"throw",thrown);\n      globalThis.__professionalReceiveSample(context,physicalTruth,samples,thrown,caps.actors.receiverId);}\n    const received=');
    replace('adapter-native-receive-stage',
      'throwResolution:thrown,receiver:{id:caps.actors.receiverId,position:"1B"},capabilities:caps.receiver.consumed,sample:samples.receive});',
      'throwResolution:thrown,receiver:{id:caps.actors.receiverId,position:"1B"},capabilities:caps.receiver.consumed,sample:samples.receive});\n    if(professional)globalThis.__professionalCaptureStage(context,physicalTruth,samples,"receive",received);');
    replace('adapter-real-batter-all-existing-runner-handoffs', '"player"', 'context.batterId', 8);
    replace('adapter-unclosed-consumed-sample-evidence',
      'return C.freeze({closed:false,',
      'return C.freeze({...(professional?{samples:C.copy(samples)}:{}),closed:false,', 6);
    replace('adapter-classification-stage',
      'decision,selection,thrown,received,timing,firstLeg,actionFacts,scorerFacts}):null;',
      'decision,selection,thrown,received,timing,firstLeg,actionFacts,scorerFacts}):null;\n    if(professional)globalThis.__professionalCaptureStage(context,physicalTruth,samples,"classification",batterReachClassification);');
  });
}

function createNativeOwner({acceptContext, receiveSample, onStage} = {}) {
  if (typeof acceptContext !== 'function' || typeof receiveSample !== 'function')
    throw Error('PROFESSIONAL_NATIVE_SOURCE_CALLBACKS_REQUIRED');
  const engine = createEngine(), context = engine.context;
  let active = null;
  const accepted = ctx => Boolean(ctx && ctx.coveragePolicy === POLICY && ctx.batterId !== 'player'
    && typeof ctx.batterId === 'string' && acceptContext(ctx) === true);
  const bagAccepted = (ctx, samples) => Boolean(active && active.context === ctx
    && active.samples === samples && accepted(ctx));
  const requireBag = (ctx, samples) => {
    if (!bagAccepted(ctx, samples)) throw Error('PROFESSIONAL_SAMPLING_AUTHORITY');
  };
  const report = (stage, ctx, truth, samples, result) => {
    if (typeof onStage === 'function') onStage('foundation-after-' + stage,
      freeze(copy({context: ctx, physicalTruth: truth, result, samples})));
  };
  const hooks = {
    __professionalContextAccepted: accepted,
    __professionalSampleBagAccepted: bagAccepted,
    __professionalCaptureStage(ctx, truth, samples, stage, result) {
      requireBag(ctx, samples);
      if (stage === 'reach' || stage === 'secure') {
        if (result?.variationEvidence?.consumed === true) samples[stage] = result.variationEvidence.roll;
      } else if (stage === 'throw' && result?.variationEvidence?.consumed === true) {
        samples.strength = result.variationEvidence.strength.roll;
        samples.accuracy = result.variationEvidence.accuracy.roll;
      }
      report(stage, ctx, truth, samples, result);
    },
    __professionalReceiveSample(ctx, truth, samples, thrown, receiverId) {
      requireBag(ctx, samples);
      if (Object.hasOwn(samples, 'receive')) throw Error('PROFESSIONAL_RECEIVE_SAMPLE_ALREADY_CONSUMED');
      const sample = receiveSample(freeze(copy({context: ctx, physicalTruth: truth, thrown, receiverId})));
      if (typeof sample !== 'number' || !Number.isFinite(sample) || sample < 0 || sample >= 1)
        throw Error('PROFESSIONAL_RECEIVE_SAMPLE_REQUIRED');
      samples.receive = sample;
    }
  };
  for (const [name, value] of Object.entries(hooks)) Object.defineProperty(context, name,
    {value, writable: false, configurable: false, enumerable: false});
  const sources = [deriveDecision(), deriveContract(), deriveAdapter()];
  for (const {source, evidence} of sources) vm.runInContext(source, context,
    {filename: VERSION + '/' + evidence.file});
  const derivation = freeze({version: VERSION, coveragePolicy: POLICY,
    scope: 'TEST_ONLY professional real actors; Native math and legacy player sampling unchanged',
    files: sources.map(source => source.evidence)});
  function execute(ctx, physicalTruth, legacySamples) {
    if (active) throw Error('PROFESSIONAL_NATIVE_REENTRANT_EXECUTION');
    const professional = accepted(ctx), samples = professional ? {} : legacySamples;
    if (professional) active = {context: ctx, samples};
    context.__safeFirstExecute = {context: ctx, physicalTruth, samples};
    try {
      return engine.run('MatchVNextSameBallExecutionAdapter.execute({...__safeFirstExecute,resolveThirdOut:resolveHighSchoolThirdOutIntegrity})');
    } finally {
      delete context.__safeFirstExecute;
      active = null;
    }
  }
  function validate(candidate, ctx, truth) {
    context.__safeFirstValidate = {candidate, context: ctx, truth};
    try {
      return engine.run('MatchVNextExecutionContract.validateCandidate(__safeFirstValidate.candidate,__safeFirstValidate.context,__safeFirstValidate.truth)');
    } finally { delete context.__safeFirstValidate; }
  }
  return Object.freeze({engine, context, derivation, execute, validate});
}

module.exports = Object.freeze({VERSION, createNativeOwner, verifyMatchRandomReceipt});
