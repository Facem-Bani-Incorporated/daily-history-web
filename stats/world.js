/* The world drawn as dots: a globe for who is here now, a flat map for where everyone is from.
   Outlines come from Natural Earth (public domain); see world.json. */

const RAD = Math.PI / 180;
const TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

export async function loadWorld() {
  const w = await (await fetch('world.json')).json();
  const lon = new Int16Array(bytes(w.lon).buffer), lat = new Int16Array(bytes(w.lat).buffer);
  const dots = new Float32Array(lon.length * 3);
  for (let i = 0; i < lon.length; i++) put(dots, i, lon[i] / 100, lat[i] / 100);
  const codes = w.codes.split(' '), centre = new Float32Array(codes.length * 3);
  w.centre.forEach(([x, y], i) => put(centre, i, x, y));
  return {
    codes, index: new Map(codes.map((c, i) => [c, i])), at: w.centre, centre, dots, own: bytes(w.own),
    map: { cols: w.map.cols, rows: w.map.rows, r: bytes(w.map.r), c: bytes(w.map.c), own: bytes(w.map.own) },
  };
}
function put(out, i, lon, lat) {
  const c = Math.cos(lat * RAD);
  out[i * 3] = c * Math.sin(lon * RAD); out[i * 3 + 1] = Math.sin(lat * RAD); out[i * 3 + 2] = c * Math.cos(lon * RAD);
}

function sprite(size, stops) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, s]) => g.addColorStop(o, s)); x.fillStyle = g; x.fillRect(0, 0, size, size);
  return c;
}

const LEVELS = 6;

