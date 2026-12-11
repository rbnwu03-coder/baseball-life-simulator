'use strict';
const fs=require('node:fs'),path=require('node:path'),Legacy=require('../runtime/index.cjs');
const {WorldResult:W}=require('../runtime/baseline/baseline/upstream/baseline/portable-runtime.cjs'),{P,J}=W,{check,shape,hash}=P,{copy,equal,freeze}=J;
const artifact=freeze(require('./approval.json')),ARTIFACT_DIGEST=hash(artifact),VERSION='professional-test-repertoire-admission/0.1';
const sha=x=>require('node:crypto').createHash('sha256').update(x).digest('hex');
function verifyArtifact(){
 shape(artifact,['version','artifactRef','revision','approval','scope','matchId','personId','actorId','sourceEntryId','capabilityRevisionId','capabilityRevision','capabilityArtifactRef','capabilityArtifactSha256','testRange','eligibility','nativeIds','pitches'],'INVALID_REPERTOIRE_ARTIFACT');
 check(artifact.version==='professional-test-repertoire-artifact/0.1'&&artifact.revision===1&&artifact.sourceEntryId==='athlete-beta'&&artifact.testRange==='APPROVED_EMPTY_BASE_FIRST_DETAILED_PA_ONLY','REPERTOIRE_ARTIFACT_VERSION_OR_SCOPE');
 check(equal(artifact.eligibility,{classification:'TEST_ONLY',productionEligible:false})&&artifact.approval.authority==='EXPLICIT_USER_TEST_DATA_APPROVAL','REPERTOIRE_APPROVAL_REQUIRED');
 check(equal(artifact.pitches,[{typeId:'fastball',mastered:true,available:true},{typeId:'slider',mastered:true,available:true}]),'REPERTOIRE_TWO_APPROVED_TYPES_ONLY');
 Legacy.integrity.verify();const file=path.join(__dirname,'../runtime/baseline/baseline/upstream/baseline/engine/offensive-plate-approach.js'),OPA=require(file);
 check(artifact.nativeIds.legacyRuntimeDigest===Legacy.integrity.digest()&&artifact.nativeIds.version===OPA.VERSION&&artifact.nativeIds.sha256===sha(fs.readFileSync(file)),'REPERTOIRE_NATIVE_IMPLEMENTATION_PIN_MISMATCH');
 check(artifact.pitches.every(p=>OPA.getPitchVelocityBaseline(p.typeId)!==null),'REPERTOIRE_NATIVE_TYPE_ID_NOT_IMPLEMENTED');return artifact;
}
function subject(scope,matchId,actor,cap,worldPoint,compiledDigest,rosterRevisionId){
 verifyArtifact();check(equal(scope,artifact.scope)&&matchId===artifact.matchId,'REPERTOIRE_FOREIGN_SCOPE_OR_MATCH');
 check(actor.actorId===artifact.actorId&&actor.personId===artifact.personId&&actor.capabilityRevisionId===artifact.capabilityRevisionId&&cap.personId===artifact.personId&&cap.capabilityRevision===artifact.capabilityRevision,'REPERTOIRE_UNAUTHORIZED_PITCHER');
 check(cap.source.sourceEntryId===artifact.sourceEntryId&&cap.source.artifactRef===artifact.capabilityArtifactRef&&cap.source.artifactFileSha256===artifact.capabilityArtifactSha256,'REPERTOIRE_CAPABILITY_SOURCE_MISMATCH');
 return {scope:copy(scope),matchId,pitcher:{actorId:actor.actorId,personId:actor.personId,membershipId:actor.membershipId,registrationId:actor.registrationId,registrationRevision:actor.registrationRevision,capabilityRevisionId:actor.capabilityRevisionId},capabilityRevision:cap.capabilityRevision,sourceEntryId:cap.source.sourceEntryId,worldPoint:copy(worldPoint),compiledDigest,rosterRevisionId};
}
function context(view,request){const c=W.compile({world:view.world,preparation:view.preparation},request),id=c.activeBattery.home.pitcherActorId,actor=c.actorBindings.find(x=>x.actorId===id),cap=c.actorCapabilities.find(x=>x.actorId===id);
 return subject(view.world.scope,c.matchContext.matchId,actor,cap,c.firstComputationBoundary.worldPoint,hash(c),c.rosterRevisionId);}
