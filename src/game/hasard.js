// Hasard reproductible (mulberry32) : même graine, même partie.
let graine = Date.now() >>> 0;

export function setSeed(n) { graine = n >>> 0; }
export function getSeed() { return graine; }

export function random() {
  graine = (graine + 0x6D2B79F5) >>> 0;
  let t = graine;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
