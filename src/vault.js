const crypto = require('crypto');
const keys = require('./keys');

// Each payment gets its own AES key. That key is then locked with the vault key.
function seal(text) {
  const dataKey = crypto.randomBytes(32);
  const iv = crypto.randomBytes(12);
  const aes = crypto.createCipheriv('aes-256-gcm', dataKey, iv);
  const data = Buffer.concat([aes.update(text, 'utf8'), aes.final()]);
  const sealedKey = crypto.publicEncrypt({ key: keys.vaultPublic(), oaepHash: 'sha256' }, dataKey);
  return {
    sealedKey: sealedKey.toString('base64'),
    iv: iv.toString('base64'),
    tag: aes.getAuthTag().toString('base64'),
    data: data.toString('base64'),
  };
}

function open(record) {
  const dataKey = crypto.privateDecrypt({ key: keys.vaultPrivate(), oaepHash: 'sha256' }, Buffer.from(record.sealedKey, 'base64'));
  const aes = crypto.createDecipheriv('aes-256-gcm', dataKey, Buffer.from(record.iv, 'base64'));
  aes.setAuthTag(Buffer.from(record.tag, 'base64'));
  return Buffer.concat([aes.update(Buffer.from(record.data, 'base64')), aes.final()]).toString('utf8');
}

module.exports = { seal, open };
