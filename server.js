const http = require('http');
const payments = require('./src/payments');
const refunds = require('./src/refunds');
const users = require('./src/users');
const tokens = require('./src/tokens');
const partner = require('./src/partner');
const receipts = require('./src/receipts');
const audit = require('./src/audit');
const limit = require('./src/limits');

const anyCall = limit(120, 60000);
const loginCall = limit(10, 60000);
const HEADERS = {
  'content-type': 'application/json',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'strict-transport-security': 'max-age=31536000',
};
const stop = (status, message) => Object.assign(new Error(message), { status });

async function body(req) {
  let text = '';
  for await (const part of req) {
    text += part;
    if (text.length > 20000) throw stop(413, 'request is too large');
  }
  try { return JSON.parse(text || '{}'); } catch { throw stop(400, 'request is not valid JSON'); }
}

async function handle(req) {
  const from = req.socket.remoteAddress;
  const route = req.method + ' ' + req.url;
  if (!anyCall(from)) throw stop(429, 'too many requests');
  if (route === 'GET /health') return [200, { ok: true }];
  if (route === 'POST /login') {
    if (!loginCall(from)) throw stop(429, 'too many login attempts');
    const { user, password } = await body(req);
    const ok = users.check(user, password);
    audit.note(String(user).slice(0, 100), ok ? 'login' : 'login refused');
    if (!ok) throw stop(401, 'name or password is wrong');
    return [200, { token: tokens.issue(user) }];
  }
  if (route === 'POST /partner/handshake') return [200, partner.handshake((await body(req)).publicKey)];

  const user = tokens.check((req.headers.authorization || '').replace('Bearer ', ''));
  if (!user) throw stop(401, 'log in first');
  if (route === 'POST /payments') {
    const made = payments.create(await body(req), user);
    audit.note(user, 'payment', made.id);
    return [201, made];
  }
  const [, id, refund] = /^\/payments\/([\w-]{36})(\/refunds)?$/.exec(req.url) || [];
  if (id && !refund && req.method === 'GET') return [200, { payment: payments.readFor(user, id), receipt: receipts.fileName(id) }];
  if (id && refund && req.method === 'POST') {
    const made = refunds.create(user, id, (await body(req)).amount);
    audit.note(user, 'refund', made.id);
    return [201, made];
  }
  throw stop(404, 'not found');
}

const server = http.createServer(async (req, res) => {
  let code, data;
  try { [code, data] = await handle(req); } catch (e) {
    code = e.status || 500;
    data = { error: e.status ? e.message : 'something went wrong' }; // never show inner details
  }
  res.writeHead(code, HEADERS);
  res.end(JSON.stringify(data));
});

if (require.main === module) server.listen(process.env.PORT || 8080);
module.exports = server;
