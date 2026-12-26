// Slice of Luck: a prize wheel cut like a pizza. Weights are the odds, and the odds are shown to the player as they are.
export const SPIN_COST = 9000;
export const SEGMENTS = [
  { id: 'c1', kind: 'credits', value: 2000, weight: 240, name: '2,000 credits', color: '#e3a53a', icon: 'coin' },
  { id: 'p1', kind: 'part', stage: 1, weight: 120, name: 'Street part', color: '#2f5a4f', icon: 'wrench' },
  { id: 'c2', kind: 'credits', value: 5000, weight: 200, name: '5,000 credits', color: '#f1e6cc', icon: 'coin' },
  { id: 'k1', kind: 'cosmetic', weight: 110, name: 'Cosmetic item', color: '#b8402c', icon: 'brush' },
  { id: 'c3', kind: 'credits', value: 9000, weight: 130, name: '9,000 credits', color: '#8a9a45', icon: 'coin' },
  { id: 'p2', kind: 'part', stage: 2, weight: 60, name: 'Sport part', color: '#2f5a4f', icon: 'wrench' },
  { id: 'x1', kind: 'xp', value: 500, weight: 60, name: '500 experience', color: '#f1e6cc', icon: 'pepper' },
  { id: 'c4', kind: 'credits', value: 18000, weight: 45, name: '18,000 credits', color: '#e3a53a', icon: 'coin' },
  { id: 'p3', kind: 'part', stage: 3, weight: 18, name: 'Race part', color: '#5f87a0', icon: 'wrench' },
  { id: 'c5', kind: 'credits', value: 60000, weight: 8, name: '60,000 credits', color: '#b8402c', icon: 'coin' },
  { id: 'car', kind: 'car', weight: 9, name: 'Rare car', color: '#2b1a10', icon: 'star' },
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
  { id: 'pattern:aspen', name: 'Aspen leaf wrap' },
  { id: 'pattern:trout', name: 'Trout wrap' },
  { id: 'pattern:stars', name: 'Night sky wrap' },
  { id: 'decal:heart', name: 'Heart decal' },
  { id: 'decal:visitor', name: 'Visitor decal' },
  { id: 'decal:crown', name: 'Crown decal' },
  { id: 'horn:whistle', name: 'Steam whistle horn' },
  { id: 'horn:rooster', name: 'Rooster horn' },
  { id: 'horn:elk', name: 'Elk bugle horn' },
  { id: 'suit:gold', name: 'Gold racing suit' },
  { id: 'smoke:sunset', name: 'Sunset tire smoke' },
  { id: 'smoke:alpine', name: 'Alpine blue tire smoke' },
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
    return { title: seg.name, text: 'Experience for your level.', icon: 'pepper' };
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
    return { title: '120,000 credits', text: 'You already own every rare car. The house pays out instead.', icon: 'coin' };
  }
  const car = pick(fresh);
  return { title: `${car.maker} ${car.name}`, text: 'A rare car! It is waiting in your garage.', icon: 'star', car: car.id };
}
