'use strict';
const http = require('node:http'), fs = require('node:fs/promises'), path = require('node:path'), crypto = require('node:crypto');
const { createExperience, publicError } = require('./session.cjs');
async function createServer({ port = 4301, directory = path.join(__dirname, '../.alpha/creator-v02'), seed = 2, seriesLanding = false, seriesSeed } = {}) {
  const pins = require('./verify.cjs').verify(), token = crypto.randomBytes(32).toString('hex');
  let legacy, series;
  const legacySession = () => legacy ||= createExperience({directory,seed}).catch(e=>{legacy=null;throw e;});
  const seriesSession = () => series ||= require('./series-career.cjs').createSeries({directory,seed:seriesSeed}).catch(e=>{series=null;throw e;});
  const experience = seriesLanding ? null : await legacySession();
  let origin;
  const assets = new Map([
    ['/series', ['public/series.html','text/html; charset=utf-8']], ['/classic', ['public/index.html','text/html; charset=utf-8']],
    ['/series.mjs', ['public/series.mjs','text/javascript; charset=utf-8']], ['/series.css', ['public/series.css','text/css; charset=utf-8']],
    ['/series-scene.mjs', ['public/series-scene.mjs','text/javascript; charset=utf-8']],
    ['/pitch-playback.mjs', ['public/pitch-playback.mjs', 'text/javascript; charset=utf-8']],
    ['/', ['public/index.html', 'text/html; charset=utf-8']], ['/app.mjs', ['public/app.mjs', 'text/javascript; charset=utf-8']], ['/app.css', ['public/app.css', 'text/css; charset=utf-8']],
    ['/scene.mjs', ['public/scene.mjs', 'text/javascript; charset=utf-8']], ['/director.mjs', ['../integration/catcher-groundout-ready-v0-5a1-2026-12-05/candidate/public/director.mjs', 'text/javascript; charset=utf-8']],
    ['/stage.svg', ['../integration/catcher-fast-match-v0-5a-2026-12-04/candidate/public/stage.svg', 'image/svg+xml']]
  ]);
  const server = http.createServer(async (req, res) => {
    const send = (status, body, type = 'application/json; charset=utf-8') => {
      res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cross-Origin-Resource-Policy': 'same-origin', 'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'" });
      res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
    };
    try {
      if (req.headers.host !== new URL(origin).host || req.headers.origin && req.headers.origin !== origin || req.headers['sec-fetch-site'] && !['same-origin','none'].includes(req.headers['sec-fetch-site'])) return send(403, { error: 'ORIGIN_REJECTED' });
      if (req.method === 'GET' && assets.has(req.url)) {
        const [file, type] = assets.get(req.url==='/' && seriesLanding?'/series':req.url); let bytes = await fs.readFile(path.resolve(__dirname, file));
        if (type.startsWith('text/html')) bytes = bytes.toString('utf8').replace('__SESSION_TOKEN__', token);
        return send(200, bytes, type);
      }
      if (req.method !== 'POST' || !['/rpc','/series-rpc'].includes(req.url)) return send(404, { error: 'NOT_FOUND' });
      if (req.headers['x-session-token'] !== token || req.headers['content-type'] !== 'application/json') return send(403, { error: 'TOKEN_REQUIRED' });
      let bytes = 0, chunks = [];
      for await (const chunk of req) { bytes += chunk.length; if (bytes > 8192) return send(413, { error: 'BODY_TOO_LARGE' }); chunks.push(chunk); }
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      if (req.url==='/series-rpc') {
        const current=await seriesSession();
        return send(200,{data:body.method==='view'?current.view():await current.execute(body)});
      }
      const experience=await legacySession();
      if (body?.method === 'commandStatus' && Object.keys(body).length === 2) {
        return send(200, {data:await experience.commandStatus(body.request)});
      }
      if (body?.method === 'view') {
        if (Object.keys(body).length !== 1) return send(400, { error: 'INVALID_READ' });
        if (experience.busy) return send(409, { error: 'ALPHA_OPERATION_IN_PROGRESS' });
        return send(200, { data: await experience.publicView() });
      }
      return send(200, { data: await experience.execute(body) });
    } catch (error) {
      return send(400, {error:publicError(error.message), confirmation:error.confirmation || 'UNKNOWN'});
    }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
  origin = 'http://127.0.0.1:' + server.address().port;
  return { server, origin, experience, pins, close: () => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }) };
}
module.exports = { createServer };
if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--check') console.log(JSON.stringify(require('./verify.cjs').verify()));
  else {
    const port = args.length === 2 && args[0] === '--port' ? Number(args[1]) : args.length ? NaN : 4301;
    if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('Use: node alpha/server.cjs [--port 4301 | --check]');
    createServer({ port, directory: path.join(__dirname, '../.alpha/creator-v021'), seriesLanding:true }).then(app => {
      console.log('Behind Home Plate | Innings 7-9 Ready: ' + app.origin + '/');
      console.log('正式 Native 接線；初始球員資料為 FIXTURE。Ctrl+C 關閉。');
      process.on('SIGINT', async () => { await app.close(); process.exit(0); });
      process.on('SIGTERM', async () => { await app.close(); process.exit(0); });
    }).catch(error => { console.error(error); process.exitCode = 1; });
  }
}
