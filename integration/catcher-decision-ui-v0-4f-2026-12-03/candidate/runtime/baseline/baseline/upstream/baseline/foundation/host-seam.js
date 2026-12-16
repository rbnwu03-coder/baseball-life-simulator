(function(root,factory){
  const cjs=typeof module==='object'&&module.exports;
  const api=factory(cjs?require('./professional-world.js'):root.ProfessionalCareerAuthority,
    cjs?require('./professional-roster.js'):root.ProfessionalMatchAdmission,cjs?require('../engine/competition-rules.js'):root.CompetitionRules,
    cjs?require('../engine/match-context-foundation.js'):root.MatchContextFoundation);
  if(cjs)module.exports=api;else root.ProfessionalMatchHostSeam=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(A,Admission,Rules,Context){
  'use strict';
  const C=require('./capability-schema.js');
  const VERSION='professional-match-host-input/0.2';
  if(A?.VERSION!=='professional-career-authority-s4.1/0.3'||Admission?.VERSION!=='professional-match-preparation/0.3')throw Error('World 0.3 and preparation 0.3 required');
  const {copy,freeze,equal,canonical}=A.json;
  class SeamError extends Error{constructor(code,reasons=[]){super(code);this.code=code;this.reasons=reasons;}}
  const check=(ok,code)=>{if(!ok)throw new SeamError(code);};
  const blockers=freeze(['PROFESSIONAL_MATCH_FACTORY_NOT_CONNECTED','EVENT_GAMERECORD_SOURCE_NOT_ADMITTED',
    'PROFESSIONAL_SETTLEMENT_SINK_NOT_IMPLEMENTED','PROFESSIONAL_RUNTIME_SAVE_NOT_IMPLEMENTED','EXTRA_TIE_TIEBREAK_AND_INTERRUPTION_POLICIES_UNRESOLVED']);
  function requestShape(q){A.json.validate(q);check(q&&equal(Object.keys(q).sort(),['scope','scheduleEntryId','expectedScheduleRevision','expectedRosterRevisionId','sourceRef'].sort()),'INVALID_HOST_REQUEST');check(typeof q.sourceRef==='string'&&q.sourceRef.trim().length>0&&q.sourceRef.length<=512,'HOST_SOURCE_REQUIRED');}
  function qualificationRequest(q){const {sourceRef,...request}=q;return request;}
  function createHostSeam({owner}={}){
    check(owner&&typeof owner.inspect==='function','WORLD_OWNER_CAPABILITY_REQUIRED');
    // Retain one read capability, never another mutable world or its dispatch/save methods.
    const readOwner=owner.inspect.bind(owner);
    function compile(request){
      requestShape(request);const state=readOwner();
      check(state&&equal(Object.keys(state).sort(),['preparation','world']),'SINGLE_PREPARATION_WORLD_OWNER_REQUIRED');
      const {world:w,preparation:p}=state;A.validateWorld(w);A.assertScope(w,request.scope);
      const qualification=Admission.evaluateQualification(w,p,qualificationRequest(request));
      if(!qualification.qualified)throw new SeamError('PROFESSIONAL_QUALIFICATION_REJECTED',qualification.rejectionReasons);
      check(p.rulesetVersion===Rules.PROFESSIONAL_RULES_VERSION,'PREPARATION_RULES_VERSION_MISMATCH');
      const entry=w.schedule.find(s=>s.scheduleEntryId===request.scheduleEntryId),revision=entry.revisions.at(-1),roster=p.revisions.at(-1);
      const selection={ruleSetId:revision.rulesetId,version:p.rulesetVersion,definition:copy(Rules.PROFESSIONAL_RULES)},
        playerTeam=roster.teams.find(t=>t.entries.some(e=>e.personId===w.playerPersonId));check(playerTeam,'PLAYER_NOT_REGISTERED_FOR_MATCH');
      const matchContext=Context.createMatchContext({version:'professional-match-context/0.1',matchOrigin:'professionalSeason',scope:copy(w.scope),seasonId:w.season.seasonId,
        scheduleEntryId:entry.scheduleEntryId,scheduleRevision:entry.revision,matchId:entry.matchId,homeClubId:revision.homeClubId,awayClubId:revision.awayClubId,
        venueId:revision.venueId,rosterRevisionId:roster.rosterRevisionId,playerPersonId:w.playerPersonId,playerClubId:playerTeam.clubId,rulesetSelection:selection,sourceRef:request.sourceRef});
      const capturedRules=Rules.resolveMatchCompetitionRules(matchContext);Rules.assertProfessionalPath(capturedRules,'initialization',{inning:1,half:'上',outs:0,scores:{home:0,away:0}});
      const binding=t=>e=>({actorId:e.actorId,personId:e.personId,membershipId:e.membershipId,registrationId:e.registrationId,registrationRevision:e.registrationRevision,capabilityRevisionId:e.capabilityRevisionId,clubId:t.clubId,
        eligiblePositions:copy(e.eligiblePositions),availability:e.availability,qualificationSourceRef:e.eligibilitySourceRef,bindingStatus:'RESERVED_NOT_INSTANTIATED'});
      const actorBindings=roster.teams.flatMap(t=>t.entries.map(binding(t)));
      const actorCapabilities=roster.teams.flatMap(t=>t.entries.map(e=>C.project(w,e,roster.at)));
      const rosters=Object.fromEntries(['home','away'].map((side,i)=>{const t=roster.teams[i],lookup=id=>{const e=t.entries.find(e=>e.actorId===id);return {id:e.actorId,playerId:e.personId,personId:e.personId,membershipId:e.membershipId,registrationId:e.registrationId,capabilityRevisionId:e.capabilityRevisionId,capability:copy(actorCapabilities.find(a=>a.actorId===e.actorId))};};
        return [side,{clubId:t.clubId,teamId:t.clubId,worldRosterRevisionId:t.worldRosterRevisionId,
          lineup:t.activeLineup.map(a=>({...lookup(a.actorId),slot:a.slot,defensivePosition:a.position})),bench:t.benchActorIds.map(lookup),removedActorIds:copy(t.removedActorIds)}];}));
      const activeBattery=Object.fromEntries(['home','away'].map(side=>[side,{pitcherActorId:rosters[side].lineup.find(a=>a.defensivePosition==='P').id,
        catcherActorId:rosters[side].lineup.find(a=>a.defensivePosition==='C').id}]));
      const stamp=JSON.stringify(canonical({qualification,actorBindings,sourceBinding:w.provenance.sourceBinding}));
      return freeze({version:VERSION,classification:'READINESS_ONLY_NOT_A_MATCH',worldVersion:w.version,worldAuthorityVersion:A.VERSION,preparationVersion:p.version,
        qualification,matchContext,capturedRules,regulationInnings:capturedRules.rules.regulationInnings,rosterRevisionId:roster.rosterRevisionId,rosters,activeBattery,actorBindings,actorCapabilities,
        protagonist:copy(actorBindings.find(a=>a.personId===w.playerPersonId)),
        firstComputationBoundary:{status:'NOT_ADMITTED',ownerStamp:stamp,worldPoint:copy(w.calendar.clock),scheduleRevision:entry.revision,rosterRevisionId:roster.rosterRevisionId},
        futureGameRecordSource:{version:'professional-record-source-reference/0.2',scope:copy(w.scope),seasonId:w.season.seasonId,scheduleEntryId:entry.scheduleEntryId,matchId:entry.matchId,
          scheduleRevision:entry.revision,rosterRevisionId:roster.rosterRevisionId,rulesetId:capturedRules.ruleSetId,rulesetVersion:capturedRules.rules.version,
          homeClubId:revision.homeClubId,awayClubId:revision.awayClubId,venueId:revision.venueId,actorBindings:copy(actorBindings),status:'REFERENCE_ONLY_NO_RESULT_ADMISSION'},
        runtimeGate:{status:'BLOCKED',mayInitialize:false,mayAdvance:false,mayCreateGameRecord:false,rejectionReasons:copy(blockers)}});
    }
    function verifyCurrent(request,compiled){
      const current=compile(request);check(compiled?.version===VERSION&&compiled.firstComputationBoundary?.ownerStamp===current.firstComputationBoundary.ownerStamp&&equal(compiled,current),'HOST_INPUT_STALE_OR_ALTERED');return true;
    }
    function admitFirstComputation(request,compiled){verifyCurrent(request,compiled);throw new SeamError('PROFESSIONAL_RUNTIME_NOT_READY',copy(blockers));}
    return Object.freeze({compile,verifyCurrent,admitFirstComputation});
  }
  return Object.freeze({VERSION,SeamError,createHostSeam});
});
