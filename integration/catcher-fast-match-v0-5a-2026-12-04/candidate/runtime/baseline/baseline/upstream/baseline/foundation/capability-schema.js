'use strict';
const {createHash}=require('node:crypto');
// JSON helpers only; no second World, person registry, or mutable owner.
const J=require('../shared/json-data.cjs');
const approved=J.freeze(require('./approved-test-sources.json'));
const VERSION='professional-capability/0.1',SOURCE_VERSION='professional-capability-source/0.1';
class CapabilityError extends Error{constructor(code){super(code);this.code=code;}}
const check=(ok,code)=>{if(!ok)throw new CapabilityError(code);};
const shape=(v,keys,code)=>check(v&&typeof v==='object'&&!Array.isArray(v)&&J.equal(Object.keys(v).sort(),keys.slice().sort()),code);
const id=v=>typeof v==='string'&&v.length>0&&v.length<=160&&!/\s/.test(v);
const text=v=>typeof v==='string'&&v.trim().length>0&&v.length<=512;
const digest=v=>createHash('sha256').update(JSON.stringify(J.canonical(v))).digest('hex');
const FIELDS=J.freeze({roster:['contact','power','speed','defense','arm','pitching'],
  pitchingProfile:['effectiveness','control','stuff'],skills:['batting','baseRunning','baseballIQ','catching','reaction','throwing','range','armStrength','blocking','gameCalling','control'],
  traits:['observe','ballSense','fitness','instinct','discipline'],handedness:['bats','throws']});
function validateData(data){J.validate(data);shape(data,Object.keys(FIELDS),'CAPABILITY_DATA_FIELDS_REQUIRED');
  for(const [group,keys]of Object.entries(FIELDS)){shape(data[group],keys,'CAPABILITY_GROUP_FIELDS_REQUIRED');if(group==='handedness')continue;
    const max=['roster','pitchingProfile'].includes(group)?10:20;
    check(keys.every(k=>typeof data[group][k]==='number'&&Number.isFinite(data[group][k])&&data[group][k]>=1&&data[group][k]<=max),'CAPABILITY_VALUE_OUT_OF_RANGE');}
  check(['R','L','S'].includes(data.handedness.bats)&&['R','L'].includes(data.handedness.throws),'INVALID_CAPABILITY_HANDEDNESS');
  check(data.pitchingProfile.effectiveness===data.roster.pitching,'PITCHING_QUALITY_SOURCE_CONFLICT');return true;}
function sourceDigest(body){const {contentSha256,...payload}=body;return digest(payload);}
function validateSourceBody(body,scope){J.validate(body);shape(body,['version','schemaVersion','sourceType','scale','scope','artifactRef','artifactVersion','artifactFileSha256','entries','contentSha256'],'INVALID_CAPABILITY_SOURCE');
  check(body.version===SOURCE_VERSION&&body.schemaVersion===VERSION,'UNSUPPORTED_CAPABILITY_SOURCE_VERSION');
  check(body.sourceType==='TEST_ONLY_FIXTURE'&&body.scale==='ENGINE_INTEGRATION_UNITS_NOT_LEAGUE_CALIBRATED','UNSUPPORTED_CAPABILITY_SOURCE_TYPE');
  check(J.equal(body.scope,scope),'CAPABILITY_SOURCE_SCOPE_MISMATCH');
  check(text(body.artifactRef)&&body.artifactRef.startsWith('TEST_ONLY:')&&text(body.artifactVersion),'INVALID_CAPABILITY_ARTIFACT_REFERENCE');
  check(/^[0-9a-f]{64}$/.test(body.artifactFileSha256)&&/^[0-9a-f]{64}$/.test(body.contentSha256)&&sourceDigest(body)===body.contentSha256,'CAPABILITY_SOURCE_DIGEST_MISMATCH');
  check(Array.isArray(body.entries)&&body.entries.length>0,'EMPTY_CAPABILITY_SOURCE');
  const policy=Object.hasOwn(approved.artifacts,body.artifactRef)?approved.artifacts[body.artifactRef]:null;
  check(policy&&policy.artifactVersion===body.artifactVersion&&policy.artifactFileSha256===body.artifactFileSha256,'UNAPPROVED_CAPABILITY_ARTIFACT');
  check(body.entries.length===Object.keys(policy.entries).length,'CAPABILITY_ARTIFACT_ENTRY_COVERAGE_REQUIRED');
  const people=new Set(),entries=new Set();for(const e of body.entries){shape(e,['sourceEntryId','personId','data'],'INVALID_CAPABILITY_SOURCE_ENTRY');
    check(id(e.sourceEntryId)&&id(e.personId)&&!people.has(e.personId)&&!entries.has(e.sourceEntryId),'DUPLICATE_CAPABILITY_SOURCE_SUBJECT');
    people.add(e.personId);entries.add(e.sourceEntryId);validateData(e.data);
    check(Object.hasOwn(policy.entries,e.sourceEntryId)&&policy.entries[e.sourceEntryId]===digest(e.data),'CAPABILITY_ARTIFACT_DATA_MISMATCH');}return true;}
