(function(root,factory){
  const api=factory(typeof module==='object'&&module.exports?require('./capability-schema.js'):root.ProfessionalCapabilitySchema);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.ProfessionalCareerAuthority=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C){
  'use strict';
  if(!C)throw Error('Capability schema required');
  const VERSION='professional-career-authority-s4.1/0.3',WORLD_VERSION='professional-career-world/0.3';
  const STATUSES=Object.freeze(['planned','confirmed','postponed','cancelled']);
  const TYPES=['register-person','rename-person','transfer-person','update-registration','replace-appointment',
    'grant-personal-authority','revoke-personal-authority','create-schedule','revise-schedule','advance-time','admit-capability-source','revise-capability'];
  class AuthorityError extends Error{constructor(code,path=''){super(code+(path?' at '+path:''));this.name='ProfessionalAuthorityError';this.code=code;this.path=path;}}
  const check=(ok,code,path)=>{if(!ok)throw new AuthorityError(code,path);};
  const text=v=>typeof v==='string'&&v.trim().length>0&&v.length<=512;
  const id=v=>text(v)&&v.length<=160&&!/\s/.test(v);
  const positive=v=>Number.isSafeInteger(v)&&v>0;
  function jsonData(v,seen=new Set(),depth=0){
    check(depth<50,'INVALID_JSON_DEPTH');
    if(v===null||typeof v==='string'||typeof v==='boolean')return;
    if(typeof v==='number'){check(Number.isFinite(v)&&!Object.is(v,-0),'INVALID_JSON_NUMBER');return;}
    check(v&&typeof v==='object'&&!seen.has(v),'INVALID_JSON_VALUE');
    const proto=Object.getPrototypeOf(v);
    check(Array.isArray(v)||proto===null||(Object.getPrototypeOf(proto)===null&&Object.getOwnPropertyDescriptor(proto,'constructor')?.value?.name==='Object'),'INVALID_JSON_OBJECT');
    seen.add(v);const keys=Reflect.ownKeys(v);
    for(const k of keys){
      if(Array.isArray(v)&&k==='length')continue;
      check(typeof k==='string','INVALID_JSON_KEY');
      const d=Object.getOwnPropertyDescriptor(v,k);check(d&&Object.hasOwn(d,'value')&&d.enumerable,'INVALID_JSON_DESCRIPTOR');
      jsonData(d.value,seen,depth+1);
    }
    if(Array.isArray(v)){
      check(keys.length===v.length+1,'INVALID_JSON_ARRAY');
      for(let i=0;i<v.length;i++)check(Object.hasOwn(v,i),'INVALID_JSON_ARRAY');
    }
    seen.delete(v);
  }
  const copy=v=>{jsonData(v);return JSON.parse(JSON.stringify(v));};
  const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
  const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
  const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
  const shape=(v,keys,code)=>check(v&&typeof v==='object'&&!Array.isArray(v)&&equal(Object.keys(v).sort(),keys.slice().sort()),code);
  const find=(rows,key,value,code)=>{const row=rows.find(r=>r[key]===value);check(row,code);return row;};
  const point=e=>({seasonDay:e.seasonDay,sequence:e.sequence});
  const active=(r,sequence)=>r.from.sequence<=sequence&&(r.until===null||sequence<r.until.sequence);
  const bindingKeys=['authorityVersion','catalogId','catalogVersion'];
  function validateBinding(b){shape(b,bindingKeys,'INVALID_SOURCE_BINDING');check(b.authorityVersion===VERSION&&text(b.catalogId)&&text(b.catalogVersion),'UNSUPPORTED_SOURCE_BINDING');return true;}
  function validateScope(s){shape(s,['worldId','careerId','saveSlotId'],'INVALID_SCOPE');check(Object.values(s).every(id)&&new Set(Object.values(s)).size===3,'INVALID_SCOPE');return true;}
  function assertScope(w,s){validateScope(s);check(equal(w.scope,s),'SCOPE_MISMATCH');}
  function allocator(allocateId,used){
    check(typeof allocateId==='function','HOST_ID_PROVIDER_REQUIRED');
    return kind=>{const value=allocateId(kind);check(id(value)&&!used.has(value),'DUPLICATE_OR_INVALID_HOST_ID',kind);used.add(value);return value;};
  }
  function issueScope(allocateId){const next=allocator(allocateId,new Set());return freeze({worldId:next('world'),careerId:next('career'),saveSlotId:next('save-slot')});}
  const idsIn=w=>[
    ...Object.values(w.scope),w.season.seasonId,...w.capabilitySources.map(s=>s.capabilitySourceId),...w.capabilityRecords.map(r=>r.capabilityRevisionId),...w.persons.map(r=>r?.personId),...w.clubs.map(r=>r?.clubId),
    ...w.memberships.flatMap(r=>[r?.membershipId,r?.registration?.registrationId]),...w.positions.map(r=>r?.positionId),
    ...w.appointments.map(r=>r?.appointmentId),...w.personalAuthorities.map(r=>r?.grantId),...w.venues.map(r=>r?.venueId),
    ...w.rulesets.map(r=>r?.rulesetId),...w.rosterRevisions.map(r=>r?.rosterRevisionId),...w.schedule.flatMap(r=>[r?.scheduleEntryId,r?.matchId]),...w.calendar.events.map(r=>r?.eventId)
  ];
  function rosterEntries(w,clubId,sequence){
    return w.memberships.filter(m=>m.clubId===clubId&&active(m,sequence)).map(m=>{
      const rev=m.registration.revisions.filter(r=>r.at.sequence<=sequence).at(-1);
      return {personId:m.personId,membershipId:m.membershipId,registrationId:m.registration.registrationId,duty:rev.duty,jerseyNumber:rev.jerseyNumber};
    }).sort((a,b)=>a.registrationId.localeCompare(b.registrationId));
  }
  function addRosterRevision(w,clubId,e,next){
    const revision=w.rosterRevisions.filter(r=>r.clubId===clubId).length+1;
    w.rosterRevisions.push({rosterRevisionId:next('roster-revision'),clubId,revision,at:point(e),eventId:e.eventId,entries:rosterEntries(w,clubId,e.sequence)});
  }
  const period=(e)=>({from:point(e),until:null,openedEventId:e.eventId,closedEventId:null});
  function closePeriod(r,e){r.until=point(e);r.closedEventId=e.eventId;}
  const registration=(registrationId,duty,jerseyNumber,e)=>({registrationId,duty,jerseyNumber,revisions:[{revision:1,duty,jerseyNumber,at:point(e),eventId:e.eventId}]});
  function createWorld({scope,sourceBinding,creationSourceRef,setup,allocateId}={}){
    validateScope(scope);validateBinding(sourceBinding);check(text(creationSourceRef),'CREATION_SOURCE_REQUIRED');jsonData(setup);
    shape(setup,['seasonLabel','playerRef','persons','clubs','memberships','positions','appointments','personalAuthorities','venues','rulesets'],'INVALID_NEW_GAME_SETUP');
    check(text(setup.seasonLabel)&&text(setup.playerRef),'INVALID_NEW_GAME_SETUP');
    for(const k of ['persons','clubs','memberships','positions','appointments','personalAuthorities','venues','rulesets'])check(Array.isArray(setup[k]),'INVALID_NEW_GAME_SETUP',k);
    check(setup.clubs.length>=2&&setup.persons.length>0&&setup.venues.length>0&&setup.rulesets.length>0,'INCOMPLETE_NEW_GAME_SETUP');
    const next=allocator(allocateId,new Set(Object.values(scope))),w={version:WORLD_VERSION,scope:copy(scope),
      provenance:{sourceBinding:copy(sourceBinding),creationSourceRef,idPolicy:'host-issued-once'},season:{seasonId:next('season'),label:setup.seasonLabel},
      playerPersonId:null,persons:[],clubs:[],memberships:[],positions:[],appointments:[],personalAuthorities:[],venues:[],rulesets:[],rosterRevisions:[],schedule:[],capabilitySources:[],capabilityRecords:[],
      calendar:{clock:{seasonDay:1,sequence:1},events:[]}};
    const e={eventId:next('event'),sequence:1,seasonDay:1,type:'world-created',sourceRef:creationSourceRef,request:null,refs:{}};w.calendar.events.push(e);
    function refs(rows,key){const map=new Map();for(const r of rows){check(text(r.ref)&&!map.has(r.ref),'DUPLICATE_SETUP_REFERENCE');map.set(r.ref,key(r));}return ref=>{check(map.has(ref),'UNKNOWN_SETUP_REFERENCE');return map.get(ref);};}
    const person=refs(setup.persons,r=>{shape(r,['ref','name','kind'],'INVALID_PERSON_SETUP');const p={personId:next('person'),name:r.name,initialKind:r.kind,createdEventId:e.eventId,nameHistory:[{revision:1,name:r.name,eventId:e.eventId,at:point(e)}]};w.persons.push(p);return p.personId;});
    const club=refs(setup.clubs,r=>{shape(r,['ref','name'],'INVALID_CLUB_SETUP');const c={clubId:next('club'),name:r.name,createdEventId:e.eventId};w.clubs.push(c);return c.clubId;});
    const member=refs(setup.memberships,r=>{shape(r,['ref','personRef','clubRef','duty','jerseyNumber'],'INVALID_MEMBERSHIP_SETUP');const m={membershipId:next('membership'),personId:person(r.personRef),clubId:club(r.clubRef),registration:registration(next('registration'),r.duty,r.jerseyNumber,e),...period(e)};w.memberships.push(m);return m.membershipId;});
    const position=refs(setup.positions,r=>{shape(r,['ref','clubRef','label','capabilities'],'INVALID_POSITION_SETUP');const p={positionId:next('position'),clubId:club(r.clubRef),label:r.label,capabilities:copy(r.capabilities),createdEventId:e.eventId};w.positions.push(p);return p.positionId;});
    for(const r of setup.appointments){shape(r,['positionRef','membershipRef'],'INVALID_APPOINTMENT_SETUP');const m=find(w.memberships,'membershipId',member(r.membershipRef),'UNKNOWN_MEMBERSHIP');w.appointments.push({appointmentId:next('appointment'),positionId:position(r.positionRef),membershipId:m.membershipId,personId:m.personId,...period(e)});}
    for(const r of setup.personalAuthorities){shape(r,['grantorRef','granteeRef','resourceRef'],'INVALID_PERSONAL_AUTHORITY_SETUP');w.personalAuthorities.push({grantId:next('personal-grant'),grantorPersonId:person(r.grantorRef),granteePersonId:person(r.granteeRef),resourceRef:r.resourceRef,capability:'read-private-reference',...period(e)});}
    for(const r of setup.venues){shape(r,['ref','label','clubRef'],'INVALID_VENUE_SETUP');w.venues.push({venueId:next('venue'),label:r.label,clubId:r.clubRef===null?null:club(r.clubRef),createdEventId:e.eventId});}
    for(const r of setup.rulesets){shape(r,['ref','label'],'INVALID_RULESET_SETUP');w.rulesets.push({rulesetId:next('ruleset'),label:r.label,status:'reference-only-not-runtime-configured',createdEventId:e.eventId});}
    w.playerPersonId=person(setup.playerRef);
    for(const c of w.clubs)addRosterRevision(w,c.clubId,e,next);
    validateWorld(w);return freeze(w);
  }
  function validateWorld(w){
    jsonData(w);shape(w,['version','scope','provenance','season','playerPersonId','persons','clubs','memberships','positions','appointments','personalAuthorities','venues','rulesets','rosterRevisions','schedule','calendar','capabilitySources','capabilityRecords'],'INVALID_WORLD_SHAPE');
    check(w.version===WORLD_VERSION,'UNSUPPORTED_WORLD_VERSION');validateScope(w.scope);
    shape(w.provenance,['sourceBinding','creationSourceRef','idPolicy'],'INVALID_PROVENANCE');validateBinding(w.provenance.sourceBinding);
    check(text(w.provenance.creationSourceRef)&&w.provenance.idPolicy==='host-issued-once','INVALID_PROVENANCE');
    shape(w.season,['seasonId','label'],'INVALID_SEASON');check(id(w.season.seasonId)&&text(w.season.label),'INVALID_SEASON');
    for(const k of ['persons','clubs','memberships','positions','appointments','personalAuthorities','venues','rulesets','rosterRevisions','schedule','capabilitySources','capabilityRecords'])check(Array.isArray(w[k]),'INVALID_REGISTRY',k);
    check(w.persons.length>0&&w.clubs.length>=2&&w.venues.length>0&&w.rulesets.length>0,'INCOMPLETE_REGISTRIES');
    shape(w.calendar,['clock','events'],'INVALID_CALENDAR');shape(w.calendar.clock,['seasonDay','sequence'],'INVALID_CLOCK');
    check(positive(w.calendar.clock.seasonDay)&&positive(w.calendar.clock.sequence)&&Array.isArray(w.calendar.events)&&w.calendar.events.length===w.calendar.clock.sequence,'INVALID_EVENT_SEQUENCE');
    const events=w.calendar.events,initial=events[0];let previousDay=0;
    for(const [i,e] of events.entries()){
      shape(e,['eventId','sequence','seasonDay','type','sourceRef','request','refs'],'INVALID_EVENT');
      check(id(e.eventId)&&e.sequence===i+1&&positive(e.seasonDay)&&e.seasonDay>=previousDay&&text(e.sourceRef),'INVALID_EVENT_SEQUENCE');previousDay=e.seasonDay;
      if(i===0)check(e.type==='world-created'&&e.request===null&&equal(e.refs,{})&&e.seasonDay===1&&e.sourceRef===w.provenance.creationSourceRef,'INVALID_GENESIS_EVENT');
      else{validateRequest(e.request);assertScope(w,e.request.scope);check(e.type===e.request.type&&e.sourceRef===e.request.sourceRef&&e.request.expectedSequence===i,'INVALID_EVENT_REQUEST');
        if(e.type==='advance-time')check(e.seasonDay===e.request.data.seasonDay&&e.seasonDay>events[i-1].seasonDay,'INVALID_TIME_ADVANCE');
        else check(e.seasonDay===events[i-1].seasonDay,'UNDECLARED_TIME_ADVANCE');}
    }
    check(equal(point(events.at(-1)),w.calendar.clock),'CLOCK_EVENT_MISMATCH');
    const allIds=idsIn(w);check(allIds.every(id)&&new Set(allIds).size===allIds.length,'DUPLICATE_OR_INVALID_ID');
    const commands=events.slice(1).map(e=>e.request.commandId);check(new Set(commands).size===commands.length,'DUPLICATE_COMMAND_ID');
    const event=(eventId,types)=>{const e=find(events,'eventId',eventId,'MISSING_EVENT_REFERENCE');check(types.includes(e.type),'WRONG_EVENT_REFERENCE');return e;};
    const at=(p,e)=>check(equal(p,point(e)),'INVALID_EVENT_TIME');
    const interval=(r,openTypes,closeTypes)=>{const open=event(r.openedEventId,openTypes);at(r.from,open);
      if(r.until===null)check(r.closedEventId===null,'INVALID_PERIOD');else{const close=event(r.closedEventId,closeTypes);at(r.until,close);check(close.sequence>open.sequence,'INVALID_PERIOD');}};
    const person=v=>find(w.persons,'personId',v,'UNKNOWN_PERSON'),club=v=>find(w.clubs,'clubId',v,'UNKNOWN_CLUB');
    for(const p of w.persons){
      shape(p,['personId','name','initialKind','createdEventId','nameHistory'],'INVALID_PERSON');check(text(p.name)&&['player','staff'].includes(p.initialKind)&&Array.isArray(p.nameHistory)&&p.nameHistory.length>0,'INVALID_PERSON');
      const born=event(p.createdEventId,['world-created','register-person']);let seq=0;
      for(const [i,r] of p.nameHistory.entries()){shape(r,['revision','name','eventId','at'],'INVALID_PERSON_HISTORY');const e=event(r.eventId,i?['rename-person']:['world-created','register-person']);at(r.at,e);check(r.revision===i+1&&text(r.name)&&e.sequence>seq,'INVALID_PERSON_HISTORY');seq=e.sequence;
        if(i)check(e.refs.personId===p.personId&&e.request.data.personId===p.personId&&e.request.data.name===r.name&&r.name!==p.nameHistory[i-1].name,'PERSON_HISTORY_SOURCE_MISMATCH');else check(e.eventId===born.eventId,'PERSON_HISTORY_SOURCE_MISMATCH');}
      check(p.name===p.nameHistory.at(-1).name,'PERSON_NAME_MISMATCH');if(born.type==='register-person')check(born.refs.personId===p.personId&&born.request.data.name===p.nameHistory[0].name&&born.request.data.kind===p.initialKind,'PERSON_SOURCE_MISMATCH');
    }
    check(person(w.playerPersonId).initialKind==='player','INVALID_PLAYER_IDENTITY');
    for(const c of w.clubs){shape(c,['clubId','name','createdEventId'],'INVALID_CLUB');check(text(c.name),'INVALID_CLUB');event(c.createdEventId,['world-created']);}
    for(const m of w.memberships){
      shape(m,['membershipId','personId','clubId','registration','from','until','openedEventId','closedEventId'],'INVALID_MEMBERSHIP');person(m.personId);club(m.clubId);
      interval(m,['world-created','transfer-person'],['transfer-person']);check(event(person(m.personId).createdEventId,['world-created','register-person']).sequence<=m.from.sequence,'PERSON_NOT_YET_REGISTERED');const r=m.registration;
      shape(r,['registrationId','duty','jerseyNumber','revisions'],'INVALID_REGISTRATION');check(Array.isArray(r.revisions)&&r.revisions.length>0,'INVALID_REGISTRATION');let seq=0;
      for(const [i,v] of r.revisions.entries()){shape(v,['revision','duty','jerseyNumber','at','eventId'],'INVALID_REGISTRATION_REVISION');const e=event(v.eventId,i?['update-registration']:['world-created','transfer-person']);at(v.at,e);
        check(v.revision===i+1&&e.sequence>seq&&active(m,e.sequence)&&['catcher','pitcher','fielder','staff'].includes(v.duty)&&(v.jerseyNumber===null||text(v.jerseyNumber)),'INVALID_REGISTRATION_REVISION');seq=e.sequence;
        if(i){const prior=r.revisions[i-1];check(e.refs.membershipId===m.membershipId&&e.request.data.membershipId===m.membershipId,'REGISTRATION_SOURCE_MISMATCH');
          for(const k of ['duty','jerseyNumber'])check(v[k]===(Object.hasOwn(e.request.data.changes,k)?e.request.data.changes[k]:prior[k]),'REGISTRATION_SOURCE_MISMATCH');
          check(v.duty!==prior.duty||v.jerseyNumber!==prior.jerseyNumber,'NO_REGISTRATION_CHANGE');}
        else check(v.eventId===m.openedEventId,'REGISTRATION_SOURCE_MISMATCH');}
      check(r.duty===r.revisions.at(-1).duty&&r.jerseyNumber===r.revisions.at(-1).jerseyNumber,'REGISTRATION_LATEST_MISMATCH');
      const open=event(m.openedEventId,['world-created','transfer-person']);if(open.type==='transfer-person')check(open.refs.newMembershipId===m.membershipId&&open.refs.newRegistrationId===r.registrationId&&open.request.data.personId===m.personId&&open.request.data.clubId===m.clubId&&open.request.data.duty===r.revisions[0].duty&&open.request.data.jerseyNumber===r.revisions[0].jerseyNumber,'MEMBERSHIP_SOURCE_MISMATCH');
      if(m.closedEventId){const e=event(m.closedEventId,['transfer-person']);check(e.refs.oldMembershipId===m.membershipId&&e.request.data.personId===m.personId,'MEMBERSHIP_CLOSURE_MISMATCH');}
    }
    for(const p of w.persons){const rows=w.memberships.filter(m=>m.personId===p.personId).sort((a,b)=>a.from.sequence-b.from.sequence);
      for(let i=1;i<rows.length;i++)check(rows[i-1].until!==null&&rows[i-1].until.sequence<=rows[i].from.sequence,'OVERLAPPING_MEMBERSHIPS');}
    for(const p of w.positions){shape(p,['positionId','clubId','label','capabilities','createdEventId'],'INVALID_POSITION');club(p.clubId);event(p.createdEventId,['world-created']);
      check(text(p.label)&&Array.isArray(p.capabilities)&&p.capabilities.every(c=>['training:recommend','schedule:describe'].includes(c))&&new Set(p.capabilities).size===p.capabilities.length,'INVALID_POSITION_CAPABILITIES');}
    for(const a of w.appointments){shape(a,['appointmentId','positionId','membershipId','personId','from','until','openedEventId','closedEventId'],'INVALID_APPOINTMENT');
      interval(a,['world-created','replace-appointment'],['replace-appointment','transfer-person','update-registration']);
      const m=find(w.memberships,'membershipId',a.membershipId,'UNKNOWN_MEMBERSHIP'),p=find(w.positions,'positionId',a.positionId,'UNKNOWN_POSITION');
      check(m.personId===a.personId&&m.clubId===p.clubId&&active(m,a.from.sequence)
        &&(m.until===null||(a.until!==null&&a.until.sequence<=m.until.sequence)),'INVALID_APPOINTMENT_MEMBERSHIP');
      const heldRevisions=m.registration.revisions.filter(r=>r.at.sequence<=(a.until?.sequence??w.calendar.clock.sequence)&&r.at.sequence>=a.from.sequence);
      check(m.registration.revisions.filter(r=>r.at.sequence<=a.from.sequence).at(-1)?.duty==='staff'&&heldRevisions.every(r=>r.duty==='staff'||r.at.sequence===a.until?.sequence),'INVALID_APPOINTMENT_DUTY');
      const open=event(a.openedEventId,['world-created','replace-appointment']);if(open.type==='replace-appointment')check(open.refs.appointmentId===a.appointmentId&&open.request.data.membershipId===a.membershipId&&open.request.data.positionId===a.positionId,'APPOINTMENT_SOURCE_MISMATCH');
      if(a.closedEventId){const close=event(a.closedEventId,['replace-appointment','transfer-person','update-registration']);check(close.type==='replace-appointment'?close.request.data.positionId===a.positionId:close.type==='transfer-person'?close.refs.oldMembershipId===a.membershipId:close.request.data.membershipId===a.membershipId&&close.request.data.changes.duty!=='staff'&&Object.hasOwn(close.request.data.changes,'duty'),'APPOINTMENT_CLOSURE_MISMATCH');}
    }
    for(const p of w.positions){const rows=w.appointments.filter(a=>a.positionId===p.positionId).sort((a,b)=>a.from.sequence-b.from.sequence);for(let i=1;i<rows.length;i++)check(rows[i-1].until!==null&&rows[i-1].until.sequence<=rows[i].from.sequence,'OVERLAPPING_APPOINTMENTS');}
    for(const g of w.personalAuthorities){shape(g,['grantId','grantorPersonId','granteePersonId','resourceRef','capability','from','until','openedEventId','closedEventId'],'INVALID_PERSONAL_AUTHORITY');
      person(g.grantorPersonId);person(g.granteePersonId);interval(g,['world-created','grant-personal-authority'],['revoke-personal-authority']);check(text(g.resourceRef)&&g.capability==='read-private-reference','INVALID_PERSONAL_AUTHORITY');
      for(const p of [g.grantorPersonId,g.granteePersonId])check(event(person(p).createdEventId,['world-created','register-person']).sequence<=g.from.sequence,'PERSON_NOT_YET_REGISTERED');
      const e=event(g.openedEventId,['world-created','grant-personal-authority']);if(e.type==='grant-personal-authority')check(e.refs.grantId===g.grantId&&e.request.data.grantorPersonId===g.grantorPersonId&&e.request.data.granteePersonId===g.granteePersonId&&e.request.data.resourceRef===g.resourceRef,'PERSONAL_AUTHORITY_SOURCE_MISMATCH');
      if(g.closedEventId)check(event(g.closedEventId,['revoke-personal-authority']).request.data.grantId===g.grantId,'PERSONAL_AUTHORITY_CLOSURE_MISMATCH');}
    for(const v of w.venues){shape(v,['venueId','label','clubId','createdEventId'],'INVALID_VENUE');check(text(v.label),'INVALID_VENUE');if(v.clubId!==null)club(v.clubId);event(v.createdEventId,['world-created']);}
    for(const r of w.rulesets){shape(r,['rulesetId','label','status','createdEventId'],'INVALID_RULESET');check(text(r.label)&&r.status==='reference-only-not-runtime-configured','INVALID_RULESET');event(r.createdEventId,['world-created']);}
    for(const c of w.clubs){const rows=w.rosterRevisions.filter(r=>r.clubId===c.clubId);check(rows.length>0,'MISSING_ROSTER_REVISION');let seq=0;
      for(const [i,r] of rows.entries()){shape(r,['rosterRevisionId','clubId','revision','at','eventId','entries'],'INVALID_ROSTER_REVISION');const e=event(r.eventId,['world-created','transfer-person','update-registration']);at(r.at,e);
        check(r.revision===i+1&&e.sequence>seq&&equal(r.entries,rosterEntries(w,c.clubId,e.sequence)),'ROSTER_REVISION_MISMATCH');seq=e.sequence;
        if(i===0)check(e===initial,'INVALID_INITIAL_ROSTER_REVISION');else check(e.refs.affectedClubIds?.includes(c.clubId),'ROSTER_REVISION_SOURCE_MISMATCH');}
    }
    for(const r of w.rosterRevisions)club(r.clubId);
    for(const s of w.schedule){
      shape(s,['scheduleEntryId','matchId','seasonId','revision','revisions'],'INVALID_SCHEDULE');check(s.seasonId===w.season.seasonId&&Array.isArray(s.revisions)&&s.revisions.length>0&&s.revision===s.revisions.length,'INVALID_SCHEDULE');let seq=0;
      for(const [i,r] of s.revisions.entries()){
        shape(r,['revision','eventId','at','scheduledDay','homeClubId','awayClubId','venueId','rulesetId','status','reason'],'INVALID_SCHEDULE_REVISION');
        const e=event(r.eventId,i?['revise-schedule']:['create-schedule']);at(r.at,e);check(r.revision===i+1&&e.sequence>seq,'INVALID_SCHEDULE_REVISION');seq=e.sequence;
        check(STATUSES.includes(r.status),'MATCH_RUNTIME_STATUS_GATE_CLOSED');club(r.homeClubId);club(r.awayClubId);check(r.homeClubId!==r.awayClubId,'SELF_OPPONENT');
        find(w.venues,'venueId',r.venueId,'UNKNOWN_VENUE');find(w.rulesets,'rulesetId',r.rulesetId,'UNKNOWN_RULESET');check(text(r.reason),'SCHEDULE_REASON_REQUIRED');
        check((r.scheduledDay===null&&['postponed','cancelled'].includes(r.status))||(positive(r.scheduledDay)&&r.scheduledDay>=r.at.seasonDay),'SCHEDULE_TIME_IN_PAST');
        check(e.refs.scheduleEntryId===s.scheduleEntryId&&e.refs.matchId===s.matchId,'SCHEDULE_SOURCE_MISMATCH');
        if(i){transition(s.revisions[i-1].status,r.status);const prior=s.revisions[i-1];for(const k of ['scheduledDay','homeClubId','awayClubId','venueId','rulesetId','status'])check(r[k]===(Object.hasOwn(e.request.data.changes,k)?e.request.data.changes[k]:prior[k]),'SCHEDULE_REVISION_SOURCE_MISMATCH');check(Object.keys(e.request.data.changes).some(k=>!equal(prior[k],r[k])),'NO_SCHEDULE_CHANGE');check(e.request.data.expectedRevision===i&&e.request.data.scheduleEntryId===s.scheduleEntryId,'STALE_SCHEDULE_HISTORY');}
        else{check(['planned','confirmed'].includes(r.status),'INVALID_INITIAL_SCHEDULE_STATUS');for(const k of ['scheduledDay','homeClubId','awayClubId','venueId','rulesetId','status'])check(r[k]===e.request.data[k],'SCHEDULE_CREATION_SOURCE_MISMATCH');}
        check(r.reason===e.request.data.reason,'SCHEDULE_REASON_MISMATCH');
      }
    }
    // A validated save cannot silently drop an entity or a roster revision that
    // an admitted identity/calendar command says it created.
    for(const e of events.slice(1)){
      const ref=e.refs,t=e.type;
      const keys={
        'register-person':['personId'],'rename-person':['personId'],
        'transfer-person':['oldMembershipId','newMembershipId','newRegistrationId','affectedClubIds'],
        'update-registration':['membershipId','affectedClubIds'],'replace-appointment':['appointmentId'],
        'grant-personal-authority':['grantId'],'revoke-personal-authority':['grantId'],
        'create-schedule':['scheduleEntryId','matchId'],'revise-schedule':['scheduleEntryId','matchId'],'advance-time':[],
        'admit-capability-source':['capabilitySourceId'],'revise-capability':['personId','capabilityRevisionId']}[t];shape(ref,keys,'INVALID_EVENT_REFS');
      if(t==='register-person')person(ref.personId);
      if(t==='rename-person')check(person(ref.personId).nameHistory.some(r=>r.eventId===e.eventId),'MISSING_PERSON_HISTORY');
      if(t==='transfer-person'||t==='update-registration'){
        check(Array.isArray(ref.affectedClubIds)&&ref.affectedClubIds.length>0&&new Set(ref.affectedClubIds).size===ref.affectedClubIds.length,'INVALID_AFFECTED_CLUBS');
        for(const c of ref.affectedClubIds)check(w.rosterRevisions.filter(r=>r.clubId===c&&r.eventId===e.eventId).length===1,'MISSING_ROSTER_REVISION');
        if(t==='transfer-person'){const old=find(w.memberships,'membershipId',ref.oldMembershipId,'MISSING_MEMBERSHIP'),m=find(w.memberships,'membershipId',ref.newMembershipId,'MISSING_MEMBERSHIP');check(old.closedEventId===e.eventId&&m.openedEventId===e.eventId&&equal(ref.affectedClubIds,[...new Set([old.clubId,m.clubId])]),'TRANSFER_HISTORY_MISMATCH');check(old.clubId!==m.clubId||old.registration.duty!==m.registration.revisions[0].duty,'NO_MEMBERSHIP_CHANGE');}
        else{const m=find(w.memberships,'membershipId',ref.membershipId,'MISSING_MEMBERSHIP');check(m.registration.revisions.some(r=>r.eventId===e.eventId)&&equal(ref.affectedClubIds,[m.clubId]),'MISSING_REGISTRATION_HISTORY');}
      }
      if(t==='replace-appointment')check(find(w.appointments,'appointmentId',ref.appointmentId,'MISSING_APPOINTMENT').openedEventId===e.eventId,'MISSING_APPOINTMENT');
      if(t.includes('personal-authority'))check(w.personalAuthorities.some(g=>g.grantId===ref.grantId&&(t.startsWith('grant-')?g.openedEventId:g.closedEventId)===e.eventId),'MISSING_PERSONAL_AUTHORITY');
      if(t.includes('schedule'))check(w.schedule.some(s=>s.scheduleEntryId===ref.scheduleEntryId&&s.matchId===ref.matchId&&s.revisions.some(r=>r.eventId===e.eventId)),'MISSING_SCHEDULE_HISTORY');
    }
    C.validateWorldCapabilities(w);
    return true;
  }
  function transition(before,after){
    check(STATUSES.includes(after),'MATCH_RUNTIME_STATUS_GATE_CLOSED');
    const allowed={planned:['planned','confirmed','cancelled'],confirmed:['confirmed','postponed','cancelled'],postponed:['postponed','confirmed','cancelled'],cancelled:[]};
    check(allowed[before]?.includes(after),'ILLEGAL_SCHEDULE_TRANSITION');
  }
  function validateRequest(r){
    shape(r,['scope','commandId','expectedSequence','sourceRef','type','data'],'INVALID_REQUEST');validateScope(r.scope);
    check(id(r.commandId)&&positive(r.expectedSequence)&&text(r.sourceRef)&&TYPES.includes(r.type),'INVALID_REQUEST');
    const fields={
      'register-person':['name','kind'],'rename-person':['personId','name'],'transfer-person':['personId','clubId','duty','jerseyNumber'],
      'update-registration':['membershipId','changes'],'replace-appointment':['positionId','membershipId'],
      'grant-personal-authority':['grantorPersonId','granteePersonId','resourceRef'],'revoke-personal-authority':['grantId'],
      'create-schedule':['scheduledDay','homeClubId','awayClubId','venueId','rulesetId','status','reason'],
      'revise-schedule':['scheduleEntryId','expectedRevision','changes','reason'],'advance-time':['seasonDay'],
      'admit-capability-source':['catalog'],'revise-capability':['personId','expectedCapabilityRevision','capabilitySourceId','sourceEntryId']};
    shape(r.data,fields[r.type],'INVALID_COMMAND_DATA');
    const d=r.data;
    if(['admit-capability-source','revise-capability'].includes(r.type))C.validateCommand(r.type,d);
    for(const k of ['personId','clubId','membershipId','positionId','grantorPersonId','granteePersonId','grantId','scheduleEntryId','homeClubId','awayClubId','venueId','rulesetId'])if(Object.hasOwn(d,k))check(id(d[k]),'INVALID_COMMAND_REFERENCE',k);
    if(Object.hasOwn(d,'name'))check(text(d.name),'INVALID_PERSON');
    if(Object.hasOwn(d,'kind'))check(['player','staff'].includes(d.kind),'INVALID_PERSON');
    if(Object.hasOwn(d,'duty'))check(['catcher','pitcher','fielder','staff'].includes(d.duty),'INVALID_REGISTRATION');
    if(Object.hasOwn(d,'jerseyNumber'))check(d.jerseyNumber===null||text(d.jerseyNumber),'INVALID_REGISTRATION');
    if(Object.hasOwn(d,'resourceRef'))check(text(d.resourceRef),'INVALID_PERSONAL_AUTHORITY');
    if(r.type==='update-registration'||r.type==='revise-schedule'){
      const allowed=r.type==='update-registration'?['duty','jerseyNumber']:['scheduledDay','homeClubId','awayClubId','venueId','rulesetId','status'];
      check(d.changes&&typeof d.changes==='object'&&!Array.isArray(d.changes)&&Object.keys(d.changes).length>0&&Object.keys(d.changes).every(k=>allowed.includes(k)),r.type==='update-registration'?'INVALID_REGISTRATION_PATCH':'INVALID_SCHEDULE_PATCH');
      if(Object.hasOwn(d.changes,'duty'))check(['catcher','pitcher','fielder','staff'].includes(d.changes.duty),'INVALID_REGISTRATION');
      if(Object.hasOwn(d.changes,'jerseyNumber'))check(d.changes.jerseyNumber===null||text(d.changes.jerseyNumber),'INVALID_REGISTRATION');
    }
    if(r.type.includes('schedule')){
      check(text(d.reason),'SCHEDULE_REASON_REQUIRED');
      if(r.type==='revise-schedule')check(positive(d.expectedRevision),'INVALID_SCHEDULE_REVISION');
      const value=r.type==='create-schedule'?d:d.changes;
      if(Object.hasOwn(value,'status'))check(STATUSES.includes(value.status),'MATCH_RUNTIME_STATUS_GATE_CLOSED');
      if(Object.hasOwn(value,'scheduledDay'))check(value.scheduledDay===null||positive(value.scheduledDay),'SCHEDULE_TIME_IN_PAST');
    }
    if(r.type==='advance-time')check(positive(d.seasonDay),'TIME_MUST_ADVANCE');
  }
  function execute(world,request,{allocateId}={}){
    validateWorld(world);jsonData(request);validateRequest(request);assertScope(world,request.scope);
    const previous=world.calendar.events.find(e=>e.request?.commandId===request.commandId);
    if(previous){check(equal(previous.request,request),'COMMAND_ID_CONFLICT');return freeze({created:false,eventId:previous.eventId,world});}
    check(request.expectedSequence===world.calendar.clock.sequence,'STALE_WORLD_SEQUENCE');
    const w=copy(world),d=request.data,seq=w.calendar.clock.sequence+1,next=allocator(allocateId,new Set(idsIn(w)));
    const e={eventId:null,sequence:seq,seasonDay:w.calendar.clock.seasonDay,type:request.type,sourceRef:request.sourceRef,request:copy(request),refs:{}};
    const person=v=>find(w.persons,'personId',v,'UNKNOWN_PERSON'),club=v=>find(w.clubs,'clubId',v,'UNKNOWN_CLUB');
    let affected=[];
    switch(request.type){
      case 'admit-capability-source':case 'revise-capability':C.executeCommand(w,d,e,next);break;
      case 'register-person':check(text(d.name)&&['player','staff'].includes(d.kind),'INVALID_PERSON');e.eventId=next('event');e.refs={personId:next('person')};w.persons.push({personId:e.refs.personId,name:d.name,initialKind:d.kind,createdEventId:e.eventId,nameHistory:[{revision:1,name:d.name,eventId:e.eventId,at:point(e)}]});break;
      case 'rename-person':{const p=person(d.personId);check(text(d.name)&&d.name!==p.name,'NO_PERSON_CHANGE');e.eventId=next('event');e.refs={personId:p.personId};p.name=d.name;p.nameHistory.push({revision:p.nameHistory.length+1,name:p.name,eventId:e.eventId,at:point(e)});break;}
      case 'transfer-person':{
        person(d.personId);club(d.clubId);const old=w.memberships.find(m=>m.personId===d.personId&&m.until===null);check(old,'ACTIVE_MEMBERSHIP_REQUIRED');
        check(d.clubId!==old.clubId||d.duty!==old.registration.duty,'NO_MEMBERSHIP_CHANGE');e.eventId=next('event');closePeriod(old,e);
        for(const a of w.appointments.filter(a=>a.membershipId===old.membershipId&&a.until===null))closePeriod(a,e);
        const m={membershipId:next('membership'),personId:old.personId,clubId:d.clubId,registration:registration(next('registration'),d.duty,d.jerseyNumber,e),...period(e)};w.memberships.push(m);
        affected=[...new Set([old.clubId,m.clubId])];e.refs={oldMembershipId:old.membershipId,newMembershipId:m.membershipId,newRegistrationId:m.registration.registrationId,affectedClubIds:affected};break;
      }
      case 'update-registration':{
        const m=find(w.memberships,'membershipId',d.membershipId,'UNKNOWN_MEMBERSHIP');check(m.until===null,'MEMBERSHIP_NOT_CURRENT');
        check(d.changes&&Object.keys(d.changes).length>0&&Object.keys(d.changes).every(k=>['duty','jerseyNumber'].includes(k)),'INVALID_REGISTRATION_PATCH');
        const r=m.registration,v={duty:d.changes.duty??r.duty,jerseyNumber:Object.hasOwn(d.changes,'jerseyNumber')?d.changes.jerseyNumber:r.jerseyNumber};
        check(v.duty!==r.duty||v.jerseyNumber!==r.jerseyNumber,'NO_REGISTRATION_CHANGE');e.eventId=next('event');r.duty=v.duty;r.jerseyNumber=v.jerseyNumber;r.revisions.push({revision:r.revisions.length+1,...v,eventId:e.eventId,at:point(e)});
        if(v.duty!=='staff')for(const a of w.appointments.filter(a=>a.membershipId===m.membershipId&&a.until===null))closePeriod(a,e);
        affected=[m.clubId];e.refs={membershipId:m.membershipId,affectedClubIds:affected};break;
      }
      case 'replace-appointment':{
        const p=find(w.positions,'positionId',d.positionId,'UNKNOWN_POSITION'),m=find(w.memberships,'membershipId',d.membershipId,'UNKNOWN_MEMBERSHIP');
        check(m.until===null&&m.clubId===p.clubId&&m.registration.duty==='staff','INVALID_APPOINTMENT_MEMBERSHIP');
        const old=w.appointments.find(a=>a.positionId===p.positionId&&a.until===null);check(!old||old.membershipId!==m.membershipId,'NO_APPOINTMENT_CHANGE');
        e.eventId=next('event');if(old)closePeriod(old,e);const a={appointmentId:next('appointment'),positionId:p.positionId,membershipId:m.membershipId,personId:m.personId,...period(e)};w.appointments.push(a);e.refs={appointmentId:a.appointmentId};break;
      }
      case 'grant-personal-authority':{
        person(d.grantorPersonId);person(d.granteePersonId);check(text(d.resourceRef),'INVALID_PERSONAL_AUTHORITY');
        e.eventId=next('event');const g={grantId:next('personal-grant'),...copy(d),capability:'read-private-reference',...period(e)};w.personalAuthorities.push(g);e.refs={grantId:g.grantId};break;
      }
      case 'revoke-personal-authority':{const g=find(w.personalAuthorities,'grantId',d.grantId,'UNKNOWN_PERSONAL_AUTHORITY');check(g.until===null,'PERSONAL_AUTHORITY_ALREADY_CLOSED');e.eventId=next('event');closePeriod(g,e);e.refs={grantId:g.grantId};break;}
      case 'create-schedule':{
        check(['planned','confirmed'].includes(d.status),'INVALID_INITIAL_SCHEDULE_STATUS');
        e.eventId=next('event');const s={scheduleEntryId:next('schedule-entry'),matchId:next('match'),seasonId:w.season.seasonId,revision:1,revisions:[{revision:1,eventId:e.eventId,at:point(e),...copy(d)}]};w.schedule.push(s);e.refs={scheduleEntryId:s.scheduleEntryId,matchId:s.matchId};break;
      }
      case 'revise-schedule':{
        const s=find(w.schedule,'scheduleEntryId',d.scheduleEntryId,'UNKNOWN_SCHEDULE');check(s.revision===d.expectedRevision,'STALE_SCHEDULE_REVISION');
        const keys=Object.keys(d.changes||{});check(keys.length>0&&keys.every(k=>['scheduledDay','homeClubId','awayClubId','venueId','rulesetId','status'].includes(k)),'INVALID_SCHEDULE_PATCH');
        const prior=s.revisions.at(-1);transition(prior.status,Object.hasOwn(d.changes,'status')?d.changes.status:prior.status);check(keys.some(k=>!equal(prior[k],d.changes[k])),'NO_SCHEDULE_CHANGE');
        e.eventId=next('event');s.revision++;s.revisions.push({...copy(prior),...copy(d.changes),revision:s.revision,eventId:e.eventId,at:point(e),reason:d.reason});e.refs={scheduleEntryId:s.scheduleEntryId,matchId:s.matchId};break;
      }
      case 'advance-time':check(positive(d.seasonDay)&&d.seasonDay>w.calendar.clock.seasonDay,'TIME_MUST_ADVANCE');e.eventId=next('event');e.seasonDay=d.seasonDay;break;
    }
    w.calendar.events.push(e);w.calendar.clock=point(e);for(const c of affected)addRosterRevision(w,c,e,next);
    validateWorld(w);return freeze({created:true,eventId:e.eventId,world:freeze(w)});
  }
  function readPoint(w,at){if(at===undefined)return w.calendar.clock;shape(at,['seasonDay','sequence'],'INVALID_QUERY_TIME');check(positive(at.sequence)&&at.sequence<=w.calendar.clock.sequence&&equal(at,point(w.calendar.events[at.sequence-1])),'INVALID_QUERY_TIME');return at;}
  function describePerson(w,{scope,personId,at}={}){
    validateWorld(w);assertScope(w,scope);const p=find(w.persons,'personId',personId,'UNKNOWN_PERSON'),time=readPoint(w,at);
    const name=p.nameHistory.filter(r=>r.at.sequence<=time.sequence).at(-1);check(name,'PERSON_NOT_YET_REGISTERED');
    return freeze({scope:copy(w.scope),personId:p.personId,name:name.name,initialKind:p.initialKind,at:copy(time),
      memberships:w.memberships.filter(m=>m.personId===p.personId&&active(m,time.sequence)).map(m=>({membershipId:m.membershipId,clubId:m.clubId,registrationId:m.registration.registrationId,from:copy(m.from),until:copy(m.until),...copy(m.registration.revisions.filter(r=>r.at.sequence<=time.sequence).at(-1))})),
      appointments:copy(w.appointments.filter(a=>a.personId===p.personId&&active(a,time.sequence)))});
  }
  function hasPersonalAuthority(w,{scope,personId,grantId,at}={}){
    validateWorld(w);assertScope(w,scope);find(w.persons,'personId',personId,'UNKNOWN_PERSON');const time=readPoint(w,at),g=find(w.personalAuthorities,'grantId',grantId,'UNKNOWN_PERSONAL_AUTHORITY');
    return g.granteePersonId===personId&&active(g,time.sequence);
  }
  function describeMatchAdapter(w,{scope,scheduleEntryId,expectedRevision}={}){
    validateWorld(w);assertScope(w,scope);const s=find(w.schedule,'scheduleEntryId',scheduleEntryId,'UNKNOWN_SCHEDULE');check(expectedRevision===s.revision,'STALE_SCHEDULE_REVISION');
    const r=s.revisions.at(-1),rosters=[r.homeClubId,r.awayClubId].map(clubId=>copy(w.rosterRevisions.filter(x=>x.clubId===clubId).at(-1)));
    const scheduleEligible=r.status==='confirmed'&&r.scheduledDay>=w.calendar.clock.seasonDay;
    return freeze({version:'professional-match-adapter-descriptor/0.1',scope:copy(w.scope),seasonId:w.season.seasonId,scheduleEntryId:s.scheduleEntryId,matchId:s.matchId,
      scheduleRevision:s.revision,schedule:copy(r),asOf:copy(w.calendar.clock),rosters,rosterMeaning:'membership-registration-only-not-active-match-lineup',runtimeActorBindings:[],
      eligibility:{scheduleEligible,mayCreateRuntime:false,blockedBy:[...(scheduleEligible?[]:['SCHEDULE_NOT_CURRENT_CONFIRMED']),'PROFESSIONAL_MATCH_ADAPTER_NOT_IMPLEMENTED','ACTIVE_LINEUP_NOT_AUTHORIZED','RULESET_RUNTIME_NOT_CONFIGURED']},
      futureGameRecordSource:{authorityVersion:VERSION,worldVersion:WORLD_VERSION,scope:copy(w.scope),seasonId:w.season.seasonId,scheduleEntryId:s.scheduleEntryId,matchId:s.matchId,
        scheduleRevision:s.revision,homeClubId:r.homeClubId,awayClubId:r.awayClubId,venueId:r.venueId,rulesetId:r.rulesetId,rosterRevisionIds:rosters.map(x=>x.rosterRevisionId),
        contractStatus:'REFERENCE_ONLY_NO_RETURN_ADMISSION_IMPLEMENTED'},professionalMatchGate:'NOT IMPLEMENTED / NOT VERIFIED'});
  }
  return Object.freeze({VERSION,WORLD_VERSION,STATUSES,AuthorityError,issueScope,createWorld,validateWorld,validateScope,validateBinding,assertScope,execute,describePerson,hasPersonalAuthority,describeMatchAdapter,
    json:Object.freeze({validate:jsonData,copy,canonical,equal,freeze})});
});