export class Globe {
  /** `onFrame(project)` runs after each frame, so labels can follow the countries. */
  constructor(canvas, world, onFrame = () => {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.world = world; this.onFrame = onFrame;
    this.lon = 14 * RAD; this.lat = 24 * RAD; this.target = null; this.held = 0; this.last = 0; this.running = false;
    this.glow = new Float32Array(world.codes.length); this.want = new Float32Array(world.codes.length);
    this.buckets = Array.from({ length: LEVELS }, () => ({ n: 0, x: new Float32Array(world.own.length), y: new Float32Array(world.own.length) }));
    this.light = sprite(128, [[0, 'rgba(255,214,140,.95)'], [0.12, 'rgba(255,196,98,.60)'], [0.42, 'rgba(245,170,70,.16)'], [1, 'rgba(245,170,70,0)']]);
    this.drag();
    new ResizeObserver(() => this.size()).observe(canvas);
    this.size();
    document.addEventListener('visibilitychange', () => this.run());
    new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; this.run(); }).observe(canvas);
  }

  /** Map of country code to 2 (someone is here now) or 1 (someone was here today). */
  people(lit) {
    this.want.fill(0);
    for (const [cc, v] of lit) { const i = this.world.index.get(cc); if (i !== undefined) this.want[i] = v; }
    if (calm.matches) { this.glow.set(this.want); this.draw(0); }
  }

  look(cc) {
    const i = this.world.index.get(cc);
    if (i === undefined) return;
    const [x, y] = this.world.at[i];
    this.target = { lon: x * RAD, lat: Math.max(-32, Math.min(46, y * 0.72)) * RAD };
    if (calm.matches) { this.lon = this.target.lon; this.lat = this.target.lat; this.draw(0); }
  }
  get free() { return performance.now() > this.held; }

  size() {
    const b = this.canvas.getBoundingClientRect();
    if (!b.width || !b.height) return;
    const k = Math.min(2, devicePixelRatio || 1);
    this.k = k; this.w = b.width; this.h = b.height;
    this.canvas.width = Math.round(b.width * k); this.canvas.height = Math.round(b.height * k);
    this.r = Math.min(b.width, b.height) * 0.462; this.cx = b.width / 2; this.cy = b.height / 2;
    const { ctx, r, cx, cy } = this;
    this.body = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.45, r * 0.1, cx, cy, r);
    this.body.addColorStop(0, '#151922'); this.body.addColorStop(0.62, '#0d1017'); this.body.addColorStop(1, '#090b10');
    this.halo = ctx.createRadialGradient(cx, cy, r * 0.97, cx, cy, r * 1.08);
    this.halo.addColorStop(0, 'rgba(126,152,214,.24)'); this.halo.addColorStop(0.4, 'rgba(110,136,200,.07)'); this.halo.addColorStop(1, 'rgba(110,136,200,0)');
    this.draw(performance.now());
  }

  run() {
    const go = !document.hidden && this.seen !== false && !calm.matches;
    if (go && !this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame((t) => this.frame(t)); }
    if (!go) this.running = false;
  }
  frame(t) {
    if (!this.running) return;
    const dt = Math.min(60, t - this.last) / 1000; this.last = t;
    if (!this.dragging) {
      if (this.target && this.free) {
        const k = 1 - Math.exp(-dt * 1.9);
        let d = this.target.lon - this.lon; d -= TAU * Math.round(d / TAU);
        this.lon += d * k; this.lat += (this.target.lat - this.lat) * k;
      } else { this.lon += (this.speed || 0) * dt + (this.free ? 0.09 * dt : 0); this.speed = (this.speed || 0) * Math.exp(-dt * 2.4); }
    }
    const ease = 1 - Math.exp(-dt * 2.6);
    for (let i = 0; i < this.glow.length; i++) this.glow[i] += (this.want[i] - this.glow[i]) * ease;
    this.draw(t);
    requestAnimationFrame((n) => this.frame(n));
  }

  /** Where a country's middle is on screen; z > 0 faces us. */
  project(cc) {
    const i = this.world.index.get(cc);
    return i === undefined ? null : this.point(this.world.centre, i);
  }
  point(a, i) {
    const x = a[i * 3], y = a[i * 3 + 1], z = a[i * 3 + 2], { sl, cl, sp, cp } = this;
    const z1 = x * sl + z * cl;
    return { x: this.cx + (x * cl - z * sl) * this.r, y: this.cy - (y * cp - z1 * sp) * this.r, z: y * sp + z1 * cp };
  }

  draw(t) {
    const { ctx, k, w, h, r, cx, cy, world, glow, buckets } = this;
    if (!w) return;
    this.sl = Math.sin(this.lon); this.cl = Math.cos(this.lon); this.sp = Math.sin(this.lat); this.cp = Math.cos(this.lat);
    const { sl, cl, sp, cp } = this;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = this.halo; ctx.beginPath(); ctx.arc(cx, cy, r * 1.08, 0, TAU); ctx.fill();
    ctx.fillStyle = this.body; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();

    const { dots, own } = world, size = Math.max(0.8, r * 0.0049), warm = [];
    for (const b of buckets) b.n = 0;
    for (let i = 0, j = 0; i < own.length; i++, j += 3) {
      const x = dots[j], y = dots[j + 1], z = dots[j + 2], z1 = x * sl + z * cl, depth = y * sp + z1 * cp;
      if (depth < 0.03) continue;
      const px = cx + (x * cl - z * sl) * r, py = cy - (y * cp - z1 * sp) * r, g = glow[own[i]];
      if (g > 0.02) { warm.push(px, py, depth, g); continue; }
      const b = buckets[Math.min(LEVELS - 1, (depth * LEVELS) | 0)];
      b.x[b.n] = px; b.y[b.n++] = py;
    }
    buckets.forEach((b, level) => {
      const d = (level + 0.5) / LEVELS, s = size * (0.72 + 0.34 * d);
      ctx.fillStyle = `rgba(150,160,184,${(0.10 + 0.40 * d).toFixed(3)})`;
      ctx.beginPath();
      for (let i = 0; i < b.n; i++) { ctx.moveTo(b.x[i] + s, b.y[i]); ctx.arc(b.x[i], b.y[i], s, 0, TAU); }
      ctx.fill();
    });
    for (let i = 0; i < warm.length; i += 4) {
      const d = warm[i + 2], g = warm[i + 3], hot = Math.max(0, g - 1), s = size * (0.8 + 0.3 * d) * (1 + 0.32 * hot);
      const m = Math.min(1, g);
      ctx.fillStyle = `rgba(${(150 + 62 * m + 43 * hot) | 0},${(160 - 8 * m + 60 * hot) | 0},${(184 - 108 * m + 62 * hot) | 0},${((0.10 + 0.40 * d) * (1 - m) + m * (0.22 + 0.62 * d) + hot * 0.16).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(warm[i], warm[i + 1], s, 0, TAU); ctx.fill();
    }

    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < glow.length; i++) {
      const hot = glow[i] - 1;
      if (hot < 0.04) continue;
      const p = this.point(world.centre, i);
      if (p.z < 0.02) continue;
      const s = r * (0.52 + 0.05 * Math.sin(t / 620 + i)) * hot;
      ctx.globalAlpha = Math.min(1, p.z * 1.5) * 0.85;
      ctx.drawImage(this.light, p.x - s / 2, p.y - s / 2, s, s);
      ctx.globalAlpha = 1;
      if (t) this.rings(i, t, hot);
    }
    ctx.globalCompositeOperation = 'source-over';
    this.onFrame(this);
  }

  /** Two ripples that spread over the ground, so they bend with the globe. */
  rings(i, t, hot) {
    const c = this.world.centre, a = [c[i * 3], c[i * 3 + 1], c[i * 3 + 2]], flat = Math.hypot(a[0], a[2]) || 1;
    const u = [a[2] / flat, 0, -a[0] / flat], v = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]];
    const { ctx } = this, q = new Float32Array(3);
    for (let n = 0; n < 2; n++) {
      const f = (t / 2800 + n / 2 + i * 0.13) % 1, rho = (1 + 13 * (1 - (1 - f) ** 2)) * RAD, sr = Math.sin(rho), cr = Math.cos(rho);
      ctx.strokeStyle = `rgba(255,206,122,${((1 - f) * 0.75 * hot).toFixed(3)})`; ctx.lineWidth = 1.4;
      ctx.beginPath();
      let pen = false;
      for (let s = 0; s <= 56; s++) {
        const th = (s / 56) * TAU, ct = Math.cos(th) * sr, st = Math.sin(th) * sr;
        for (let m = 0; m < 3; m++) q[m] = a[m] * cr + u[m] * ct + v[m] * st;
        const p = this.point(q, 0);
        if (p.z < 0) { pen = false; continue; }
        pen ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); pen = true;
      }
      ctx.stroke();
    }
  }

  drag() {
    const c = this.canvas;
    let x = 0, y = 0, when = 0;
    c.addEventListener('pointerdown', (e) => { this.dragging = true; this.speed = 0; x = e.clientX; y = e.clientY; when = e.timeStamp; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const dx = (e.clientX - x) / this.r, dt = Math.max(8, e.timeStamp - when) / 1000;
      this.lon -= dx; this.speed = Math.max(-3, Math.min(3, -dx / dt));
      if (e.pointerType === 'mouse') this.lat = Math.max(-1.1, Math.min(1.1, this.lat + (e.clientY - y) / this.r));
      x = e.clientX; y = e.clientY; when = e.timeStamp; this.held = performance.now() + 9000;
      if (!this.running) this.draw(0);
    });
    for (const end of ['pointerup', 'pointercancel']) c.addEventListener(end, () => { this.dragging = false; });
  }
}

/** The flat map: every country at once, brighter with more people. Returns a finder for hovering. */
export function drawMap(canvas, world, value) {
  const { map, codes } = world, b = canvas.getBoundingClientRect();
  if (!b.width) return () => null;
  const k = Math.min(2, devicePixelRatio || 1), ctx = canvas.getContext('2d');
  const step = b.width / (map.cols + 0.5), high = Math.ceil(map.rows * step * 0.866);
  canvas.style.height = high + 'px'; canvas.width = Math.round(b.width * k); canvas.height = Math.round(high * k);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const max = Math.max(1, ...value.values()), s = step * 0.34, cell = new Map();
  for (let i = 0; i < map.r.length; i++) {
    const cc = codes[map.own[i]], n = value.get(cc) || 0, r = map.r[i], c = map.c[i];
    const x = (c + (r % 2 ? 0.5 : 0) + 0.5) * step, y = (r + 0.5) * step * 0.866, f = n ? 0.18 + 0.82 * Math.sqrt(n / max) : 0;
    ctx.fillStyle = n ? `rgb(${(120 + 135 * f) | 0},${(82 + 132 * f) | 0},${(34 + 104 * f) | 0})` : 'rgba(150,160,184,.17)';
    ctx.beginPath(); ctx.arc(x, y, n ? s * 1.12 : s, 0, TAU); ctx.fill();
    if (n) cell.set(r * 1000 + c, cc);
  }
  return (x, y) => {
    let best = null, near = (step * 2.2) ** 2;
    for (const [id, cc] of cell) {
      const r = Math.floor(id / 1000), c = id % 1000, dx = (c + (r % 2 ? 0.5 : 0) + 0.5) * step - x, dy = (r + 0.5) * step * 0.866 - y, d = dx * dx + dy * dy;
      if (d < near) { near = d; best = cc; }
    }
    return best;
  };
}
