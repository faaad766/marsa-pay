const crypto = require('crypto');

// Agrees a session key with the partner bank. Both sides must use the same method.
function handshake(partnerPublicKey) {
  const ours = crypto.createECDH('prime256v1');
  const publicKey = ours.generateKeys('base64');
  const secret = ours.computeSecret(partnerPublicKey, 'base64');
  const check = crypto.createHash('sha256').update(secret).digest('hex').slice(0, 8);
  return { publicKey, check };
}

module.exports = { handshake };
