// The six parts of the island. `parts` in region.js: ellipses and boxes, tried in order; the last one is everything that is left.
export class Parts {
  constructor(region) {
    this.list = region.parts || [];
    this.byId = Object.fromEntries(this.list.map((p) => [p.id, p]));
  }
  _in(p, x, z, m = 0) {
    if (p.oval) return ((x - p.oval[0]) / (p.oval[2] + m)) ** 2 + ((z - p.oval[1]) / (p.oval[3] + m)) ** 2 < 1;
    if (p.box) return x > p.box[0] - m && z > p.box[1] - m && x < p.box[2] + m && z < p.box[3] + m;
    return true;
  }
  /** The part at a position. With `now` given, that part reaches 50 m farther, so that nobody crosses a line ten times in a parking lot. */
  at(x, z, now = null) {
    if (now && this.byId[now] && this._in(this.byId[now], x, z, 50) && (this.byId[now].oval || this.byId[now].box)) return now;
    for (const p of this.list) if (this._in(p, x, z, now && !p.last ? -30 : 0)) return p.id;
    return this.list.at(-1)?.id ?? null;
  }
}
