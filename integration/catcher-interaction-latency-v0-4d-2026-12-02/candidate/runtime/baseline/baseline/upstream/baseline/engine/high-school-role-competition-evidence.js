(function (root, factory) {
  const api = factory(root.TeamRosterFoundation || (typeof require === 'function' ? require('./team-roster-foundation.js') : null),
    root.HighSchoolEntryRosterContext || (typeof require === 'function' ? require('./high-school-entry-roster-context.js') : null));
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.HighSchoolRoleCompetitionEvidence = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Roster, Context) {
  'use strict';
  const VERSION = 'y1-role-competition-evidence-v0.1';
  const STAGES = ['provisionalRole', 'matchConfirmed', 'postMatch', 'nextPreview'];
  const roles = { starter: '先發／關鍵任務', rotation: '輪替／替補任務', bench: '發展／板凳任務' };
  const usages = { start: '本場先發', defensiveSubstitution: '預定守備接替', pinchHit: '預定代打', lateGameAppearance: '預定後段任務', noAppearance: '本場未安排野手出賽' };
  const copy = x => JSON.parse(JSON.stringify(x));
  const freeze = x => { if (x && typeof x === 'object') { Object.values(x).forEach(freeze); Object.freeze(x); } return x; };
  const canonical = x => Array.isArray(x) ? '[' + x.map(canonical).join(',') + ']' : x && typeof x === 'object'
    ? '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + canonical(x[k])).join(',') + '}' : JSON.stringify(x);
  function digest(value) { let n = 2166136261; for (const c of canonical(value)) { n ^= c.charCodeAt(0); n = Math.imul(n, 16777619); } return 'fnv1a32:' + (n >>> 0).toString(16); }
  const unknown = reason => ({ status: 'unknown', value: null, reason });
  const known = (value, source) => ({ status: 'known', value, source });
  const finite = x => typeof x === 'number' && Number.isFinite(x);
  function create(input) {
    if (!STAGES.includes(input.stage)) throw Error('Role competition evidence: invalid writer stage');
    const o = input.opportunity || {}, evaluation = input.evaluation || {}, roster = input.roster;
    // New opportunities carry their own frozen competition source. Confirmation
    // may refresh health, but even explanation writers must not rerank today's roster.
    const frozenCompetition = o.relativeCompetition?.captured || null;
    const position = frozenCompetition ? frozenCompetition.position : Roster && input.position ? Roster.normalizePosition(input.position) : '';
    const validRoster = frozenCompetition ? frozenCompetition.status === 'applied' : !!(Roster && roster && Roster.validateRoster(roster).ok);
    const query = frozenCompetition ? validRoster ? { starterId: frozenCompetition.slot.incumbentId,
      competitorIds: frozenCompetition.model.scores.map(s => s.actorId) } : null : validRoster && position ? Roster.getPositionCompetition(roster, position) : null;
    const ids = query ? [...new Set(['player', ...query.competitorIds.filter(id => id !== 'player')])] : ['player'];
    const actors = ids.map(id => frozenCompetition ? null : id === 'player' ? input.playerActor : roster?.players?.find(a => (a.playerId || a.id) === id));
    const metric = a => {
      if (!a || !Context || !position) return null;
      const offense = a.simulationCapability?.offense || {}, defense = a.simulationCapability?.defense || {};
      const components = position === 'P' ? ['effectiveness', 'control', 'stuff'].map(k => a.pitchingProfile?.[k] ?? a.pitching)
        : [offense.contact ?? a.contact, defense.fielding ?? a.defense, defense.arm ?? a.arm,
          ...(['SS', 'CF', '2B'].includes(position) ? [offense.speed ?? a.speed] : [offense.power ?? a.power])];
      if (!components.every(n => finite(n) && n >= 0 && n <= 10)) return null;
      const n = Context.getPositionCapability(a, position); return finite(n) && n >= 0 && n <= 10 ? n : null;
    };
    const values = frozenCompetition ? ids.map(id => frozenCompetition.model?.scores.find(s => s.actorId === id)?.value ?? null) : actors.map(metric), comparable = !!query && values.every(finite);
    const score = values[0], greater = comparable ? values.filter(n => n > score).length : null, equal = comparable ? values.filter(n => n === score).length : null;
    const slots = frozenCompetition ? validRoster ? [{ playerId: frozenCompetition.slot.incumbentId }] : null
      : validRoster && position ? roster.battingOrder.filter(s => s.defensivePosition === position) : null;
    const entries = Array.isArray(evaluation.evidenceHistory) ? evaluation.evidenceHistory : [];
    const observed = entries.filter(e => e.exposureEvidence?.enteredGame === true);
    const body = input.health || {}, healthKnown = ['fatigue', 'pain', 'injuryRisk'].every(k => finite(body[k]));
    const reasons = Array.isArray(input.roleResult?.reasons) ? input.roleResult.reasons.slice() : [];
    const sampleCount = Number.isInteger(evaluation.sampleCount) && evaluation.sampleCount >= 0 ? evaluation.sampleCount : null;
    const publicFacts = {
      roleBefore: roles[input.roleResult?.currentRole] ? input.roleResult.currentRole : roles[input.role] ? input.role : '',
      roleAfter: roles[input.roleResult?.nextRole] ? input.roleResult.nextRole : roles[input.role] ? input.role : '',
      usage: usages[o.plannedUsage?.appearanceType] ? o.plannedUsage.appearanceType : '',
      relativeCompetition: o.relativeCompetition?.captured?.status || '',
      candidates: query ? query.competitorIds.filter(id => id !== 'player').length : null,
      positionNeed: ['low', 'medium', 'high'].includes(o.positionNeed) ? o.positionNeed : '',
      healthConsidered: finite(o.debug?.scoreBreakdown?.healthReadiness),
      healthRestricted: healthKnown ? body.pain >= 5 || body.injuryRisk >= 8 : null,
      deferredPitcher: o.pitcherExposureDeferred === true,
      actualAppearance: input.actualExposure ? input.actualExposure.appearanceType || '' : '',
      sampleCount, observedMatches: sampleCount === null ? null : observed.length,
      limitedSample: sampleCount === 0 || reasons.includes('limitedSample'),
      noActualExposure: reasons.includes('noActualExposure') || input.actualExposure?.appearanceType === 'noAppearance',
      roleReasons: reasons.filter(r => ['sustainedPositivePerformance', 'sustainedNegativePerformance', 'trainingImprovement', 'limitedSample', 'noActualExposure'].includes(r))
    };
    const missing = ['formalRoleCohortPolicy', 'formalRoleSlotPolicy', 'substituteTaskCapacityPolicy', 'lastSeatCutlinePolicy', 'NPCObservedAssessments', 'NPCHealth'];
    if (!validRoster) missing.push('validRoster');
    if (!comparable) missing.push('comparableModelActors');
    if (!healthKnown) missing.push('playerHealth');
    if (sampleCount === null) missing.push('coachEvaluationSamples');
    const payload = {
      version: VERSION, stage: input.stage,
      capturedAt: { matchId: input.matchId || '', opportunityId: o.decisionId || '', rosterIdentity: frozenCompetition?.rosterIdentity || input.rosterIdentity || '',
        capabilitySettlementId: input.capabilitySettlementId || '', evaluationBoundary: evaluation.lastReassessmentAt || '', age: input.age ?? null },
      group: { kind: 'same-defensive-position-candidates', position, candidateIds: ids, source: 'TeamRosterFoundation.getPositionCompetition', formalRoleCohort: unknown('role-membership-policy-not-defined') },
      candidates: ids.map((id, i) => ({ actorId: id,
        eligibility: frozenCompetition && validRoster ? known(true, 'frozen opportunity roster qualification')
          : actors[i] && position ? known(Roster.isPositionEligible(actors[i], position) && Roster.isHighSchoolPositionAssignmentLegal(actors[i], position), 'existing roster position/throwing-hand eligibility') : unknown('actor-or-position-missing'),
        health: id === 'player' && healthKnown ? known(copy(body), 'Player.body at writer') : unknown('no-current-health-source'),
        observedAssessment: unknown(id === 'player' ? 'player-observed-evidence-is-separate-from-model-capability' : 'NPC-coach-observation-source-missing') })),
      // Private model diagnostics. Not a coach ranking, role score or future weight.
      modelPositionComparison: { authority: 'internal-diagnostic-only', unit: 'existing-position-capability-0-to-10', source: 'HighSchoolEntryRosterContext.getPositionCapability',
        scores: ids.map((id, i) => ({ actorId: id, score: finite(values[i]) ? known(values[i], 'existing position capability adapter') : unknown('missing-or-out-of-range-model-value') })),
        playerRank: comparable ? known({ first: greater + 1, last: greater + equal, tied: equal > 1 }, 'competition ranking; ties share interval') : unknown('incomplete-comparable-candidate-set'),
        incumbentGap: comparable && query.starterId ? known(Number((score - values[ids.indexOf(query.starterId)]).toFixed(3)), 'difference to incumbent; NOT last-seat margin') : unknown('incumbent-or-scale-missing') },
      roleRank: unknown('formal-role-cohort-and-observed-NPC-scale-not-defined'),
      slotCount: unknown('formal-role-seat-policy-not-defined'),
      margin: { ...unknown('last-role-seat-cutline-not-defined'), unit: null },
      slots: {
        formalRosterRole: unknown('no-starter-rotation-bench-seat-quota'),
        matchPositionConfiguration: slots ? known({ count: slots.length, incumbentIds: slots.map(s => s.playerId).filter(Boolean) }, 'TeamRosterFoundation.battingOrder defensivePosition; configuration, not vacancies') : unknown('valid-position-slot-source-missing'),
        availableVacancies: unknown('configured-position-does-not-establish-open-role-seats'),
        substituteTasks: unknown('no-task-capacity-policy') },
      observed: { source: 'HighSchoolCompetitionReassessment evidenceHistory', evaluationCount: sampleCount,
        matchIds: entries.map(e => e.matchIdentity), observedMatchIds: observed.map(e => e.matchIdentity),
        latestSampleSize: finite(evaluation.matchEvidence?.sampleSize) ? evaluation.matchEvidence.sampleSize : null,
        latestConfidence: finite(evaluation.matchEvidence?.sampleConfidence) ? evaluation.matchEvidence.sampleConfidence : null,
        readinessSource: o.readinessSnapshot?.provenance?.snapshotId || '', npcConfidence: unknown('NPC-observation-missing') },
      arrangement: { originalRole: roles[input.role] ? input.role : '', plannedUsage: o.plannedUsage ? copy(o.plannedUsage) : null,
        sourceVersion: o.sourceVersion || '', opportunityId: o.decisionId || '', ownerReasons: Array.isArray(o.opportunityReasons) ? o.opportunityReasons.slice() : [],
        healthComponent: finite(o.debug?.scoreBreakdown?.healthReadiness) ? o.debug.scoreBreakdown.healthReadiness : null,
        roleReasons: reasons, actualExposure: input.actualExposure ? copy(input.actualExposure) : null },
      missing, publicFacts,
      policy: { numericalEffect: 'none', roleRankSlotCountMargin: 'one-structure-never-independent-weights', knowledge: 'model-truth-and-coach-observation-separated' }
    };
    return freeze({ ...payload, snapshotId: digest(payload) });
  }
  function validate(snapshot, matchId) {
    if (snapshot == null) return true;
    if (snapshot.version !== VERSION || !STAGES.includes(snapshot.stage) || !snapshot.capturedAt || !snapshot.publicFacts || !Array.isArray(snapshot.missing)) throw Error('Invalid role competition evidence version/shape');
    const { snapshotId, ...payload } = snapshot;
    if (snapshotId !== digest(payload) || (matchId && snapshot.capturedAt.matchId !== matchId)) throw Error('Invalid role competition evidence identity/digest');
    return true;
  }
  function feedback(snapshot) {
    if (!snapshot) return '這次安排的主要理由：當時的安排理由未完整保存，無法補列過去的競爭順位。\n下一次會觀察什麼：確認下一次正式任務與可用負荷，再留下可追溯的出賽證據；不以目前名單補造過去理由。';
    validate(snapshot); const f = snapshot.publicFacts, reason = [];
    if (f.roleBefore && f.roleAfter && f.roleBefore !== f.roleAfter) reason.push(`正式角色由「${roles[f.roleBefore]}」調整為「${roles[f.roleAfter]}」`);
    else if (f.roleAfter) reason.push(`正式角色為「${roles[f.roleAfter]}」`);
    if (f.usage) reason.push(`單場安排為「${usages[f.usage]}」，不代表全年角色改為先發`);
    if (f.deferredPitcher) reason.push('投手使用沿既有投手安排，不套用野手出賽任務');
    else if (f.positionNeed) reason.push(`本場安排採用既有的${{high:'較高',medium:'一般',low:'較低'}[f.positionNeed]}守位需求`);
    if (f.healthRestricted) reason.push('目前健康限制可承擔的任務，需先確認負荷');
    else if (f.healthConsidered) reason.push('賽前疲勞、疼痛與傷病風險已納入本場可用性');
    if (f.candidates !== null) reason.push(`名單另有${f.candidates}名同守位人選，教練還會看實際任務與負荷`);
    if (f.relativeCompetition === 'applied') reason.push('教練把同守位人選一併考量，仍會用接下來的實際任務確認安排');
    if (f.relativeCompetition === 'fallback') reason.push('教練還在確認同守位的人選，這次先照已談好的角色與任務準備');
    if (f.noActualExposure) reason.push('本場沒有實際上場樣本，未出賽不等於表現差');
    if (f.sampleCount !== null) reason.push(`已保存${f.sampleCount}次正式評估，其中${f.observedMatches}次有實際出賽樣本`);
    else reason.push('目前尚無可確認的正式評估樣本，不能據此判定能力低');
    if (f.limitedSample) reason.push('樣本仍有限，不代表能力低');
    if (f.roleReasons.includes('sustainedNegativePerformance')) reason.push('既有評估記錄近期多次執行仍需修正');
    if (f.roleReasons.includes('sustainedPositivePerformance')) reason.push('既有評估記錄近期持續交出正向內容');
    const next = f.healthRestricted ? '你能準備的是先確認可承擔的負荷，再讓既有守位任務與打席選擇做得可重複' : '你能準備的是讓既有守位任務與打席選擇做得可重複，並依疲勞調整準備';
    return `這次安排的主要理由：${reason.join('；') || '教練仍在確認正式來源'}。\n下一次會觀察什麼：${next}；教練將觀察下一次實際任務的執行與樣本。球隊空缺及其他候選的可用性需由球隊確認，沒有某個能力值能保證先發。`;
  }
  return Object.freeze({ VERSION, create, validate, feedback });
});
