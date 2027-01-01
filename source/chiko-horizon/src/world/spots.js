/** Is there nothing solid within r meters, and no road? */
export function freeSpot(places, x, z, r) {
  const q = places.e.roads.query(x, z, null, {});
  if (q.e && q.d < q.e.half + 0.8) return false;
  return !places.solids.near(x, z, r).some((o) => Math.hypot(o.x - x, o.z - z) < (o.r || Math.hypot(o.hx, o.hz)) + r);
}
