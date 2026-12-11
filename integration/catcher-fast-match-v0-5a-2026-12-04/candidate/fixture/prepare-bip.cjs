'use strict';
const Runtime=require('../bip-runtime/index.cjs'),Base=require('../runtime/baseline/baseline/upstream/baseline/portable-runtime.cjs');
function prepare(){const x=require('./bip-setup.cjs').setup({label:'DETAILED-P',seed:1,psychologicalSeed:92026}),view=x.host.inspect(),compiled=Base.WorldResult.compile({world:view.world,preparation:view.preparation},x.request),source=x.host.generateSource({request:x.request,actorId:compiled.activeBattery.home.pitcherActorId});
 x.host.admitSource(x.host.commandForSource('psychological:admit:home',source,x.request));const prep=x.host.prepareMental({request:x.request,sourceDigest:source.digest});
 const worldBeforeAdmission=x.host.inspect().world,command=x.host.commandForRepertoire('repertoire:admit:1',x.request),admission=x.host.admitRepertoire(command);
 const initialization={commandId:'detailed:initialize',type:'initializeProfessionalDetailedPA',profile:Runtime.contracts.PROFILE,sourceDigest:source.digest,expectedPsychologicalSequence:1,preparationDigest:prep.digest,request:x.request,seed:1,repertoireAdmissionDigest:admission.digest,targetContractDigest:require('../bip-runtime/targets.cjs').DIGEST};
 return {...x,admission,initialization,worldBeforeAdmission};}
async function initialize({seed=7}={}){const x=prepare();await x.host.initializeDetailedPA({...x.initialization,seed});return x.host;}
module.exports={prepare,initialize};
