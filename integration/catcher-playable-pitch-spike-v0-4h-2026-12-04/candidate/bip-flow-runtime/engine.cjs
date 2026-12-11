'use strict';
const vm=require('node:vm'),{sha}=require('../runtime/baseline/baseline/upstream/baseline/shared/platform.cjs'),Integrity=require('../runtime/baseline/baseline/upstream/baseline/shared/source-integrity.cjs'),P=require('./provenance.cjs'),{createBridge}=require('./bridge.js');
function createEngine({source='lifecycle',patched=true,testOnlyFault=null}={}){
  if(source!=='lifecycle'||patched!==true)throw Error('ALTERNATE_ENGINE_NOT_PACKAGED');
  const files=JSON.parse(Integrity.readVerified('engine/boot-order.json')),bridge=createBridge({onAppend:testOnlyFault}),storage=new Map(),nodes=new Map(),errors=[],hashes=[];
  const cls=()=>({add(){},remove(){},toggle(){},contains(){return false;}});
  const context=vm.createContext({ProfessionalNativeBridge:bridge,ProfessionalRecordProvenance:P,
    console:{log(){},warn(){},error(e){errors.push(String(e?.code||e?.message||e));}},
    document:{body:{classList:cls()},getElementById(id){if(!nodes.has(id))nodes.set(id,{id,innerHTML:'',textContent:'',value:'',style:{},dataset:{},disabled:false,classList:cls(),focus(){},setAttribute(){},removeAttribute(){},querySelectorAll(){return [];}});return nodes.get(id);},querySelector(){return null;},querySelectorAll(){return [];}},
    localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},window:{setTimeout(){return 1;},clearTimeout(){}}});
  for(const file of files){const bytes=Integrity.readVerified('engine/'+file);hashes.push({file,source:'engine/'+file,sha256:sha(bytes)});const raw=bytes.toString('utf8'),code=file==='match-game-record.js'?require('./record-identity-admission.cjs').derive(raw):raw;hashes.at(-1).runtimeSha256=sha(Buffer.from(code));vm.runInContext(code,context,{filename:file});}
  require('./record-identity-admission.cjs').install(context);
  const run=s=>vm.runInContext(s,context),json=s=>JSON.parse(run('JSON.stringify('+s+')'));
  function proCall(fn){run('globalThis.__nativeProfessionalPlayerAnchor=player; player=new Proxy(player,{get(){throw Error("PROFESSIONAL_LEXICAL_PLAYER_READ_FORBIDDEN");},set(){throw Error("PROFESSIONAL_LEXICAL_PLAYER_WRITE_FORBIDDEN");}});');
    try{return fn();}finally{run('player=globalThis.__nativeProfessionalPlayerAnchor;delete globalThis.__nativeProfessionalPlayerAnchor;');}}
  function initializeState(source,matchContext){return proCall(()=>{
    const rosters=P.rosters(source);context.__nativeBuild={source,matchContext,rosters};
    try{return run(`(function(){const {source:s,matchContext,rosters}=__nativeBuild;return {id:s.matchId,matchContext,ruleSetId:s.ruleSetId,rules:s.rules,ruleSetWarning:'',professionalSource:s,
      ...NativeMatchState.opening(),...NativeMatchState.frame(s.initializationPolicy.seed,rosters,9),...NativeMatchState.pending(),...NativeMatchState.completion(),
      performanceEvidence:{},activeSituation:null,currentDomain:'flow',protagonistRunnerLocation:-1,
      countState:{granularity:'PlateAppearance',balls:null,strikes:null,pitchNumber:null},runtimePersistence:'RUNTIME_PERSISTENCE_NOT_VERIFIED'};})()`);
    }finally{delete context.__nativeBuild;}
  });}
  function entry(m){context.__nativeMatch=m;try{return proCall(()=>run('recordHighSchoolMatchSimulationEvent(__nativeMatch,{type:"matchEntry",inning:1,half:"上",outs:__nativeMatch.outs,runners:__nativeMatch.runners,scores:__nativeMatch.scores,assignment:"professional-native-initialization"})'));}finally{delete context.__nativeMatch;}}
  function advance(m){context.__nativeMatch=m;bridge.telemetry.nativePaCalls++;try{return proCall(()=>run('(function(){const result=resolveSimulatedHighSchoolPlateAppearance(__nativeMatch);inspectProfessionalNativeAfterPA(__nativeMatch);return result;})()'));}finally{delete context.__nativeMatch;}}
  function transition(m){context.__nativeMatch=m;try{return proCall(()=>run('(function(){const result=advanceHighSchoolMatchAfterHalfInning(__nativeMatch);if(__nativeMatch.gameEnding?.status==="legalEnd")completeProfessionalNativeMatch(__nativeMatch);return result;})()'));}finally{delete context.__nativeMatch;}}
  function verifyRecord(m){return P.verifyRecord(m.gameRecord);}
  function integrity(m){context.__nativeMatch=m;try{return proCall(()=>run('assertHighSchoolMatchStateIntegrity(__nativeMatch,"professional-native-command")'));}finally{delete context.__nativeMatch;}}
  function accessorAudit(m){context.__nativeMatch=m;try{return proCall(()=>run(`(function(){const m=__nativeMatch;return ['home','away'].flatMap(side=>[...m.rosters[side].lineup,...m.rosters[side].bench].map(a=>({actorId:a.id,personId:a.personId,
    offense:getOffensiveSimulationCapability(a),defense:getDefensiveSimulationCapability(a,a.defensivePosition||'C',m),plateApproach:getHighSchoolOffensivePlateApproachAbilities(a),pitching:a.pitchingProfile,
    baserunning:a.capability.baserunning,tactical:a.capability.tactical})));})()`));}finally{delete context.__nativeMatch;}}
  return Object.freeze({context,run,json,hashes,storage,errors,source,patched,bridge,initializeState,entry,advance,transition,integrity,accessorAudit,verifyRecord,record:run('MatchGameRecord')});
}
module.exports={createEngine};
