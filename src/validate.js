// Refuse bad input before it reaches the vault.
const bad = message => Object.assign(new Error(message), { status: 400 });

function payment(input) {
  const { name, card, amount } = input || {};
  if (typeof name !== 'string' || !name.trim() || name.length > 100) throw bad('name is missing or too long');
  if (typeof card !== 'string' || !/^\d{4}( ?\d{4}){3}$/.test(card)) throw bad('card number must have 16 digits');
  if (!money(amount)) throw bad('amount must be between 0.01 and 1,000,000');
  return { name, card, amount };
}

// Amounts are in dirhams, with at most two decimals.
const money = n => typeof n === 'number' && n > 0 && n <= 1e6 && Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;

module.exports = { payment, money, bad };
