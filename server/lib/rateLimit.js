/**
 * A small in-memory limit: at most `max` calls per key in `windowMs`. For
 * the public forms, so that a script can't flood them. Kept per server
 * process, which is enough for one dyno.
 */
export const createRateLimit = ({ max, windowMs, maxKeys = 10000 }) => {
  const hits = new Map();
  return (key, now = Date.now()) => {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    // Forget the oldest keys, so the map can't grow without end
    if (hits.size > maxKeys) {
      hits.delete(hits.keys().next().value);
    }
    return true;
  };
};
