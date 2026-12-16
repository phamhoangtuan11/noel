/* sphere.js — quả cầu ảnh: Fibonacci, billboard, highlight, kéo xoay có quán tính */
const SPHERE = (() => {
  const C = SPEC.sphere;
  let bakes = [];          // mỗi ảnh: { sharp, soft, back }
  let tiles = [];          // { x, y, z, img }
  let proj = [];
  let cx = 0, cy = 0, R = 100;
  let angleY = 0, tiltOff = 0, vel = C.spinY;
  let sparkles = [];
  let enabled = false;     // nhận tương tác (chỉ ở SPHERE)
  const drag = { on: false, id: -1, x0: 0, y0: 0, t0: 0, lx: 0, ly: 0, lt: 0, moved: 0, v: 0 };
  const hl = { idx: -1, phase: "", t: 0, from: 1, sound: false };
  let autoT = 0;
  let shadowSprite = null;
  let videos = [], visible = false;

  // ---------- ảnh ----------
  function bakeFrom(src) {
    const bw = C.bake.w, bh = Math.round(bw * C.aspect);
    const border = Math.max(2, Math.round((C.border * bw) / C.bake.refTileW));
    const rad = Math.round((C.radius * bw) / C.bake.refTileW);
    const [sharp, x] = U.canvas(bw, bh);
    U.roundRectPath(x, 0, 0, bw, bh, rad);
    x.fillStyle = "#fff"; x.fill();
    x.save();
    U.roundRectPath(x, border, border, bw - border * 2, bh - border * 2, Math.max(1, rad - border));
    x.clip();
    const iw = src.width || src.naturalWidth, ih = src.height || src.naturalHeight;
    const tw = bw - border * 2, th = bh - border * 2;
    const sc = Math.max(tw / iw, th / ih);
    const sw = tw / sc, sh = th / sc;
    x.drawImage(src, (iw - sw) / 2, (ih - sh) / 2, sw, sh, border, border, tw, th);
    x.restore();
    // bản nhòe nhỏ
    const sW = C.bake.softW, sH = Math.round(sW * C.aspect);
    const [soft, sx] = U.canvas(sW, sH);
    if ("filter" in sx) sx.filter = `blur(${C.backBlurPx}px)`;
    sx.drawImage(sharp, 0, 0, sW, sH);
    // bản mặt sau: nhòe + phủ tím
    const [back, kx] = U.canvas(sW, sH);
    kx.drawImage(soft, 0, 0);
    kx.globalCompositeOperation = "source-atop";
    kx.fillStyle = C.backTint;
    kx.fillRect(0, 0, sW, sH);
    return { sharp, soft, back };
  }

  function placeholder(i) {
    const [c, x] = U.canvas(300, 400);
    const [a, b] = C.placeholders[i % C.placeholders.length];
    const g = x.createLinearGradient(0, 0, 300, 400);
    g.addColorStop(0, a); g.addColorStop(1, b);
    x.fillStyle = g; x.fillRect(0, 0, 300, 400);
    const rg = x.createRadialGradient(110, 130, 0, 110, 130, 220);
    rg.addColorStop(0, "rgba(255,255,255,0.35)"); rg.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = rg; x.fillRect(0, 0, 300, 400);
    x.fillStyle = "rgba(255,255,255,0.85)";
    x.font = "bold 80px serif"; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(["♡", "❄", "✦", "♡", "★", "❄"][i % 6], 150, 200);
    return c;
  }

  function load() {
    bakes = C.placeholders.map((_, i) => bakeFrom(placeholder(i)));
    buildTiles();
    const list = CONFIG.photos || [];
    const jobs = list.map((src) => new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = src;
    }));
    const vids = (CONFIG.videos || []).map((src) => new Promise((res) => {
      const v = document.createElement("video");
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = "auto";
      v.setAttribute("playsinline", ""); v.setAttribute("muted", "");
      let done = false;
      const finish = (ok) => { if (!done) { done = true; res(ok ? { video: v } : null); } };
      v.addEventListener("loadeddata", () => finish(true), { once: true });
      v.addEventListener("error", () => finish(false), { once: true });
      setTimeout(() => finish(v.readyState >= 2), C.video.loadTimeout * 1000);
      v.src = src;
      v.load();
    }));
    return Promise.all([Promise.all(jobs), Promise.all(vids)]).then(([imgs, vs]) => {
      const ok = imgs.filter(Boolean).map(bakeFrom);
      const okV = vs.filter(Boolean);
      if (ok.length || okV.length) {
        // rải video xen giữa các ảnh
        const list = ok.slice();
        okV.forEach((v, k) => list.splice(Math.round(((k + 1) * list.length) / (okV.length + 1)), 0, v));
        bakes = list.length ? list : bakes;
        buildTiles();
      }
      videos = okV.map((o) => o.video);
      if (visible) videos.forEach((el) => { const pr = el.play(); if (pr && pr.catch) pr.catch(() => {}); });
      return ok.length + okV.length;
    });
  }

  // bán kính tán cây tại độ cao y (đơn vị R)
  function treeR(y) {
    const T = C.tree;
    return T.rTop + (T.rBase - T.rTop) * U.clamp((y - T.top) / (T.base - T.top), 0, 1);
  }

  // ảnh xếp theo đường xoắn quanh cây, từ gốc lên ngọn
  function buildTiles() {
    const O = C.orbit, N = O.tiles;
    tiles = [];
    for (let i = 0; i < N; i++) {
      const h = N > 1 ? i / (N - 1) : 0;
      const y = U.lerp(O.yRange[0], O.yRange[1], h);
      const th = h * O.turns * Math.PI * 2, rr = treeR(y) + O.gap;
      tiles.push({ x: Math.cos(th) * rr, y, z: Math.sin(th) * rr, img: i % bakes.length, ph: i * 1.7 });
    }
    proj = tiles.map((_, i) => ({ i, X: 0, Y: 0, w: 0, h: 0, z: 0 }));
  }

  // ---------- cây thông hạt sáng (xanh lá) ----------
  let tree = [], treePal = [], yK = 1, clock = 0;
  function buildTree() {
    const T = C.tree, r = U.rng(SPEC.seed + 21);
    const pal = [], palIdx = (c) => { let i = pal.indexOf(c); if (i < 0) { pal.push(c); i = pal.length - 1; } return i; };
    const pick = (arr, w) => { let x = r(), k = 0; if (!w) return arr[Math.floor(x * arr.length)]; for (; k < w.length - 1; k++) { x -= w[k]; if (x <= 0) break; } return arr[k]; };
    const out = [];
    const scat = () => { const a = r() * 6.283, b = Math.acos(2 * r() - 1), d = T.scatter * Math.cbrt(r());
      return [Math.sin(b) * Math.cos(a) * d, Math.cos(b) * d * 0.8, Math.sin(b) * Math.sin(a) * d]; };
    const add = (kind, x, y, z, col, size, al, key) => {
      const [sx, sy, sz] = scat();
      out.push({ kind, x, y, z, sx, sy, sz, col: palIdx(col), size, al, key: U.clamp(key, 0, 1),
                 ph: r() * 6.283, f: r.range(T.twinkle) });
    };
    const n = ENV.reduced ? T.count.reduced : ENV.mobile ? T.count.mobile : T.count.desktop;
    // thân tán: nhiều tầng, dày ở mép ngoài
    for (let k = 0; k < n; k++) {
      const h = Math.sqrt(r());
      const tf = (h * T.tiers) % 1;
      const env = T.rTop + (T.rBase - T.rTop) * h;
      const rad = env * (0.45 + 0.55 * Math.pow(tf, 0.7));
      const rr = rad * (1 - 0.8 * r() * r());
      const a = r() * 6.283;
      const y = T.top + h * (T.base - T.top) + T.droop * (rr / T.rBase) * tf;
      const edge = rr / Math.max(rad, 0.001);
      const orn = r() < T.ornaments.ratio;
      const col = orn ? pick(T.ornaments.colors) : edge > 0.85 && r() < 0.5 ? pick(T.colors.slice(2)) : pick(T.colors, T.colorW);
      add(0, Math.cos(a) * rr, y, Math.sin(a) * rr, col, r.range(T.size) * (orn ? 1.5 : 1), r.range(T.alpha) * (orn ? 1.2 : 1),
          0.62 * (1 - h) + 0.38 * r());
    }
    // ruy-băng sáng xoắn quanh tán
    const Rb = T.ribbon;
    for (let k = 0; k < Rb.count; k++) {
      const u = k / Rb.count, h = 0.05 + u * 0.93;
      const y = T.top + h * (T.base - T.top);
      const a = u * Rb.turns * 6.283;
      const rr = (T.rTop + (T.rBase - T.rTop) * h) * 0.95 + Rb.out + (r() - 0.5) * 0.02;
      add(0, Math.cos(a) * rr, y + (r() - 0.5) * 0.025, Math.sin(a) * rr, pick(Rb.colors), r.range(Rb.size), 0.6 + 0.4 * r(),
          0.45 + 0.5 * u + 0.05 * r());
    }
    // vòng bụi dưới gốc
    const G = T.ring;
    for (let k = 0; k < G.count; k++) {
      const rr = G.r[0] + (G.r[1] - G.r[0]) * Math.sqrt(r()), a = r() * 6.283;
      add(0, Math.cos(a) * rr, T.base + 0.07 + (r() - 0.5) * 0.03, Math.sin(a) * rr, pick(G.colors), r.range(T.size) * 0.8,
          r.range(G.alpha), 0.3 * r());
    }
    // trái tim trên ngọn (luôn quay mặt về người xem)
    const Hh = T.heart;
    for (let k = 0; k < Hh.count; k++) {
      let x, y;
      if (r() < 0.4) { const t = r() * 6.283; x = 16 * Math.pow(Math.sin(t), 3) / 17; y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17; }
      else { do { x = r() * 2.4 - 1.2; y = r() * 2.4 - 1.2; } while (Math.pow(x * x + y * y - 1, 3) - x * x * y * y * y > 0); y *= 0.95; }
      add(1, x * Hh.size, -y * Hh.size, 0, pick(Hh.colors), r.range(T.size) * 1.1, 0.7 + 0.3 * r(), 0.88 + 0.12 * r());
    }
    // hộp quà dưới gốc
    const Gf = T.gift;
    for (let k = 0; k < Gf.count; k++) {
      const x = (r() - 0.5) * Gf.w, y = (r() - 0.5) * Gf.h;
      const band = Math.abs(x) < Gf.w * 0.09 || Math.abs(y + Gf.h * 0.18) < Gf.h * 0.08;
      add(2, x, y, 0, band ? Gf.colors[1] : Gf.colors[0], r.range(T.size) * 0.9, 0.55 + 0.35 * r(), 0.2 * r());
    }
    out.sort((a, b) => a.col - b.col);
    tree = out;
    const solid = T.colors.concat(T.ring.colors.slice(0, 2));
    treePal = pal.map((c) => ({ c, sprite: U.dotSprite(c), add: !solid.includes(c) }));
  }

  function drawTree(ctx, env, time, mul) {
    const T = C.tree, ph = env.photo;
    let rv = 1 + T.spread;
    if (ph && ph.mode === "in") rv = U.prog(ph.t, T.reveal) * (1 + T.spread);
    else if (ph && ph.mode === "out") rv = (1 - U.prog(ph.t, SPEC.timeline.back.photosOut)) * (1 + T.spread);
    if (rv <= 0 || mul <= 0.003) return;
    const ca = Math.cos(angleY), sa = Math.sin(angleY);
    const tl = C.tilt + tiltOff, ct = Math.cos(tl), st = Math.sin(tl);
    const f = C.focalK * R, pxK = (STAGE.pxK || 1) * (ENV.mobile ? T.mobileSizeK : 1);
    const P = (x, y, z, o) => {
      y *= yK;
      const x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
      const y2 = y * ct - z1 * st, z2 = y * st + z1 * ct;
      const s = f / (f + z2 * R);
      o.X = cx + x1 * R * s; o.Y = cy + y2 * R * s; o.z = z2; o.s = s;
      return o;
    };
    const full = U.clamp(rv / (1 + T.spread), 0, 1);
    // quầng xanh mờ sau cây
    const mid = ((T.top + T.base) / 2) * yK;
    const hy = cy + mid * R, hr = T.halo.rK * R * Math.max(1, yK * 0.9);
    const g = ctx.createRadialGradient(cx, hy, 0, cx, hy, hr);
    g.addColorStop(0, T.halo.color); g.addColorStop(1, "rgba(60,220,120,0)");
    ctx.globalAlpha = full * mul; ctx.fillStyle = g;
    ctx.fillRect(cx - hr, hy - hr, hr * 2, hr * 2);

    const heartA = P(0, T.top - T.heart.lift, 0, {}), giftA = P(0, T.base + 0.02, 0, {});
    const pulse = 1 + T.heart.pulse * Math.max(0, Math.sin(time * 3.2)) ** 4;
    const o = {};
    ctx.globalCompositeOperation = "lighter";
    let cur = -1, spr = null;
    const BG = T.bodyGlow;
    for (let k = 0; k < tree.length; k++) {
      const p = tree[k];
      const lp = (rv - p.key) / T.spread;
      if (lp <= 0) continue;
      const e = lp >= 1 ? 1 : 1 - Math.pow(1 - lp, 3), ie = 1 - e;
      let X, Y, s, dim = 1;
      if (p.kind === 0) {
        P(p.x + (p.sx - p.x) * ie, p.y + (p.sy - p.y) * ie, p.z + (p.sz - p.z) * ie, o);
        X = o.X; Y = o.Y; s = o.s;
        dim = U.lerp(1, T.backDim, U.clamp((o.z + 0.4) / 1.1, 0, 1));
      } else {
        const A = p.kind === 1 ? heartA : giftA, m = p.kind === 1 ? pulse : 1;
        s = A.s;
        X = A.X + (p.x * m + (p.sx - p.x * m) * ie) * R * s;
        Y = A.Y + (p.y * m + (p.sy - p.y * m) * ie) * R * s;
      }
      const tw = 0.55 + 0.45 * Math.sin(time * p.f + p.ph);
      const a = p.al * Math.min(1, lp) * tw * dim * mul;
      if (a <= 0.01) continue;
      if (p.col !== cur) { cur = p.col; const q = treePal[cur]; spr = q.sprite; ctx.fillStyle = q.c; ctx.globalCompositeOperation = q.add ? "lighter" : "source-over"; }
      const sz = p.size * pxK * s;
      ctx.globalAlpha = a > 1 ? 1 : a;
      if (p.kind === 0 && k % BG.every === 0 && !treePal[cur].add) {
        const gs = sz * BG.k;
        ctx.globalAlpha = a * BG.alpha;
        ctx.drawImage(spr, X - gs, Y - gs, gs * 2, gs * 2);
        ctx.globalAlpha = a > 1 ? 1 : a;
      }
      if (sz < 2.2) ctx.fillRect(X - sz / 2, Y - sz / 2, sz, sz);
      else ctx.drawImage(spr, X - sz, Y - sz, sz * 2, sz * 2);
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }

  function layout() {
    cx = STAGE.W * C.center[0]; cy = STAGE.H * C.center[1];
    R = STAGE.portrait ? C.radiusPortraitK * STAGE.W : C.radiusK * Math.min(STAGE.W, STAGE.H);
    yK = STAGE.portrait ? C.orbit.portraitYK : 1;
    cy += C.orbit.centerShift * R * yK;   // cân bố cục: tim trên ngọn → vòng bụi dưới gốc
    if (!tree.length) buildTree();
    const S = C.sparkle;
    if (!sparkles.length) {
      const r = U.rng(SPEC.seed + 9);
      for (let i = 0; i < C.dustSparkles; i++)
        sparkles.push({ a: r() * Math.PI * 2, rk: r.range(S.rK), sp: r.range(S.speed) * (r() < 0.5 ? -1 : 1),
                        size: r.range(S.size), al: r.range(S.alpha), ph: r() * 6.28, f: 1 + r() * 2 });
    }
    // bóng mềm dưới ảnh
    const [c, x] = U.canvas(80, 100);
    x.shadowColor = "rgba(0,0,10,1)"; x.shadowBlur = C.bake.shadowBlur * 2;
    x.fillStyle = "rgba(0,0,10,1)";
    U.roundRectPath(x, 16, 16, 48, 68, 4); x.fill();
    shadowSprite = c;
  }

  function project() {
    const ca = Math.cos(angleY), sa = Math.sin(angleY);
    const tl = C.tilt + tiltOff, ct = Math.cos(tl), st = Math.sin(tl);
    const f = C.focalK * R, O = C.orbit;
    for (let k = 0; k < tiles.length; k++) {
      const T = tiles[k], p = proj[k];
      const ty = (T.y + O.bob * Math.sin(clock * O.bobSpeed + T.ph)) * yK;
      const x1 = T.x * ca + T.z * sa, z1 = -T.x * sa + T.z * ca;
      const y2 = ty * ct - z1 * st, z2 = ty * st + z1 * ct;
      const s = f / (f + z2 * R);
      p.i = k; p.z = z2;
      p.X = cx + x1 * R * s; p.Y = cy + y2 * R * s;
      p.w = U.lerp(O.tileFrontK, O.tileBackK, U.clamp((z1 + 1.1) / 2.2, 0, 1)) * R * (STAGE.portrait ? O.portraitTileK : 1);
      p.h = p.w * C.aspect;
    }
  }

  function hlK() {
    const H = C.highlight;
    if (hl.idx < 0) return 0;
    if (hl.phase === "in") return U.ease.outCubic(U.clamp(hl.t / H.flyIn, 0, 1));
    if (hl.phase === "hold") return 1;
    return hl.from * (1 - U.ease.inOutCubic(U.clamp(hl.t / H.flyOut, 0, 1)));
  }

  function update(dt) {
    const Dg = C.drag;
    clock += dt;
    if (!drag.on) {
      vel = C.spinY + (vel - C.spinY) * Math.pow(Dg.inertiaDecay, dt);
      angleY += vel * dt;
      tiltOff *= Math.pow(Dg.tiltReturn, dt);
    }
    // highlight
    if (hl.idx >= 0) {
      const H = C.highlight;
      hl.t += dt;
      if (hl.phase === "in" && hl.t >= H.flyIn) { hl.phase = "hold"; hl.t = 0; }
      else if (hl.phase === "hold" && hl.t >= H.hold && !hl.sound) { hl.phase = "out"; hl.t = 0; hl.from = 1; }
      else if (hl.phase === "out" && hl.t >= H.flyOut) { hl.idx = -1; }
    }
    if (enabled && CONFIG.autoHighlightEvery > 0 && hl.idx < 0) {
      autoT += dt;
      if (autoT >= CONFIG.autoHighlightEvery) {
        autoT = 0;
        project();
        let best = null;
        for (const p of proj) if (p.z < 0 && (!best || Math.hypot(p.X - cx, p.Y - cy) < Math.hypot(best.X - cx, best.Y - cy))) best = p;
        if (best) startHighlight(best.i);
      }
    }
    for (const s of sparkles) s.a += s.sp * dt;
    project();
  }

  const isVideo = (i) => i >= 0 && !!bakes[tiles[i].img].video;
  // gọi trong handler bấm (cử chỉ người dùng) để được phép bật tiếng
  function soundOn(i) {
    const v = bakes[tiles[i].img].video;
    if (!v) return;
    try { v.muted = false; v.volume = 1; const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (_) {}
    if (typeof AUDIO !== "undefined") AUDIO.duck(true);
  }
  function soundOff() {
    hl.sound = false;
    let any = false;
    for (const v of videos) { if (!v.muted) any = true; v.muted = true; }
    if (any && typeof AUDIO !== "undefined") AUDIO.duck(false);
  }
  function startHighlight(i, userGesture) {
    hl.idx = i; hl.phase = "in"; hl.t = 0; hl.from = 1;
    hl.sound = !!userGesture && isVideo(i);
    if (hl.sound) soundOn(i);
  }
  function releaseHighlight() {
    if (hl.idx >= 0 && hl.phase !== "out") { hl.from = hlK(); hl.phase = "out"; hl.t = 0; }
    soundOff();
  }

  // env.photo: { mode: "in"|"out"|"full", t }
  function tileFade(i, ph) {
    if (!ph || ph.mode === "full") return [1, 1];
    if (ph.mode === "in") {
      const p = U.prog(ph.t - i * C.photoDelay, SPEC.timeline.explode.photosIn);
      return [p, U.ease.inOutSine(p)];
    }
    const p = 1 - U.prog(ph.t, SPEC.timeline.back.photosOut);
    return [p, p * p];
  }

  // vẽ khung video (cắt kiểu cover, viền trắng, bo góc), tint khi ở mặt sau
  function drawVideoRect(ctx, v, x, y, w, h, A, br, border, rad, icon) {
    ctx.globalAlpha = A;
    ctx.fillStyle = "#fff";
    U.roundRectPath(ctx, x, y, w, h, rad); ctx.fill();
    ctx.save();
    U.roundRectPath(ctx, x + border, y + border, w - 2 * border, h - 2 * border, Math.max(1, rad - border));
    ctx.clip();
    const vw = v.videoWidth || 1, vh = v.videoHeight || 1;
    const tw = w - 2 * border, th = h - 2 * border, sc = Math.max(tw / vw, th / vh);
    const sw = tw / sc, sh = th / sc;
    if (v.readyState >= 2) ctx.drawImage(v, (vw - sw) / 2, (vh - sh) / 2, sw, sh, x + border, y + border, tw, th);
    if (br > 0) { ctx.globalAlpha = A * br; ctx.fillStyle = C.backTint; ctx.fillRect(x, y, w, h); }
    ctx.restore();
    if (icon > 0.01) {
      const r = Math.max(6, w * C.video.iconK), cx0 = x + w / 2, cy0 = y + h / 2;
      ctx.globalAlpha = A * icon * 0.85;
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath(); ctx.arc(cx0, cy0, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.moveTo(cx0 - r * 0.32, cy0 - r * 0.45); ctx.lineTo(cx0 + r * 0.5, cy0); ctx.lineTo(cx0 - r * 0.32, cy0 + r * 0.45);
      ctx.closePath(); ctx.fill();
    }
  }

  function drawTile(ctx, p, alphaMul, ph) {
    const [fa, sharpQ] = tileFade(p.i, ph);
    if (fa <= 0.003) return;
    const B = bakes[tiles[p.i].img];
    const br = U.clamp((p.z - C.backRange[0]) / (C.backRange[1] - C.backRange[0]), 0, 1);
    const A = U.lerp(1, C.backAlpha, br) * fa * alphaMul;
    const x = p.X - p.w / 2, y = p.Y - p.h / 2;
    if (B.video) {
      const k = p.w / C.bake.refTileW;
      drawVideoRect(ctx, B.video, x, y, p.w, p.h, A, br, Math.max(1, C.border * k), C.radius * k, 1 - br);
      return;
    }
    if (br < 1) {
      ctx.globalAlpha = A * (1 - br) * C.bake.shadowA;
      ctx.drawImage(shadowSprite, x - p.w * 0.33, y - p.h * 0.16 + C.bake.shadowDy, p.w * 1.66, p.h * 1.32);
    }
    ctx.globalAlpha = A;
    ctx.drawImage(B.soft, x, y, p.w, p.h);
    if (br > 0) { ctx.globalAlpha = A * br; ctx.drawImage(B.back, x, y, p.w, p.h); }
    const q = sharpQ * (1 - br);
    if (q > 0.01) { ctx.globalAlpha = A * q; ctx.drawImage(B.sharp, x, y, p.w, p.h); }
  }

  function sorted() { return proj.slice().sort((a, b) => b.z - a.z); }

  // 12a: ảnh mặt sau + bụi lấp lánh
  function drawBack(ctx, env, time) {
    const k = hlK(), others = U.lerp(1, C.highlight.othersAlpha, k);
    for (const p of sorted()) if (p.z > 0 && p.i !== hl.idx) drawTile(ctx, p, others, env.photo);
    if (env.sparkleA > 0.003) {
      ctx.fillStyle = "#ffffff";
      for (const s of sparkles) {
        const x = cx + Math.cos(s.a) * s.rk * R, y = cy + Math.sin(s.a) * s.rk * R * C.sparkle.ry;
        ctx.globalAlpha = env.sparkleA * s.al * (0.4 + 0.6 * Math.abs(Math.sin(time * s.f + s.ph)));
        ctx.fillRect(x - s.size / 2, y - s.size / 2, s.size, s.size);
      }
    }
    // cây nằm giữa: ảnh phía sau vẽ trước, ảnh phía trước vẽ sau (drawFront)
    drawTree(ctx, env, time, U.lerp(1, 0.6, k));
    ctx.globalAlpha = 1;
  }

  // 12b: ảnh mặt trước + ảnh highlight
  function drawFront(ctx, env) {
    const k = hlK(), others = U.lerp(1, C.highlight.othersAlpha, k);
    for (const p of sorted()) if (p.z <= 0 && p.i !== hl.idx) drawTile(ctx, p, others, env.photo);
    if (hl.idx >= 0) {
      const p = proj[hl.idx], H = C.highlight;
      const w = U.lerp(p.w, H.widthK * R, k), h = w * C.aspect;
      const X = U.lerp(p.X, cx, k), Y = U.lerp(p.Y, cy, k);
      const x = X - w / 2, y = Y - h / 2;
      const B = bakes[tiles[p.i].img];
      if (B.video) {
        ctx.save();
        ctx.shadowColor = `rgba(255,255,255,${0.55 * k})`;
        ctx.shadowBlur = H.glow * k;
        ctx.globalAlpha = 1; ctx.fillStyle = "#fff";
        U.roundRectPath(ctx, x - H.border * k, y - H.border * k, w + 2 * H.border * k, h + 2 * H.border * k, H.radius);
        ctx.fill();
        ctx.restore();
        drawVideoRect(ctx, B.video, x, y, w, h, 1, 0, 0, H.radius * 0.7, 1 - k);
        ctx.globalAlpha = 1;
        return;
      }
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.shadowColor = `rgba(255,255,255,${0.55 * k})`;
      ctx.shadowBlur = H.glow * k;
      ctx.fillStyle = "#fff";
      U.roundRectPath(ctx, x - H.border * k, y - H.border * k, w + 2 * H.border * k, h + 2 * H.border * k, H.radius);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = 1;
      U.roundRectPath(ctx, x, y, w, h, H.radius * 0.7);
      ctx.clip();
      ctx.drawImage(B.sharp, x, y, w, h);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  // Các ô ảnh đang hiện (đơn vị sân khấu) → hạt bụi khi quay về
  function tileRects() {
    project();
    return proj.filter((p) => p.z < 0.6).map((p) => ({ u: STAGE.u(p.X), v: STAGE.v(p.Y), w: p.w / STAGE.s, h: p.h / STAGE.s }));
  }

  // ---------- tương tác ----------
  function hit(x, y) {
    const list = proj.slice().sort((a, b) => a.z - b.z);
    for (const p of list) if (Math.abs(x - p.X) <= p.w / 2 && Math.abs(y - p.Y) <= p.h / 2) return p.i;
    return -1;
  }
  function onDown(e) {
    if (!enabled) return;
    drag.on = true; drag.id = e.pointerId;
    drag.x0 = drag.lx = e.clientX; drag.y0 = drag.ly = e.clientY;
    drag.t0 = drag.lt = performance.now(); drag.moved = 0; drag.v = 0;
    try { e.target.setPointerCapture(e.pointerId); } catch (_) {}
  }
  function onMove(e) {
    if (!drag.on || e.pointerId !== drag.id) return;
    const Dg = C.drag, now = performance.now();
    const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly;
    drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0));
    angleY -= dx * Dg.k;
    tiltOff = U.clamp(tiltOff + dy * Dg.k, -Dg.tiltClamp, Dg.tiltClamp);
    const dt = Math.max(1, now - drag.lt) / 1000;
    drag.v = U.lerp(drag.v, (-dx * Dg.k) / dt, 0.5);
    drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = now;
  }
  function onUp(e) {
    if (!drag.on || e.pointerId !== drag.id) return;
    drag.on = false;
    const Dg = C.drag;
    const isClick = drag.moved < Dg.clickPx && performance.now() - drag.t0 < Dg.clickMs;
    if (isClick) {
      if (hl.idx >= 0) releaseHighlight();
      else { project(); const i = hit(e.clientX, e.clientY); if (i >= 0) startHighlight(i, true); }
      vel = C.spinY;
    } else {
      vel = performance.now() - drag.lt > 120 ? C.spinY : drag.v;
    }
  }
  function bind(el) {
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
  }
  function setEnabled(v) {
    enabled = v;
    if (!v) { drag.on = false; soundOff(); }
    document.body.classList.toggle("sphere-on", v);
  }
  function resetHighlight() { hl.idx = -1; autoT = 0; soundOff(); }
  // chỉ cho video chạy khi quả cầu đang hiện
  function setVisible(v) {
    if (v === visible) return;
    visible = v;
    for (const el of videos) {
      if (v) { const pr = el.play(); if (pr && pr.catch) pr.catch(() => {}); }
      else el.pause();
    }
  }

  return { load, layout, update, drawBack, drawFront, tileRects, bind, setEnabled, resetHighlight, setVisible,
           get cx() { return cx; }, get cy() { return cy; }, get R() { return R; }, get _proj() { return proj; } };
})();
