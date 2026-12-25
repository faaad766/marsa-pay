// A simple limit on how often one address can call us.
module.exports = function limit(max, windowMs) {
  const seen = new Map();
  return key => {
    const now = Date.now();
    const recent = (seen.get(key) || []).filter(t => now - t < windowMs);
    recent.push(now);
    if (seen.size > 10000) seen.clear();
    seen.set(key, recent);
    return recent.length <= max;
  };
};
