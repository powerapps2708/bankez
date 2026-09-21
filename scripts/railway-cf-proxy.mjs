#!/usr/bin/env node
/**
 * Local reverse proxy so Cloudflare Tunnel can reach Railway with the correct Host.
 * Usage: node scripts/railway-cf-proxy.mjs
 */
import http from 'node:http';
import https from 'node:https';

const ORIGIN = 'wonderrank-api-production.up.railway.app';
const PORT = Number(process.env.PROXY_PORT || 8787);

const server = http.createServer((req, res) => {
  const headers = { ...req.headers, host: ORIGIN };
  delete headers['accept-encoding'];

  const upstream = https.request(
    {
      hostname: ORIGIN,
      port: 443,
      path: req.url,
      method: req.method,
      headers,
      servername: ORIGIN,
    },
    (up) => {
      res.writeHead(up.statusCode || 502, up.headers);
      up.pipe(res);
    },
  );

  upstream.on('error', (err) => {
    res.writeHead(502, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ success: false, error: { message: String(err) } }));
  });

  req.pipe(upstream);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`proxy http://127.0.0.1:${PORT} → https://${ORIGIN}`);
});
