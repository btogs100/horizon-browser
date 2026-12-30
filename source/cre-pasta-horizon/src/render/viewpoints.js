// Where the on-board cameras sit. Worked out from the shape of each body, so a new car needs no extra data for its cameras.
// Everything is in body coordinates: x to the left, y up from the road, z forward.

/** Highest point of the bodywork above (x, z), or -1 where there is none. Nothing above `limit` counts. */
function top(parts, x, z, limit = 9) {
  let best = -1;
  for (const g of parts) {
    const p = g.attributes.position,
      ix = g.index;
    for (let i = 0; i < ix.count; i += 3) {
      const a = ix.getX(i),
        b = ix.getX(i + 1),
        c = ix.getX(i + 2);
      const az = p.getZ(a) - z,
        bz = p.getZ(b) - z,
        cz = p.getZ(c) - z;
      if ((az > 0 && bz > 0 && cz > 0) || (az < 0 && bz < 0 && cz < 0)) continue;
      const ax = p.getX(a) - x,
        bx = p.getX(b) - x,
        cx = p.getX(c) - x;
      const u = bx * cz - cx * bz,
        v = cx * az - ax * cz,
        w = ax * bz - bx * az,
        s = u + v + w;
      if (!s || (u > 0 || v > 0 || w > 0) === (u < 0 || v < 0 || w < 0)) continue;
      const y = (u * p.getY(a) + v * p.getY(b) + w * p.getY(c)) / s;
      if (y < limit) best = Math.max(best, y);
    }
  }
  return best;
}
/** M is a car model from CarAssets. Returns { first, dash, hood, bumper }, each [x, y, z]. */
export function viewpoints(M) {
  if (M.views) return M.views;
  const L = M.lod[0],
    body = [L.paint, L.trim].filter(Boolean),
    H = M.bounds[1],
    nose = Math.max(...body.map((q) => q.boundingBox.max.z)),
    dr = M.meta.driver || { x: 0.35, y: 0.4, z: 0 };
  // the foot of the windshield is the foremost piece of glass near the middle of the car
  let cowl = null;
  const g = L.glass?.attributes.position;
  if (g)
    for (let i = 0; i < g.count; i++)
      if (Math.abs(g.getX(i)) < 0.32 && g.getZ(i) > dr.z && (!cowl || g.getZ(i) > cowl[1])) cowl = [g.getY(i), g.getZ(i)];
  const eye = [dr.x, dr.y + 0.79, dr.z + 0.02],
    wheel = dr.wheel?.[2] ?? eye[2] + 0.42,
    glass = !!cowl;
  cowl ||= [eye[1] - 0.42, nose - 1];
  // the driver of a low car sits up until the road shows over the dashboard and the hood, as far as the roof allows
  let need = eye[1],
    roof = 9;
  for (const q of [L.paint, L.trim, L.glass]) {
    const y = q ? top([q], eye[0], eye[2]) : -1;
    if (y > eye[1]) roof = Math.min(roof, y);
  }
  for (let z = wheel + 0.1; z < nose; z += 0.09)
    for (const x of [-0.12, 0, 0.12]) {
      const y = top(body, eye[0] + x, z, eye[1] + 0.08);
      if (y > 0) need = Math.max(need, y + (z - eye[2]) * 0.123);
    }
  eye[1] = Math.max(eye[1], Math.min(need, roof - 0.085));
  // hood: on the bodywork ahead of the wipers, high enough to look over whatever rises in front,
  // and as far back as it takes for a strip of a steep hood to stay in the picture
  const line = [];
  for (let z = nose - 0.06; z > cowl[1]; z -= 0.1)
    line.push([z, Math.max(...[-0.42, -0.2, 0, 0.2, 0.42].map((x) => top(body, x, z)))]);
  let hz = Math.min(cowl[1] + 0.34, nose - 0.2),
    hy = -1;
  // something stands on the hood (a lamp pod, a blower): sit on top of it instead of behind it
  const mid = line.map(([z]) => Math.max(...[-0.12, 0, 0.12].map((x) => top(body, x, z)))),
    box = mid.findLastIndex((y, i) => i < mid.length - 1 && line[i][0] < nose - 0.3 && y - mid[i + 1] > 0.07);
  if (box >= 0) {
    let i = box;
    while (i > 0 && mid[i - 1] > mid[box] - 0.05) i--;
    hz = line[i][0];
    hy = Math.max(...mid.slice(i, box + 1)) + 0.11;
  }
  for (; box < 0 && hz >= cowl[1] + 0.04; hz -= 0.1) {
    const ahead = line.filter((q) => q[0] > hz - 0.05);
    hy = Math.max(top(body, 0, hz) + 0.15, ...ahead.map((q) => q[1] + 0.07));
    if (Math.max(...ahead.map((q) => (q[1] - hy) / Math.max(0.12, q[0] - hz))) > -0.47) break;
  }
  hz = Math.max(hz, cowl[1] + 0.04);
  // an aero screen is low enough to look over
  let rim = 0;
  if (g) for (let i = 0; i < g.count; i++) if (Math.abs(g.getX(i)) < 0.4 && g.getZ(i) > dr.z) rim = Math.max(rim, g.getY(i));
  const low = dr.y + 0.79; // where the eyes would be without sitting up
  // dash: past the steering wheel, just above the top of the dashboard
  const dash = [
    dr.x * 0.82,
    Math.max(cowl[0] + 0.15, low - 0.13, rim < low - 0.05 ? rim + 0.1 : 0),
    Math.min(wheel + 0.1, cowl[1] - 0.18),
  ];
  // and above whatever stands on the hood right in front of it
  let high = -1;
  for (let z = glass ? cowl[1] + 0.05 : dash[2] + 0.1; z < nose; z += 0.09)
    for (const x of [-0.1, 0, 0.1]) high = Math.max(high, top(body, dash[0] + x, z));
  if (high > dash[1] - 0.03) dash[1] = high + 0.08;
  M.views = {
    first: eye,
    dash,
    hood: [0, hy > 0.3 ? hy : cowl[0] + 0.1, hz],
    bumper: [0, 0.42 + Math.max(0, H - 1.35) * 0.24, nose + 0.05],
  };
  return M.views;
}
