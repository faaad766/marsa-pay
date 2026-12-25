const crypto = require('crypto');
const store = require('./store');

// Each line includes the hash of the line before it, so changing an old line breaks every later one.
const digest = e => crypto.createHash('sha256').update(JSON.stringify([e.at, e.who, e.action, e.id, e.previous])).digest('hex');

function note(who, action, id = null) {
  const list = store.rows('audit');
  const entry = { at: new Date().toISOString(), who, action, id, previous: list.length ? list[list.length - 1].hash : '' };
  store.write('audit', [...list, { ...entry, hash: digest(entry) }]);
}

function intact() {
  let previous = '';
  return store.rows('audit').every(e => {
    const ok = e.previous === previous && e.hash === digest(e);
    previous = e.hash;
    return ok;
  });
}

module.exports = { note, intact };
