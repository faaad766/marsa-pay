const crypto = require('crypto');
const vault = require('./vault');
const store = require('./store');
const { payment } = require('./validate');

function create(details, owner = null) {
  const clean = payment(details);
  const id = crypto.randomUUID();
  store.save({ id, owner, at: new Date().toISOString(), ...vault.seal(JSON.stringify(clean)) });
  return { id };
}

function find(id) {
  const record = store.get(id);
  if (!record) throw Object.assign(new Error('payment not found'), { status: 404 });
  return record;
}

const read = id => JSON.parse(vault.open(find(id)));

// Someone else's payment looks the same as a missing one, so IDs cannot be tested.
function readFor(user, id) {
  if (find(id).owner !== user) throw Object.assign(new Error('payment not found'), { status: 404 });
  const { name, card, amount } = read(id);
  return { name, card: '**** ' + card.slice(-4), amount };
}

module.exports = { create, read, readFor };
