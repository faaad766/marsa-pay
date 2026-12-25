// Runs the tests with new keys and two older payments, the way a live system would have them.
// "npm run try" starts the service on your own computer instead, with one test account.
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const pair = () => crypto.generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
const vault = pair(), token = pair();
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'marsa-pay-'));
Object.assign(process.env, {
  VAULT_PUBLIC_KEY: vault.publicKey, VAULT_PRIVATE_KEY: vault.privateKey,
  TOKEN_PUBLIC_KEY: token.publicKey, TOKEN_PRIVATE_KEY: token.privateKey, DATA_DIR: data,
});

if (process.argv.includes('--serve')) {
  const password = crypto.randomBytes(12).toString('base64url');
  require('../src/users').add('demo', password);
  require('../server').listen(8080, '127.0.0.1', () => console.log('http://127.0.0.1:8080  user: demo  password: ' + password));
} else {
  const payments = require('../src/payments');
  const older = [{ name: 'Mariam A.', card: '4000 0012 3456 7890', amount: 420 }, { name: 'Omar K.', card: '4000 0098 7654 3210', amount: 85.5 }];
  process.env.EXPECTED_RECORDS = JSON.stringify(older.map(p => [payments.create(p).id, p]));
  const r = spawnSync(process.execPath, ['--test-reporter=spec', path.join(__dirname, 'payments.test.js')], { stdio: 'inherit' });
  fs.rmSync(data, { recursive: true, force: true });
  process.exit(r.status ?? 1);
}
