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
