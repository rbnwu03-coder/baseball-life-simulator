(function(root, factory) {
  const professional = typeof module === "object" && module.exports ? require("./professional-rules.js") : root.ProfessionalRules;
  const api = factory(professional);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MatchContextFoundation = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function(Professional) {
  "use strict";
  const VERSION = "match-context-v1";
  const ORIGINS = Object.freeze(["officialCompetition", "homeInvitationFriendly", "awayInvitationFriendly", "trainingCamp", "neutralFriendly", "developmentMatch"]);
  const VENUES = Object.freeze(["homeGround", "awayGround", "neutralVenue", "trainingVenue"]);
  const check = (ok, message) => { if (!ok) throw new Error(`Match context: ${message}`); };
  const freeze = value => { if (value && typeof value === "object") { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
  function hash(text) {
    let value = 2166136261;
    for (const char of text) { value ^= char.charCodeAt(0); value = Math.imul(value, 16777619); }
    return value >>> 0;
  }
  function createMatchContext(input = {}) {
    if (input.matchOrigin === "professionalSeason") return createProfessionalMatchContext(input);
    if (input.version) check(input.version === VERSION, "unsupported version");
    const matchId = String(input.matchId || "");
    const playerTeamId = String(input.playerTeamId || "");
    const opponentTeamId = String(input.opponentTeamId || "");
    check(matchId && playerTeamId && opponentTeamId && playerTeamId !== opponentTeamId, "match and distinct participant identities required");
    const matchOrigin = input.matchOrigin || "developmentMatch";
    check(ORIGINS.includes(matchOrigin), "unknown origin");
    const hostTeamId = input.hostContext?.hostTeamId || (matchOrigin === "homeInvitationFriendly" ? playerTeamId : matchOrigin === "awayInvitationFriendly" ? opponentTeamId : null);
    const venueType = input.venueContext?.type || (matchOrigin === "homeInvitationFriendly" ? "homeGround" : matchOrigin === "awayInvitationFriendly" ? "awayGround" : matchOrigin === "trainingCamp" ? "trainingVenue" : "neutralVenue");
    check(VENUES.includes(venueType), "unknown venue");
    const venueHost = input.venueContext?.hostTeamId || hostTeamId;
    if (venueType === "homeGround") check(venueHost === playerTeamId, "home ground must belong to player school");
    if (venueType === "awayGround") check(venueHost === opponentTeamId, "away ground must belong to opponent school");
    let homeTeamId = input.homeTeamId, awayTeamId = input.awayTeamId;
    let assignmentSource = input.assignmentSource, reasonCode = input.assignmentReason;
    if (homeTeamId || awayTeamId) {
      check(homeTeamId && awayTeamId, "explicit assignment requires both teams");
      assignmentSource = assignmentSource || "explicitAssignment";
      reasonCode = reasonCode || "providedHomeAway";
    } else if (input.legacyFallback === true) {
      homeTeamId = playerTeamId; awayTeamId = opponentTeamId;
      assignmentSource = "legacyFallback"; reasonCode = "historicalPlayerHome";
    } else if (["homeInvitationFriendly", "awayInvitationFriendly", "trainingCamp"].includes(matchOrigin)
      && (matchOrigin !== "trainingCamp" || venueType !== "neutralVenue") && [playerTeamId, opponentTeamId].includes(hostTeamId)) {
      homeTeamId = hostTeamId; awayTeamId = hostTeamId === playerTeamId ? opponentTeamId : playerTeamId;
      assignmentSource = "hostAssignment"; reasonCode = "hostDefaultsHome";
    } else {
      const key = JSON.stringify([VERSION, "assignment", matchId, input.seasonId || "", playerTeamId, opponentTeamId, input.assignmentSeed ?? 0]);
      homeTeamId = hash(key) % 2 === 0 ? playerTeamId : opponentTeamId;
      awayTeamId = homeTeamId === playerTeamId ? opponentTeamId : playerTeamId;
      assignmentSource = "fallback"; reasonCode = "deterministicIdentityAssignment";
    }
    check(homeTeamId !== awayTeamId, "home equals away");
    check([homeTeamId, awayTeamId].includes(playerTeamId), "player not in match");
    check((homeTeamId === playerTeamId ? awayTeamId : homeTeamId) === opponentTeamId, "opponent mismatch");
    const sourceDefaults = {officialCompetition:"competitionSchedule",homeInvitationFriendly:"matchInvitation",awayInvitationFriendly:"matchInvitation",trainingCamp:"trainingCampSchedule",neutralFriendly:"friendlySchedule",developmentMatch:"developmentFallback"};
    const provenance = JSON.parse(JSON.stringify(input.provenance || {}));
    provenance.source = provenance.source || (assignmentSource === "legacyFallback" ? "legacyFallback" : sourceDefaults[matchOrigin]);
    provenance.reasonCode = provenance.reasonCode || reasonCode;
    const result = {version:VERSION, matchId, matchOrigin, playerTeamId, opponentTeamId, homeTeamId, awayTeamId,
      hostContext: hostTeamId ? {hostTeamId} : {}, venueContext: {type:venueType, ...(venueHost ? {hostTeamId:venueHost} : {})},
      assignmentSource, assignmentReason:reasonCode, provenance};
    for (const key of ["seasonId", "assignmentSeed", "competitionEditionId", "scheduleEntryId", "campId"]) if (input[key] !== undefined) result[key] = input[key];
    return freeze(result);
  }
  function createProfessionalMatchContext(input) {
    check(Professional, "professional rules module required");
    const J=Professional.json;J.validate(input);
    const rawKeys=["version","matchOrigin","scope","seasonId","scheduleEntryId","scheduleRevision","matchId","homeClubId","awayClubId","venueId","rosterRevisionId","playerPersonId","playerClubId","rulesetSelection","sourceRef"];
    if(Object.hasOwn(input,'assignmentSource')){
      J.shape(input,[...rawKeys,'playerTeamId','opponentTeamId','homeTeamId','awayTeamId','assignmentSource','assignmentReason','provenance'],"INVALID_PROFESSIONAL_CONTEXT");
      const normalized=createProfessionalMatchContext(Object.fromEntries(rawKeys.map(k=>[k,input[k]])));
      check(J.equal(input,normalized),'professional context aliases mismatch');return normalized;
    }
    J.shape(input,rawKeys,"INVALID_PROFESSIONAL_CONTEXT");
    check(input.version==="professional-match-context/0.1"&&input.matchOrigin==="professionalSeason","unsupported professional context version");
    J.shape(input.scope,["worldId","careerId","saveSlotId"],"INVALID_PROFESSIONAL_SCOPE");
    const ids=[...Object.values(input.scope),input.seasonId,input.scheduleEntryId,input.matchId,input.homeClubId,input.awayClubId,input.venueId,input.rosterRevisionId,input.playerPersonId];
    check(ids.every(x=>typeof x==='string'&&x.length>0&&x.length<=160&&!/\s/.test(x))&&new Set(ids).size===ids.length,"professional identities required");
    check(Number.isSafeInteger(input.scheduleRevision)&&input.scheduleRevision>0&&[input.homeClubId,input.awayClubId].includes(input.playerClubId)&&typeof input.sourceRef==='string'&&input.sourceRef.trim().length>0,"invalid professional references");
    Professional.compile(input.rulesetSelection);
    // Explicit club IDs are also the existing calculation layer's team IDs.
    return freeze({...J.copy(input),playerTeamId:input.playerClubId,opponentTeamId:input.playerClubId===input.homeClubId?input.awayClubId:input.homeClubId,
      homeTeamId:input.homeClubId,awayTeamId:input.awayClubId,assignmentSource:'professionalSchedule',assignmentReason:'explicitProfessionalHost',
      provenance:{source:'professionalCareerWorld',sourceRef:input.sourceRef}});
  }
  function playerSide(context) { return context.playerTeamId === context.homeTeamId ? "home" : "away"; }
  function deriveBattingSide(context, half) {
    check(["上", "下"].includes(half), "invalid live half");
    const offenseTeam = half === "上" ? "away" : "home";
    return freeze({offenseTeam, defenseTeam:offenseTeam === "away" ? "home" : "away",
      battingTeamId:context[offenseTeam + "TeamId"], fieldingTeamId:context[(offenseTeam === "away" ? "home" : "away") + "TeamId"]});
  }
  return Object.freeze({VERSION, ORIGINS, VENUES, createMatchContext, createProfessionalMatchContext, normalizeMatchContext:createMatchContext,
    validateMatchContext(input) { try {createMatchContext(input); return {ok:true};} catch(error) {return {ok:false,reason:error.message};} },
    playerSide, isPlayerHome:context=>playerSide(context)==="home", isPlayerAway:context=>playerSide(context)==="away", deriveBattingSide});
});