function baseContext(base){P.validateSource(base);const roles=P.lifecycle.assignment(base,P.lifecycle.initial(base)),actor=P.binding(base,roles.pitcher),cap=P.cap(base,roles.pitcher);return subject(base.scope,base.matchId,actor,cap,base.worldPoint,base.ownerInputDigest,base.rosterRevisionId);}
function command(view,request,commandId){const c=context(view,request);return freeze({version:VERSION,commandId,request:copy(request),scope:copy(c.scope),matchId:c.matchId,pitcherActorId:c.pitcher.actorId,pitcherPersonId:c.pitcher.personId,artifactRef:artifact.artifactRef,artifactRevision:1,artifactDigest:ARTIFACT_DIGEST});}
function make(q,c){
 J.validate(q);shape(q,['version','commandId','request','scope','matchId','pitcherActorId','pitcherPersonId','artifactRef','artifactRevision','artifactDigest'],'INVALID_REPERTOIRE_ADMISSION_COMMAND');
 check(q.version===VERSION&&P.id(q.commandId)&&q.artifactRevision===1&&q.artifactRef===artifact.artifactRef&&q.artifactDigest===ARTIFACT_DIGEST,'REPERTOIRE_ADMISSION_VERSION_OR_DIGEST');
 check(equal(q.scope,c.scope)&&q.matchId===c.matchId&&q.pitcherActorId===c.pitcher.actorId&&q.pitcherPersonId===c.pitcher.personId,'REPERTOIRE_COMMAND_SUBJECT_MISMATCH');
 const body={version:VERSION,sourceId:'repertoire:'+hash({artifactDigest:ARTIFACT_DIGEST,context:c}),revision:1,artifactRef:artifact.artifactRef,artifactDigest:ARTIFACT_DIGEST,approvalRecord:artifact.approval.recordId,context:copy(c),sequence:1,effectivePhase:'BEFORE_DETAILED_PA_INITIALIZATION',request:copy(q),payloadDigest:hash(q)};
 return freeze({...body,digest:hash(body)});
}
function admit(view,q){check(!view.nativeMatch&&!view.detailedMatch,'REPERTOIRE_ADMISSION_AFTER_MATCH_INITIALIZATION');return make(q,context(view,q.request));}
function validateView(record,view){check(record,'REPERTOIRE_ADMISSION_REQUIRED');check(equal(record,make(record.request,context(view,record.request.request))),'REPERTOIRE_ADMISSION_RECORD_MISMATCH');return record;}
function validateBase(record,base){const live=require('./live-source.cjs').contextForBase(base);if(live){check(equal(record,live.repertoire),'REPERTOIRE_SOURCE_BINDING_MISMATCH');return record;}if(record?.version===require('./segment-source.cjs').REPERTOIRE)return require('./segment-source.cjs').validateRepertoire(record,base);check(record,'REPERTOIRE_ADMISSION_REQUIRED');check(equal(record,make(record.request,baseContext(base))),'REPERTOIRE_SOURCE_BINDING_MISMATCH');return record;}
function dto(record){const live=require('./live-source.cjs').contextForRepertoire(record);if(live)return freeze(copy(live.repertoireDTO));if(record?.version===require('./segment-source.cjs').REPERTOIRE)return require('./segment-source.cjs').repertoireDTO(record);verifyArtifact();check(record?.artifactDigest===ARTIFACT_DIGEST,'REPERTOIRE_ADMISSION_REQUIRED');return freeze({version:'professional-available-pitch-types/0.1',eligibility:'TEST_ONLY',productionEligible:false,matchId:record.context.matchId,pitcher:copy(record.context.pitcher),source:{sourceId:record.sourceId,artifactRef:record.artifactRef,artifactRevision:record.revision,artifactDigest:record.artifactDigest,approvalRecord:record.approvalRecord},nativeImplementation:copy(artifact.nativeIds),availablePitchTypes:artifact.pitches.map(p=>p.typeId)});}
module.exports=freeze({VERSION,ARTIFACT_DIGEST,artifact,verifyArtifact,context,command,admit,validateView,validateBase,dto});
