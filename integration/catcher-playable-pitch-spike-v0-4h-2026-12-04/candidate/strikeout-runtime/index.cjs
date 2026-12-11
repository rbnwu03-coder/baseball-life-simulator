'use strict';
const integrity=require('./integrity.cjs');integrity.verify();
module.exports=Object.freeze({version:'professional-target-zone-runtime/0.1.0',createHost:require('./host.cjs').createHost,createHostAPI:require('./host-api.cjs').createHostAPI,contracts:require('./contract.cjs'),authority:require('./authority.cjs'),humanBaseline:require('../runtime/baseline/index.cjs'),automatic:require('../runtime/baseline/baseline/index.cjs'),integrity});
