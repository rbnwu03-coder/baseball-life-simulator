(function (root, factory) {
  const sequencing = root.PitchSequencing || (typeof module === "object" && module.exports && typeof require === "function" ? require("./pitch-sequencing.js") : null);
  const battedBallPhysical = root.BattedBallPhysical || (typeof module === "object" && module.exports && typeof require === "function" ? require("./batted-ball-physical.js") : null);
  const outcomeMapping = root.BattedBallOutcomeMapping || (typeof module === "object" && module.exports && typeof require === "function" ? require("./batted-ball-outcome-mapping.js") : null);
  const tacticalIntegration = root.PitcherCatcherTacticalIntegration || (typeof module === "object" && module.exports && typeof require === "function" ? require("./pitcher-catcher-tactical-integration.js") : null);
  const countLifecycle = root.PitchPALifecycle || (typeof module === "object" && module.exports && typeof require === "function" ? require("./pitch-pa-lifecycle.js") : null);
  const api = factory(sequencing, battedBallPhysical, tacticalIntegration, outcomeMapping, countLifecycle);
  root.OffensivePlateApproach = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (PitchSequencing, BattedBallPhysical, PitcherCatcherTacticalIntegration, OutcomeMapping, CountLifecycle) {
  "use strict";

  const VERSION = "offensive-plate-approach-v1";
  const PITCH_SEED_NAMESPACE = "player-meaningful-pa-pitch-v1";
  const ABSOLUTE_PITCH_SAFETY_CAP = 15;
  const PITCH_CLASSES = Object.freeze(["hitterPitch", "competitiveStrike", "edgeStrike", "chasePitch", "clearBall"]);
  const PITCH_CLASS_PROFILES = Object.freeze({
    hitterPitch: Object.freeze({ attackability: 0.96, recognitionDifficulty: 0.18, strike: true, impression: "球往你最能延伸揮棒的甜蜜點進來" }),
    competitiveStrike: Object.freeze({ attackability: 0.76, recognitionDifficulty: 0.34, strike: true, impression: "球進入可攻擊區，但沒有停在正中央" }),
    edgeStrike: Object.freeze({ attackability: 0.48, recognitionDifficulty: 0.62, strike: true, impression: "球壓向好球帶邊角，進壘位置很勉強" }),
    chasePitch: Object.freeze({ attackability: 0.25, recognitionDifficulty: 0.72, strike: false, impression: "球從好球帶邊緣繼續往外逃" }),
    clearBall: Object.freeze({ attackability: 0.08, recognitionDifficulty: 0.14, strike: false, impression: "球明顯偏離你的攻擊區" })
  });
  const APPROACH_PACKAGES = Object.freeze({
    aggressiveEarlySwing: Object.freeze({ approach: "aggressiveEarlySwing", selectionProfile: "aggressive", swingIntent: "power" }),
    patientSelection: Object.freeze({ approach: "patientSelection", selectionProfile: "selective", swingIntent: "normal" }),
    compactContact: Object.freeze({ approach: "compactContact", selectionProfile: "balanced", swingIntent: "contact" }),
    compactLineDrive: Object.freeze({ approach: "compactLineDrive", selectionProfile: "balanced", swingIntent: "contact" }),
    balancedAttack: Object.freeze({ approach: "balancedAttack", selectionProfile: "balanced", swingIntent: "normal" })
  });
  const ATTACK_WINDOWS = Object.freeze({
    aggressive: Object.freeze({ hitterPitch: 0.98, competitiveStrike: 0.88, edgeStrike: 0.52, chasePitch: 0.09, clearBall: 0.015 }),
    balanced: Object.freeze({ hitterPitch: 0.92, competitiveStrike: 0.72, edgeStrike: 0.38, chasePitch: 0.07, clearBall: 0.012 }),
    selective: Object.freeze({ hitterPitch: 0.88, competitiveStrike: 0.52, edgeStrike: 0.16, chasePitch: 0.03, clearBall: 0.008 })
  });
  // Compatibility export name. These values are semantic attack windows, not generic approach swing bonuses.
  const SWING_TENDENCIES = ATTACK_WINDOWS;
  const ATTACK_WINDOW_LABELS = Object.freeze({
    aggressive: Object.freeze({ hitterPitch: "core", competitiveStrike: "core", edgeStrike: "conditional", chasePitch: "outside", clearBall: "clearlyOutside" }),
    balanced: Object.freeze({ hitterPitch: "core", competitiveStrike: "normal", edgeStrike: "conditional", chasePitch: "outside", clearBall: "clearlyOutside" }),
    selective: Object.freeze({ hitterPitch: "core", competitiveStrike: "conditional", edgeStrike: "outside", chasePitch: "outside", clearBall: "clearlyOutside" })
  });

  function clone(value) {
    return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  }

  function deepFreeze(value) {
    if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
    Object.values(value).forEach(deepFreeze);
    return Object.freeze(value);
  }

  function clamp(value, minimum = 0, maximum = 1, fallback = minimum) {
    const numeric = Number(value);
    return Math.max(minimum, Math.min(maximum, Number.isFinite(numeric) ? numeric : fallback));
  }

  function round(value, digits = 4) {
    const scale = 10 ** digits;
    return Math.round((Number(value) || 0) * scale) / scale;
  }

  function stableHash(value) {
    const text = String(value ?? "");
    let hash = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function deterministicUnit(identity, label) {
    return stableHash(`${PITCH_SEED_NAMESPACE}|${identity}|${label}`) / 4294967296;
  }

  function normalizeApproachPackage(approach) {
    return APPROACH_PACKAGES[approach] || APPROACH_PACKAGES.balancedAttack;
  }

  const PLATE_DECISION_ROUTES = Object.freeze({
    take: Object.freeze({ action: "take", swingIntent: "none" }),
    contactSwing: Object.freeze({ action: "swing", swingIntent: "contact" }),
    powerSwing: Object.freeze({ action: "swing", swingIntent: "power" })
  });

  // Coarse categorical plate regions, in the fixed RHB reference frame.
  // "inner" is the RHB inside plate side; LHB inside maps to "outer".
  const LOCATION_BANDS = Object.freeze(["core", "strike", "edge", "chase", "ball"]);
  const LEGACY_LOCATIONS = Object.freeze({
    "middle-middle": ["middle", "middle", "hitterPitch"],
    "outer-middle": ["outer", "middle", "competitiveStrike"],
    "outer-low": ["outer", "low", "edgeStrike"],
    "outer-below": ["outer", "low", "chasePitch"],
    "well-outside": ["outer", "middle", "clearBall"]
  });
  function normalizeTargetIntent(target, intendedPitchClass, source = "tacticalTarget") {
    const labels = { middle: ["middle", "middle"], inner: ["inside", "middle"], outer: ["away", "middle"],
      low: ["middle", "low"], high: ["middle", "high"], outerLow: ["away", "low"], innerLow: ["inside", "low"] };
    const pair = typeof target === "string" ? labels[target] : target && [target.horizontal, target.vertical];
    if (!pair || !["inside", "middle", "away"].includes(pair[0]) || !["high", "middle", "low"].includes(pair[1])) return null;
    const expectedZone = ["chasePitch", "clearBall"].includes(intendedPitchClass) ? "chase" : intendedPitchClass === "edgeStrike" ? "edge" : "strike";
    const zoneIntent = typeof target === "object" ? target.zoneIntent : expectedZone;
    if (zoneIntent !== expectedZone) return null; // One intent: class and target cannot disagree about zone.
    if (!["strike", "edge", "chase"].includes(zoneIntent) || target?.frame && target.frame !== "batterRelative") return null;
    return deepFreeze({ version: "pitch-target-intent-v1", horizontal: pair[0], vertical: pair[1], zoneIntent, frame: "batterRelative", source });
  }
  function decodePitchLocation(location) {
    let tuple = LEGACY_LOCATIONS[location];
    if (!tuple && typeof location === "string") {
      const parts = location.split("-");
      if (parts.length === 3 && ["inner", "middle", "outer"].includes(parts[0]) && ["high", "middle", "low"].includes(parts[1]) && LOCATION_BANDS.includes(parts[2]))
        tuple = [parts[0], parts[1], PITCH_CLASSES[LOCATION_BANDS.indexOf(parts[2])]];
    }
    return tuple ? deepFreeze({ horizontal: tuple[0], vertical: tuple[1], pitchLocationClass: tuple[2],
      strike: PITCH_CLASS_PROFILES[tuple[2]].strike, frame: "fixedRHBReference" }) : null;
  }
  function encodePitchLocation(horizontal, vertical, pitchLocationClass) {
    const old = Object.entries(LEGACY_LOCATIONS).find(([, t]) => t[0] === horizontal && t[1] === vertical && t[2] === pitchLocationClass);
    return old ? old[0] : [horizontal, vertical, LOCATION_BANDS[PITCH_CLASSES.indexOf(pitchLocationClass)]].join("-");
  }
  function resolvePitchLocation({ targetIntent, intendedPitchClass, controlRealization, bats = "R", legacyLocation } = {}) {
    const target = normalizeTargetIntent(targetIntent, intendedPitchClass, targetIntent?.source || "tacticalTarget");
    if (!target || !controlRealization?.actualDistribution || !PITCH_CLASSES.includes(controlRealization.actualPitchClass))
      return deepFreeze({ location: legacyLocation, targetIntent: target, targetSource: "legacyLocationFallback", fallbackReason: !target ? targetIntent ? "invalidOrConflictingTargetIntent" : "targetAbsent" : "controlRealizationUnavailable", targetError: null, executionClassification: "unmeasured" });
    const actualClass = controlRealization.actualPitchClass;
    const horizontal = ["inner", "middle", "outer"], vertical = ["high", "middle", "low"];
    const targetSide = target.horizontal === "middle" ? "middle" : (target.horizontal === "inside") === (bats !== "L") ? "inner" : "outer";
    let h = horizontal.indexOf(targetSide), v = vertical.indexOf(target.vertical);
    // Conditional CDF residual reuses the already-owned command realization draw.
    const mass = Number(controlRealization.actualDistribution[actualClass]);
    const lower = PITCH_CLASSES.slice(0, PITCH_CLASSES.indexOf(actualClass)).reduce((n, k) => n + Number(controlRealization.actualDistribution[k] || 0), 0);
    const residual = clamp((controlRealization.realizationRoll - lower) / mass, 0, 0.999999999, 0);
    const stability = clamp(controlRealization.realizationStability, 0, 0.94, 0);
    if (residual > stability) {
      const direction = Math.min(3, Math.floor((residual - stability) / (1 - stability) * 4));
      if (direction < 2) h = h === 1 ? (direction === 0 ? 0 : 2) : 1;
      else v = v === 1 ? (direction === 2 ? 0 : 2) : 1;
    }
    const location = encodePitchLocation(horizontal[h], vertical[v], actualClass);
    const targetError = Math.abs(h - horizontal.indexOf(targetSide)) + Math.abs(v - vertical.indexOf(target.vertical))
      + Math.abs(PITCH_CLASSES.indexOf(actualClass) - PITCH_CLASSES.indexOf(intendedPitchClass));
    return deepFreeze({ location, targetIntent: target, targetSource: target.source,
      targetError, executionClassification: targetError === 0 ? "hitTarget" : targetError === 1 ? "nearTarget" : "missedTarget",
      command: controlRealization.control, handedness: bats === "L" ? "L" : "R", frame: "fixedRHBReference",
      warning: "TARGET_GEOMETRY_LIMITED", rng: "conditionalResidualOfExistingControlRoll" });
  }

  // Shared production baseline; unknown types have no observational baseline.
  function getPitchVelocityBaseline(pitchType) {
    switch (pitchType) {
      case "fastball": return 89;
      case "slider": return 82;
      case "changeup": return 80;
      case "curveball": return 76;
      default: return null;
    }
  }

  function getPitchPhysicalProfile(state, pitchLocationClass, override = {}, acceptedPitchType = null) {
    const pitchNumber = Math.max(1, Number(state?.pitchNumber) + 1 || 1);
    const identity = state?.paIdentity || "pa";
    const typeRoll = deterministicUnit(identity, `pitch-type|${pitchNumber}`);
    if(acceptedPitchType!==null&&!['fastball','slider'].includes(acceptedPitchType))throw Error('NATIVE_UNSUPPORTED_ACCEPTED_TYPE');
    const pitchType = acceptedPitchType || override.pitchType || (typeRoll < 0.52 ? "fastball" : typeRoll < 0.74 ? "slider" : typeRoll < 0.9 ? "changeup" : "curveball");
    const baseVelocity = getPitchVelocityBaseline(pitchType) ?? 76;
    const velocity = round(clamp(override.velocity, 60, 105, baseVelocity + (deterministicUnit(identity, `velocity|${pitchNumber}`) - 0.5) * 6), 1);
    const movement = override.movement || (pitchType === "fastball" ? "subtle" : pitchType === "changeup" ? "fading" : "breaking");
    const location = override.location || ({ hitterPitch: "middle-middle", competitiveStrike: "outer-middle", edgeStrike: "outer-low", chasePitch: "outer-below", clearBall: "well-outside" }[pitchLocationClass] || "outer-middle");
    return { pitchType, velocity, movement, location };
  }

  function completePitchTruth(state, pitchLocationClass, base = {}, override = {}) {
    const typeAcceptance=base.pitchTacticalState?.pitcherResponse?.typeAcceptance||null;
    const physical = getPitchPhysicalProfile(state, pitchLocationClass, override,typeAcceptance?.acceptedPitchType||null);
    if(typeAcceptance)__noteTypePhysical({version:'native-accepted-type-production/0.1',acceptedPitchType:typeAcceptance.acceptedPitchType,pitchType:physical.pitchType,velocity:physical.velocity,movement:physical.movement});
    if(override.groundContact) {
      const g=override.groundContact;
      if(g.version!=='pitch-ground-contact-v0.1'||g.beforePlate!==true||!Number.isFinite(g.relativeTime)||g.relativeTime>=0
        ||Object.keys(g).sort().join()!=='beforePlate,relativeTime,version'||base.strike!==false)throw Error('Invalid original pitch ground-contact source');
      physical.groundContact=clone(g);physical.touchedGround=true;physical.bounced=true;physical.catchEligible=false;
    }
    if(override.bodyContact){
      const c=override.bodyContact;
      if(c.version!=='pitch-body-contact-v0.1'||c.touchedBatter!==true||c.attemptedAvoidance!==true||base.strike!==false
        ||!Number.isFinite(c.relativeTime)||c.relativeTime<0||override.groundContact)throw Error('Invalid original pitch body-contact source');
      physical.bodyContact=clone(c);
    }
    const targetAcceptance = base.pitchTacticalState?.pitcherResponse?.targetAcceptance ?? null;
    const acceptedTarget = targetAcceptance === null ? null : normalizeTargetIntent(targetAcceptance.targetIntent, base.intendedPitchClass, "tacticalTarget");
    if (targetAcceptance !== null && (!acceptedTarget || targetAcceptance.accepted !== true || targetAcceptance.acceptedPitchClass !== base.intendedPitchClass
      || targetAcceptance.stance !== "R" || state.context?.bats !== "R")) throw new Error("NATIVE_ACCEPTED_TARGET_INTENT_INVALID");
    const target = targetAcceptance !== null ? acceptedTarget : override.targetIntent || base.pitchTacticalState?.pitcherResponse?.targetLocation || null;
    const locationRealization = resolvePitchLocation({ targetIntent: target, intendedPitchClass: base.intendedPitchClass,
      controlRealization: base.controlRealization, bats: state.context?.bats || "R", legacyLocation: physical.location });
    if (targetAcceptance !== null) {
      if (!locationRealization.targetIntent || locationRealization.targetSource === "legacyLocationFallback") throw new Error("NATIVE_ACCEPTED_TARGET_REALIZATION_UNAVAILABLE");
      __noteTargetRealized({ version: "native-accepted-target-realization/0.1", targetIntent: clone(acceptedTarget), resolved: clone(locationRealization) });
    }
    physical.location = locationRealization.location;
    const { location: realizedLocation, targetIntent, ...locationExecution } = locationRealization;
    const realizedRegion = targetIntent && locationExecution.targetError !== null ? decodePitchLocation(realizedLocation) : null;
    return {
      ...base,
      ...physical,
      pitchIntent: { pitchType: physical.pitchType, intendedPitchClass: base.intendedPitchClass },
      targetIntent,
      locationRealization: locationExecution,
      ...(realizedRegion ? { pitchLocationClass: realizedRegion.pitchLocationClass, strike: realizedRegion.strike } : {}),
      zone: (realizedRegion ? realizedRegion.strike : base.strike) ? "inZone" : "outOfZone",
      pitcherId: override.pitcherId || state?.context?.pitcherId || "opponent-pitcher",
      paIdentity: state?.paIdentity || "",
      count: { balls: Number(state?.balls) || 0, strikes: Number(state?.strikes) || 0 }
    };
  }

  function createPlateAppearanceIdentity(input = {}) {
    return [input.matchId || "match", input.paId || input.momentId || "pa", input.batterId || "player", input.inning || 0, input.half || ""].join("|");
  }

  function createPlateAppearanceState(input = {}) {
    const approachPackage = normalizeApproachPackage(input.approach);
    return deepFreeze({
      version: VERSION,
      paIdentity: input.paIdentity || createPlateAppearanceIdentity(input),
      batterId: input.batterId || "player",
      approach: approachPackage.approach,
      selectionProfile: approachPackage.selectionProfile,
      swingIntent: approachPackage.swingIntent,
      balls: Math.floor(clamp(input.balls, 0, 4, 0)),
      strikes: Math.floor(clamp(input.strikes, 0, 3, 0)),
      pitchNumber: Math.max(0, Math.floor(Number(input.pitchNumber) || 0)),
      pendingPitch: input.pendingPitch ? clone(input.pendingPitch) : null,
      pitchHistory: Array.isArray(input.pitchHistory) ? clone(input.pitchHistory).slice(-ABSOLUTE_PITCH_SAFETY_CAP) : [],
      tacticalSequenceHistory: PitcherCatcherTacticalIntegration
        ? clone(PitcherCatcherTacticalIntegration.normalizeSequenceHistory(input.tacticalSequenceHistory))
        : Array.isArray(input.tacticalSequenceHistory) ? clone(input.tacticalSequenceHistory).slice(-6) : [],
      completed: input.completed === true && !/Pending$/.test(input.result || ""),
      awaitingDefense: /Pending$/.test(input.result || ""),
      result: typeof input.result === "string" ? input.result : "",
      officialBallInPlayOutcome: input.officialBallInPlayOutcome ? clone(input.officialBallInPlayOutcome) : null,
      battedBallPhysicalTruth: BattedBallPhysical
        ? BattedBallPhysical.normalizeBattedBallPhysicalTruth(input.battedBallPhysicalTruth) : input.battedBallPhysicalTruth ? clone(input.battedBallPhysicalTruth) : null,
      resultApplied: input.resultApplied === true,
      safetyFallbackUsed: input.safetyFallbackUsed === true,
      context: clone(input.context || {}),
      pitcherRuntime: input.pitcherRuntime ? clone(input.pitcherRuntime) : null,
      batterAnticipation: input.batterAnticipation ? clone(input.batterAnticipation) : null,
      prePitchFrozenDistribution: input.prePitchFrozenDistribution ? clone(input.prePitchFrozenDistribution) : null,
      recognitionSummary: clone(input.recognitionSummary || { correct: 0, misread: 0, chaseRecognized: 0, hitterPitchRecognized: 0 }),
      swingExecutionSummary: clone(input.swingExecutionSummary || { swings: 0, takes: 0, whiffs: 0, fouls: 0, ballsInPlay: 0, hardContacts: 0 }),
      decisionQuality: input.decisionQuality || "none",
      executionQuality: input.executionQuality || "notApplicable"
    });
  }

  function normalizePlateAppearanceState(saved, fallback = {}) {
    if (!saved || typeof saved !== "object") return null;
    return createPlateAppearanceState({ ...fallback, ...clone(saved) });
  }

  function classifyPitchRoll(roll) {
    if (roll < 0.18) return "hitterPitch";
    if (roll < 0.45) return "competitiveStrike";
    if (roll < 0.65) return "edgeStrike";
    if (roll < 0.85) return "chasePitch";
    return "clearBall";
  }

  function generatePitchOpportunity(state, override = null) {
    if (override && PITCH_CLASSES.includes(override.pitchLocationClass)) {
      const profile = PITCH_CLASS_PROFILES[override.pitchLocationClass];
      return deepFreeze(completePitchTruth(state, override.pitchLocationClass, {
        pitchId: override.pitchId || `${state.paIdentity}|pitch-${state.pitchNumber + 1}`,
        pitchLocationClass: override.pitchLocationClass,
        pitchQuality: override.pitchQuality || (profile.attackability >= 0.75 ? "high" : profile.attackability >= 0.4 ? "competitive" : "low"),
        recognitionDifficulty: clamp(override.recognitionDifficulty, 0, 1, profile.recognitionDifficulty),
        attackability: clamp(override.attackability, 0, 1, profile.attackability),
        strike: override.strike === undefined ? profile.strike : override.strike === true,
        impression: override.impression || profile.impression,
        generatorAuthority: override.generatorAuthority || "deterministicFixtureOverride",
        intendedPitchClass: PITCH_CLASSES.includes(override.intendedPitchClass) ? override.intendedPitchClass : override.pitchLocationClass,
        controlRealization: override.controlRealization ? clone(override.controlRealization) : null,
        pitcherSequencingTrace: override.pitcherSequencingTrace ? clone(override.pitcherSequencingTrace) : null
      }, override));
    }
    const pitchNumber = state.pitchNumber + 1;
    if (PitchSequencing && state.pitcherRuntime) {
      const recentPitchClasses = (state.pitchHistory || []).map(item => item.pitch?.pitchLocationClass).filter(item => PITCH_CLASSES.includes(item)).slice(-6);
      const tactical = PitcherCatcherTacticalIntegration ? PitcherCatcherTacticalIntegration.createTacticalPitchDecision({
        paIdentity: state.paIdentity,
        pitchIndex: pitchNumber,
        pitchIdentity: `${state.paIdentity}|pitch-${pitchNumber}`,
        balls: state.balls,
        strikes: state.strikes,
        recentPitchClasses,
        sequenceHistory: state.tacticalSequenceHistory,
        context: state.context,
        previousPAResult: state.pitcherRuntime.previousPAResult,
        pitcherRuntime: state.pitcherRuntime,
        pitchTypeRequest: __validatedPitchTypeRequest(state.paIdentity,pitchNumber),
        targetZoneRequest: __validatedTargetZoneRequest(state.paIdentity, pitchNumber),
        frozenDistribution: pitchNumber === 1 ? state.prePitchFrozenDistribution : null
      }) : null;
      const decision = tactical?.pitchDecision || PitchSequencing.createPitchDecision({
        paIdentity: state.paIdentity, pitchNumber, balls: state.balls, strikes: state.strikes, recentPitchClasses,
        previousPAResult: state.pitcherRuntime.previousPAResult, scoringPosition: Boolean(state.context?.scoringPosition),
        highLeverage: Boolean(state.context?.highLeverage), pitcherRuntime: state.pitcherRuntime,
        frozenDistribution: pitchNumber === 1 ? state.prePitchFrozenDistribution : null
      });
      const pitchLocationClass = decision.actualPitchClass;
      const profile = PITCH_CLASS_PROFILES[pitchLocationClass];
      const realization = decision.controlRealization;
      return deepFreeze(completePitchTruth(state, pitchLocationClass, {
        pitchId: `${state.paIdentity}|pitch-${pitchNumber}`,
        pitchLocationClass,
        pitchQuality: realization.realizationQuality === "heldTarget" ? "high" : realization.realizationQuality === "adjacentDrift" ? "competitive" : "missedTarget",
        recognitionDifficulty: round(clamp(profile.recognitionDifficulty + realization.realizationDistance * 0.025)),
        attackability: round(clamp(profile.attackability)),
        strike: profile.strike,
        impression: profile.impression,
        generatorAuthority: "pitchSequencingCoreSprintA",
        intendedPitchClass: decision.intendedPitchClass,
        controlRealization: clone(realization),
        pitcherSequencingTrace: clone(decision.debugTrace),
        pitchTacticalState: tactical ? clone(tactical) : null
      }, {}));
    }
    const pitchLocationClass = classifyPitchRoll(deterministicUnit(state.paIdentity, `pitch-class|${pitchNumber}`));
    const profile = PITCH_CLASS_PROFILES[pitchLocationClass];
    const qualityRoll = deterministicUnit(state.paIdentity, `pitch-quality|${pitchNumber}`);
    return deepFreeze(completePitchTruth(state, pitchLocationClass, {
      pitchId: `${state.paIdentity}|pitch-${pitchNumber}`,
      pitchLocationClass,
      pitchQuality: qualityRoll > 0.68 ? "high" : qualityRoll > 0.3 ? "competitive" : "missedTarget",
      recognitionDifficulty: round(clamp(profile.recognitionDifficulty + (qualityRoll - 0.5) * 0.12)),
      attackability: round(clamp(profile.attackability + (qualityRoll - 0.5) * 0.1)),
      strike: profile.strike,
      impression: profile.impression,
      generatorAuthority: "legacyCompatibilityFallback",
      intendedPitchClass: pitchLocationClass,
      controlRealization: null,
      pitcherSequencingTrace: null
    }, {}));
  }

  function prepareNextPitch(state, override = null) {
    const normalized = normalizePlateAppearanceState(state);
    if (!normalized || normalized.completed || normalized.awaitingDefense || normalized.pendingPitch) return normalized;
    return createPlateAppearanceState({ ...clone(normalized), pendingPitch: generatePitchOpportunity(normalized, override) });
  }

  function getRecognitionScore(abilities = {}) {
    return round((Number(abilities.observe) || 0) * 0.45 + (Number(abilities.baseballIQ) || 0) * 0.35 + (Number(abilities.ballSense) || 0) * 0.2);
  }

  function getRecognitionResult(state, pitch, abilities = {}, overrideRoll) {
    const score = getRecognitionScore(abilities);
    const velocityPenalty = clamp((Number(pitch.velocity) - 82) / 30, 0, 1, 0) * 0.035;
    const movementPenalty = pitch.movement === "breaking" ? 0.025 : pitch.movement === "fading" ? 0.015 : 0;
    const qualityPenalty = pitch.pitchQuality === "high" ? 0.02 : 0;
    const countAdjustment = Number(state?.strikes) >= 2 ? 0.02 : Number(state?.balls) >= 3 ? 0.01 : 0;
    const accuracy = clamp(0.48 + score / 35 - pitch.recognitionDifficulty * 0.22 - velocityPenalty - movementPenalty - qualityPenalty + countAdjustment, 0.32, 0.96);
    const roll = Number.isFinite(Number(overrideRoll)) ? clamp(overrideRoll) : deterministicUnit(state.paIdentity, `recognition|${state.pitchNumber + 1}`);
    const correct = roll <= accuracy;
    const partial = !correct && roll <= Math.min(0.985, accuracy + 0.1);
    const late = !correct && !partial && Number(pitch.velocity) >= 88 && roll <= Math.min(0.995, accuracy + 0.2);
    const misreadMap = { hitterPitch: "competitiveStrike", competitiveStrike: "edgeStrike", edgeStrike: "chasePitch", chasePitch: "competitiveStrike", clearBall: "chasePitch" };
    const perceivedPitchClass = correct ? pitch.pitchLocationClass : partial ? misreadMap[pitch.pitchLocationClass] : misreadMap[pitch.pitchLocationClass];
    const actualRegion = decodePitchLocation(pitch.location);
    const perceivedLocation = ({ hitterPitch: "球往中央可攻擊區靠近", competitiveStrike: "球路接近好球帶", edgeStrike: "球壓向邊角", chasePitch: "球可能往好球帶外滑開", clearBall: "球看來明顯偏離好球帶" })[perceivedPitchClass];
    return deepFreeze({
      score,
      quality: score >= 12 ? "high" : score >= 6 ? "medium" : "low",
      accuracy: round(accuracy),
      recognitionChallenge: { velocity: round(velocityPenalty), movement: round(movementPenalty), pitchQuality: round(qualityPenalty), count: round(countAdjustment) },
      correct,
      recognitionState: correct ? "accurate" : partial ? "partial" : late ? "late" : "misread",
      perceivedPitchClass,
      perceivedPitch: {
        locationCue: perceivedLocation,
        region: correct && actualRegion ? { horizontal: actualRegion.horizontal, vertical: actualRegion.vertical, frame: actualRegion.frame } : null,
        velocityCue: Number(pitch.velocity) >= 88 ? "速度很快" : Number(pitch.velocity) >= 80 ? "速度中等" : "速度偏慢",
        movementCue: pitch.movement === "subtle" ? "軌跡看來較直" : "軌跡帶有變化",
        zoneCue: ["hitterPitch", "competitiveStrike"].includes(perceivedPitchClass) ? "看來可以攻擊" : perceivedPitchClass === "edgeStrike" ? "可能擦過邊角" : "可能離開好球帶"
      }
    });
  }

  function getSwingTendency(state, recognition) {
    const selectionProfile = ATTACK_WINDOWS[state.selectionProfile] ? state.selectionProfile : "balanced";
    const profile = ATTACK_WINDOWS[selectionProfile];
    const perceivedPitchClass = PITCH_CLASSES.includes(recognition?.perceivedPitchClass) ? recognition.perceivedPitchClass : "competitiveStrike";
    const baseTendency = profile[perceivedPitchClass] ?? 0.5;
    let tendency = baseTendency;
    const protectAdjusted = state.strikes === 2;
    if (protectAdjusted) {
      if (perceivedPitchClass === "hitterPitch") tendency = Math.max(tendency, 0.98);
      if (perceivedPitchClass === "competitiveStrike") tendency = Math.max(tendency, 0.94);
      if (perceivedPitchClass === "edgeStrike") tendency = Math.max(tendency, selectionProfile === "selective" ? 0.78 : 0.82);
      if (perceivedPitchClass === "chasePitch") tendency = Math.min(0.28, tendency + 0.1);
      if (perceivedPitchClass === "clearBall") tendency = Math.min(0.06, tendency + 0.02);
    }
    return deepFreeze({
      tendency: round(clamp(tendency)),
      baseTendency: round(baseTendency),
      protectAdjusted,
      perceivedPitchClass,
      attackWindow: ATTACK_WINDOW_LABELS[selectionProfile][perceivedPitchClass],
      semanticAuthority: "approachAttackWindow+recognition+count"
    });
  }

  function getContactProbability(state, pitch, abilities = {}, recognition = {}, swingIntentOverride = "") {
    const batting = Number(abilities.batting) || 0;
    const ballSense = Number(abilities.ballSense) || 0;
    const ability = clamp((batting * 0.65 + ballSense * 0.35) / 15);
    const swingIntent = swingIntentOverride || state.swingIntent;
    const intentModifier = swingIntent === "contact" ? 0.14 : swingIntent === "power" ? -0.1 : 0;
    const recognitionModifier = recognition.correct ? 0.04 : -0.08;
    return round(clamp(0.2 + pitch.attackability * 0.46 + ability * 0.3 + intentModifier + recognitionModifier, 0.08, 0.97));
  }

  function getSwingExecutionProfile(state, pitch, abilities = {}, recognition = {}, decisionRoute = "contactSwing") {
    const route = PLATE_DECISION_ROUTES[decisionRoute] || PLATE_DECISION_ROUTES.contactSwing;
    const reaction = Number(abilities.reaction ?? abilities.ballSense) || 0;
    const batting = Number(abilities.batting) || 0;
    const ballSense = Number(abilities.ballSense) || 0;
    const velocityChallenge = clamp((Number(pitch.velocity) - 72) / 30);
    const movementChallenge = pitch.movement === "subtle" ? 0.18 : pitch.movement === "fading" ? 0.48 : 0.62;
    const qualityChallenge = pitch.pitchQuality === "high" ? 0.68 : pitch.pitchQuality === "competitive" ? 0.46 : 0.3;
    const recognitionModifier = recognition.correct ? 0.1 : recognition.recognitionState === "partial" ? 0 : recognition.recognitionState === "late" ? -0.12 : -0.16;
    const routeTimingModifier = route.swingIntent === "contact" ? 0.1 : route.swingIntent === "power" ? -0.11 : 0;
    const routeBatModifier = route.swingIntent === "contact" ? 0.12 : route.swingIntent === "power" ? -0.09 : 0;
    const timingWindow = clamp(0.42 + reaction / 30 + recognitionModifier + routeTimingModifier - velocityChallenge * 0.18 - qualityChallenge * 0.08, 0.08, 0.96);
    const batToBallWindow = clamp(0.34 + (batting * 0.7 + ballSense * 0.3) / 30 + recognitionModifier + routeBatModifier - movementChallenge * 0.14 - qualityChallenge * 0.08, 0.08, 0.97);
    const damageCeiling = clamp(0.45 + (Number(abilities.power) || 0) / 24 + (route.swingIntent === "power" ? 0.2 : route.swingIntent === "contact" ? -0.12 : 0), 0.2, 1);
    return deepFreeze({
      decisionRoute,
      swingIntent: route.swingIntent,
      timingWindow: round(timingWindow),
      batToBallWindow: round(batToBallWindow),
      damageCeiling: round(damageCeiling),
      challenges: { velocity: round(velocityChallenge), movement: round(movementChallenge), pitchQuality: round(qualityChallenge) }
    });
  }

  // Transitional downstream adapter. It may read canonical physical truth, but never writes or revises it.
  function resolveLegacyBallInPlayOutcome(state, pitch, abilities, recognition, physicalTruth, outcomeRoll) {
    const batting = Number(abilities.batting) || 0;
    const ballSense = Number(abilities.ballSense) || 0;
    const ability = clamp((batting * 0.65 + ballSense * 0.35) / 15);
    const intentQuality = state.swingIntent === "power" ? 0.14 : state.swingIntent === "contact" ? -0.09 : 0.04;
    const legacyFallbackQuality = clamp(pitch.attackability * 0.48 + ability * 0.36 + intentQuality + (recognition.correct ? 0.04 : -0.06));
    const physicalContactScore = Number(physicalTruth?.executionEvidence?.continuousContactScore);
    const quality = Number.isFinite(physicalContactScore) ? clamp(physicalContactScore) : legacyFallbackQuality;
    const roll = Number.isFinite(Number(outcomeRoll)) ? clamp(outcomeRoll) : deterministicUnit(state.paIdentity, `bip-outcome|${state.pitchNumber + 1}`);
    const outcomeIntentModifier = state.swingIntent === "power" ? 0.08 : state.swingIntent === "contact" ? -0.07 : 0.02;
    const resolved = clamp(0.25 + quality * 0.5 + outcomeIntentModifier + (roll - 0.5) * 0.7);
    let result = "out";
    if (resolved >= 0.91) result = "homeRun";
    else if (resolved >= 0.82) result = "triple";
    else if (resolved >= 0.68) result = "double";
    else if (resolved >= 0.46) result = "single";
    else if (state.context?.hasRunner && Number(state.context?.outs) < 2 && roll > 0.38) result = "productiveOut";
    return deepFreeze({ result, contactQuality: round(quality), resolvedContact: round(resolved), adapterAuthority: "legacyCompatibilityFallback", authority: "legacyCompatibilityFallback", resolutionMode: "legacyCompatibilityFallback" });
  }

  function resolveFairContactBallInPlay(state, pitch, abilities, recognition, options = {}) {
    const identity = `${state.paIdentity}|pitch-${state.pitchNumber + 1}`;
    const swingIntent = options.swingIntent || state.swingIntent;
    const physicalTruth = BattedBallPhysical ? BattedBallPhysical.resolveBattedBallPhysicalTruth({
      identity,
      actualPitch: pitch,
      recognition,
      action: "swing",
      contact: true,
      swingIntent,
      bats: abilities.bats || "R",
      abilities: { batting: abilities.batting, power: abilities.power },
      rolls: options.physicalRolls
    }) : null;
    const physicalOutcome = physicalTruth && typeof options.physicalOutcomeResolver === "function"
      ? options.physicalOutcomeResolver({ physicalTruth, state, pitch, abilities, recognition }) : null;
    let outcome;
    if (physicalOutcome?.result && /Pending$/.test(physicalOutcome.result)) {
      outcome = deepFreeze({ ...clone(physicalOutcome), adapterAuthority: physicalOutcome.authority || "physicalOutcomeResolver" });
    } else if (physicalTruth) {
      if (!OutcomeMapping) throw new Error("Physical BIP requires BattedBallOutcomeMapping");
      const official = OutcomeMapping.resolveOfficialBallInPlayOutcome({
        physicalTruth,
        defenseOutcome: physicalOutcome?.result ? { ...physicalOutcome, authority: physicalOutcome.authority || "physicalOutcomeResolver", settled: true, physicalIdentity: physicalTruth.identity } : physicalOutcome,
        rolls: { ...options.mappingRolls, ...(options.outcomeRoll !== undefined && options.mappingRolls?.hit === undefined ? { hit: options.outcomeRoll } : {}) }
      });
      outcome = deepFreeze({ ...official, adapterAuthority: official.authority,
        contactQuality: physicalTruth.executionEvidence.continuousContactScore, resolvedContact: official.trace.hitScore });
    } else outcome = resolveLegacyBallInPlayOutcome({ ...state, swingIntent }, pitch, abilities, recognition, null, options.outcomeRoll);
    return deepFreeze({ physicalTruth, outcome });
  }

  function summarizeQualities(state) {
    const history = state.pitchHistory || [];
    const decisionFit = history.map(item => {
      const perceivedPitchClass = item.recognition?.perceivedPitchClass || item.pitch?.pitchLocationClass;
      const profileState = { selectionProfile: item.selectionProfile || state.selectionProfile, strikes: Number(item.countBefore?.strikes) || 0 };
      const tendency = getSwingTendency(profileState, { perceivedPitchClass }).tendency;
      return item.action === "swing" ? tendency : 1 - tendency;
    });
    const decisionRatio = decisionFit.length ? decisionFit.reduce((sum, value) => sum + value, 0) / decisionFit.length : 0;
    const decisionQuality = decisionRatio >= 0.72 ? "strong" : decisionRatio >= 0.52 ? "acceptable" : decisionRatio >= 0.35 ? "questionable" : "poor";
    const execution = state.swingExecutionSummary;
    const executionQuality = execution.ballsInPlay > 0
      ? execution.hardContacts > 0 ? "strong" : "normal"
      : execution.swings > 0 && execution.whiffs / execution.swings <= 0.34 ? "normal" : "weak";
    return { decisionQuality, executionQuality };
  }

  function assertPitchResultIntegrity(event, terminalState = null) {
    if (!event) return true;
    const result = event.pitchResult;
    const contact = event.contact;
    if (result === "calledStrike" && (event.action !== "take" || contact !== null)) throw new Error("calledStrike requires take without contact");
    if (result === "ball" && (event.action !== "take" || contact !== null)) throw new Error("ball requires take without contact");
    if(result==='hitByPitch'&&(event.action!=='take'||!event.pitch.bodyContact||event.pitch.strike!==false||event.ballState!=='dead'))throw Error('hitByPitch requires original body contact, avoidance, take and dead ball');
    if (result === "swingingStrike" && (event.action !== "swing" || contact !== false)) throw new Error("swingingStrike requires a missed swing");
    if (["foul", "foulTip", "ballInPlay"].includes(result) && (event.action !== "swing" || contact !== true)) throw new Error(`${result} requires swing and contact`);
    if (terminalState?.result === "walk" && !(event.pitchResult === "ball" && Number(terminalState.balls) >= 4)) throw new Error("walk must terminate on ball four");
    if (terminalState?.result === "strikeout" && (!['calledStrike', 'swingingStrike', 'foulTip'].includes(event.pitchResult) || Number(terminalState.strikes) < 3)) throw new Error("strikeout must terminate on strike three");
    if(event.foulContact){CountLifecycle.validateFoul(event.foulContact);if(result==='foulTip'&&!event.foulContact.reception?.legallyCaught)throw Error('FOUL_TIP_WITHOUT_CATCH');}
    if (["out", "productiveOut", "single", "double", "triple", "homeRun"].includes(terminalState?.result) && event.pitchResult !== "ballInPlay") throw new Error("ball-in-play PA result requires terminal ballInPlay pitch");
    return true;
  }

  function resolveNextPitch(inputState, abilities = {}, options = {}) {
    let state = normalizePlateAppearanceState(inputState);
    if (!state || state.completed || state.awaitingDefense) return deepFreeze({ state, event: null, duplicate: Boolean(state?.completed), awaitingDefense: Boolean(state?.awaitingDefense) });
    if (!state.pendingPitch) state = prepareNextPitch(state, options.pitch || null);
    const pitch = state.pendingPitch;
    const countBefore = { balls: state.balls, strikes: state.strikes };
    const recognition = options.recognition ? deepFreeze(clone(options.recognition)) : getRecognitionResult(state, pitch, abilities, options.recognitionRoll);
    const swingProfile = getSwingTendency(state, recognition);
    const decisionRoll = Number.isFinite(Number(options.decisionRoll)) ? clamp(options.decisionRoll)
      : deterministicUnit(state.paIdentity, `swing-decision|${state.pitchNumber + 1}`);
    const safetyPitch = state.pitchNumber + 1 >= ABSOLUTE_PITCH_SAFETY_CAP;
    const explicitDecision = PLATE_DECISION_ROUTES[options.decisionRoute] ? options.decisionRoute : "";
    const decisionProfile = explicitDecision ? PLATE_DECISION_ROUTES[explicitDecision] : null;
    let action = safetyPitch ? "swing" : decisionProfile ? decisionProfile.action : decisionRoll < swingProfile.tendency ? "swing" : "take";
    const pitchSwingIntent = decisionProfile?.swingIntent || state.swingIntent;
    let pitchResult = "";
    let paResult = "";
    let contactQuality = null;
    let battedBallPhysicalTruth = null;
    let officialBallInPlayOutcome = null;
    let contact = null;
    let foulContact = null;
    const recognitionSummary = clone(state.recognitionSummary);
    recognitionSummary[recognition.correct ? "correct" : "misread"] += 1;
    if (recognition.correct && pitch.pitchLocationClass === "chasePitch") recognitionSummary.chaseRecognized += 1;
    if (recognition.correct && pitch.pitchLocationClass === "hitterPitch") recognitionSummary.hitterPitchRecognized += 1;
    const swingExecutionSummary = clone(state.swingExecutionSummary);
    let balls = state.balls;
    let strikes = state.strikes;
    if(pitch.bodyContact&&action==='take'){
      pitchResult='hitByPitch';paResult='hitByPitch';swingExecutionSummary.takes+=1;
    } else if (safetyPitch) {
      pitchResult = "ballInPlay";
      contact = true;
      swingExecutionSummary.swings += 1;
      swingExecutionSummary.ballsInPlay += 1;
      const bip = resolveFairContactBallInPlay(state, pitch, abilities, recognition, { ...options, swingIntent: pitchSwingIntent });
      paResult = bip.outcome.result;
      contactQuality = bip.outcome.contactQuality;
      battedBallPhysicalTruth = bip.physicalTruth;
      officialBallInPlayOutcome = bip.outcome;
      if (bip.outcome.contactQuality >= 0.72) swingExecutionSummary.hardContacts += 1;
    } else if (action === "take") {
      swingExecutionSummary.takes += 1;
      if (pitch.strike) {
        pitchResult = "calledStrike";
        strikes += 1;
      } else {
        pitchResult = "ball";
        balls += 1;
      }
    } else {
      swingExecutionSummary.swings += 1;
      const executionProfile = explicitDecision ? getSwingExecutionProfile(state, pitch, abilities, recognition, explicitDecision) : null;
      const contactProbability = getContactProbability(state, pitch, abilities, recognition, pitchSwingIntent);
      const contactRoll = Number.isFinite(Number(options.contactRoll)) ? clamp(options.contactRoll)
        : deterministicUnit(state.paIdentity, `contact|${state.pitchNumber + 1}`);
      const timingRoll = Number.isFinite(Number(options.timingRoll)) ? clamp(options.timingRoll) : contactRoll;
      const batToBallRoll = Number.isFinite(Number(options.batToBallRoll)) ? clamp(options.batToBallRoll) : contactRoll;
      const executionContact = executionProfile
        ? timingRoll <= executionProfile.timingWindow && batToBallRoll <= executionProfile.batToBallWindow
        : contactRoll <= contactProbability;
      if (!executionContact) {
        pitchResult = "swingingStrike";
        contact = false;
        swingExecutionSummary.whiffs += 1;
        strikes += 1;
      } else {
        const foulRate = pitchSwingIntent === "contact" ? 0.36 : pitchSwingIntent === "power" ? 0.18 : 0.25;
        const foulRoll = Number.isFinite(Number(options.foulRoll)) ? clamp(options.foulRoll)
          : deterministicUnit(state.paIdentity, `foul|${state.pitchNumber + 1}`);
        if (foulRoll < foulRate) {
          pitchResult = "foul";
          contact = true;
          swingExecutionSummary.fouls += 1;
          foulContact = CountLifecycle.foul({paIdentity:state.paIdentity,pitch,foulSample:foulRoll,foulRate,
            receiver:state.context.foulReceiver,policy:state.context.foulContactPolicy});
          if(foulContact.kind==='foulTip')pitchResult='foulTip';
          if (strikes < 2 || pitchResult==='foulTip') strikes += 1;
        } else {
          pitchResult = "ballInPlay";
          contact = true;
          swingExecutionSummary.ballsInPlay += 1;
          const bip = resolveFairContactBallInPlay(state, pitch, abilities, recognition, { ...options, swingIntent: pitchSwingIntent });
          paResult = bip.outcome.result;
          contactQuality = bip.outcome.contactQuality;
          battedBallPhysicalTruth = bip.physicalTruth;
          officialBallInPlayOutcome = bip.outcome;
          if (bip.outcome.contactQuality >= 0.72) swingExecutionSummary.hardContacts += 1;
        }
      }
    }
    if (!paResult && balls >= 4) paResult = "walk";
    if (!paResult && strikes >= 3) paResult = "strikeout";
    const safetyFallbackUsed = safetyPitch;
    const pitchNumber = state.pitchNumber + 1;
    const event = {
      pitchNumber,
      pitch,
      recognition,
      selectionProfile: state.selectionProfile,
      swingIntent: pitchSwingIntent,
      plateDecision: explicitDecision || null,
      protectAdjusted: swingProfile.protectAdjusted,
      swingTendency: swingProfile.tendency,
      attackWindow: swingProfile.attackWindow,
      swingDecisionAuthority: swingProfile.semanticAuthority,
      action,
      pitchResult,
      contact,
      contactQuality,
      ...(foulContact?{foulContact,contactType:foulContact.kind}:{}),
      ballState: ['foul','hitByPitch'].includes(pitchResult)?'dead':'live',
      runnersReturn: pitchResult==='foul',
      battedBallPhysicalTruth,
      officialBallInPlayOutcome,
      countBefore,
      countAfter: { balls: Math.min(4, balls), strikes: Math.min(3, strikes) },
      paResult
    };
    if (action === "swing") {
      const profile = getSwingExecutionProfile(state, pitch, abilities, recognition, explicitDecision || (pitchSwingIntent === "power" ? "powerSwing" : "contactSwing"));
      event.executionEvidence = {
        timing: { window: profile.timingWindow, roll: Number.isFinite(Number(options.timingRoll)) ? clamp(options.timingRoll) : Number.isFinite(Number(options.contactRoll)) ? clamp(options.contactRoll) : deterministicUnit(state.paIdentity, `contact|${state.pitchNumber + 1}`) },
        batToBall: { window: profile.batToBallWindow, roll: Number.isFinite(Number(options.batToBallRoll)) ? clamp(options.batToBallRoll) : Number.isFinite(Number(options.contactRoll)) ? clamp(options.contactRoll) : deterministicUnit(state.paIdentity, `contact|${state.pitchNumber + 1}`) },
        contactQuality: { damageCeiling: profile.damageCeiling, realized: contact === true ? contactQuality : null },
        pitchChallenge: profile.challenges
      };
    }
    const tacticalFeedback = PitcherCatcherTacticalIntegration
      ? PitcherCatcherTacticalIntegration.recordPitchTacticalFeedback(pitch.pitchTacticalState, event) : null;
    if (tacticalFeedback) event.tacticalFeedback = clone(tacticalFeedback);
    const next = {
      ...clone(state), balls: Math.min(4, balls), strikes: Math.min(3, strikes), pitchNumber,
      pendingPitch: null, pitchHistory: [...state.pitchHistory, event], completed: Boolean(paResult), result: paResult,
      tacticalSequenceHistory: tacticalFeedback
        ? [...(state.tacticalSequenceHistory || []), clone(tacticalFeedback)].slice(-6)
        : clone(state.tacticalSequenceHistory || []),
      battedBallPhysicalTruth: battedBallPhysicalTruth || state.battedBallPhysicalTruth,
      officialBallInPlayOutcome: officialBallInPlayOutcome || state.officialBallInPlayOutcome,
      safetyFallbackUsed: state.safetyFallbackUsed || safetyFallbackUsed, recognitionSummary, swingExecutionSummary
    };
    const qualities = summarizeQualities(next);
    next.decisionQuality = qualities.decisionQuality;
    next.executionQuality = qualities.executionQuality;
    assertPitchResultIntegrity(event, next.completed ? next : null);
    return deepFreeze({ state: createPlateAppearanceState(next), event: deepFreeze(clone(event)), duplicate: false });
  }

  function simulatePlateAppearance(input = {}) {
    let state = input.state ? normalizePlateAppearanceState(input.state) : createPlateAppearanceState(input);
    const pitchSequence = Array.isArray(input.pitchSequence) ? input.pitchSequence : [];
    const pitchOptions = Array.isArray(input.pitchOptions) ? input.pitchOptions : [];
    let safety = 0;
    while (!state.completed && !state.awaitingDefense && safety < ABSOLUTE_PITCH_SAFETY_CAP) {
      const options = { ...(pitchOptions[safety] || {}) };
      if (pitchSequence[safety]) options.pitch = pitchSequence[safety];
      state = resolveNextPitch(state, input.abilities || {}, options).state;
      safety += 1;
    }
    return state;
  }

  function getPitchExecutionTrace(event = {}) {
    const pitch = event.pitch || {};
    return deepFreeze({ pitchIdentity: pitch.pitchId, pitchIntent: clone(pitch.pitchIntent || null),
      targetIntent: clone(pitch.targetIntent || null), targetSource: pitch.locationRealization?.targetSource || "legacyLocationFallback",
      command: pitch.controlRealization?.control ?? null, actualPitchClass: pitch.pitchLocationClass,
      actualLocation: pitch.location, targetError: pitch.locationRealization?.targetError ?? null,
      executionClassification: pitch.locationRealization?.executionClassification || "unmeasured",
      recognition: clone(event.recognition || null), batterResponse: event.action || null, pitchResult: event.pitchResult || null });
  }

  function completeHeldBallInPlay(inputState, candidate) {
    const state = normalizePlateAppearanceState(inputState);
    const context = candidate?.context;
    const last = state?.pitchHistory?.at(-1);
    const safe = candidate?.result === "single" && context?.coveragePolicy === "s2-safe-first-v1";
    if (!state?.awaitingDefense || state.resultApplied || !candidate?.closed || (candidate.result !== "out" && !safe)
      || candidate.version !== "match-vnext-execution-v0.1" || context?.paId !== state.paIdentity
      || context.physicalId !== state.battedBallPhysicalTruth?.identity || context.pitchId !== last?.pitch?.pitchId
      || last.battedBallPhysicalTruth?.identity !== context.physicalId || state.pendingPitch) {
      throw new Error("SAME_BALL_INVALID_HELD_COMPLETION");
    }
    if (safe) {
      globalThis.MatchVNextExecutionContract.validateCandidate(candidate, context, state.battedBallPhysicalTruth);
      if (state.context?.sameBallExecution?.coveragePolicy !== context.coveragePolicy
        || JSON.stringify(state.context.sameBallExecution.admission) !== JSON.stringify(context.admission)) {
        throw new Error("SAME_BALL_POLICY_ADMISSION_MISMATCH");
      }
    }
    const official = OutcomeMapping.resolveOfficialBallInPlayOutcome({ physicalTruth: state.battedBallPhysicalTruth,
      defenseOutcome: { result: candidate.result, settled: true, physicalIdentity: context.physicalId, authority: candidate.authority } });
    const history = clone(state.pitchHistory);
    history[history.length - 1] = { ...history.at(-1), paResult: official.result, officialBallInPlayOutcome: clone(official) };
    return createPlateAppearanceState({ ...clone(state), completed: true, result: official.result, pendingPitch: null,
      officialBallInPlayOutcome: { ...clone(official), executionCandidate: clone(candidate) }, pitchHistory: history });
  }

  function markResultApplied(state) {
    const normalized = normalizePlateAppearanceState(state);
    return normalized ? createPlateAppearanceState({ ...clone(normalized), resultApplied: true }) : null;
  }

  return deepFreeze({
    VERSION,
    PITCH_SEED_NAMESPACE,
    ABSOLUTE_PITCH_SAFETY_CAP,
    PITCH_CLASSES,
    PITCH_CLASS_PROFILES,
    APPROACH_PACKAGES,
    PLATE_DECISION_ROUTES,
    ATTACK_WINDOWS,
    SWING_TENDENCIES,
    stableHash,
    deterministicUnit,
    normalizeApproachPackage,
    createPlateAppearanceIdentity,
    createPlateAppearanceState,
    normalizePlateAppearanceState,
    generatePitchOpportunity,
    prepareNextPitch,
    getPitchExecutionTrace,
    normalizeTargetIntent,
    decodePitchLocation,
    getPitchVelocityBaseline,
    resolvePitchLocation,
    getRecognitionScore,
    getRecognitionResult,
    getSwingTendency,
    getContactProbability,
    getSwingExecutionProfile,
    summarizeQualities,
    resolveLegacyBallInPlayOutcome,
    resolveFairContactBallInPlay,
    assertPitchResultIntegrity,
    resolveNextPitch,
    simulatePlateAppearance,
    markResultApplied,
    completeHeldBallInPlay
  });
});
