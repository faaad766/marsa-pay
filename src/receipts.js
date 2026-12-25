const crypto = require('crypto');

// A short, stable file name for the receipt cache.
exports.fileName = id => 'receipt-' + crypto.createHash('md5').update(id).digest('hex').slice(0, 12) + '.pdf';
