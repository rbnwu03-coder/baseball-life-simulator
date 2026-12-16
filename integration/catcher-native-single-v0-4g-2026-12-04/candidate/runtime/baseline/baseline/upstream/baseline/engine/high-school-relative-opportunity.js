(function (root, factory) {
  const load = (name, file) => root[name] || (typeof require === 'function' ? require(file) : null);
  const api = factory(load('TeamRosterFoundation', './team-roster-foundation.js'),
    load('HighSchoolRoleCompetitionEvidence', './high-school-role-competition-evidence.js'),
    load('PlayingTimeGameExposure', './playing-time-game-exposure.js'));
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.HighSchoolRelativeOpportunity = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Roster, Evidence, Opportunity) {
  'use strict';
  const VERSION = 'y1-relative-opportunity-v0.1';
  // Uncalibrated game policy. Uses only the existing competitionDepth score term.
  const PARAMETERS = Object.freeze({ additionalCandidatePressure: 0.25, additionalCandidateCap: 3,
    lowMaximum: -1, mediumMaximum: 0, highMaximum: 1 });
  const copy = x => JSON.parse(JSON.stringify(x));
  const freeze = x => { if (x && typeof x === 'object') { Object.values(x).forEach(freeze); Object.freeze(x); } return x; };
  const canonical = x => Array.isArray(x) ? '[' + x.map(canonical).join(',') + ']' : x && typeof x === 'object'
    ? '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + canonical(x[k])).join(',') + '}' : JSON.stringify(x);
  function digest(x) { return 'fnv1a32:' + Opportunity.stableHash(canonical(x)).toString(16); }
  function classify(margin, others) {
    const pressure = Number((-margin + PARAMETERS.additionalCandidatePressure * Math.min(PARAMETERS.additionalCandidateCap, Math.max(0, others - 1))).toFixed(3));
    return { pressure, depth: pressure <= PARAMETERS.lowMaximum ? 'low' : pressure <= PARAMETERS.mediumMaximum ? 'medium' : pressure <= PARAMETERS.highMaximum ? 'high' : 'veryHigh' };
  }
  function capture(source) {
    const r = source.roster, position = Roster?.POSITION_ORDER.includes(source.position) ? source.position : '';
    const unknown = reason => ({ status: 'fallback', reason, position, teamId: r?.teamId || '', rosterIdentity: source.rosterIdentity || '',
      knowledge: 'model-prior-not-coach-observation', npcHealth: 'unknown', model: null });
    if (!Roster || !Evidence || !position || !source.rosterIdentity || !r?.teamId || !Roster.validateRoster(r).ok) return unknown('legal-specific-position-roster-source-missing');
    if (!source.playerActor || !Roster.isPositionEligible(source.playerActor, position)
      || !Roster.isHighSchoolPositionAssignmentLegal(source.playerActor, position)) return unknown('player-position-ineligible');
    const slots = r.battingOrder.filter(s => s.defensivePosition === position);
    if (slots.length !== 1) return unknown('unique-match-starter-configuration-missing');
    const q = Roster.getPositionCompetition(r, position), byId = new Map(r.players.map(a => [a.playerId || a.id, a]));
    if (byId.size !== r.players.length) return unknown('ambiguous-roster-actor');
    const isPlayer = id => id === 'player' || byId.get(id)?.id === 'player';
    const others = [...new Set(q.competitorIds.filter(id => !isPlayer(id)))];
    if (!others.length) return unknown('no-other-legal-candidate-not-a-vacancy');
    if (others.some(id => !byId.has(id) || !Roster.isPositionEligible(byId.get(id), position)
      || !Roster.isHighSchoolPositionAssignmentLegal(byId.get(id), position))) return unknown('candidate-eligibility-source-incomplete');
    const evidence = Evidence.create({ ...source, stage: 'nextPreview' });
    const scores = ['player', ...others].map(id => ({ actorId: id, value: evidence.modelPositionComparison.scores.find(s => s.actorId === id)?.score.value }));
    if (scores.some(s => typeof s.value !== 'number' || !Number.isFinite(s.value) || s.value < 0 || s.value > 10)) return unknown('comparable-position-model-incomplete');
    const player = scores[0].value, cutline = Math.max(...scores.slice(1).map(s => s.value));
    const margin = Number((player - cutline).toFixed(3)), first = 1 + scores.filter(s => s.value > player).length,
      last = scores.filter(s => s.value >= player).length, classified = classify(margin, others.length);
    return { status: 'applied', reason: 'same-position-model-prior', position, teamId: r.teamId, rosterIdentity: source.rosterIdentity,
      knowledge: 'model-prior-not-coach-observation', npcHealth: 'unknown',
      slot: { kind: 'single-match-position-start', count: 1, incumbentId: slots[0].playerId, source: 'TeamRosterFoundation.battingOrder.defensivePosition', annualQuota: false },
      model: { source: 'HighSchoolEntryRosterContext.getPositionCapability via v26 adapter', unit: 'existing-position-capability-0-to-10', scores,
        rank: { first, last, tied: first !== last }, cutline: { value: cutline, actorIds: scores.slice(1).filter(s => s.value === cutline).map(s => s.actorId), rule: 'highest-other-eligible-candidate-excluding-player' },
        margin, ...classified } };
  }
  function resolve(input, source) {
    const legacy = Opportunity.resolveStartingOpportunity(input);
    const captured = capture(source);
    const policy = { version: VERSION, parameters: PARAMETERS, captured,
      binding: { matchId: legacy.matchId, playerId: legacy.playerId, decisionId: legacy.decisionId, opportunitySeed: legacy.opportunitySeed },
      shadow: { competitionDepth: legacy.competitionDepth, opportunityScore: legacy.debug.opportunityScore, plannedUsage: legacy.plannedUsage,
        opportunityHash: legacy.debug.opportunityHash, deterministicVariation: legacy.debug.scoreBreakdown.deterministicVariation },
      effect: 'replace-competitionDepth-once', calibration: 'uncalibrated-game-policy' };
    const next = captured.status === 'applied' ? Opportunity.resolveStartingOpportunity({ ...input,
      competitionDepth: captured.model.depth, stableVariationSeed: input.stableVariationSeed || legacy.opportunitySeed }) : legacy;
    return freeze({ ...copy(next), decisionId: legacy.decisionId, opportunitySeed: legacy.opportunitySeed,
      relativeCompetition: { ...copy(policy), snapshotId: digest(policy) } });
  }
  function validateOpportunity(o) {
    if (!o?.relativeCompetition) return true; // Legacy remains on its captured path.
    const p = o.relativeCompetition, { snapshotId, ...payload } = p;
    if (p.version !== VERSION || canonical(p.parameters) !== canonical(PARAMETERS) || snapshotId !== digest(payload)
      || !p.binding || !p.shadow || !p.captured || !['applied', 'fallback'].includes(p.captured.status)) throw Error('Invalid relative opportunity policy/version/digest');
    for (const k of ['matchId', 'playerId', 'decisionId', 'opportunitySeed']) if (p.binding[k] !== o[k]) throw Error('Invalid relative opportunity identity');
    const c = p.captured;
    if (c.status === 'applied') {
      const scores = c.model?.scores, player = scores?.[0], others = scores?.slice(1);
      if (c.slot?.count !== 1 || c.slot.annualQuota !== false || !Roster.POSITION_ORDER.includes(c.position)
        || player?.actorId !== 'player' || !others?.length || new Set(scores.map(s => s.actorId)).size !== scores.length
        || scores.some(s => typeof s.value !== 'number' || !Number.isFinite(s.value) || s.value < 0 || s.value > 10)) throw Error('Invalid relative opportunity model source');
      const cutline = Math.max(...others.map(s => s.value)), margin = Number((player.value - cutline).toFixed(3)), classified = classify(margin, others.length);
      if (c.model.cutline.value !== cutline || c.model.margin !== margin || c.model.depth !== classified.depth || c.model.pressure !== classified.pressure
        || c.model.cutline.rule !== 'highest-other-eligible-candidate-excluding-player'
        || canonical(c.model.cutline.actorIds) !== canonical(others.filter(s => s.value === cutline).map(s => s.actorId))
        || c.model.rank.first !== 1 + scores.filter(s => s.value > player.value).length || c.model.rank.last !== scores.filter(s => s.value >= player.value).length
        || c.model.rank.tied !== (c.model.rank.first !== c.model.rank.last)) throw Error('Invalid relative opportunity model consistency');
    }
    const depth = c.status === 'applied' ? c.model.depth : p.shadow.competitionDepth;
    if (o.competitionDepth !== depth || o.positionCompetition !== depth || o.debug?.opportunityHash !== p.shadow.opportunityHash
      || o.debug?.scoreBreakdown?.deterministicVariation !== p.shadow.deterministicVariation) throw Error('Invalid relative opportunity frozen inputs');
    return true;
  }
  return Object.freeze({ VERSION, PARAMETERS, capture, resolve, validateOpportunity });
});