function sourceReference(source,entry){return {capabilitySourceId:source.capabilitySourceId,sourceEntryId:entry.sourceEntryId,
  sourceType:source.body.sourceType,artifactRef:source.body.artifactRef,artifactVersion:source.body.artifactVersion,
  artifactFileSha256:source.body.artifactFileSha256,contentSha256:source.body.contentSha256};}
function latest(w,personId,sequence=w.calendar.clock.sequence){return w.capabilityRecords.filter(r=>r.personId===personId&&r.effectiveAt.sequence<=sequence).at(-1)||null;}
function requirePin(w,personId,capabilityRevisionId,at=w.calendar.clock){
  check(id(capabilityRevisionId),'CAPABILITY_REVISION_REQUIRED');
  const r=w.capabilityRecords.find(r=>r.capabilityRevisionId===capabilityRevisionId);
  check(r,'UNKNOWN_CAPABILITY_REVISION');check(r.personId===personId,'CAPABILITY_PERSON_PIN_MISMATCH');
  check(r.effectiveAt.sequence<=at.sequence&&latest(w,personId,at.sequence)?.capabilityRevisionId===capabilityRevisionId,'STALE_CAPABILITY_REVISION');return r;}
function validateWorldCapabilities(w){
  check(Array.isArray(w.capabilitySources)&&Array.isArray(w.capabilityRecords),'CAPABILITY_REGISTRIES_REQUIRED');
  const event=id=>w.calendar.events.find(e=>e.eventId===id),point=e=>({seasonDay:e.seasonDay,sequence:e.sequence});
  for(const s of w.capabilitySources){shape(s,['capabilitySourceId','body','admittedAt','eventId'],'INVALID_WORLD_CAPABILITY_SOURCE');validateSourceBody(s.body,w.scope);
    const e=event(s.eventId);check(e?.type==='admit-capability-source'&&e.refs.capabilitySourceId===s.capabilitySourceId&&J.equal(e.request.data.catalog,s.body)&&J.equal(s.admittedAt,point(e)),'CAPABILITY_SOURCE_EVENT_MISMATCH');
    for(const row of s.body.entries){const p=w.persons.find(p=>p.personId===row.personId);check(p&&event(p.createdEventId).sequence<=e.sequence,'UNKNOWN_CAPABILITY_PERSON');}
  }
  check(new Set(w.capabilitySources.map(s=>s.body.contentSha256)).size===w.capabilitySources.length,'DUPLICATE_CAPABILITY_SOURCE_CONTENT');
  const histories=new Map();let previousSequence=0;
  for(const r of w.capabilityRecords){shape(r,['personId','capabilityRevisionId','revision','schemaVersion','source','effectiveAt','eventId','data'],'INVALID_CAPABILITY_RECORD');
    const s=w.capabilitySources.find(s=>s.capabilitySourceId===r.source?.capabilitySourceId),row=s?.body.entries.find(x=>x.sourceEntryId===r.source?.sourceEntryId),e=event(r.eventId);
    check(s&&row&&row.personId===r.personId,'CAPABILITY_SOURCE_SUBJECT_MISMATCH');
    check(r.schemaVersion===VERSION&&J.equal(r.source,sourceReference(s,row))&&J.equal(r.data,row.data),'CAPABILITY_SOURCE_DATA_MISMATCH');validateData(r.data);
    check(e?.type==='revise-capability'&&e.sequence>previousSequence&&J.equal(r.effectiveAt,point(e))&&s.admittedAt.sequence<e.sequence,'CAPABILITY_EFFECTIVE_EVENT_MISMATCH');previousSequence=e.sequence;
    const count=histories.get(r.personId)||0;check(r.revision===count+1&&e.request.data.expectedCapabilityRevision===count,'INVALID_CAPABILITY_REVISION');histories.set(r.personId,r.revision);
    check(e.refs.personId===r.personId&&e.refs.capabilityRevisionId===r.capabilityRevisionId&&e.request.data.personId===r.personId&&e.request.data.capabilitySourceId===s.capabilitySourceId&&e.request.data.sourceEntryId===row.sourceEntryId,'CAPABILITY_EVENT_BINDING_MISMATCH');
  }
  for(const e of w.calendar.events){
    if(e.type==='admit-capability-source')check(w.capabilitySources.filter(s=>s.eventId===e.eventId).length===1,'MISSING_CAPABILITY_SOURCE_HISTORY');
    if(e.type==='revise-capability')check(w.capabilityRecords.filter(r=>r.eventId===e.eventId).length===1,'MISSING_CAPABILITY_REVISION_HISTORY');
  }return true;}
