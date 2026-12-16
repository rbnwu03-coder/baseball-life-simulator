(function(root,factory){
  const cjs=typeof module==='object'&&module.exports;
  const api=factory(cjs?require('./professional-world.js'):root.ProfessionalCareerAuthority,cjs?require('../engine/competition-rules.js'):root.CompetitionRules);
  if(typeof module==='object'&&module.exports)module.exports=api;else root.ProfessionalMatchAdmission=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(A,CompetitionRules){
  'use strict';
  const C=require('./capability-schema.js');
  if(A?.VERSION!=='professional-career-authority-s4.1/0.3')throw Error('Professional World 0.3 authority required; no implicit migration');
  if(!CompetitionRules?.PROFESSIONAL_RULES_VERSION)throw Error('Professional competition rules required');
  const VERSION='professional-match-preparation/0.3',VALIDATOR='professional-match-admission-s4.1/0.3';
  const POSITIONS=Object.freeze(['P','C','1B','2B','3B','SS','LF','CF','RF']);
  const RULESET_VERSION=CompetitionRules.PROFESSIONAL_RULES_VERSION;
  const {copy,equal,freeze}=A.json;
  const check=(ok,code)=>{if(!ok)throw new A.AuthorityError(code);};
  const text=v=>typeof v==='string'&&v.trim().length>0&&v.length<=512;
  const id=v=>text(v)&&v.length<=160&&!/\s/.test(v);
  const shape=(v,keys,code)=>check(v&&typeof v==='object'&&!Array.isArray(v)&&equal(Object.keys(v).sort(),keys.slice().sort()),code);
  const unique=xs=>new Set(xs).size===xs.length;
  const last=p=>p.revisions.at(-1);
  const RULES=CompetitionRules.PROFESSIONAL_RULES;
  // Closed profile from the bounded source audit, not caller-supplied readiness flags.
  const HOST=freeze({version:'rules-host-seam-readiness-s3/0.1',nativeHead:'33abdcb151d0a6becef640aab778a87ce3cbec68',
    lifecycleCandidateHead:'2e9dbb6687c00419c59463922b2a6b1e2832cec0',professionalFactory:false,
    professionalRulesetAdmission:'regulation-readiness-only',professionalInputSeam:true,professionalRecordSourceAdmission:false,professionalRuntimePersistence:false});
  function schedule(w,scheduleEntryId){const s=w.schedule.find(x=>x.scheduleEntryId===scheduleEntryId);check(s,'UNKNOWN_SCHEDULE');return s;}
  function worldIds(w){return new Set([...Object.values(w.scope),w.season.seasonId,...w.capabilitySources.map(s=>s.capabilitySourceId),...w.capabilityRecords.map(r=>r.capabilityRevisionId),...w.persons.map(p=>p.personId),...w.clubs.map(c=>c.clubId),
    ...w.memberships.flatMap(m=>[m.membershipId,m.registration.registrationId]),...w.positions.map(p=>p.positionId),...w.appointments.map(a=>a.appointmentId),
    ...w.personalAuthorities.map(g=>g.grantId),...w.venues.map(v=>v.venueId),...w.rulesets.map(r=>r.rulesetId),...w.rosterRevisions.map(r=>r.rosterRevisionId),
    ...w.schedule.flatMap(s=>[s.scheduleEntryId,s.matchId]),...w.calendar.events.map(e=>e.eventId)]);}
  function allocate(w,provider,extra=[]){check(typeof provider==='function','HOST_ID_PROVIDER_REQUIRED');const used=worldIds(w);for(const x of extra)used.add(x);
    return kind=>{const x=provider(kind);check(id(x)&&!used.has(x),'DUPLICATE_OR_INVALID_HOST_ID');used.add(x);return x;};}
  function atPoint(w,at){shape(at,['seasonDay','sequence'],'INVALID_PREPARATION_TIME');const e=w.calendar.events[at.sequence-1];check(e&&equal(at,{seasonDay:e.seasonDay,sequence:e.sequence}),'INVALID_PREPARATION_TIME');}
  function active(m,seq){return m.from.sequence<=seq&&(m.until===null||seq<m.until.sequence);}
  function registrationAt(m,seq){return m.registration.revisions.filter(r=>r.at.sequence<=seq).at(-1);}
  function validateTeams(w,teams,at,{initial=false}={}){
    check(Array.isArray(teams)&&teams.length===2,'TWO_TEAMS_REQUIRED');const persons=[],actors=[],members=[];
    for(const t of teams){
      shape(t,['clubId','worldRosterRevisionId','entries','activeLineup','benchActorIds','removedActorIds'],'INVALID_TEAM_PLAN');
      check(w.clubs.some(c=>c.clubId===t.clubId),'UNKNOWN_CLUB');
      const snapshot=w.rosterRevisions.filter(r=>r.clubId===t.clubId&&r.at.sequence<=at.sequence).at(-1);
      check(snapshot&&snapshot.rosterRevisionId===t.worldRosterRevisionId,'WORLD_ROSTER_REVISION_MISMATCH');
      check(Array.isArray(t.entries)&&t.entries.length>=11,'COMPLETE_REGISTERED_ROSTER_REQUIRED');
      for(const e of t.entries){
        shape(e,['personId','membershipId','registrationId','registrationRevision','capabilityRevisionId','actorId','eligiblePositions','availability','eligibilitySourceRef'],'INVALID_ROSTER_ENTRY');
        const m=w.memberships.find(m=>m.membershipId===e.membershipId),p=w.persons.find(p=>p.personId===e.personId);
        check(m&&p&&m.personId===p.personId&&m.clubId===t.clubId&&active(m,at.sequence),'INVALID_MEMBERSHIP_ELIGIBILITY');
        C.requirePin(w,e.personId,e.capabilityRevisionId,at);
        const r=registrationAt(m,at.sequence);
        check(m.registration.registrationId===e.registrationId&&r?.revision===e.registrationRevision&&r.duty!=='staff','INVALID_PLAYER_REGISTRATION');
        check(snapshot.entries.some(x=>x.personId===p.personId&&x.membershipId===m.membershipId&&x.registrationId===e.registrationId),'PLAYER_NOT_IN_WORLD_ROSTER_REVISION');
        check(id(e.actorId)&&!worldIds(w).has(e.actorId),'INVALID_RESERVED_ACTOR_ID');
        check(Array.isArray(e.eligiblePositions)&&e.eligiblePositions.length>0&&unique(e.eligiblePositions)&&e.eligiblePositions.every(x=>POSITIONS.includes(x)),'INVALID_POSITION_QUALIFICATION');
        check(['available','unavailable'].includes(e.availability)&&text(e.eligibilitySourceRef),'INVALID_AVAILABILITY_AUTHORITY');
        persons.push(e.personId);actors.push(e.actorId);members.push(e.membershipId);
      }
      check(Array.isArray(t.activeLineup)&&t.activeLineup.length===9,'NINE_ACTIVE_ASSIGNMENTS_REQUIRED');
      const activeIds=[];
      for(const [i,a] of t.activeLineup.entries()){
        shape(a,['slot','actorId','position'],'INVALID_ACTIVE_ASSIGNMENT');const e=t.entries.find(e=>e.actorId===a.actorId);
        check(a.slot===i+1&&e&&e.availability==='available'&&e.eligiblePositions.includes(a.position),'ILLEGAL_ACTIVE_ASSIGNMENT');activeIds.push(a.actorId);
      }
      check(unique(activeIds)&&unique(t.activeLineup.map(a=>a.position))&&POSITIONS.every(pos=>t.activeLineup.some(a=>a.position===pos)),'ACTIVE_POSITION_COVERAGE_REQUIRED');
      check(Array.isArray(t.benchActorIds)&&Array.isArray(t.removedActorIds),'INVALID_BENCH_OR_REMOVED');
      const all=[...activeIds,...t.benchActorIds,...t.removedActorIds];
      check(unique(all)&&all.length===t.entries.length&&all.every(x=>t.entries.some(e=>e.actorId===x)),'ROSTER_PARTITION_MISMATCH');
      if(initial){check(t.removedActorIds.length===0,'INITIAL_REMOVED_ACTOR');
        for(const pos of ['P','C'])check(t.benchActorIds.some(x=>{const e=t.entries.find(e=>e.actorId===x);return e.availability==='available'&&e.eligiblePositions.includes(pos);}), 'PITCHER_CATCHER_RESERVES_REQUIRED');}
    }
    check(unique(teams.map(t=>t.clubId))&&unique(persons)&&unique(actors)&&unique(members),'DUPLICATE_MATCH_ROSTER_IDENTITY');
  }
  function changedTeams(teams,change){
    shape(change,['kind','clubId','outActorId','inActorId'],'INVALID_SUBSTITUTION_REQUEST');check(change.kind==='propose-substitution','INVALID_SUBSTITUTION_REQUEST');
    const next=copy(teams),t=next.find(t=>t.clubId===change.clubId);check(t,'UNKNOWN_CLUB');
    const slot=t.activeLineup.find(a=>a.actorId===change.outActorId),incoming=t.entries.find(e=>e.actorId===change.inActorId);
    check(slot&&t.benchActorIds.includes(change.inActorId)&&incoming&&incoming.availability==='available','SUBSTITUTION_REQUIRES_ACTIVE_AND_BENCH');
    check(incoming.eligiblePositions.includes(slot.position),'SUBSTITUTION_POSITION_INELIGIBLE');
    slot.actorId=change.inActorId;t.benchActorIds=t.benchActorIds.filter(x=>x!==change.inActorId);t.removedActorIds.push(change.outActorId);return next;
  }
  function validatePreparation(w,p){
    A.validateWorld(w);A.json.validate(p);shape(p,['version','scope','seasonId','scheduleEntryId','matchId','scheduleRevision','rulesetVersion','revisions'],'INVALID_PREPARATION_SHAPE');
    check(p.version===VERSION,'UNSUPPORTED_PREPARATION_VERSION');A.assertScope(w,p.scope);
    const s=schedule(w,p.scheduleEntryId);check(p.seasonId===w.season.seasonId&&p.matchId===s.matchId&&Number.isSafeInteger(p.scheduleRevision)&&p.scheduleRevision>0&&p.scheduleRevision<=s.revision,'PREPARATION_MATCH_SOURCE_MISMATCH');
    check(p.rulesetVersion===null||p.rulesetVersion===RULESET_VERSION,'UNKNOWN_PROVISIONAL_RULESET_VERSION');
    check(Array.isArray(p.revisions)&&p.revisions.length>0,'MISSING_PREPARATION_REVISIONS');const revisionIds=[];let prior=null;
    for(const [i,r] of p.revisions.entries()){
      shape(r,['revision','rosterRevisionId','at','sourceRef','change','teams'],'INVALID_PREPARATION_REVISION');atPoint(w,r.at);
      check(r.revision===i+1&&id(r.rosterRevisionId)&&!worldIds(w).has(r.rosterRevisionId)&&text(r.sourceRef),'INVALID_PREPARATION_REVISION');revisionIds.push(r.rosterRevisionId);
      const sr=s.revisions[p.scheduleRevision-1];check(Array.isArray(r.teams)&&sr.at.sequence<=r.at.sequence&&equal(r.teams.map(t=>t.clubId),[sr.homeClubId,sr.awayClubId]),'PREPARATION_SCHEDULE_SOURCE_MISMATCH');
      validateTeams(w,r.teams,r.at,{initial:i===0});
      if(i===0)check(equal(r.change,{kind:'prepare'}),'INVALID_INITIAL_PREPARATION');
      else if(r.change.kind==='refresh-capabilities'){check(r.at.sequence>prior.at.sequence,'CAPABILITY_REFRESH_REQUIRES_NEW_WORLD_POINT');check(equal(refreshedTeams(prior.teams,r.change.capabilityPins),r.teams),'CAPABILITY_REFRESH_HISTORY_MISMATCH');shape(r.change,['kind','capabilityPins'],'INVALID_CAPABILITY_REFRESH');}
      else{check(equal(prior.at,r.at),'PREPARATION_REFRESH_NOT_IMPLEMENTED');check(equal(changedTeams(prior.teams,r.change),r.teams),'SUBSTITUTION_HISTORY_MISMATCH');}
      prior=r;
    }
    check(unique(revisionIds)&&!revisionIds.some(x=>last(p).teams.some(t=>t.entries.some(e=>e.actorId===x))),'DUPLICATE_PREPARATION_ID');return true;
  }
  function createPreparation(w,{scope,scheduleEntryId,expectedScheduleRevision,rulesetVersion=null,sourceRef,teams,allocateId}={}){
    A.validateWorld(w);A.assertScope(w,scope);check(text(sourceRef),'PREPARATION_SOURCE_REQUIRED');A.json.validate(teams);
    const s=schedule(w,scheduleEntryId);check(s.revision===expectedScheduleRevision,'STALE_SCHEDULE_REVISION');
    const next=allocate(w,allocateId),plans=copy(teams);
    for(const t of plans){
      shape(t,['clubId','worldRosterRevisionId','entries','activeLineup','benchPersonIds'],'INVALID_TEAM_PLAN_INPUT');
      check(Array.isArray(t.entries)&&Array.isArray(t.activeLineup)&&Array.isArray(t.benchPersonIds),'INVALID_TEAM_PLAN_INPUT');
      for(const a of t.activeLineup)shape(a,['slot','personId','position'],'INVALID_ACTIVE_ASSIGNMENT_INPUT');
      for(const e of t.entries){
        shape(e,['personId','membershipId','registrationId','registrationRevision','capabilityRevisionId','eligiblePositions','availability','eligibilitySourceRef'],'INVALID_ROSTER_ENTRY_INPUT');
        const m=w.memberships.find(m=>m.membershipId===e.membershipId);
        check(m&&w.persons.some(p=>p.personId===e.personId)&&m.personId===e.personId&&m.clubId===t.clubId&&active(m,w.calendar.clock.sequence),'INVALID_MEMBERSHIP_ELIGIBILITY');
        e.actorId=next('runtime-actor-reservation');
      }
    }
    // Input active/bench references use personId, never names or array positions.
    for(const t of plans){t.activeLineup=t.activeLineup.map(a=>({slot:a.slot,actorId:t.entries.find(e=>e.personId===a.personId)?.actorId,position:a.position}));
      t.benchActorIds=t.benchPersonIds.map(personId=>t.entries.find(e=>e.personId===personId)?.actorId);delete t.benchPersonIds;t.removedActorIds=[];}
    const p={version:VERSION,scope:copy(scope),seasonId:w.season.seasonId,scheduleEntryId:s.scheduleEntryId,matchId:s.matchId,scheduleRevision:s.revision,rulesetVersion,
      revisions:[{revision:1,rosterRevisionId:next('match-roster-revision'),at:copy(w.calendar.clock),sourceRef,change:{kind:'prepare'},teams:plans}]};
    validatePreparation(w,p);return freeze(p);
  }
  function proposeSubstitution(w,p,{scope,expectedRevision,sourceRef,clubId,outActorId,inActorId,allocateId}={}){
    validatePreparation(w,p);A.assertScope(w,scope);check(last(p).revision===expectedRevision,'STALE_PREPARATION_REVISION');check(equal(last(p).at,w.calendar.clock),'STALE_WORLD_POINT');check(text(sourceRef),'PREPARATION_SOURCE_REQUIRED');
    const change={kind:'propose-substitution',clubId,outActorId,inActorId},teams=changedTeams(last(p).teams,change),
      extra=[...p.revisions.map(r=>r.rosterRevisionId),...last(p).teams.flatMap(t=>t.entries.map(e=>e.actorId))],next=allocate(w,allocateId,extra),candidate=copy(p);
    candidate.revisions.push({revision:last(p).revision+1,rosterRevisionId:next('match-roster-revision'),at:copy(w.calendar.clock),sourceRef,change,teams});
    validatePreparation(w,candidate);return freeze(candidate);
  }
  function refreshedTeams(teams,pins){
    check(Array.isArray(pins),'CAPABILITY_PINS_REQUIRED');const expected=teams.flatMap(t=>t.entries.map(e=>e.actorId));
    for(const p of pins)shape(p,['actorId','capabilityRevisionId'],'INVALID_CAPABILITY_PIN');
    check(pins.length===expected.length&&unique(pins.map(p=>p.actorId))&&pins.every(p=>expected.includes(p.actorId)),'CAPABILITY_PIN_COVERAGE_REQUIRED');
    const next=copy(teams);for(const t of next)for(const e of t.entries)e.capabilityRevisionId=pins.find(p=>p.actorId===e.actorId).capabilityRevisionId;return next;
  }
  function refreshCapabilities(w,p,{scope,expectedRevision,sourceRef,capabilityPins,allocateId}={}){
    validatePreparation(w,p);A.assertScope(w,scope);check(last(p).revision===expectedRevision,'STALE_PREPARATION_REVISION');check(text(sourceRef),'PREPARATION_SOURCE_REQUIRED');
    check(w.calendar.clock.sequence>last(p).at.sequence,'CAPABILITY_REFRESH_REQUIRES_NEW_WORLD_POINT');
    const teams=refreshedTeams(last(p).teams,capabilityPins);validateTeams(w,teams,w.calendar.clock);
    const extra=[...p.revisions.map(r=>r.rosterRevisionId),...last(p).teams.flatMap(t=>t.entries.map(e=>e.actorId))],next=allocate(w,allocateId,extra),candidate=copy(p);
    candidate.revisions.push({revision:last(p).revision+1,rosterRevisionId:next('match-roster-revision'),at:copy(w.calendar.clock),sourceRef,
      change:{kind:'refresh-capabilities',capabilityPins:copy(capabilityPins)},teams});validatePreparation(w,candidate);return freeze(candidate);
  }
  function qualification(w,p,request){
    A.validateWorld(w);A.json.validate(request);shape(request,['scope','scheduleEntryId','expectedScheduleRevision','expectedRosterRevisionId'],'INVALID_ADMISSION_REQUEST');A.assertScope(w,request.scope);
    const s=schedule(w,request.scheduleEntryId),r=s.revisions.at(-1),reasons=[];
    const reject=code=>{if(!reasons.includes(code))reasons.push(code);};
    if(s.revision!==request.expectedScheduleRevision)reject('STALE_SCHEDULE_REVISION');
    if(r.status!=='confirmed')reject('SCHEDULE_NOT_CONFIRMED');
    if(r.scheduledDay!==w.calendar.clock.seasonDay)reject('OUTSIDE_SCHEDULE_DAY');
    let current=null;
    if(p===null)reject('COMPLETE_MATCH_ROSTER_REQUIRED');else{
      validatePreparation(w,p);current=last(p);
      if(p.scheduleEntryId!==s.scheduleEntryId||p.matchId!==s.matchId)reject('PREPARATION_FOR_DIFFERENT_MATCH');
      if(p.scheduleRevision!==s.revision)reject('PREPARATION_SCHEDULE_REVISION_STALE');
      if(current.rosterRevisionId!==request.expectedRosterRevisionId)reject('STALE_MATCH_ROSTER_REVISION');
      if(!equal(current.at,w.calendar.clock))reject('STALE_WORLD_POINT');
      for(const t of current.teams)for(const e of t.entries)if(C.latest(w,e.personId)?.capabilityRevisionId!==e.capabilityRevisionId)reject('CAPABILITY_REVISION_STALE');
      for(const t of current.teams)if(w.rosterRevisions.filter(x=>x.clubId===t.clubId).at(-1)?.rosterRevisionId!==t.worldRosterRevisionId)reject('WORLD_ROSTER_REVISION_STALE');
    }
    return {s,r,reasons,current};
  }
  function evaluateQualification(w,p,request){const {s,reasons,current}=qualification(w,p,request);return freeze({version:VALIDATOR,qualified:reasons.length===0,rejectionReasons:copy(reasons),scope:copy(w.scope),seasonId:w.season.seasonId,scheduleEntryId:s.scheduleEntryId,matchId:s.matchId,scheduleRevision:s.revision,rosterRevisionId:current?.rosterRevisionId||null,asOf:copy(w.calendar.clock)});}
  function describeAdmission(w,p,request){
    const {s,r,reasons,current}=qualification(w,p,request),reject=code=>{if(!reasons.includes(code))reasons.push(code);};
    const rulesetVersion=p?.rulesetVersion||null;
    if(!rulesetVersion)reject('EXECUTABLE_RULESET_MISSING');else reject('PROFESSIONAL_RULES_REGULATION_READINESS_ONLY');
    reject('PROFESSIONAL_MATCH_HOST_NOT_IMPLEMENTED');reject('PROFESSIONAL_RECORD_PROVENANCE_NOT_ADMITTED');reject('PROFESSIONAL_RUNTIME_SAVE_NOT_IMPLEMENTED');
    const bindings=current?current.teams.flatMap(t=>t.entries.map(e=>({clubId:t.clubId,personId:e.personId,membershipId:e.membershipId,registrationId:e.registrationId,
      actorId:e.actorId,bindingStatus:'RESERVED_NOT_INSTANTIATED',assignment:copy(t.activeLineup.find(a=>a.actorId===e.actorId)||null),
      availability:e.availability,removed:t.removedActorIds.includes(e.actorId)}))):[];
    return freeze({version:VALIDATOR,visibility:'INTERNAL_AUTHORITY_ONLY',...copy(w.scope),seasonId:w.season.seasonId,scheduleEntryId:s.scheduleEntryId,matchId:s.matchId,
      scheduleRevision:s.revision,homeClubId:r.homeClubId,awayClubId:r.awayClubId,venue:copy(w.venues.find(v=>v.venueId===r.venueId)),
      ruleset:{rulesetId:r.rulesetId,version:rulesetVersion,configuration:rulesetVersion?copy(RULES):null,executable:false},
      rosterRevisionId:current?.rosterRevisionId||null,rosterRevision:current?.revision||null,actorBindings:bindings,
      teams:current?current.teams.map(t=>({clubId:t.clubId,worldRosterRevisionId:t.worldRosterRevisionId,
        pitcher:copy(bindings.find(b=>b.clubId===t.clubId&&b.assignment?.position==='P')),catcher:copy(bindings.find(b=>b.clubId===t.clubId&&b.assignment?.position==='C')),
        activeLineup:copy(t.activeLineup),benchActorIds:copy(t.benchActorIds),removedActorIds:copy(t.removedActorIds)})):[],
      timeBoundary:{asOf:copy(w.calendar.clock),preparationAsOf:current?copy(current.at):null,scheduledDay:r.scheduledDay,policy:'CONFIRMED_SAME_DAY_EXACT_WORLD_POINT_AND_REVISIONS'},
      assignmentState:'FROZEN_PREPARATION_NOT_RUNTIME',
      provenance:{worldVersion:w.version,sourceBinding:copy(w.provenance.sourceBinding),worldSourceRef:w.provenance.creationSourceRef,
        preparationSourceRef:current?.sourceRef||null,readinessProfile:copy(HOST)},
      eligibility:{mayCreateMatch:false,rejectionReasons:reasons},runtimeHandshake:'NOT ATTEMPTED — prerequisite gates failed'});
  }
  function requireRuntimeAdmission(w,p,request){const d=describeAdmission(w,p,request);check(d.eligibility.mayCreateMatch,'PROFESSIONAL_MATCH_ADMISSION_BLOCKED');return d;}
  return Object.freeze({VERSION,VALIDATOR,POSITIONS,RULESET_VERSION,RULES,HOST,createPreparation,validatePreparation,proposeSubstitution,refreshCapabilities,evaluateQualification,describeAdmission,requireRuntimeAdmission});
});
