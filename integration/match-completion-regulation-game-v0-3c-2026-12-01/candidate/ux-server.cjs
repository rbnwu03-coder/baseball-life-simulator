'use strict';
// New isolated presentation entry. The existing Z Host/API/Runtime are unchanged.
const {createServer}=require('./zone-server.cjs');
module.exports={createServer};
if(require.main===module){const port=Number(process.env.PC_CATCHER_PORT||4184);createServer({port}).then(app=>{console.log('G.1 Live: '+app.origin);console.log('TEST_ONLY / RHB single PA / Ctrl+C to stop');const stop=()=>app.close().then(()=>process.exit(0));process.on('SIGINT',stop);process.on('SIGTERM',stop);}).catch(e=>{console.error(e);process.exitCode=1;});}
