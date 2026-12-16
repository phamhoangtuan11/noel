/* background.js — nền khóa, nền cảnh Noel, bokeh, tuyết, mặt tuyết, nền vũ trụ + sao */
const BG = (() => {
  const P = SPEC.palette, B = SPEC.bg, G = SPEC.ground;
  let W = 1, H = 1;
  let bokeh = [], flakes = [], skyStars = [], twStars = [];
  let spaceStatic = null;
  let bokehSprites = [];

  // tham số do main/transition đặt mỗi frame
  const env = { lockMix: 1, rise: 0, bokehA: 1, spaceMix: 0, groundA: 1, snowA: 1,
                skyStarsA: 0, spaceStarsA: 0, warmA: 0 };

  function init() {
    const r = U.R;
    bokehSprites = P.bokeh.map((c) => {
      const S = B.bokeh.sprite;
      const [cv, x] = U.canvas(S, S);
      const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
      g.addColorStop(0, U.css(c, 1));
      g.addColorStop(0.55, U.css(c, 0.7));
      g.addColorStop(0.85, U.css(c, 0.25));
      g.addColorStop(1, U.css(c, 0));
      x.fillStyle = g;
      x.fillRect(0, 0, S, S);
      return cv;
    });
    const nb = r.int(B.bokeh.count[0], B.bokeh.count[1]);
    const av = B.bokeh.avoid;
    bokeh = [];
    for (let i = 0; i < nb; i++) {
      let fx, fy, tries = 0;
      do { fx = r(); fy = r(); tries++; }
      while (tries < 40 && fx > av[0] && fx < av[2] && fy > av[1] && fy < av[3]);
      const ang = r() * Math.PI * 2, sp = r.range(B.bokeh.drift);
      bokeh.push({ fx, fy, rk: r.range(B.bokeh.rK), a: r.range(B.bokeh.alpha), spr: i % bokehSprites.length,
                   vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, ox: 0, oy: 0 });
    }
    const nf = ENV.mobile ? SPEC.layout.snowflakes.mobile : SPEC.layout.snowflakes.desktop;
    flakes = [];
    for (let i = 0; i < nf; i++) {
      flakes.push({ fx: r(), y: r(), size: r.range(B.snow.size), vy: r.range(B.snow.speed),
                    sway: r.range(B.snow.sway), freq: r.range(B.snow.swayFreq), ph: r() * 6.28, a: 0.5 + r() * 0.5 });
    }
    skyStars = [];
    for (let i = 0; i < SPEC.layout.skyStars; i++) {
      skyStars.push({ fx: r(), fy: r() * B.skyStars.yMax, size: r.range(B.skyStars.size),
                      sp: r.range(B.skyStars.speed), ph: r() * 6.28, a: r.range(B.skyStars.alpha) });
    }
  }

  function resize(w, h) {
    W = w; H = h;
    buildSpaceStars();
  }

  // Sao vũ trụ: 75% vẽ sẵn ra offscreen, 25% nhấp nháy
  function buildSpaceStars() {
    const S = SPEC.sphere.stars, SS = B.spaceStars;
    const r = U.rng(SPEC.seed + 7);
    const n = ENV.mobile ? S.mobile : S.desktop;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const [c, x] = U.canvas(W * dpr, H * dpr);
    x.scale(dpr, dpr);
    x.fillStyle = P.spaceStar;
    twStars = [];
    const diag = Math.hypot(W, H);
    for (let i = 0; i < n; i++) {
      let px, py;
      if (r() < SS.bandRatio) {
        // dải ngân hà: từ dưới-trái lên trên-phải
        const t = r();
        const off = (r() + r() + r() - 1.5) * SS.bandWidthK * diag;
        px = t * W + off * (H / diag);
        py = H - t * H + off * (W / diag);
      } else { px = r() * W; py = r() * H; }
      const big = i < S.big;
      const size = big ? r.range(SS.bigSize) : r.range(S.size);
      const a = big ? 1 : r.range(SS.alpha);
      if (r() < S.twinkleRatio) {
        twStars.push({ x: px, y: py, size, a, sp: r.range(SS.speed), ph: r() * 6.28 });
      } else {
        x.globalAlpha = a;
        x.beginPath(); x.arc(px, py, size / 2, 0, Math.PI * 2); x.fill();
      }
    }
    spaceStatic = c;
  }

  function update(dt) {
    for (const b of bokeh) { b.ox += b.vx * dt; b.oy += b.vy * dt; }
    for (const f of flakes) {
      f.y += (f.vy * dt) / H;
      if (f.y > 1.02) { f.y = -0.02; f.fx = U.R(); }
    }
  }

  // ---------- 1–4: nền, quầng, bokeh, sao ----------
  function drawBack(ctx, t) {
    // nền cảnh Noel (luôn vẽ làm nền dưới cùng nếu chưa sang hẳn vũ trụ)
    if (env.spaceMix < 1) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, P.sceneTop); g.addColorStop(0.5, P.sceneMid); g.addColorStop(1, P.sceneLow);
      ctx.globalAlpha = 1;
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const gx = W * B.sceneGlowAt[0], gy = H * B.sceneGlowAt[1], gr = W * B.sceneGlowR;
      const rg = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      rg.addColorStop(0, P.sceneGlow); rg.addColorStop(1, U.css(P.sceneGlow, 0));
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
      if (env.lockMix > 0) {
        const lx = W * B.lockAt[0], ly = H * B.lockAt[1];
        const lr = Math.hypot(Math.max(lx, W - lx), Math.max(ly, H - ly));
        const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, lr);
        lg.addColorStop(0, P.lockCenter); lg.addColorStop(1, P.lockEdge);
        ctx.globalAlpha = env.lockMix;
        ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
      }
    }
    // nền vũ trụ + tinh vân "thở"
    if (env.spaceMix > 0) {
      const k = 1 + B.breathe.amp * Math.sin((t * Math.PI * 2) / B.breathe.period);
      const sx = W * B.spaceAt[0], sy = H * B.spaceAt[1];
      const rMax = Math.hypot(Math.max(sx, W - sx), Math.max(sy, H - sy));
      const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, rMax);
      sg.addColorStop(0, P.spaceCenter);
      sg.addColorStop(U.clamp((B.spaceStops[0] * W * k) / rMax, 0.01, 0.97), P.spaceMid);
      sg.addColorStop(U.clamp((B.spaceStops[1] * W * k) / rMax, 0.02, 0.98), P.spaceOuter);
      sg.addColorStop(1, P.spaceEdge);
      ctx.globalAlpha = env.spaceMix;
      ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    // bokeh (màn khóa)
    if (env.bokehA > 0.003) {
      const minWH = W;
      for (const b of bokeh) {
        const r = b.rk * minWH;
        let x = b.fx * W + b.ox, y = b.fy * H + b.oy;
        x = ((x % (W + 2 * r)) + W + 2 * r) % (W + 2 * r) - r;
        y = ((y % (H + 2 * r)) + H + 2 * r) % (H + 2 * r) - r;
        ctx.globalAlpha = b.a * env.bokehA;
        ctx.drawImage(bokehSprites[b.spr], x - r, y - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;
    }
    // sao vũ trụ
    if (env.spaceStarsA > 0.003 && spaceStatic) {
      ctx.globalAlpha = env.spaceStarsA;
      ctx.drawImage(spaceStatic, 0, 0, W, H);
      ctx.fillStyle = P.spaceStar;
      for (const s of twStars) {
        const a = s.a * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
        ctx.globalAlpha = a * env.spaceStarsA;
        ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
      }
      ctx.globalAlpha = 1;
    }
    // sao nhỏ trên trời cảnh Noel
    if (env.skyStarsA > 0.003) {
      ctx.fillStyle = "#ffffff";
      for (const s of skyStars) {
        ctx.globalAlpha = env.skyStarsA * s.a * (0.55 + 0.45 * Math.sin(t * s.sp + s.ph));
        ctx.fillRect(s.fx * W - s.size / 2, s.fy * STAGE.groundY - s.size / 2, s.size, s.size);
      }
      ctx.globalAlpha = 1;
    }
  }

  // ---------- 7: tuyết rơi ----------
  function drawSnow(ctx, t) {
    if (env.snowA <= 0.003) return;
    const spr = U.dotSprite(P.snow);
    for (const f of flakes) {
      const x = f.fx * W + Math.sin(t * f.freq + f.ph) * f.sway;
      const y = f.y * H;
      ctx.globalAlpha = f.a * env.snowA;
      ctx.drawImage(spr, x - f.size, y - f.size, f.size * 2, f.size * 2);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- 8: mặt tuyết ----------
  function groundLine(layer, rise) {
    const wv = B.lockWave;
    const base = (layer ? G.lockFrontTop : G.lockTop) * H;
    const amp = wv.ampK * H * (1 - rise);
    const len = wv.lengthK * W, ph = layer ? wv.frontPhase : 0;
    const flat = G.sceneTop * H;
    const pts = [];
    for (let x = 0; x <= W + wv.step; x += wv.step) {
      const yl = base + amp * Math.sin((x / len) * Math.PI * 2 + ph);
      pts.push(x, U.lerp(yl, flat, rise));
    }
    return pts;
  }
  function fillGround(ctx, pts, style) {
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fillStyle = style;
    ctx.fill();
  }
  function drawGround(ctx) {
    if (env.groundA <= 0.003) return;
    const rise = env.rise;
    ctx.globalAlpha = env.groundA;
    // lớp sau
    const back = groundLine(0, rise);
    fillGround(ctx, back, U.lerpColor(P.lockGroundBack, P.groundTop, rise));
    // lớp trước
    const front = groundLine(1, rise);
    const top = U.lerp(G.lockFrontTop * H, G.sceneTop * H, rise);
    const g = ctx.createLinearGradient(0, top, 0, H);
    g.addColorStop(0, U.lerpColor(P.lockGroundFront, P.groundTop, rise));
    g.addColorStop(1, U.lerpColor(P.lockGroundFrontLow, P.groundBottom, rise));
    fillGround(ctx, front, g);
    // đường sáng mép trên
    if (rise > 0.5) {
      const y = G.sceneTop * H;
      ctx.globalAlpha = env.groundA * (rise - 0.5) * 2;
      ctx.fillStyle = P.groundEdge;
      ctx.fillRect(0, y - B.groundEdgeW / 2, W, B.groundEdgeW);
    }
    // ánh vàng hắt trên tuyết
    if (env.warmA > 0.003 && rise > 0.99) {
      const u0 = STAGE.x(B.warm.u[0]), u1 = STAGE.x(B.warm.u[1]);
      const cx = (u0 + u1) / 2, rx = (u1 - u0) / 2, ry = B.warm.hK * H;
      const y = G.sceneTop * H + ry * 0.35;
      ctx.save();
      ctx.globalAlpha = env.groundA * env.warmA;
      ctx.translate(cx, y);
      ctx.scale(1, ry / rx);
      const wg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      wg.addColorStop(0, P.groundWarm); wg.addColorStop(1, U.css(P.groundWarm, 0));
      ctx.fillStyle = wg;
      ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  return { env, init, resize, update, drawBack, drawSnow, drawGround };
})();
