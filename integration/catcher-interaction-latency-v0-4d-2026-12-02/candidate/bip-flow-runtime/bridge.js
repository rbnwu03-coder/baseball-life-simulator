'use strict';
const P=require('./provenance.cjs'),{J,check}=P;
function createBridge({onAppend=null}={}){const tickets=new WeakMap(),telemetry={rngCalls:0,eventAppends:0,nativePaCalls:0,lexicalPlayerReads:0};
  const isProfessional=m=>!!(m&&(m.professionalSource||m.matchContext?.matchOrigin==='professionalSeason'||m.rules?.domain==='professional'));
  const isActor=a=>a?.source==='professional-world-capability';
  function capability(a){check(isActor(a)&&a.capability?.actorId===a.id&&a.personId===a.capability.personId&&a.capabilityRevisionId===a.capability.capabilityRevisionId,'NATIVE_ACTOR_CAPABILITY_MISMATCH');
    check(J.equal(a.pitchingProfile,a.capability.raw.pitchingProfile)&&Object.entries(a.capability.raw.roster).every(([k,v])=>a[k]===v),'NATIVE_ACTOR_RAW_CAPABILITY_MISMATCH');return a.capability;}
  function rosterIssues(m,side){const expected=P.rosters(m.professionalSource)[side];return J.equal(m.rosters?.[side],expected)?[]:['professional-roster-capability-source-mismatch'];}
  function entity(m,actorId){const found=['home','away'].flatMap(side=>[...m.rosters[side].lineup,...m.rosters[side].bench]).filter(a=>a.id===actorId);check(found.length===1,'UNKNOWN_OR_AMBIGUOUS_NATIVE_ACTOR');capability(found[0]);return found[0];}
  function defender(m,side,position){check(rosterIssues(m,side).length===0,'PROFESSIONAL_DEFENSE_SOURCE_INVALID');const a=m.rosters[side].lineup.find(a=>a.defensivePosition===position);check(a,'PROFESSIONAL_ACTIVE_DEFENDER_REQUIRED');return a;}
  function assertTicket(m){check(tickets.has(m),'PROFESSIONAL_NATIVE_COMMAND_TICKET_REQUIRED');return true;}
  function noteRng(m,cursor,sample){assertTicket(m);const t=tickets.get(m);check(t.mode==='command'&&t.commandType==='advanceCompressedPlateAppearance'&&t.draws.length===0&&cursor===t.before.simulationCursor&&m.simulationCursor===cursor+1&&Number.isFinite(sample)&&sample>=0&&sample<1,'NATIVE_RNG_POLICY_VIOLATION');
    t.draws.push({seed:m.simulationSeed,cursorBefore:cursor,cursorAfter:m.simulationCursor,sample});telemetry.rngCalls++;}
  function bindEvent(m,e){assertTicket(m);const s=m.professionalSource,t=tickets.get(m),observed=P.lifecycle.frame(m),at=e.type==='sideChange'?observed:t.before.frame,roles=P.lifecycle.assignment(s,at),pitcher=entity(m,roles.pitcher),catcher=entity(m,roles.catcher),batter=entity(m,roles.batter);
    check(!e.professional&&!e.eventId,'NATIVE_EVENT_METADATA_MUST_BE_HOST_ISSUED');
    // queue owns its mutable ending; an appended historical event owns a detached witness.
    if(e.gameEnding)e.gameEnding=J.copy(e.gameEnding);
    e.eventId=[m.id,e.inning,e.half,e.sequence].join('|');e.pitcherId=pitcher.id;e.catcherId=catcher.id;
    e.professional={version:P.EVENT,sourceDigest:s.digest,scope:J.copy(s.scope),matchId:m.id,offenseClubId:m.rosters[m.offenseTeam].clubId,defenseClubId:m.rosters[m.defenseTeam].clubId,
      commandId:t.commandId,commandType:t.commandType,payloadDigest:t.payloadDigest,commandBefore:J.copy(t.before.frame),observed,...(['walkOff','gameEnd'].includes(e.type)?{ending:J.copy(e.gameEnding||m.gameEnding)}:{}),participants:{batter:J.copy(P.binding(s,batter.id)),pitcher:J.copy(P.binding(s,pitcher.id)),catcher:J.copy(P.binding(s,catcher.id)),...(e.runnerId?{runner:J.copy(P.binding(s,e.runnerId))}:{})},
      rng:{seed:m.simulationSeed,cursorBefore:t.before.simulationCursor,cursorAfter:m.simulationCursor,draws:J.copy(t.draws)}};
    P.validateEvent(s,e);telemetry.eventAppends++;
  }
  function withTicket(m,meta,fn){check(!tickets.has(m),'REENTRANT_NATIVE_COMMAND');const t={...meta,before:{frame:P.lifecycle.frame(m),simulationCursor:m.simulationCursor},draws:[]};tickets.set(m,t);try{return fn(t);}finally{tickets.delete(m);}}
  function afterEvent(m,e){assertTicket(m);if(onAppend)onAppend('after-native-append:'+e.type);}
  function protagonistStranded(m,terminal){const actor=m.professionalSource.actorBindings.find(b=>b.personId===m.professionalSource.protagonistPersonId);check(actor,'NATIVE_PROTAGONIST_BINDING_REQUIRED');return (terminal?.strandedRunnerIds||m.runners).includes(actor.actorId);}
  function validateCompletedEnding(m){return P.validateCompletedMatch(m);}
  function syncRunner(m){const b=m.professionalSource.actorBindings.find(b=>b.personId===m.professionalSource.protagonistPersonId);check(b,'NATIVE_PROTAGONIST_BINDING_REQUIRED');m.protagonistRunnerLocation=m.runners.indexOf(b.actorId);return m.protagonistRunnerLocation;}
  function captureCatcher(m){const a=defender(m,m.defenseTeam,'C'),c=capability(a);return J.freeze({id:a.id,position:'C',source:a.source,raw:{defense:a.defense,arm:a.arm,speed:a.speed},capabilities:{fielding:c.defense.fielding,catching:c.defense.catching,reaction:c.defense.reaction}});}
  return Object.freeze({isProfessional,isActor,capability,rosterIssues,entity,defender,assertTicket,noteRng,bindEvent,withTicket,afterEvent,protagonistStranded,validateCompletedEnding,syncRunner,captureCatcher,telemetry});
}
module.exports={createBridge};
