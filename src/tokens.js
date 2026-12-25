const crypto = require('crypto');
const keys = require('./keys');

const b64 = x => Buffer.from(JSON.stringify(x)).toString('base64url');

// Login tokens last 15 minutes and are signed with RSA (RS256).
function issue(user) {
  const head = b64({ alg: 'RS256', typ: 'JWT' });
  const claims = b64({ sub: user, exp: Math.floor(Date.now() / 1000) + 900 });
  const signature = crypto.createSign('RSA-SHA256').update(head + '.' + claims).sign(keys.tokenPrivate(), 'base64url');
  return head + '.' + claims + '.' + signature;
}

function check(token) {
  const [head, claims, signature] = String(token).split('.');
  if (!signature) return null;
  const ok = crypto.createVerify('RSA-SHA256').update(head + '.' + claims).verify(keys.tokenPublic(), signature, 'base64url');
  const data = ok && JSON.parse(Buffer.from(claims, 'base64url'));
  return data && data.exp > Date.now() / 1000 ? data.sub : null;
}

module.exports = { issue, check };
