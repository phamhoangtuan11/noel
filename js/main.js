/* main.js — máy trạng thái + vòng lặp requestAnimationFrame duy nhất
 * LOCK → XMAS_DRAW → XMAS_IDLE ⇄ LETTER; LETTER → EXPLODE → SPHERE; SPHERE → BACK → XMAS_IDLE */
(() => {
  const APP = { state: "LOCK", t: 0, time: 0, speed: 1, paused: false, step: false, unlockT: -1 };
  let canvas, ctx, btn, last = 0, running = true, resizeTimer = 0;

  // ---------- kích thước ----------
  function applyCssVars() {
    const ui = SPEC.ui, P = SPEC.palette, r = document.documentElement.style;
    const lc = ui.lockCard, lt = ui.letter, bb = ui.bottomBtn;
    r.setProperty("--lock-w", STAGE.portrait ? `${lc.portraitW * 100}vw` : `clamp(${lc.minW}px, ${lc.widthK * 100}vw, ${lc.maxW}px)`);
    r.setProperty("--lock-cx", lc.cx * 100 + "%");
    r.setProperty("--lock-cy", lc.cy * 100 + "%");
    r.setProperty("--letter-w", STAGE.portrait ? `${lt.portraitW * 100}vw` : `clamp(${lt.minW}px, ${lt.widthK * 100}vw, ${lt.maxW}px)`);
    r.setProperty("--letter-aspect", lt.aspect);
    r.setProperty("--btn-cy", bb.cy * 100 + "%");
    r.setProperty("--btn-size", bb.size + "px");
    const map = { overlay: "overlay", letterTop: "letter-top", letterBottom: "letter-bottom", letterBorder: "letter-border",
                  letterTitle: "letter-title", letterText: "letter-text", giftBtnA: "gift-a", giftBtnB: "gift-b",
                  giftBtnText: "gift-text", heart: "heart", btnXmas: "btn-xmas", btnSpace: "btn-space", treeIcon: "tree-icon" };
    for (const k in map) r.setProperty("--" + map[k], P[k]);
    r.setProperty("--shake", SPEC.ui.wrongShake + "s");
  }

  function resize() {
    const W = window.innerWidth, H = window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    STAGE.update(W, H);
    BG.resize(W, H);
    SPHERE.layout();
    applyCssVars();
  }

  // ---------- trạng thái ----------
  function setBtn(mode) {
    // mode: "" ẩn | "mail" | "mail-wait" | "tree"
    btn.className = "bottom-btn" + (mode ? " show " + mode : "");
    btn.disabled = mode === "mail-wait" || !mode;
    btn.setAttribute("aria-label", mode === "tree" ? "Quay về cảnh Noel" : "Mở thư");
  }

  function setState(s) {
    const prev = APP.state;
    APP.state = s; APP.t = 0;
    document.body.dataset.state = s;
    SPHERE.setEnabled(s === "SPHERE");
    switch (s) {
      case "LOCK":
        APP.unlockT = -1;
        LETTER.hideNow(); LOCK.show(); SCENE.reset(); setBtn("");
        break;
      case "XMAS_DRAW":
        LOCK.hide(); LETTER.hideNow(); SCENE.reset(); setBtn("mail-wait");
        break;
      case "XMAS_IDLE":
        LOCK.hide();
        if (prev === "LETTER") LETTER.close(false); else LETTER.hideNow();
        if (prev !== "XMAS_DRAW" && prev !== "LETTER" && prev !== "BACK") SCENE.reset();
        setBtn("mail");
        break;
      case "LETTER":
        LOCK.hide(); LETTER.open(); setBtn("");
        break;
      case "EXPLODE":
        LOCK.hide();
        if (prev === "LETTER") LETTER.close(true); else LETTER.hideNow();
        TRANS.startExplode(); setBtn("");
        break;
      case "SPHERE":
        LOCK.hide(); LETTER.hideNow(); setBtn("tree");
        break;
      case "BACK":
        LOCK.hide(); LETTER.hideNow(); TRANS.startBack(); setBtn("");
        break;
    }
  }

  function onUnlock() {
    AUDIO.start();             // trong cùng handler cử chỉ người dùng
    APP.unlockT = 0;
  }

  // ---------- vòng lặp ----------
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const realDt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    let dt = realDt * APP.speed;
    if (APP.paused) dt = APP.step ? 1 / 60 : 0;
    APP.step = false;
    APP.time += dt;
    APP.t += dt;
    const st = APP.state, T = SPEC.timeline;

    // chuyển trạng thái theo thời gian
    if (st === "LOCK" && APP.unlockT >= 0) {
      APP.unlockT += dt;
      if (APP.unlockT >= T.unlock.cardHold + T.unlock.cardFade) { setState("XMAS_DRAW"); }
    } else if (st === "XMAS_DRAW" && APP.t >= T.draw.total) setState("XMAS_IDLE");
    else if (st === "EXPLODE" && APP.t >= T.explode.total) setState("SPHERE");
    else if (st === "BACK" && APP.t >= T.back.total) setState("XMAS_IDLE");

    const state = APP.state, t = APP.t, time = APP.time;
    const env = TRANS.env(state, t, APP.unlockT);
    if (state === "LOCK") LOCK.setFade(env.card);
    Object.assign(BG.env, { lockMix: env.lockMix, rise: env.rise, bokehA: env.bokehA, spaceMix: env.spaceMix,
                            groundA: env.groundA, snowA: env.snowA, skyStarsA: env.skyStarsA, spaceStarsA: env.spaceStarsA });

    BG.update(dt);
    SCENE.update(dt, state, t, env);
    if (env.sphere || state === "SPHERE") SPHERE.update(dt);
    SPHERE.setVisible(!!env.sphere);

    // ---- vẽ (dưới → trên) ----
    const W = STAGE.W, H = STAGE.H;
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, W, H);
    BG.drawBack(ctx, time);                         // 1–4 (+5 sao trời)
    SCENE.drawSky(ctx, state, t, time);             // 5–6 trăng, xe tuần lộc, sao băng
    BG.drawSnow(ctx, time);                         // 7
    BG.drawGround(ctx);                             // 8
    BG.env.warmA = SCENE.drawGlows(ctx, state, t);  // 9
    if (env.sphere) SPHERE.drawBack(ctx, env, time);    // 12a (ảnh mặt sau + lấp lánh)
    PARTS.draw(ctx, state, t, time);                // 10 (+ bụi chuyển cảnh)
    SCENE.drawSmoke(ctx);                           // 11
    if (env.sphere) SPHERE.drawFront(ctx, env);     // 12b
    DEBUG.draw(ctx);
    DEBUG.update(dt, APP, realDt);
  }

  // ---------- khởi động ----------
  function boot() {
    canvas = document.getElementById("stage");
    ctx = canvas.getContext("2d");
    btn = document.getElementById("bottomBtn");
    resize();

    const total = ENV.reduced ? SPEC.particles.total.reduced : ENV.mobile ? SPEC.particles.total.mobile : SPEC.particles.total.desktop;
    const built = SHAPES.build(total);
    PARTS.build(built.points);
    SCENE.init(built.sleigh);
    BG.init();
    BG.resize(STAGE.W, STAGE.H);
    SPHERE.load();
    SPHERE.bind(canvas);
    AUDIO.init();
    LOCK.init(onUnlock);
    LETTER.init(() => { if (APP.state === "LETTER") setState("XMAS_IDLE"); },
                () => { if (APP.state === "LETTER") setState("EXPLODE"); });

    btn.addEventListener("click", () => {
      if (APP.state === "XMAS_IDLE") setState("LETTER");
      else if (APP.state === "SPHERE") setState("BACK");
    });

    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 150);
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) running = false;
      else if (!running) { running = true; last = 0; requestAnimationFrame(frame); }
    });

    DEBUG.init(APP, { setState: (s) => { if (s === "LOCK") APP.unlockT = -1; setState(s); } });
    setState("LOCK");
    requestAnimationFrame(frame);
    window.__APP = APP;
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
