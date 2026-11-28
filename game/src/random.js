// A small seeded random source (mulberry32), so a ?seed=N run plays the same way every
// time and the screenshot scenes are reproducible. The world never calls Math.random.

/** A mulberry32 generator seeded from a 32-bit integer. */
export function createRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random number in [min, max). */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** A random integer in [min, max]. */
export function rangeInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** One of the entries of `list`, picked at random. */
export function pick(random, list) {
  return list[Math.floor(random() * list.length)];
}
