(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ProfessionalRules=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const VERSION='professional-regulation-rules/0.1',TYPE='professionalRegulationNineNoDhV1';
  class RuleError extends Error{constructor(code){super('Professional rules: '+code);this.code=code;}}
  const check=(ok,code)=>{if(!ok)throw new RuleError(code);};
  function json(v,seen=new Set(),depth=0){
    check(depth<40,'INVALID_JSON');if(v===null||['string','boolean'].includes(typeof v))return;
    if(typeof v==='number'){check(Number.isFinite(v)&&!Object.is(v,-0),'INVALID_JSON');return;}
    check(v&&typeof v==='object'&&!seen.has(v),'INVALID_JSON');seen.add(v);
    const p=Object.getPrototypeOf(v);check(Array.isArray(v)||p===null||(Object.getPrototypeOf(p)===null&&Object.getOwnPropertyDescriptor(p,'constructor')?.value?.name==='Object'),'INVALID_JSON');
    for(const key of Reflect.ownKeys(v)){if(Array.isArray(v)&&key==='length')continue;const d=Object.getOwnPropertyDescriptor(v,key);check(typeof key==='string'&&d.enumerable&&Object.hasOwn(d,'value'),'INVALID_JSON');json(d.value,seen,depth+1);}
    if(Array.isArray(v)){check(Reflect.ownKeys(v).length===v.length+1,'INVALID_JSON');for(let i=0;i<v.length;i++)check(Object.hasOwn(v,i),'INVALID_JSON');}seen.delete(v);
  }
  const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
  const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
  const copy=v=>{json(v);return JSON.parse(JSON.stringify(v));};
  const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
  function shape(v,keys,code){check(v&&typeof v==='object'&&!Array.isArray(v)&&equal(Object.keys(v).sort(),keys.slice().sort()),code);}
  const ID=v=>typeof v==='string'&&v.length>0&&v.length<=160&&!/\s/.test(v);
  const DEFINITION=freeze({version:VERSION,domain:'professional',ruleTypeId:TYPE,regulationInnings:9,designatedHitter:false,homeAway:'away-top-home-bottom',
    ending:{walkOff:true,omitBottomWhenHomeAhead:true},extraInnings:{policy:'unresolved'},ties:{policy:'unresolved'},extraInningTiebreak:{policy:'unresolved'},
    earlyTermination:{policy:'unresolved'},substitutions:{assignmentPolicy:'qualified-no-reentry',runtimePolicy:'unresolved'},interruptions:{policy:'unresolved'}});
  function validateDefinition(r){
    json(r);shape(r,Object.keys(DEFINITION),'RULES_FIELDS_REQUIRED');check(r.version===VERSION,'UNSUPPORTED_RULES_VERSION');
    for(const k of Object.keys(DEFINITION)){
      if(DEFINITION[k]&&typeof DEFINITION[k]==='object')shape(r[k],Object.keys(DEFINITION[k]),'RULES_FIELDS_REQUIRED');
      check(equal(r[k],DEFINITION[k]),'UNSUPPORTED_RULES_POLICY:'+k);
    }return true;
  }
  function validateId(id){check(ID(id)&&!/^highSchool/.test(id),'PROFESSIONAL_RULESET_ID_REQUIRED');}
  function compile(input){
    json(input);shape(input,['ruleSetId','version','definition'],'RULESET_SELECTION_REQUIRED');validateId(input.ruleSetId);check(input.version===VERSION,'UNSUPPORTED_RULES_VERSION');validateDefinition(input.definition);
    return freeze({ruleSetId:input.ruleSetId,rules:copy(input.definition),warning:''});
  }
  function normalize(snapshot){
    json(snapshot);shape(snapshot,['ruleSetId','rules','warning'],'CAPTURED_PROFESSIONAL_RULES_REQUIRED');validateId(snapshot.ruleSetId);check(snapshot.warning==='','PROFESSIONAL_FALLBACK_FORBIDDEN');validateDefinition(snapshot.rules);return freeze(copy(snapshot));
  }
  function isProfessional(match){return match?.rules?.domain==='professional'||match?.rules?.ruleTypeId===TYPE||match?.matchContext?.matchOrigin==='professionalSeason';}
  function validateMatch(match){
    check(isProfessional(match),'PROFESSIONAL_MATCH_REQUIRED');check(match.matchContext?.matchOrigin==='professionalSeason','PROFESSIONAL_CONTEXT_REQUIRED');const s=normalize({ruleSetId:match.ruleSetId,rules:match.rules,warning:''});
    check(match.regulationInnings===s.rules.regulationInnings,'REGULATION_INNINGS_MISMATCH');return s;
  }
  function assertPath(snapshot,path,state={}){
    normalize(snapshot);
    check(['initialization','ending-inspection','half-complete','half-transition','extra-inning','tie-decision','automatic-runner','early-termination','runtime-substitution','interruption-resume'].includes(path),'UNKNOWN_RULE_PATH');
    const unresolved={'extra-inning':'EXTRA_INNINGS','tie-decision':'TIE','automatic-runner':'TIEBREAK','early-termination':'EARLY_TERMINATION','runtime-substitution':'SUBSTITUTION_RUNTIME','interruption-resume':'INTERRUPTION'};
    if(unresolved[path])throw new RuleError(unresolved[path]+'_POLICY_UNRESOLVED');
    check(Number.isSafeInteger(state.inning)&&state.inning>0,'INVALID_INNING');
    check(['上','下'].includes(state.half)&&Number.isSafeInteger(state.outs)&&state.outs>=0&&state.outs<=3,'INVALID_HALF_OR_OUTS');
    check(state.scores&&['home','away'].every(side=>Number.isSafeInteger(state.scores[side])&&state.scores[side]>=0),'INVALID_SCORE');
    check(state.inning<=9,'EXTRA_INNINGS_POLICY_UNRESOLVED');
    if(path==='half-complete')check(state.outs===3,'HALF_NOT_COMPLETE');
    if(state.inning===9&&state.half==='下'&&state.outs===3&&state.scores?.home===state.scores?.away)throw new RuleError('EXTRA_OR_TIE_POLICY_UNRESOLVED');
    return true;
  }
  return Object.freeze({VERSION,TYPE,DEFINITION,RuleError,compile,normalize,validateDefinition,isProfessional,validateMatch,assertPath,json:Object.freeze({validate:json,copy,equal,freeze,shape})});
});
