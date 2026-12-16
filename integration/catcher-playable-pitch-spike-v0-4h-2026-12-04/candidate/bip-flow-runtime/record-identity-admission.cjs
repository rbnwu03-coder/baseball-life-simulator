'use strict';
// Reuse the original detailed Record's professional actor→person admission.
// Only the source identity predicate is adapted; physical/scoring rules remain.
const vm=require('node:vm'),{P,J}=require('../runtime/baseline/baseline/upstream/baseline/portable-runtime.cjs').WorldResult,{check}=P;
const Identity=require('../bip-reception-runtime/record-identity.cjs'),Reception=require('../bip-reception-runtime/adapter.cjs');let ticket=null;
const ANCHOR='physicalApi && input.sample === physicalApi.deterministicUnit("g1-c-third-strike-catch", input.paIdentity, catcher.id)';
function derive(code){check(code.split(ANCHOR).length===2,'MIXED_RECORD_PROFESSIONAL_IDENTITY_ANCHOR_DRIFT');return code.replace(ANCHOR,'physicalApi && (input.catcher.source === "professional-world-capability" ? __professionalCatchCredit(record,event) : input.sample === physicalApi.deterministicUnit("g1-c-third-strike-catch", input.paIdentity, catcher.id))');}
function withTicket(event,base,fn){check(!ticket,'REENTRANT_MIXED_RECORD_IDENTITY');ticket={event:J.copy(event),base};try{return fn();}finally{ticket=null;}}
function install(context){
 Reception.install(context,()=>{check(ticket?.event.nativeSettlement?.reception,'MIXED_RECORD_RECEPTION_TICKET_REQUIRED');return Identity.map(ticket.event.nativeSettlement.reception.admission,ticket.base);});
 context.__professionalCatchCredit=(record,event)=>{const original=ticket?.event.nativeSettlement?.reception;check(original&&record.gameId===ticket.base.matchId&&event.eventId===ticket.event.eventId&&original.native.execution.caught&&original.admission.sample===original.native.input.sample&&J.equal(event.thirdStrikeCatch,Identity.receipt(original.native,ticket.base)),'MIXED_RECORD_ORIGINAL_CATCH_IDENTITY_MISMATCH');return true;};
}
module.exports=Object.freeze({derive,withTicket,install,anchor:ANCHOR,policy:'EXACT_EXISTING_DETAILED_RECORD_PROFESSIONAL_IDENTITY_ADMISSION'});
