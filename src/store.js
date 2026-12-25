const fs = require('fs');
const path = require('path');

const dir = () => process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const file = name => path.join(dir(), name + '.json');
const rows = name => (fs.existsSync(file(name)) ? JSON.parse(fs.readFileSync(file(name), 'utf8')) : []);

// Write to a new file first, then swap it in, so a crash never leaves half a file.
function write(name, list) {
  fs.mkdirSync(dir(), { recursive: true });
  fs.writeFileSync(file(name) + '.new', JSON.stringify(list, null, 1), { mode: 0o600 });
  fs.renameSync(file(name) + '.new', file(name));
}

const all = () => rows('payments');

function save(record) {
  const list = all().filter(r => r.id !== record.id);
  list.push(record);
  write('payments', list);
}

module.exports = { all, save, get: id => all().find(r => r.id === id), rows, write };
