const crypto = require('crypto');
const payments = require('./payments');
const store = require('./store');
const { money, bad } = require('./validate');

// Several small refunds are fine, as long as they never add up to more than the payment.
function create(user, paymentId, amount) {
  const paid = payments.readFor(user, paymentId).amount;
  if (!money(amount)) throw bad('refund amount is not valid');
  const list = store.rows('refunds');
  const already = list.filter(r => r.paymentId === paymentId).reduce((sum, r) => sum + r.amount, 0);
  if (Math.round((already + amount) * 100) > Math.round(paid * 100)) throw bad('refund is more than the payment');
  const refund = { id: crypto.randomUUID(), paymentId, amount, at: new Date().toISOString() };
  store.write('refunds', [...list, refund]);
  return { id: refund.id };
}

module.exports = { create };
