'use strict';

// Statistical views use World person IDs, while the immutable professional
// event ledger retains Match actor IDs. Extend the existing identity adapter;
// do not recompute actions, retirements, scorer decisions or their statistics.
const {P} = require('../runtime/baseline/baseline/upstream/baseline/portable-runtime.cjs').WorldResult;
const VERSION = 'professional-groundout-record-identity/0.1';
const GROUND_MODE = 'nativeDetailedGroundout';
const GROUND_SETTLEMENT = 'professional-natural-groundout-settlement/0.1';
// Same scalar/array semantics as P.statEvent, with the remaining actual actor
// roles used by the validated Same-Ball source and attribution ledgers.
const identityKeys = new Set(['actorId','batterId','pitcherId','catcherId','runnerId','fielderId','defenderId','playerId','nextBatterId','currentBatterAfter','winningRunnerId',
  'personId','shortstopId','receiverId','throwerId','putoutActorId','responsibleActor','primaryDefenderId','responsibleBatterId','holderId','targetRunnerId']);
const idArrays = new Set(['runners','runnersBefore','runnersAfter','basesBefore','basesAfter','scoringRunnerIds','legalScoringRunnerIds','strandedRunnerIds','invalidatedScoringRunnerIds','stoppedScoringRunnerIds',
  'assistActorIds','participantActorIds','outRunnerIds','retiredRunnerIds']);

function statEvent(source, event) {
  P.validateSource(source);
  const actorToPerson = new Map(source.actorBindings.map(binding => [binding.actorId, binding.personId]));
  const people = new Set(source.actorBindings.map(binding => binding.personId));
  const ground = event?.resolutionMode === GROUND_MODE || event?.nativeSettlement?.version === GROUND_SETTLEMENT;
  function boundIdentity(value, at) {
    if (!value) return value;
    if (typeof value === 'string' && actorToPerson.has(value)) return actorToPerson.get(value);
    if (typeof value === 'string' && people.has(value)) return value;
    throw Error('GROUNDOUT_RECORD_IDENTITY_UNKNOWN:' + at + ':' + String(value));
  }
  // The original adapter assumes every semantic ID is a Match actor. A genuine
  // ground proof also contains full roster/capability snapshots whose playerId
  // and personId are already bound World people. Accept only those same bindings;
  // never invent person-as-actor aliases or suppress the source proof.
  const projected = ground ? JSON.parse(JSON.stringify(event)) : P.statEvent(source, event);
  delete projected.professional;
  function visit(value, key = '', at = '$') {
    if (ground && identityKeys.has(key) && typeof value === 'string' && value) return boundIdentity(value, at);
    if (typeof value === 'string') return actorToPerson.get(value) || value;
    if (Array.isArray(value)) return value.map((item, index) => ground && idArrays.has(key)
      ? boundIdentity(item, at + '[' + index + ']') : visit(item, '', at + '[' + index + ']'));
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, visit(item, name, at + '.' + name)]));
    }
    return value;
  }
  const result=visit(projected);
  // The original detailed Record explicitly rebinds this composite reception
  // identity after actor→person projection. Preserve that same admission when
  // a later detailed PA is appended to the mixed full-game Record.
  if(event.thirdStrikeCatch)result.thirdStrikeCatch=require('../bip-reception-runtime/record-identity.cjs').receipt(event.thirdStrikeCatch,source);
  return result;
}

module.exports = Object.freeze({VERSION, statEvent});