function validateCommand(type,d){if(type==='admit-capability-source'){shape(d,['catalog'],'INVALID_CAPABILITY_SOURCE_COMMAND');return;}
  shape(d,['personId','expectedCapabilityRevision','capabilitySourceId','sourceEntryId'],'INVALID_CAPABILITY_COMMAND');
  check(id(d.personId)&&id(d.capabilitySourceId)&&id(d.sourceEntryId)&&Number.isSafeInteger(d.expectedCapabilityRevision)&&d.expectedCapabilityRevision>=0,'INVALID_CAPABILITY_COMMAND');}
function executeCommand(w,d,e,next){
  if(e.type==='admit-capability-source'){
    validateSourceBody(d.catalog,w.scope);check(!w.capabilitySources.some(s=>s.body.contentSha256===d.catalog.contentSha256),'DUPLICATE_CAPABILITY_SOURCE_CONTENT');
    for(const row of d.catalog.entries)check(w.persons.some(p=>p.personId===row.personId),'UNKNOWN_CAPABILITY_PERSON');
    e.eventId=next('event');const capabilitySourceId=next('capability-source');e.refs={capabilitySourceId};
    w.capabilitySources.push({capabilitySourceId,body:J.copy(d.catalog),admittedAt:{seasonDay:e.seasonDay,sequence:e.sequence},eventId:e.eventId});
  }else{
    const s=w.capabilitySources.find(s=>s.capabilitySourceId===d.capabilitySourceId),row=s?.body.entries.find(row=>row.sourceEntryId===d.sourceEntryId);
    check(s&&row&&row.personId===d.personId,'CAPABILITY_SOURCE_SUBJECT_MISMATCH');
    const prior=latest(w,d.personId);check((prior?.revision||0)===d.expectedCapabilityRevision,'STALE_CAPABILITY_REVISION');
    check(!prior||!J.equal(prior.source,sourceReference(s,row)),'NO_CAPABILITY_SOURCE_CHANGE');
    e.eventId=next('event');const capabilityRevisionId=next('capability-revision');e.refs={personId:d.personId,capabilityRevisionId};
    w.capabilityRecords.push({personId:d.personId,capabilityRevisionId,revision:d.expectedCapabilityRevision+1,schemaVersion:VERSION,
      source:sourceReference(s,row),effectiveAt:{seasonDay:e.seasonDay,sequence:e.sequence},eventId:e.eventId,data:J.copy(row.data)});
  }
}
function project(w,entry,at){const r=requirePin(w,entry.personId,entry.capabilityRevisionId,at),d=r.data,x=d.roster;
  return J.freeze({version:'professional-actor-capability/0.1',actorId:entry.actorId,personId:entry.personId,
    membershipId:entry.membershipId,registrationId:entry.registrationId,registrationRevision:entry.registrationRevision,
    capabilityRevisionId:r.capabilityRevisionId,capabilityRevision:r.revision,schemaVersion:r.schemaVersion,effectiveAt:J.copy(r.effectiveAt),eventId:r.eventId,source:J.copy(r.source),
    raw:J.copy(d),offense:{contact:x.contact,power:x.power,speed:x.speed,discipline:Math.round((x.contact+x.speed)/2)},
    defense:{fielding:x.defense,reaction:x.defense,range:x.defense,arm:x.arm,throwing:x.arm,decision:Math.round((x.defense+x.contact)/2),catching:x.defense,mobility:x.speed},
    plateApproach:{observe:d.traits.observe,ballSense:d.traits.ballSense,baseballIQ:d.skills.baseballIQ,batting:d.skills.batting,power:x.power,bats:d.handedness.bats},
    pitching:{pitchingQuality:x.pitching,...J.copy(d.pitchingProfile),sequencingControl:Math.max(1,Math.min(20,d.pitchingProfile.control*2))},
    baserunning:{speed:x.speed,baseRunning:d.skills.baseRunning},
    tactical:{batting:x.contact,baseRunning:x.speed,baseballIQ:Math.round((x.contact+x.speed)/2),ballSense:d.traits.ballSense,reaction:d.skills.reaction},
    runtimeStateIncluded:false});}
module.exports=Object.freeze({VERSION,SOURCE_VERSION,FIELDS,CapabilityError,check,shape,id,digest,sourceDigest,validateData,validateSourceBody,
  sourceReference,latest,requirePin,validateWorldCapabilities,validateCommand,executeCommand,project});
