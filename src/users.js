const crypto = require('crypto');
const store = require('./store');

// Passwords are never saved. Only a slow, salted scrypt result is.
const slow = (password, salt) => crypto.scryptSync(password, salt, 32, { N: 16384, r: 8, p: 1 });

function add(name, password) {
  if (typeof password !== 'string' || password.length < 12) throw new Error('password needs 12 characters or more');
  const list = store.rows('users');
  if (list.some(u => u.name === name)) throw new Error('that name is taken');
  const salt = crypto.randomBytes(16);
  store.write('users', [...list, { name, salt: salt.toString('base64'), hash: slow(password, salt).toString('base64') }]);
}

function check(name, password) {
  const user = store.rows('users').find(u => u.name === name);
  // Do the same work for unknown names, so timing does not reveal who has an account.
  const salt = user ? Buffer.from(user.salt, 'base64') : Buffer.alloc(16);
  const wanted = user ? Buffer.from(user.hash, 'base64') : Buffer.alloc(32);
  const same = crypto.timingSafeEqual(slow(String(password).slice(0, 200), salt), wanted);
  return !!user && same;
}

module.exports = { add, check };
