// Fake Telegram Bot API + push service for e2e tests; GET /_calls lists every call.
/* eslint-disable @typescript-eslint/no-require-imports */
const http = require('http');
const https = require('https');
const fs = require('fs');
const { execFileSync } = require('child_process');
const { SMTPServer } = require('smtp-server');
const calls = [];
const handler = (req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    if (req.url === '/_reset') { calls.length = 0; return res.end('ok'); }
    if (req.url === '/_calls') { res.setHeader('content-type','application/json'); return res.end(JSON.stringify(calls)); }
    calls.push({ url: req.url, headers: { ttl: req.headers.ttl, enc: req.headers['content-encoding'], auth: (req.headers.authorization||'').slice(0,10) }, body: req.url.startsWith('/push') ? `<${body.length} bytes encrypted>` : body });
    if (req.url.startsWith('/push/gone')) { res.statusCode = 410; return res.end(); }
    if (req.url.startsWith('/push')) { res.statusCode = 201; return res.end(); }
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ ok: true, result: {} }));
  });
};
http.createServer(handler).listen(4010, () => console.log('mock Telegram ready on 4010'));

// Push services are always HTTPS, so serve the fake one over TLS with a
// throwaway self-signed certificate (trusted via NODE_EXTRA_CA_CERTS).
const key = '/tmp/bb-mock-key.pem';
const cert = '/tmp/bb-mock-cert.pem';
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', cert, '-days', '1',
  '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1'], { stdio: 'ignore' });
https.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, handler)
  .listen(4011, () => console.log('mock push ready on 4011'));

// Fake mail server (stands in for Gmail SMTP); messages show up in /_calls as /smtp.
new SMTPServer({
  authOptional: true,
  disabledCommands: ['STARTTLS'],
  onAuth(auth, _session, cb) { cb(null, { user: auth.username }); },
  onData(stream, session, cb) {
    let data = '';
    stream.on('data', (c) => (data += c));
    stream.on('end', () => {
      calls.push({ url: '/smtp', headers: { from: session.envelope.mailFrom.address, to: session.envelope.rcptTo.map((r) => r.address).join(',') }, body: data });
      cb();
    });
  },
}).listen(2525, () => console.log('mock SMTP ready on 2525'));

// Fake Google sign-in: consent screen redirects straight back with a code,
// /token returns an RS256 ID token signed with a throwaway key, /certs serves it.
// GET /_google?email=&name=&sub= picks the account the next sign-in uses.
const crypto = require('crypto');
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'e2e', alg: 'RS256', use: 'sig' };
let googleAccount = { sub: '1001', email: 'google.user@gmail.com', name: 'Google User' };
const codes = new Map();
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost:4012');
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    if (url.pathname === '/_google') {
      googleAccount = { sub: url.searchParams.get('sub'), email: url.searchParams.get('email'), name: url.searchParams.get('name') };
      return res.end('ok');
    }
    if (url.pathname === '/auth') {
      const code = crypto.randomBytes(8).toString('hex');
      codes.set(code, { account: googleAccount, challenge: url.searchParams.get('code_challenge'), clientId: url.searchParams.get('client_id') });
      const back = new URL(url.searchParams.get('redirect_uri'));
      back.searchParams.set('code', code);
      back.searchParams.set('state', url.searchParams.get('state'));
      res.statusCode = 302; res.setHeader('location', back.toString()); return res.end();
    }
    if (url.pathname === '/certs') { res.setHeader('content-type', 'application/json'); return res.end(JSON.stringify({ keys: [jwk] })); }
    if (url.pathname === '/token') {
      const p = new URLSearchParams(body);
      const entry = codes.get(p.get('code'));
      codes.delete(p.get('code'));
      const challenge = crypto.createHash('sha256').update(p.get('code_verifier') || '').digest('base64url');
      if (!entry || entry.challenge !== challenge || p.get('client_secret') !== 'e2e-google-secret') { res.statusCode = 400; return res.end('{"error":"invalid_grant"}'); }
      const now = Math.floor(Date.now() / 1000);
      const head = b64({ alg: 'RS256', kid: 'e2e', typ: 'JWT' });
      const claims = b64({ iss: 'https://accounts.google.com', aud: entry.clientId, sub: entry.account.sub, email: entry.account.email, email_verified: true, name: entry.account.name, iat: now, exp: now + 3600 });
      const sig = crypto.sign('RSA-SHA256', Buffer.from(`${head}.${claims}`), privateKey).toString('base64url');
      res.setHeader('content-type', 'application/json');
      return res.end(JSON.stringify({ id_token: `${head}.${claims}.${sig}`, access_token: 'x', token_type: 'Bearer' }));
    }
    res.statusCode = 404; res.end();
  });
}).listen(4012, () => console.log('mock Google ready on 4012'));
