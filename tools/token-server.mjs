// M0 local token server. Stands in for the future `livekit-token` Edge Function.
// Signs LiveKit tokens with the dev key that `livekit-server --dev` uses. LAN-only, dev-only.
//
//   GET /token?identity=<name>&room=<room>  ->  { token, url }
//
// Run: npm run token-server   (from /tools)
import http from 'node:http';
import os from 'node:os';
import { AccessToken } from 'livekit-server-sdk';

const PORT = Number(process.env.TOKEN_PORT ?? 7890);
const API_KEY = process.env.LIVEKIT_API_KEY ?? 'devkey';
const API_SECRET = process.env.LIVEKIT_API_SECRET ?? 'secret';

function lanAddress() {
  for (const addrs of Object.values(os.networkInterfaces())) {
    for (const a of addrs ?? []) {
      if (a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')) return a.address;
    }
  }
  return '127.0.0.1';
}

const HOST = process.env.LAN_IP ?? lanAddress();
const LIVEKIT_URL = process.env.LIVEKIT_URL ?? `ws://${HOST}:7880`;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host}`);
  if (url.pathname !== '/token') {
    res.writeHead(404).end();
    return;
  }
  const identity = (url.searchParams.get('identity') ?? '').slice(0, 64);
  const room = (url.searchParams.get('room') ?? 'm0-radio').slice(0, 64);
  if (!identity) {
    res.writeHead(400, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: 'identity is required' }));
    return;
  }
  const at = new AccessToken(API_KEY, API_SECRET, { identity, ttl: '12h' });
  at.addGrant({ roomJoin: true, room, canPublish: true, canSubscribe: true, canPublishData: true });
  const token = await at.toJwt();
  console.log(`[token] ${identity} -> ${room}`);
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ token, url: LIVEKIT_URL }));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Token server:  http://${HOST}:${PORT}/token`);
  console.log(`LiveKit URL:   ${LIVEKIT_URL}`);
  console.log(`Put this in apps/mobile/.env:\n  EXPO_PUBLIC_TOKEN_SERVER_URL=http://${HOST}:${PORT}`);
});
