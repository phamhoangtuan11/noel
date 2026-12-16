/* particles.js — engine hạt (Float32Array). Vị trí lưu theo đơn vị sân khấu.
 * Mọi trạng thái (hiện dần, đứng yên, tan bụi, ghép lại) là HÀM của thời gian
 * nên có thể tua (debug slider) mà không lệch. */
const PARTS = (() => {
  const PS = SPEC.particles, TL = SPEC.timeline, D = PS.dust;
  // trường dữ liệu
  const TX = 0, TY = 1, OX = 2, OY = 3, VX = 4, VY = 5, GX = 6, GY = 7, SX = 8, SY = 9,
        SIZE = 10, COL = 11, DCOL = 12, BASE = 13, DELAY = 14, DTIME = 15, PHASE = 16, SPEED = 17,
        AMP = 18, GROUP = 19, FLAG = 20, STRIDE = 21;
  const GROUPS = ["house", "lamp", "moon", "snowman", "gifts", "tree", "star"];
  let data = null, n = 0;
  let colors = []; // { str, warm, sprite }
  let rnd = U.rng(SPEC.seed + 1);
  let starIdx = GROUPS.indexOf("star");

  function colorIndex(str, warm) {
    let i = colors.findIndex((c) => c.str === str && c.warm === warm);
    if (i < 0) { colors.push({ str, warm, sprite: U.dotSprite(str) }); i = colors.length - 1; }
    return i;
  }

  function build(points) {
    const warmSet = new Set(SPEC.warmColors.map((k) => SPEC.palette[k]));
    // gom theo màu để giảm đổi fillStyle
    points.sort((a, b) => (a.c < b.c ? -1 : a.c > b.c ? 1 : 0));
    n = points.length;
    data = new Float32Array(n * STRIDE);
    colors = [];
    rnd = U.rng(SPEC.seed + 1);
    const span = SPEC.stage.revealSpan, gv = SPEC.stage.groundV, dr = TL.draw;
    for (let i = 0; i < n; i++) {
      const p = points[i], o = i * STRIDE;
      const warm = warmSet.has(p.c);
      data[o + TX] = p.u; data[o + TY] = p.v;
      const ang = rnd() * Math.PI * 2, off = rnd.range(PS.reveal.offset);
      data[o + OX] = Math.cos(ang) * off; data[o + OY] = Math.sin(ang) * off;
      data[o + SIZE] = p.size;
      data[o + COL] = colorIndex(p.c, warm);
      data[o + DCOL] = colorIndex(U.lerpColor(p.c, SPEC.palette.dustWhite, D.whiten), false);
      data[o + BASE] = p.a;
      data[o + DELAY] = ((gv - p.v) / span) * dr.revealDur + rnd() * dr.revealJitter;
      data[o + PHASE] = rnd() * Math.PI * 2;
      data[o + SPEED] = rnd.range(PS.twinkle.speed);
      data[o + AMP] = ENV.reduced ? p.amp * 0.5 : p.amp;
      data[o + GROUP] = GROUPS.indexOf(p.g);
    }
  }

  // Tâm + bán trục đám mây bụi (đơn vị sân khấu)
  function cloudPoint(c) {
    const a = rnd() * Math.PI * 2, r = Math.pow(rnd(), D.cloud.power);
    return [c.u + Math.cos(a) * r * c.ru, c.v + Math.sin(a) * r * c.rv];
  }

  function prepareExplode(c) {
    rnd = U.rng(SPEC.seed + 2);
    const win = TL.explode.dissolve;
    for (let i = 0; i < n; i++) {
      const o = i * STRIDE;
      const g = GROUPS[data[o + GROUP]];
      const w = win[g] || win.tree;
      data[o + DTIME] = rnd.range(w);
      const a = rnd() * Math.PI * 2, sp = rnd.range(D.speed);
      let dx = c.u - data[o + TX], dy = c.v - data[o + TY];
      const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      const tc = rnd.range(D.toCenter);
      data[o + VX] = Math.cos(a) * sp + dx * tc;
      data[o + VY] = Math.sin(a) * sp + dy * tc - rnd.range(D.up);
      const [gx, gy] = cloudPoint(c);
      data[o + GX] = gx; data[o + GY] = gy;
    }
  }

  // rects: các ảnh đang hiện (đơn vị sân khấu) → một phần hạt bắt đầu đúng tại ảnh
  function prepareBack(c, rects) {
    rnd = U.rng(SPEC.seed + 3);
    for (let i = 0; i < n; i++) {
      const o = i * STRIDE;
      const [sx, sy] = cloudPoint(c);
      data[o + SX] = sx; data[o + SY] = sy; data[o + FLAG] = 0;
    }
    if (!rects.length || !n) return;
    // chọn ngẫu nhiên các hạt để làm "bụi vỡ ra từ ảnh"
    const step = TL.back.photoDust;
    let idx = Math.floor(rnd() * n);
    for (const r of rects) {
      const k = Math.round(rnd.range(step));
      for (let j = 0; j < k; j++) {
        idx = (idx + 1 + Math.floor(rnd() * 7)) % n;
        const o = idx * STRIDE;
        data[o + SX] = r.u + (rnd() - 0.5) * r.w;
        data[o + SY] = r.v + (rnd() - 0.5) * r.h;
        data[o + FLAG] = 1;
      }
    }
  }

  const LN_DAMP = Math.log(D.damp);

  // state: XMAS_DRAW | XMAS_IDLE | LETTER | EXPLODE | BACK
  function draw(ctx, state, t, time) {
    if (!n) return;
    let mode = 0;
    if (state === "XMAS_DRAW") mode = 1;
    else if (state === "XMAS_IDLE" || state === "LETTER") mode = 2;
    else if (state === "EXPLODE") mode = 3;
    else if (state === "BACK") mode = 4;
    if (!mode) return;

    const s = STAGE.s, hw = STAGE.W / 2, cu = STAGE.cu, gy = STAGE.groundY, gv = SPEC.stage.groundV;
    const pxK = STAGE.pxK, spriteMin = PS.spriteMin;
    const jit = ENV.reduced ? 0 : PS.twinkle.jitter, jf = PS.twinkle.jitterFreq;
    const dr = TL.draw, ex = TL.explode, bk = TL.back;
    const star = SPEC.layout.tree.star;
    const fade = dr.particleFade, grow = PS.reveal.grow;
    // các giá trị chung cho frame
    const starPop = U.prog(t, [dr.starPopAt, dr.starPopAt + dr.starPopDur]);
    const starScale = U.lerp(dr.starPopScale, 1, U.ease.outBack(starPop));
    const gather = mode === 3 ? U.ease.inOutCubic(U.prog(t, ex.gather)) : 0;
    const dustOut = mode === 3 ? 1 - U.prog(t, ex.dustOut) : 1;
    const groundIn = mode === 4 ? U.prog(t, bk.groundIn) : 1;
    const photoAppear = mode === 4 ? U.prog(t, bk.photoDustAppear) : 1;
    const shimmer = D.shimmer, shf = D.shimmerFreq;

    let curC = -1, curWarm = false;
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0, o = 0; i < n; i++, o += STRIDE) {
      const tx = data[o + TX], ty = data[o + TY], ph = data[o + PHASE];
      let u, v, a, sz = data[o + SIZE], ci = data[o + COL];
      const base = data[o + BASE];
      const tw = 1 - data[o + AMP] + data[o + AMP] * Math.sin(time * data[o + SPEED] + ph);

      if (mode === 1) {
        if (data[o + GROUP] === starIdx) {
          if (starPop <= 0) continue;
          u = star.cx + (tx - star.cx) * starScale; v = star.cy + (ty - star.cy) * starScale;
          a = base * tw * Math.min(1, starPop * 3);
        } else {
          const p = U.clamp((t - data[o + DELAY]) / fade, 0, 1);
          if (p <= 0) continue;
          const e = 1 - (1 - p) * (1 - p) * (1 - p);
          u = tx + data[o + OX] * (1 - e) + Math.sin(time * jf[0] + ph) * jit * e;
          v = ty + data[o + OY] * (1 - e) + Math.cos(time * jf[1] + ph) * jit * e;
          a = base * tw * e;
          sz *= 1 + grow * (1 - e);
        }
      } else if (mode === 2) {
        u = tx + Math.sin(time * jf[0] + ph) * jit;
        v = ty + Math.cos(time * jf[1] + ph) * jit;
        a = base * tw;
      } else if (mode === 3) {
        const tau = t - data[o + DTIME];
        if (tau < 0) {
          u = tx + Math.sin(time * jf[0] + ph) * jit;
          v = ty + Math.cos(time * jf[1] + ph) * jit;
          a = base * tw;
        } else {
          const k = (Math.pow(D.damp, tau) - 1) / LN_DAMP; // tích phân vận tốc tắt dần
          const du = tx + data[o + VX] * k, dv = ty + data[o + VY] * k;
          const gxs = data[o + GX] + Math.sin(time * shf + ph) * shimmer;
          const gys = data[o + GY] + Math.cos(time * shf * 0.8 + ph) * shimmer;
          u = du + (gxs - du) * gather; v = dv + (gys - dv) * gather;
          const f = Math.min(1, tau / D.morph);
          a = base * (1 + (D.alphaK - 1) * f) * (0.6 + 0.4 * tw) * dustOut;
          sz *= 1 + (D.sizeK - 1) * f;
          if (f > 0.5) ci = data[o + DCOL];
        }
      } else {
        const st = (ph / (Math.PI * 2)) * D.backStagger;
        const r = U.ease.outCubic(U.prog(t - st, bk.reform));
        const appear = data[o + FLAG] ? photoAppear : groundIn;
        u = data[o + SX] + (tx - data[o + SX]) * r + Math.sin(time * jf[0] + ph) * jit * r;
        v = data[o + SY] + (ty - data[o + SY]) * r + Math.cos(time * jf[1] + ph) * jit * r;
        a = base * appear * (D.alphaK + (1 - D.alphaK) * r) * (0.6 + 0.4 * tw);
        sz *= D.sizeK + (1 - D.sizeK) * r;
        if (r < 0.7) ci = data[o + DCOL];
      }
      if (a < 0.01) continue;
      if (ci !== curC) {
        curC = ci;
        const C = colors[ci];
        ctx.fillStyle = C.str;
        if (C.warm !== curWarm) { curWarm = C.warm; ctx.globalCompositeOperation = curWarm ? "lighter" : "source-over"; }
      }
      const x = hw + (u - cu) * s, y = gy + (v - gv) * s;
      const px = sz * pxK;
      ctx.globalAlpha = a > 1 ? 1 : a;
      if (px <= spriteMin) ctx.fillRect(x - px / 2, y - px / 2, px, px);
      else ctx.drawImage(colors[ci].sprite, x - px * 0.6, y - px * 0.6, px * 1.2, px * 1.2);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  // debug: vẽ điểm đích
  function drawTargets(ctx) {
    ctx.fillStyle = "rgba(255,60,60,0.8)";
    for (let i = 0, o = 0; i < n; i++, o += STRIDE) ctx.fillRect(STAGE.x(data[o + TX]) - 0.5, STAGE.y(data[o + TY]) - 0.5, 1, 1);
  }

  return { build, prepareExplode, prepareBack, draw, drawTargets, get count() { return n; } };
})();
