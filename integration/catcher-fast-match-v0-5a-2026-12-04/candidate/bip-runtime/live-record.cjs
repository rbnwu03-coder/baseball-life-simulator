'use strict';
// Process-private certification of a Record produced by the original append and
// scorer owners while consuming an admitted Native event-group capability.
const {P,J}=require('../runtime/baseline/baseline/upstream/baseline/portable-runtime.cjs').WorldResult;
const certificates=new WeakMap(),{check,hash}=P,{copy,equal,freeze}=J;
const Live=()=>require('./live-transaction.cjs');
function certify(token,record){const group=Live().readGroup(token),before=group.recordBefore||group.before.gameRecord;
 check(before&&equal(record.professionalEvents,[...before.professionalEvents,...group.events]),'LIVE_RECORD_GROUP_LEDGER_MISMATCH');
 check(equal(record.professionalEvents.slice(0,before.professionalEvents.length),before.professionalEvents),'LIVE_RECORD_REWROTE_COMMITTED_PREFIX');
 for(const event of group.events){const ref=record.eventRefs.find(r=>r.eventId===event.eventId);check(ref&&ref.nativePayloadDigest===hash(event),'LIVE_RECORD_NEW_EVENT_REFERENCE_MISMATCH');}
 const old=certificates.get(token);if(old)check(equal(old.record,record),'LIVE_RECORD_CERTIFICATE_CONFLICT');
 const committed=freeze(record);certificates.set(token,{record:committed,digest:hash(committed)});return committed;
}
function read(token,record=null){Live().readGroup(token);const certificate=certificates.get(token);check(certificate,'LIVE_RECORD_CERTIFICATE_REQUIRED');if(record)check(equal(record,certificate.record)&&hash(record)===certificate.digest,'LIVE_RECORD_CERTIFICATE_BODY_MISMATCH');return certificate.record;}
function assertMatch(token,match){const group=Live().readGroup(token),record=read(token,match.gameRecord),native=copy(match),expected=copy(group.after);delete native.gameRecord;delete expected.gameRecord;
 check(equal(native,expected)&&equal(match.professionalSource,group.source),'LIVE_TERMINAL_MATCH_CERTIFICATE_MISMATCH');return record;
}
module.exports=freeze({certify,read,assertMatch,assertRecord:read,verifyTerminal:assertMatch});
