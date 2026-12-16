'use strict';

// Build a validation-only entry from the pinned Native source. It invokes the
// original preparation/recognition/contact/physical primitives and reuses the
// original event/state projection statements. It never invokes the PA resolver.
const {createHash} = require('node:crypto');
const sha = text => createHash('sha256').update(text).digest('hex');

function augmentNativeSource(raw) {
  const source = raw.replace(/\r\n?/g, '\n');
  const required = (needle, from = 0) => {
    const index = source.indexOf(needle, from);
    if (index < 0) throw Error('GROUND_VERIFY_SOURCE_ANCHOR:' + needle);
    return index;
  };
  const resolver = required('  function resolveNextPitch(inputState, abilities = {}, options = {}) {');
  const simulate = required('  function simulatePlateAppearance(input = {}) {', resolver);
  const statement = needle => {
    const start = required(needle, resolver);
    const end = required(';', start) + 1;
    if (end > simulate) throw Error('GROUND_VERIFY_STATEMENT_SCOPE:' + needle);
    return source.slice(start, end);
  };
  const summariesStart = required('    const recognitionSummary = clone(state.recognitionSummary);', resolver);
  const summariesEnd = required('    let balls = state.balls;', summariesStart);
  const summaries = source.slice(summariesStart, summariesEnd);
  const contactStart = required('      const executionProfile = explicitDecision ?', resolver);
  const contactEnd = required('      if (!executionContact) {', contactStart);
  const contact = source.slice(contactStart, contactEnd);
  const fairStart = required('    } else if (safetyPitch) {', resolver) + '    } else if (safetyPitch) {'.length;
  const fairEnd = required('    } else if (action === "take") {', fairStart);
  const fair = source.slice(fairStart, fairEnd);
  const projectionStart = required('    if (!paResult && balls >= 4) paResult = "walk";', fairEnd);
  const projectionEnd = source.lastIndexOf('\n  }', simulate);
  if (projectionEnd < projectionStart) throw Error('GROUND_VERIFY_PROJECTION_SCOPE');
  const projection = source.slice(projectionStart, projectionEnd);
  const validation = `
  function verifyGroundPitchPrimitives(inputState, abilities = {}) {
    if (!__groundVerificationActive()) throw Error("GROUND_VERIFY_PRIVATE_TICKET_REQUIRED");
    const options = {};
    let state = normalizePlateAppearanceState(inputState);
    if (!state || state.completed || state.awaitingDefense || state.pendingPitch || state.resultApplied)
      throw Error("GROUND_VERIFY_OPEN_PREFIX_REQUIRED");
    state = prepareNextPitch(state);
    const pitch = state.pendingPitch;
    const countBefore = { balls: state.balls, strikes: state.strikes };
${statement('    const recognition = options.recognition ?')}
${statement('    const swingProfile = getSwingTendency(')}
${statement('    const decisionRoll = ')}
${statement('    const safetyPitch = ')}
    if (safetyPitch) throw Error("GROUND_VERIFY_SAFETY_FALLBACK_FORBIDDEN");
${statement('    const explicitDecision = ')}
${statement('    const decisionProfile = ')}
${statement('    let action = ')}
${statement('    const pitchSwingIntent = ')}
    if (action !== "swing" || pitch.bodyContact) throw Error("GROUND_VERIFY_NATURAL_SWING_REQUIRED");
${contact}
    if (!executionContact) throw Error("GROUND_VERIFY_NATURAL_CONTACT_REQUIRED");
${statement('        const foulRate = ')}
${statement('        const foulRoll = ')}
    if (foulRoll < foulRate) throw Error("GROUND_VERIFY_FAIR_CONTACT_REQUIRED");
    let pitchResult = "", paResult = "", contactQuality = null;
    let battedBallPhysicalTruth = null, officialBallInPlayOutcome = null;
    let contact = null, foulContact = null;
${summaries}
    let balls = state.balls, strikes = state.strikes;
    // The shared original fair-contact projection is used only after the
    // original swing/contact/foul predicates above prove a natural fair ball.
    // This is not the safety branch; that branch was explicitly rejected.
    {${fair}
    }
    if (battedBallPhysicalTruth?.ballType !== "groundBall") throw Error("GROUND_VERIFY_FAIR_GROUND_REQUIRED");
${projection}
  }
  Object.defineProperty(globalThis, "__verifyGroundPitchPrimitives", {value:verifyGroundPitchPrimitives, writable:false, configurable:false});
`;
  const singleValidation = validation.replaceAll('verifyGroundPitchPrimitives','verifySinglePitchPrimitives').replace('if (battedBallPhysicalTruth?.ballType !== "groundBall") throw Error("GROUND_VERIFY_FAIR_GROUND_REQUIRED");','if (officialBallInPlayOutcome?.result !== "single" || officialBallInPlayOutcome.defenseConsumed !== false) throw Error("SINGLE_VERIFY_NATIVE_MAPPING_REQUIRED");');
  const exportAnchor = '  return deepFreeze({\n    VERSION,\n    PITCH_SEED_NAMESPACE,';
  if (source.split(exportAnchor).length !== 2) throw Error('GROUND_VERIFY_API_ANCHOR');
  let augmented = source.replace(exportAnchor, validation + singleValidation + '\n' + exportAnchor);
  for (const signature of ['  function resolveNextPitch(inputState, abilities = {}, options = {}) {',
    '  function simulatePlateAppearance(input = {}) {']) {
    if (augmented.split(signature).length !== 2) throw Error('GROUND_VERIFY_ENTRY_GUARD_ANCHOR');
    augmented = augmented.replace(signature, signature + '\n    if (__groundVerificationActive()) throw Error("GROUND_VERIFY_PA_PRODUCTION_FORBIDDEN");');
  }
  return {source:augmented, evidence:{version:'professional-ground-production-verifier/0.1', originalSourceSha256:sha(raw),
    validationEntrySha256:sha(validation), singleValidationEntrySha256:sha(singleValidation), originalProjectionSha256:sha(projection), originalFairContactStatementsSha256:sha(fair),
    originalContactPredicatesSha256:sha(contact), noResolveNextPitchOrSimulatePlateAppearance:true}};
}

module.exports = Object.freeze({augmentNativeSource});
