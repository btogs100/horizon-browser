// The chocolate wheel: every fete has one, and nobody remembers ever winning chocolate. Eleven fields. Weights are the odds, and the odds are
// shown to the player as they are.
export const SPIN_COST = 9000;
export const SEGMENTS = [
  { id: 'c1', kind: 'credits', value: 2000, weight: 240, name: '2,000 credits', color: '#ffe39a', icon: 'coin' },
  { id: 'p1', kind: 'part', stage: 1, weight: 120, name: 'Street part', color: '#8fd0c0', icon: 'wrench' },
  { id: 'c2', kind: 'credits', value: 5000, weight: 200, name: '5,000 credits', color: '#fff6dc', icon: 'coin' },
  { id: 'k1', kind: 'cosmetic', weight: 110, name: 'Cosmetic item', color: '#ef7f98', icon: 'brush' },
  { id: 'c3', kind: 'credits', value: 9000, weight: 130, name: '9,000 credits', color: '#f5b21c', icon: 'coin' },
  { id: 'p2', kind: 'part', stage: 2, weight: 60, name: 'Sport part', color: '#3fa7a5', icon: 'wrench' },
  { id: 'x1', kind: 'xp', value: 500, weight: 60, name: '500 experience', color: '#fff6dc', icon: 'star' },
  { id: 'c4', kind: 'credits', value: 18000, weight: 45, name: '18,000 credits', color: '#e8822a', icon: 'coin' },
  { id: 'p3', kind: 'part', stage: 3, weight: 18, name: 'Race part', color: '#1d8fd0', icon: 'wrench' },
  { id: 'c5', kind: 'credits', value: 60000, weight: 8, name: '60,000 credits', color: '#2f6b4f', icon: 'coin' },
  { id: 'car', kind: 'car', weight: 9, name: 'Rare car', color: '#2b1d1a', icon: 'trophy' },
];
export const TOTAL = SEGMENTS.reduce((a, s) => a + s.weight, 0);
export const odds = () => SEGMENTS.map((s) => ({ ...s, p: s.weight / TOTAL }));
/** Picks a segment. `r` is a random number in [0, 1). */
export function pickSegment(r = Math.random()) {
  let t = r * TOTAL;
  for (const s of SEGMENTS) {
    t -= s.weight;
    if (t < 0) return s;
  }
  return SEGMENTS[0];
}
export const COSMETICS = [
  { id: 'finish:pearl', name: 'Pearl finish' },
  { id: 'finish:chrome', name: 'Mirror finish' },
  { id: 'pattern:galahs', name: 'Galah wrap' },
  { id: 'pattern:opal', name: 'Opal wrap' },
  { id: 'pattern:lights', name: 'String lights wrap' },
  { id: 'decal:heart', name: 'Heart decal' },
  { id: 'decal:visitor', name: 'Tourist decal' },
  { id: 'decal:crown', name: 'Crown decal' },
  { id: 'horn:kookaburra', name: 'Kookaburra horn' },
  { id: 'horn:icecream', name: 'Ice cream van horn' },
  { id: 'horn:galah', name: 'Galah horn' },
  { id: 'suit:gold', name: 'Golden racing suit' },
  { id: 'smoke:galah', name: 'Galah pink tire smoke' },
  { id: 'smoke:gum', name: 'Gum green tire smoke' },
];
const PART_IDS = ['engine', 'tires', 'suspension', 'aero', 'brakes', 'weight'];
/** Adds a prize to the profile and says what happened. Duplicates turn into credits. */
export function award(profile, seg, entry, R = Math.random) {
  const pick = (a) => a[Math.floor(R() * a.length)];
  if (seg.kind === 'credits') {
    profile.credits += seg.value;
    return { title: seg.name, text: 'Straight into your pocket.', icon: 'coin' };
  }
  if (seg.kind === 'xp') {
    profile.xp += seg.value;
    return { title: seg.name, text: 'Experience for your level.', icon: 'star' };
  }
  if (seg.kind === 'part') {
    const id = pick(PART_IDS);
    const k = `${id}:${seg.stage}`;
    profile.parts[k] = (profile.parts[k] || 0) + 1;
    return {
      title: `${seg.name}: ${id}`,
      text: `A free stage ${seg.stage} ${id} part. Fit it to any car in the garage.`,
      icon: 'wrench',
      part: k,
    };
  }
  if (seg.kind === 'cosmetic') {
    const left = COSMETICS.filter((c) => !profile.cosmetics.includes(c.id));
    if (!left.length) {
      profile.credits += 6000;
      return { title: '6,000 credits', text: 'You already own every cosmetic item, so here is lunch money.', icon: 'coin' };
    }
    const c = pick(left);
    profile.cosmetics.push(c.id);
    return { title: c.name, text: 'Unlocked. Find it in the paint shop or in settings.', icon: 'brush', cosmetic: c.id };
  }
  const pool = entry.cars.filter((c) => c.rare && !c.prize);
  const own = new Set(profile.cars.map((c) => c.id));
  const fresh = pool.filter((c) => !own.has(c.id));
  if (!fresh.length) {
    profile.credits += 120000;
    return { title: '120,000 credits', text: 'You already own every rare car. The stall pays out instead.', icon: 'coin' };
  }
  const car = pick(fresh);
  return { title: `${car.maker} ${car.name}`, text: 'A rare car! It is waiting in your garage.', icon: 'trophy', car: car.id };
}
