'use strict';
const integrity=require('./integrity.cjs');integrity.verify();
module.exports=Object.freeze({version:'professional-detailed-pa-runtime/0.1.0-s5.0a.1-p',createHost:require('./host.cjs').createHost,contracts:require('./contract.cjs'),integrity});
