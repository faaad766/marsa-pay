const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const payments = require('../src/payments');
const store = require('../src/store');
const vault = require('../src/vault');
const tokens = require('../src/tokens');
const users = require('../src/users');
const audit = require('../src/audit');
const refunds = require('../src/refunds');
const server = require('../server');

const older = store.all().map(r => r.id);

test('a new payment can be saved and read', () => {
  const { id } = payments.create({ name: 'Test Person', card: '4000 0000 0000 0002', amount: 75 });
  assert.deepStrictEqual(payments.read(id), { name: 'Test Person', card: '4000 0000 0000 0002', amount: 75 });
});

test('all older payments keep their IDs, names, amounts and card numbers', () => {
  const expected = JSON.parse(process.env.EXPECTED_RECORDS);
  assert.strictEqual(expected.length, 2);
  assert.strictEqual(new Set(older).size, 2);
  assert.strictEqual(older.length, expected.length);
  for (const [id, original] of expected) {
    assert.ok(older.includes(id), 'an older payment went missing');
    assert.ok(require('node:util').isDeepStrictEqual(payments.read(id), original), 'an older payment changed');
  }
});

test('the card number is never saved in plain text', () => {
  assert.ok(!JSON.stringify(store.all()).includes('4000 0000'));
});

test('a changed record is refused', () => {
  const record = vault.seal('hello');
  const data = Buffer.from(record.data, 'base64'); data[0] ^= 1;
  assert.throws(() => vault.open({ ...record, data: data.toString('base64') }));
});

test('a changed key is refused', () => {
  const record = vault.seal('hello');
  const key = Buffer.from(record.sealedKey, 'base64'); key[key.length - 1] ^= 1;
  assert.throws(() => vault.open({ ...record, sealedKey: key.toString('base64') }));
});

test('a login token works, and a fake one does not', () => {
  const token = tokens.issue('amal');
  assert.strictEqual(tokens.check(token), 'amal');
  const fake = token.split('.'); fake[1] = Buffer.from(JSON.stringify({ sub: 'admin', exp: 9e9 })).toString('base64url');
  assert.strictEqual(tokens.check(fake.join('.')), null);
});

test('a wrong password or an unknown name is refused', () => {
  users.add('amal', 'correct horse battery');
  assert.strictEqual(users.check('amal', 'correct horse battery'), true);
  assert.strictEqual(users.check('amal', 'correct horse'), false);
  assert.strictEqual(users.check('nobody', 'correct horse battery'), false);
});

test('refunds never add up to more than the payment', () => {
  const { id } = payments.create({ name: 'Test Person', card: '4000 0000 0000 0002', amount: 75 }, 'amal');
  refunds.create('amal', id, 50);
  assert.throws(() => refunds.create('amal', id, 25.01), /more than/);
  refunds.create('amal', id, 25);
  assert.throws(() => refunds.create('sara', id, 1), /not found/);
});

test('an edited log line is noticed', () => {
  audit.note('amal', 'payment', '1');
  audit.note('amal', 'payment', '2');
  assert.strictEqual(audit.intact(), true);
  const list = store.rows('audit');
  store.write('audit', [{ ...list[0], who: 'sara' }, ...list.slice(1)]);
  assert.strictEqual(audit.intact(), false);
  store.write('audit', list);
});

test('a customer sees only their own payments, with the card hidden', async () => {
  users.add('sara', 'another long password');
  await new Promise(ready => server.listen(0, '127.0.0.1', ready));
  const call = async (method, path, data, token) => {
    const r = await fetch('http://127.0.0.1:' + server.address().port + path, { method, headers: token ? { authorization: 'Bearer ' + token } : {}, body: data && JSON.stringify(data) });
    return { status: r.status, body: await r.json() };
  };
  try {
    const login = async (user, password) => (await call('POST', '/login', { user, password })).body.token;
    const amal = await login('amal', 'correct horse battery'), sara = await login('sara', 'another long password');
    const { body } = await call('POST', '/payments', { name: 'Test Person', card: '4000 0000 0000 0002', amount: 75 }, amal);
    assert.strictEqual((await call('GET', '/payments/' + body.id, null, amal)).body.payment.card, '**** 0002');
    assert.strictEqual((await call('GET', '/payments/' + body.id, null, sara)).status, 404);
    assert.strictEqual((await call('GET', '/payments/' + body.id)).status, 401);
  } finally { server.closeAllConnections(); server.close(); }
});
