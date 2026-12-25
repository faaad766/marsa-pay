// Used for the 2021 move to the new office. Nothing calls it now.
const crypto = require('crypto');
const fs = require('fs');

module.exports = function exportFor(auditorKey, file) {
  const secret = crypto.randomBytes(32);
  return { file: fs.readFileSync(file), key: crypto.publicEncrypt(auditorKey, secret) };
};
