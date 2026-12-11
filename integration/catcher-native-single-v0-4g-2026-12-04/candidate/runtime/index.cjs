'use strict';
const integrity=require('./integrity.cjs');integrity.verify();
module.exports=Object.freeze({version:'professional-terminal-pa-runtime/0.1.0-s5.0a.3',createHost:require('./host.cjs').createHost,createHostAPI:require('./host-api.cjs').createHostAPI,contracts:require('./contract.cjs'),authority:require('./authority.cjs'),humanBaseline:require('./baseline/index.cjs'),automatic:require('./baseline/baseline/index.cjs'),integrity});
