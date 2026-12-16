/* utils.js — easing, lerp, màu, RNG có seed, sân khấu ảo, sprite cache */
const U = (() => {
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const prog = (t, r) => clamp((t - r[0]) / (r[1] - r[0]), 0, 1);
  const range = (r, f) => r[0] + (r[1] - r[0]) * f;

  const ease = {
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    outBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  };

  // ---- màu ----
  const colorCache = new Map();
  function parseColor(c) {
    if (Array.isArray(c)) return c;
    if (colorCache.has(c)) return colorCache.get(c);
    let out = [255, 255, 255, 1];
    if (c[0] === "#") {
      const h = c.length === 4 ? c.slice(1).split("").map((x) => x + x).join("") : c.slice(1);
      out = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1];
    } else {
      const m = c.match(/[\d.]+/g);
      if (m) out = [+m[0], +m[1], +m[2], m[3] !== undefined ? +m[3] : 1];
    }
    colorCache.set(c, out);
    return out;
  }
  function lerpRGB(a, b, t) {
    const A = parseColor(a), B = parseColor(b);
    return [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t), lerp(A[3], B[3], t)];
  }
  function css(c, alphaMul = 1) {
    const C = parseColor(c);
    return `rgba(${C[0] | 0},${C[1] | 0},${C[2] | 0},${+(C[3] * alphaMul).toFixed(4)})`;
  }
  const lerpColor = (a, b, t) => css(lerpRGB(a, b, t));

  // ---- RNG có seed (mulberry32) ----
  function rng(seed) {
    let s = seed >>> 0;
    const next = () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    next.range = (a, b) => (Array.isArray(a) ? a[0] + (a[1] - a[0]) * next() : a + (b - a) * next());
    next.int = (a, b) => Math.floor(a + (b - a + 1) * next());
    next.pick = (arr) => arr[Math.floor(next() * arr.length)];
    return next;
  }
  const R = rng((Date.now() ^ 0x5eed) >>> 0); // RNG không cố định (hiệu ứng phụ)

  function canvas(w, h) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return [c, c.getContext("2d")];
  }

  // Sprite quầng sáng radial (cache theo màu)
  const glowCache = new Map();
  function glowSprite(color, size = 128) {
    const key = color + size;
    if (glowCache.has(key)) return glowCache.get(key);
    const [c, x] = canvas(size, size);
    const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, css(color, 1));
    g.addColorStop(0.25, css(color, 0.55));
    g.addColorStop(0.6, css(color, 0.14));
    g.addColorStop(1, css(color, 0));
    x.fillStyle = g;
    x.fillRect(0, 0, size, size);
    glowCache.set(key, c);
    return c;
  }
  // Sprite chấm tròn có mép mềm (cache theo màu)
  const dotCache = new Map();
  function dotSprite(color, size = 32) {
    const key = color + size;
    if (dotCache.has(key)) return dotCache.get(key);
    const [c, x] = canvas(size, size);
    const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, css(color, 1));
    g.addColorStop(0.55, css(color, 1));
    g.addColorStop(1, css(color, 0));
    x.fillStyle = g;
    x.fillRect(0, 0, size, size);
    dotCache.set(key, c);
    return c;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Dải tuyết trên đỉnh thẻ (SVG, mép dưới lượn sóng)
  function snowCapSVG(bumps = 7) {
    const W = 300, H = 14, step = W / bumps;
    let d = `M0 0H${W}V5`;
    for (let i = bumps; i > 0; i--) {
      const x1 = step * i, x0 = step * (i - 1);
      d += `Q${(x1 + x0) / 2} ${H} ${x0} 5`;
    }
    d += "Z";
    return `<svg class="snow-cap-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="#fff"/></svg>`;
  }

  return { clamp, lerp, prog, range, ease, parseColor, lerpRGB, css, lerpColor, rng, R, canvas,
           glowSprite, dotSprite, roundRectPath, snowCapSVG };
})();

/* Môi trường thiết bị */
const ENV = (() => {
  const mm = (q) => window.matchMedia && window.matchMedia(q).matches;
  const mobile = mm("(pointer:coarse)") || window.innerWidth < 768;
  const reduced = mm("(prefers-reduced-motion: reduce)");
  return { mobile, reduced, debug: /[?&]debug=1/.test(location.search) };
})();

/* Sân khấu ảo 1600×1000 → màn hình thật */
const STAGE = {
  W: 1, H: 1, s: 1, cu: 800, groundY: 0, portrait: false, pxK: 1,
  update(W, H) {
    const st = SPEC.stage;
    this.W = W; this.H = H;
    this.portrait = W < H;
    if (this.portrait) { this.s = (st.portraitFill * W) / st.portraitSpan; this.cu = st.portraitCenterU; }
    else { this.s = Math.min(W / st.w, H / st.h); this.cu = st.centerU; }
    this.groundY = SPEC.ground.sceneTop * H;
    this.pxK = Math.max(st.pxMin, this.s);
  },
  x(u) { return this.W / 2 + (u - this.cu) * this.s; },
  y(v) { return this.groundY + (v - SPEC.stage.groundV) * this.s; },
  u(x) { return this.cu + (x - this.W / 2) / this.s; },
  v(y) { return SPEC.stage.groundV + (y - this.groundY) / this.s; },
};
