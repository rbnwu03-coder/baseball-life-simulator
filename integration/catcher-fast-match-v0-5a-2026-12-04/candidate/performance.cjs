'use strict';
const {AsyncLocalStorage}=require('node:async_hooks'),{performance}=require('node:perf_hooks');
const context=new AsyncLocalStorage(),rows=[];let enabled=process.env.CATCHER_PERFORMANCE==='1';
function record(label,ms){const c=context.getStore();if(enabled&&c)c.spans.push({label,ms});}
function span(label,fn){if(!enabled)return fn();const start=performance.now();let value;try{value=fn();}catch(e){record(label,performance.now()-start);throw e;}if(value&&typeof value.then==='function')return value.finally(()=>record(label,performance.now()-start));record(label,performance.now()-start);return value;}
function request(req,res,fn){if(!enabled)return fn();const c={id:String(req.headers['x-performance-id']||'').slice(0,100),method:req.method,url:req.url,start:performance.now(),spans:[]};return context.run(c,async()=>{try{return await fn();}finally{c.handlerMs=performance.now()-c.start;rows.push(c);if(rows.length>2000)rows.shift();}});}
function header(){const c=context.getStore();return enabled&&c?'handler;dur='+(performance.now()-c.start).toFixed(3):null;}
module.exports=Object.freeze({request,span,record,header,setEnabled:value=>enabled=!!value,rows:()=>rows.map(x=>({...x,spans:x.spans.map(s=>({...s}))}))});
