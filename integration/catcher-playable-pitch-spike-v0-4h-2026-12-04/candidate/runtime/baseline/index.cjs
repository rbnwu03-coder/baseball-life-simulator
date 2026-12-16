'use strict';
const integrity=require('./integrity.cjs');integrity.verify();
module.exports=Object.freeze({version:'professional-catcher-intent-runtime/0.1.0-s5.0a.2',createHost:require('./host.cjs').createHost,createHostAPI:require('./host-api.cjs').createHostAPI,contracts:require('./contract.cjs'),authority:require('./authority.cjs'),automatic:require('./baseline/index.cjs'),integrity});
