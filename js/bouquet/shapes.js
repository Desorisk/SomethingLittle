"use strict";

/* Flower shapes, made only from points. Nothing here draws: each builder fills a PointCloud. */
const BouquetShapes = (() => {
  const { PI, sin, cos, abs, min, max, sqrt, pow, floor } = Math;
  const TAU = PI * 2;
  const mix = (a, b, t) => a + (b - a) * t;
  const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const smooth = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  class PointCloud {
    constructor() { this.position = []; this.normal = []; this.color = []; this.size = []; this.order = []; }
    get count() { return this.size.length; }
    add(p, n, c, size) {
      this.position.push(p[0], p[1], p[2]);
      this.normal.push(n[0], n[1], n[2]);
      this.color.push(c[0], c[1], c[2]);
      this.size.push(size);
      this.order.push(0);
    }
    // Keeps only the dots from "first" on that pass test(x, y, z, index).
    keep(first, test) {
      let to = first;
      for (let i = first; i < this.count; i++) {
        if (!test(this.position[i * 3], this.position[i * 3 + 1], this.position[i * 3 + 2], i)) continue;
        for (const list of [this.position, this.normal, this.color]) for (let j = 0; j < 3; j++) list[to * 3 + j] = list[i * 3 + j];
        this.size[to] = this.size[i];
        this.order[to++] = this.order[i];
      }
      for (const list of [this.position, this.normal, this.color]) list.length = to * 3;
      this.size.length = this.order.length = to;
    }
  }

  // Moves a flower built around +Z so that it sits at "at" and faces "facing".
  function placer(at, facing, spin = 0) {
    const f = unit(facing);
    const side = unit(cross(abs(f[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], f)), up = cross(f, side);
    const c = cos(spin), s = sin(spin);
    const turn = ([x, y, z]) => {
      const a = x * c - y * s, b = x * s + y * c;
      return [0, 1, 2].map((i) => side[i] * a + up[i] * b + f[i] * z);
    };
    return { turn, move: (p) => { const q = turn(p); return [q[0] + at[0], q[1] + at[1], q[2] + at[2]]; } };
  }

  // A tube along curve(t), t from 0 to 1.
  function tube(cloud, place, curve, radius, length, gap, color) {
    const rows = Math.ceil(length / gap);
    for (let i = 0; i <= rows; i++) {
      const t = i / rows, p = curve(t);
      const along = unit(sub(curve(t + 0.01), curve(t - 0.01)));
      const a = unit(cross(along, abs(along[0]) > 0.8 ? [0, 1, 0] : [1, 0, 0])), b = cross(along, a);
      const r = radius(t), ring = max(5, Math.ceil((TAU * r) / gap));
      for (let k = 0; k < ring; k++) {
        const q = ((k + (i % 2) / 2) / ring) * TAU;
        const n = [0, 1, 2].map((j) => a[j] * cos(q) + b[j] * sin(q));
        cloud.add(place.move([p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r]), place.turn(n), color(t, q), gap * 1.35 * (place.scale || 1));
      }
    }
  }

  const LILY = {
    core: rgb("#C4115C"), pink: rgb("#EE4C93"), blush: rgb("#FBB4D0"), edge: rgb("#FFF7F8"),
    speck: rgb("#7D0A3B"), rib: rgb("#B50F55"), throat: rgb("#A9C95A"),
    filament: rgb("#CFE3A0"), anther: rgb("#A8481A"), antherLight: rgb("#D9782F"), pistil: rgb("#B9D487"), stigma: rgb("#8C3A6B"),
  };

  // A stargazer lily, about 1 unit from its middle to the petal tips.
  // gap is the space between dots: smaller means more dots.
  function buildLily(cloud, { at = [0, 0, 0], facing = [0, 0, 1], spin = 0, scale = 1, gap = 0.0085, rand = Math.random } = {}) {
    const base = placer(at, facing, spin);
    const place = { scale, turn: base.turn, move: (p) => base.move([p[0] * scale, p[1] * scale, p[2] * scale]) };

    for (let petal = 0; petal < 6; petal++) {
      const inner = petal % 2 === 0; // three wide petals in front, three narrower ones behind
      const angle = (petal / 6) * TAU + (rand() - 0.5) * 0.1;
      const long = (inner ? 1.2 : 1.24) * mix(0.96, 1.04, rand());
      const wide = inner ? 0.32 : 0.225;
      const curl = mix(1.55, 1.95, rand()), wave = rand() * TAU, lean = (rand() - 0.5) * 0.16;

      // Middle line of the petal: leaves the throat steeply, opens flat, then bends back at the tip.
      const STEPS = 80, line = [[0.05, inner ? 0.02 : -0.012]];
      for (let i = 1; i <= STEPS; i++) {
        const u = i / STEPS, tilt = 0.5 + 0.82 * smooth(0, 0.42, u) + curl * pow(max(0, u - 0.36) / 0.64, 2) * 0.62;
        const [r, z] = line[i - 1];
        line.push([r + (sin(tilt) * long) / STEPS, z + (cos(tilt) * long) / STEPS]);
      }
      const middle = (u) => {
        const x = min(max(u, 0), 1) * STEPS, i = min(STEPS - 1, floor(x)), f = x - i;
        return [mix(line[i][0], line[i + 1][0], f), mix(line[i][1], line[i + 1][1], f)];
      };
      const width = (x) => { const u = min(1, max(0, x)); return wide * (0.16 * (1 - u) + pow(u, 0.72) * pow(1 - u, 0.82) * 1.68); };

      const ca = cos(angle), sa = sin(angle);
      const surface = (u, v) => {
        const [r, z] = middle(u), w = width(u);
        const ruffle = sin(u * 17 + wave + (v > 0 ? 1.7 : 0)) * 0.034 * pow(abs(v), 3) * smooth(0.12, 0.4, u) * (1 - smooth(0.85, 1, u));
        const cup = v * v * w * mix(0.55, 0.16, smooth(0.1, 0.7, u));
        const groove = -0.016 * Math.exp(-pow(v / 0.1, 2)) * (1 - u);
        const across = v * w + lean * u * u * 0.6;
        return [r * ca - across * sa, r * sa + across * ca, z + cup + ruffle + groove];
      };

      // Speckles: raised dark dots on the lower two thirds
      const specks = Array.from({ length: inner ? 46 : 30 }, () => {
        const u = mix(0.13, 0.66, pow(rand(), 0.85));
        return { u, x: (rand() * 2 - 1) * 0.72 * width(u), r: mix(0.007, 0.0135, rand()) };
      });

      const step = gap / long, rows = floor(1 / step);
      for (let i = 0; i < rows; i++) {
        const u = (i + 0.5) * step, w = width(u), n = max(1, Math.ceil((2 * w) / gap));
        const near = specks.filter((s) => abs(s.u - u) * long < s.r);
        for (let k = 0; k < n; k++) {
          const v = ((k + 0.5 + (rand() - 0.5) * 0.35) / n) * 2 - 1, uu = min(0.999, u + (rand() - 0.5) * step * 0.35);
          const p = surface(uu, v), e = 0.006;
          const normal = unit(cross(sub(surface(uu + e, v), surface(uu - e, v)), sub(surface(uu, v + e * 3), surface(uu, v - e * 3))));

          // Deep pink middle, white border, streaks that follow the petal
          const rim = abs(v) + 0.05 * sin(uu * 40 + v * 9 + wave), tip = smooth(0.74, 1, uu);
          let c = mix3(LILY.core, LILY.pink, smooth(0.0, 0.5, abs(v) + uu * 0.32));
          c = mix3(c, LILY.blush, max(smooth(0.42, 0.8, rim), tip * 0.75));
          c = mix3(c, LILY.edge, max(smooth(0.68, 0.93, rim), smooth(0.9, 1, uu) * 0.7));
          c = mix3(c, LILY.rib, Math.exp(-pow(v / 0.05, 2)) * 0.75 * (1 - tip));
          c = mix3(c, LILY.edge, 0.09 * pow(abs(sin(v * 21)), 6));
          c = mix3(LILY.throat, c, smooth(0.02, 0.13, uu));
          const x = v * w;
          if (near.some((s) => pow((s.u - uu) * long, 2) + pow(s.x - x, 2) < s.r * s.r)) c = mix3(c, LILY.speck, 0.88);
          const shade = mix(0.5, 1, smooth(0, 0.26, uu)) * (inner ? 1 : 0.93) * mix(0.94, 1.05, rand());
          cloud.add(place.move(p), place.turn(normal), c.map((q) => min(1, q * shade)), gap * 1.75 * scale);
        }
      }
    }

    // Six long stamens, each with an orange-brown anther across its end
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) / 6) * TAU + (rand() - 0.5) * 0.25, reach = mix(0.27, 0.36, rand()), high = mix(0.74, 0.84, rand());
      const curve = (t) => { const r = 0.025 + reach * pow(max(0, t), 1.7); return [r * cos(a), r * sin(a), 0.03 + high * t - 0.08 * t * t * t]; };
      tube(cloud, place, curve, (t) => mix(0.0125, 0.0085, t), high, gap * 0.9, (t) => mix3(LILY.filament, LILY.blush, t * 0.55));
      const end = curve(1), twist = a + PI / 2 + (rand() - 0.5) * 0.7, dir = unit([cos(twist), sin(twist), -0.22]);
      const bean = (t) => { const s = t * 2 - 1; return [0, 1, 2].map((j) => end[j] + dir[j] * s * 0.088 + (j === 2 ? 0.02 - s * s * 0.022 : 0)); };
      tube(cloud, place, bean, (t) => 0.027 * sqrt(max(0.02, 1 - pow(t * 2 - 1, 2))), 0.176, gap * 0.75,
        (t, q) => mix3(LILY.anther, LILY.antherLight, 0.5 + 0.5 * sin(q * 2) * 0.8 + (rand() - 0.5) * 0.3));
    }
    // The pistil in the middle
    const pistil = (t) => [0.05 * t * t, -0.07 * t * t, 0.02 + 0.92 * t];
    tube(cloud, place, pistil, (t) => (mix(0.019, 0.014, t) + 0.024 * smooth(0.91, 0.96, t)) * sqrt(max(0, 1 - pow(max(0, t - 0.96) / 0.04, 2))), 0.92, gap * 0.9,
      (t) => mix3(LILY.pistil, LILY.stigma, smooth(0.9, 0.96, t)));
    const top = pistil(0.985); // closes the open end of the tube
    for (let i = 0; i < 90; i++) {
      const r = 0.034 * sqrt(i / 90), q = i * 2.39996, x = r * cos(q), y = r * sin(q);
      cloud.add(place.move([top[0] + x, top[1] + y, top[2] + 0.012 - r * r * 9]), place.turn(unit([x * 12, y * 12, 1])), LILY.stigma, gap * 1.35 * scale);
    }
  }

  const GOLDEN = 2.399963;
  // Zigzag from 0 to 1 and back, with sharp points: used for folded paper
  const zigzag = (x) => abs((((x % 1) + 1) % 1) * 2 - 1);

  // Covers surface(u, v) with evenly spaced dots. breadth(u) is its real width there, paint returns [r, g, b].
  function sheet(cloud, place, { surface, breadth, length, gap, paint, from = 0, to = 1, dot = 1.75, rand }) {
    const rows = max(2, Math.ceil(((to - from) * length) / gap)), e = 0.004;
    for (let i = 0; i < rows; i++) {
      const n = max(2, Math.ceil(breadth(from + ((i + 0.5) / rows) * (to - from)) / gap));
      for (let k = 0; k < n; k++) {
        const u = from + ((i + 0.5 + (rand() - 0.5) * 0.4) / rows) * (to - from), v = ((k + 0.5 + (rand() - 0.5) * 0.4) / n) * 2 - 1;
        const normal = unit(cross(sub(surface(u + e, v), surface(u - e, v)), sub(surface(u, v + e), surface(u, v - e))));
        const light = mix(0.95, 1.05, rand());
        cloud.add(place.move(surface(u, v)), place.turn(normal), paint(u, v).map((q) => min(1, q * light)), gap * dot);
      }
    }
  }
  const STILL = { move: (p) => p, turn: (n) => n };

  const ROSES = [
    { deep: rgb("#A84A68"), light: rgb("#EDB0C0") }, // dusty pink
    { deep: rgb("#C9976F"), light: rgb("#FFF1DC") }, // cream
    { deep: rgb("#87527F"), light: rgb("#D9B2D3") }, // mauve
  ];

  // A rose: 17 petals set by the golden angle, tight in the middle and curling open outside.
  function buildRose(cloud, { at, facing, spin = 0, radius: R = 0.33, tone = 0, gap = 0.0145, rand }) {
    const place = placer(at, facing, spin), { deep, light } = ROSES[tone % ROSES.length];
    for (let i = 0; i < 17; i++) {
      const t = i / 16, open = pow(t, 1.15), phi = i * GOLDEN, span = mix(1.75, 0.8, t), phase = rand() * TAU;
      const tall = R * mix(1.08, 0.7, open);
      const radius = (u) => R * ((0.07 + 0.78 * open) * sin(min(1, u) * 1.4) + 0.32 * open * smooth(0.68, 1.02, u));
      const surface = (u, v) => {
        const h = u * (1 - 0.13 * v * v * v * v - 0.02 * sin(v * 6 + phase)), a = phi + v * span;
        const r = radius(h) + R * 0.055 * v * (1 - 0.4 * t);
        return [r * cos(a), r * sin(a), tall * h - R * 0.3 * open * pow(smooth(0.72, 1.05, h), 2)];
      };
      sheet(cloud, place, {
        surface, gap, rand, from: 0.36, length: tall * 1.15, breadth: (u) => 2 * span * radius(u) + 0.02,
        paint: (u, v) => {
          const c = mix3(deep, light, smooth(0.5, 1.02, u) * mix(0.6, 1, t) + 0.12 * abs(v));
          const shade = mix(0.42, 1, smooth(0.4, 0.9, u));
          return mix3(c, light, smooth(0.93, 1, u) * 0.6).map((q) => q * shade);
        },
      });
    }
  }

  const LEAF = { dark: rgb("#1F4A2A"), mid: rgb("#3C7440"), rib: rgb("#86AE6C") };
  function buildLeaf(cloud, { at, facing, spin = 0, length = 0.7, wide = 0.15, bend = 0.25, gap = 0.016, rand }) {
    const width = (u) => wide * pow(max(0, sin(PI * pow(min(1, max(0, u)), 0.8))), 0.85) + 0.004;
    sheet(cloud, placer(at, facing, spin), {
      gap, rand, length, breadth: (u) => 2 * width(u),
      surface: (u, v) => [v * width(u), bend * length * u * u - abs(v) * width(u) * 0.35 + 0.012 * sin(u * 14) * v, u * length],
      paint: (u, v) => {
        const vein = pow(abs(sin((u * 9 - abs(v) * 1.6) * PI)), 14) * 0.35;
        return mix3(mix3(LEAF.dark, LEAF.mid, 0.25 + 0.6 * u), LEAF.rib, max(vein, abs(v) < 0.07 ? 0.75 : 0));
      },
    });
  }

  // Dark greenery inside the dome, so gaps between flowers look deep instead of empty
  function buildCore(cloud, { at, radius, gap, rand }) {
    const count = floor((TAU * radius * radius * 1.35) / (gap * gap));
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / count) * 1.35, r = sqrt(max(0, 1 - y * y)), a = i * GOLDEN, n = [r * cos(a), y, r * sin(a)];
      const q = radius * mix(0.94, 1.04, rand());
      cloud.add([at[0] + n[0] * q, at[1] + n[1] * q, at[2] + n[2] * q], n, mix3(LEAF.dark, LEAF.mid, rand() * 0.8), gap * 2.1);
    }
  }

  const PAPER = { outer: rgb("#FF9FC2"), inner: rgb("#FFC9DA"), rim: rgb("#FFE9EF"), deep: rgb("#D9739A") };
  const NECK = -1.62;

  // One sheet of folded paper rolled into a cone, with pointed corners along the top.
  function buildCone(cloud, { rim, top, corners, folds, turn = 0, from = 0, color, gap, rand }) {
    const surface = (t, v) => {
      const a = v * PI, corner = zigzag((a / TAU) * corners + turn);
      const fold = zigzag((a / TAU) * folds + turn * 3 + t * 0.12) - 0.5, small = zigzag((a / TAU) * folds * 2.0 + 0.3 - t * 0.7) - 0.5;
      const r = mix(0.19, rim, pow(max(0, t), 0.88)) * (1 + 0.115 * fold * mix(1.2, 0.8, t) + 0.028 * small) + 0.13 * corner * pow(max(0, t), 5);
      return [r * sin(a), mix(NECK, top + 0.44 * corner, t), r * cos(a)];
    };
    sheet(cloud, STILL, {
      surface, gap, rand, from, length: 2.05, breadth: (t) => TAU * mix(0.19, rim, pow(t, 0.88)),
      paint: (t) => mix3(mix3(PAPER.deep, color, smooth(-0.1, 0.45, t)), PAPER.rim, smooth(0.965, 0.98, t) * 0.9 + 0.12 * t),
    });
  }

  // The flared paper under the ribbon
  function buildBase(cloud, { gap, rand }) {
    const surface = (t, v) => {
      const a = v * PI, fold = zigzag((a / TAU) * 12) - 0.5, corner = zigzag((a / TAU) * 6 + 0.25);
      const r = mix(0.19, 0.62, pow(max(0, t), 1.15)) * (1 + 0.26 * fold * mix(0.5, 1, t));
      return [r * sin(a), NECK - t * (0.58 + 0.13 * corner), r * cos(a)];
    };
    sheet(cloud, STILL, {
      surface, gap, rand, length: 0.82, breadth: (t) => TAU * mix(0.2, 0.66, t),
      paint: (t) => mix3(mix3(PAPER.deep, PAPER.outer, smooth(0, 0.5, t)), PAPER.rim, smooth(0.94, 0.965, t) * 0.9),
    });
  }

  const CREAM = { light: rgb("#FFF6E0"), dark: rgb("#D8BE94") };
  function buildRibbon(cloud, { gap, rand }) {
    const satin = (edge, fold) => mix3(mix3(CREAM.dark, CREAM.light, fold), CREAM.dark, smooth(0.86, 0.95, edge) * 0.55);
    // The band around the neck
    sheet(cloud, STILL, {
      gap, rand, length: 0.2, breadth: () => TAU * 0.26,
      surface: (t, v) => [(0.245 + 0.02 * sin(t * PI)) * sin(v * PI), NECK + 0.1 - t * 0.2, (0.245 + 0.02 * sin(t * PI)) * cos(v * PI)],
      paint: (t) => satin(abs(t * 2 - 1), 0.65 + 0.35 * abs(sin(t * 9))),
    });
    for (const side of [-1, 1]) {
      // A loop: out to the side and back again
      sheet(cloud, STILL, {
        gap, rand, length: 1.3, breadth: (t) => 0.1 + 0.34 * pow(sin(t * PI), 1.3),
        surface: (t, v) => {
          const o = pow(max(0, sin(t * PI)), 1.25), pinch = 0.05 + 0.155 * o;
          return [side * 0.6 * o, NECK + v * pinch + 0.1 * o + 0.02 * sin(v * 5) * (1 - o), 0.31 + 0.15 * sin(t * TAU) - 0.1 * o];
        },
        paint: (t, v) => satin(abs(v), 0.55 + 0.45 * smooth(0, 0.7, sin(t * PI)) - 0.25 * (1 - sin(t * PI)) * abs(sin(v * 8))),
      });
      // A tail with a notched end
      sheet(cloud, STILL, {
        gap, rand, length: 0.95, breadth: (t) => 0.13 + 0.09 * t,
        surface: (t, v) => {
          const w = 0.055 + 0.045 * t, end = t * (1 - 0.1 * (1 - abs(v)));
          return [side * (0.04 + 0.34 * pow(max(0, end), 0.9)) + v * w, NECK - 0.72 * end, 0.33 + 0.36 * end + 0.045 * sin(end * 8 + side)];
        },
        paint: (t, v) => satin(abs(v), 0.7 + 0.3 * sin(t * 8 + side)),
      });
    }
    // The knot
    sheet(cloud, STILL, {
      gap, rand, length: 0.24, breadth: (t) => 0.1 + 0.4 * sin(t * PI),
      surface: (t, v) => { const a = v * PI, b = t * PI; return [0.085 * sin(b) * sin(a), NECK + 0.1 * cos(b), 0.35 + 0.075 * sin(b) * cos(a)]; },
      paint: (t, v) => satin(0, 0.75 + 0.25 * sin(v * 14)),
    });
  }

  // Everything together. detail 1 is the desktop version; smaller numbers use fewer dots.
  const DOME = [0, 0.32, 0];
  const direction = (polar, around) => [sin(polar) * sin(around), cos(polar), sin(polar) * cos(around)];
  const HERO = direction(0.74, 0); // the lily the camera visits

  function buildBouquet(rand, detail = 1) {
    const cloud = new PointCloud(), g = (gap) => gap / sqrt(detail);
    const on = (d, r) => [DOME[0] + d[0] * r, DOME[1] + d[1] * r, DOME[2] + d[2] * r];
    // Parts arrive in turn: a to b, and from low to high inside each part.
    const part = (a, b, build) => {
      const first = cloud.count;
      build();
      let low = Infinity, high = -Infinity;
      for (let i = first; i < cloud.count; i++) { const y = cloud.position[i * 3 + 1]; low = min(low, y); high = max(high, y); }
      for (let i = first; i < cloud.count; i++) cloud.order[i] = mix(a, b, ((cloud.position[i * 3 + 1] - low) / (high - low)) * 0.85 + rand() * 0.15);
      return first;
    };

    part(0, 0.14, () => buildBase(cloud, { gap: g(0.0148), rand }));
    part(0.12, 0.24, () => buildRibbon(cloud, { gap: g(0.0125), rand }));
    part(0.18, 0.55, () => {
      buildCone(cloud, { rim: 1.1, top: -0.36, corners: 7, folds: 14, color: PAPER.outer, gap: g(0.0162), rand });
      buildCone(cloud, { rim: 1.0, top: -0.14, corners: 6, folds: 12, turn: 0.4, from: 0.7, color: PAPER.inner, gap: g(0.0165), rand });
    });

    const lilies = [HERO, direction(0.72, TAU / 3), direction(0.76, (2 * TAU) / 3)];
    for (let i = 0; i < 6; i++) lilies.push(direction(1.36 + 0.07 * (i % 2), ((i + 0.5) / 6) * TAU));
    // Each rose takes the emptiest place left on the dome.
    const roses = [], taken = lilies.map((d) => ({ d, room: 0.12 }));
    const emptiest = (top, bottom) => {
      let best, most = -Infinity;
      for (let k = 0; k < 400; k++) {
        const d = direction(Math.acos(mix(top, bottom, rand())), rand() * TAU);
        const free = min(...taken.map((o) => Math.acos(min(1, max(-1, d[0] * o.d[0] + d[1] * o.d[1] + d[2] * o.d[2]))) - o.room));
        if (free > most) { most = free; best = d; }
      }
      return best;
    };
    for (let i = 0; i < 16; i++) {
      const d = emptiest(1, 0);
      roses.push(d);
      taken.push({ d, room: 0 });
    }

    const flowers = part(0.42, 1, () => {
      const greens = cloud.count;
      buildCore(cloud, { at: DOME, radius: 0.8, gap: g(0.034), rand });
      for (let i = 0; i < 9; i++) {
        const around = (i / 9) * TAU + 0.35, d = direction(1.62, around);
        buildLeaf(cloud, { at: on(d, 0.72), facing: direction(1.35 + 0.3 * rand(), around + (rand() - 0.5) * 0.5), length: 0.72, wide: 0.15, bend: -0.25, gap: g(0.0165), rand });
      }
      for (let i = 0; i < 6; i++) {
        const d = emptiest(1, 0.2), side = unit(cross(d, direction(rand() * 3, rand() * TAU)));
        taken.push({ d, room: 0 });
        buildLeaf(cloud, { at: on(d, 0.74), facing: [0, 1, 2].map((j) => d[j] + side[j] * 0.45), length: 0.42, wide: 0.12, bend: 0.1, gap: g(0.0165), rand });
      }
      const blooms = cloud.count;
      roses.forEach((d, i) => buildRose(cloud, { at: on(d, 0.62), facing: d, spin: rand() * TAU, radius: mix(0.36, 0.42, rand()), tone: i, gap: g(0.0172), rand }));
      const heads = lilies.map((d, i) => ({ d, at: on(d, i ? 0.83 : 0.9), scale: i ? mix(0.6, 0.67, rand()) : 0.68, first: 0, last: 0 }));
      heads.forEach((h, i) => {
        h.first = cloud.count;
        buildLily(cloud, { at: h.at, facing: h.d, spin: i ? rand() * TAU : 0.3, scale: h.scale, gap: i ? g(0.0185) : 0.0098 / pow(detail, 0.3), rand });
        h.last = cloud.count;
      });
      // Hide whatever would cut through the open cup of a lily.
      cloud.keep(greens, (x, y, z, i) => !heads.some((h) => {
        if (i >= h.first && i < h.last) return false;
        const q = [x - h.at[0], y - h.at[1], z - h.at[2]], up = (q[0] * h.d[0] + q[1] * h.d[1] + q[2] * h.d[2]) / h.scale;
        const out = sqrt(max(0, (q[0] * q[0] + q[1] * q[1] + q[2] * q[2]) / (h.scale * h.scale) - up * up));
        const lily = i >= heads[0].first, edge = lily && h !== heads[0] ? 0.4 : 0.92;
        return out < edge && up > 0.4 * smooth(0, 0.45, out) - 0.06 - 0.25 * smooth(0.65, 0.95, out);
      }));
      // Low petals tuck in behind the paper instead of poking through it.
      for (let i = blooms * 3, p = cloud.position; i < p.length; i += 3) {
        const y = p[i + 1], r = Math.hypot(p[i], p[i + 2]);
        const room = mix(0.86 * mix(0.19, 1.0, pow(min(1, max(0, (y - NECK) / 1.6)), 0.88)), 2, smooth(-0.08, 0.2, y));
        if (r > room) { p[i] *= room / r; p[i + 2] *= room / r; }
      }
    });
    // Darker deep inside the bouquet, so the flowers stand apart
    for (let i = flowers; i < cloud.count; i++) {
      const p = cloud.position, r = Math.hypot(p[i * 3], p[i * 3 + 1] - DOME[1], p[i * 3 + 2]), shade = mix(0.4, 1, smooth(0.7, 0.96, r));
      for (let j = 0; j < 3; j++) cloud.color[i * 3 + j] *= shade;
    }
    return cloud;
  }

  // One butterfly wing, stretched along +X. The other side is the same wing mirrored.
  function buildWing(rand, gap) {
    const cloud = new PointCloud(), blue = rgb("#1F6BFF"), sky = rgb("#7FE3FF"), navy = rgb("#0A1C5C");
    const lobe = (a, middle, spread) => pow(max(0, cos(min(PI / 2, abs(a - middle) * spread))), 0.55);
    const reach = (a) => max(0.34 * lobe(a, 0.62, 2.1), 0.25 * lobe(a, -0.72, 1.9));
    for (let x = 0; x < 0.36; x += gap) for (let z = -0.3; z < 0.36; z += gap) {
      const r = Math.hypot(x, z), a = Math.atan2(z, x), q = r / max(0.001, reach(a));
      if (q > 1) continue;
      const vein = pow(abs(cos(a * 7)), 24) * smooth(0.25, 0.5, q);
      let c = mix3(sky, blue, smooth(0.1, 0.75, q));
      c = mix3(c, navy, max(smooth(0.76, 0.86, q), vein * 0.7));
      if (q > 0.87 && q < 0.95 && sin(a * 26) > 0.45) c = [0.9, 0.97, 1];
      cloud.add([x, 0.02 * sin(r * 9), -z], [0, 1, 0], c, gap * 1.5);
    }
    return cloud;
  }
  function buildButterflyBody(gap) {
    const cloud = new PointCloud(), dark = rgb("#1B2450"), pale = rgb("#6F86D6");
    tube(cloud, STILL, (t) => [0, 0, mix(0.15, -0.13, t)], (t) => 0.004 + 0.018 * pow(max(0, sin(t * PI)), 0.6), 0.28, gap, (t) => mix3(dark, pale, 0.5 + 0.5 * sin(t * 40)));
    for (const side of [-1, 1]) tube(cloud, STILL, (t) => [side * 0.07 * t, 0.05 * t, -0.12 - 0.13 * t], () => 0.003, 0.15, gap, () => pale);
    return cloud;
  }

  return { buildBouquet, buildWing, buildButterflyBody, HERO, DOME };
})();
