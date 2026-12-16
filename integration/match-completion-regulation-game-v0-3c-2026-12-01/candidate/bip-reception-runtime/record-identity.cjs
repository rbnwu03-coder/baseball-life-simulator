'use strict';
const {P,J}=require('../runtime/baseline/baseline/upstream/baseline/portable-runtime.cjs').WorldResult;
function map(value,source){const ids=new Map(source.actorBindings.map(b=>[b.actorId,b.personId]));function visit(v){if(typeof v==='string')return ids.get(v)||v;if(Array.isArray(v))return v.map(visit);if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,visit(x)]));return v;}return visit(value);}
function receipt(proof,source){const x=map(proof,source);x.execution.identity=x.input.pitchEvent.pitch.pitchId+'|'+x.input.catcher.id+'|third-strike-catch';return x;}
module.exports=Object.freeze({map,receipt});
