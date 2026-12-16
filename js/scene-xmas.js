/* scene-xmas.js — cảnh Noel: glow, quầng nón đèn, khói, xe tuần lộc, sao băng */
const SCENE = (() => {
  const L = SPEC.layout, P = SPEC.palette, FX = SPEC.fx, TL = SPEC.timeline, SH = SPEC.sleighShape;
  let sleighPts = [];
  const sleigh = { x: 0, active: false, wait: 0, started: false, trailT: 0 };
  let trail = [], smoke = [], smokeAcc = 0;
  const shoot = { active: false, t: 0, x: 0, y: 0, next: 0 };
  let fxA = 1; // độ hiện của khói/xe/sao băng

  function init(sleighPoints) { sleighPts = sleighPoints; reset(); }

  function reset() {
    sleigh.active = false; sleigh.started = false; sleigh.wait = 0;
    trail = []; smoke = []; smokeAcc = 0;
    shoot.active = false; shoot.next = L.shootingStar.firstAt;
  }

  // Độ hiện của một nhóm (glow) theo trạng thái — v: tọa độ v đại diện
  function vis(state, t, group, v) {
    const dr = TL.draw;
    switch (state) {
      case "XMAS_DRAW":
        if (group === "star") return U.prog(t, [dr.starPopAt, dr.starPopAt + dr.starPopDur]);
        return U.clamp((t - ((SPEC.stage.groundV - v) / SPEC.stage.revealSpan) * dr.revealDur - dr.revealJitter * 0.5) / dr.particleFade, 0, 1);
      case "XMAS_IDLE": case "LETTER": return 1;
      case "EXPLODE": {
        const w = TL.explode.dissolve[group] || TL.explode.dissolve.tree;
        return 1 - U.prog(t, w);
      }
      case "BACK": return U.ease.outCubic(U.prog(t, TL.back.reform));
      default: return 0;
    }
  }

  function update(dt, state, t, env) {
    fxA = env.fxA;
    const live = state === "XMAS_DRAW" || state === "XMAS_IDLE" || state === "LETTER" || state === "EXPLODE" || state === "BACK";
    if (!live) return;
    const uL = STAGE.u(0), uR = STAGE.u(STAGE.W);
    // ---- xe tuần lộc ----
    const canFly = state !== "EXPLODE" && !(state === "XMAS_DRAW" && t < L.sleigh.enterAt) && !(state === "BACK" && t < TL.back.reform[0]);
    if (!sleigh.active) {
      if (canFly) {
        if (!sleigh.started) { sleigh.started = true; sleigh.wait = 0; }
        sleigh.wait -= dt;
        if (sleigh.wait <= 0) { sleigh.active = true; sleigh.x = uL - L.sleigh.width; }
      }
    } else {
      sleigh.x += L.sleigh.speed * dt;
      sleigh.trailT += dt;
      if (sleigh.trailT > SH.trail.every) {
        sleigh.trailT = 0;
        trail.push({ u: sleigh.x + U.R() * 6, v: L.sleigh.v - 6 + U.R() * 6, age: 0 });
      }
      if (sleigh.x > uR) { sleigh.active = false; sleigh.wait = L.sleigh.gap; }
    }
    for (const p of trail) p.age += dt;
    trail = trail.filter((p) => p.age < SH.trail.life);

    // ---- khói ----
    const S = L.smoke;
    const smoking = (state === "XMAS_DRAW" && t >= TL.draw.smokeStart) || state === "XMAS_IDLE" || state === "LETTER" ||
                    (state === "BACK" && t > TL.back.reform[1] - 0.3);
    if (smoking) {
      smokeAcc += dt * S.rate;
      while (smokeAcc >= 1) {
        smokeAcc -= 1;
        const k = U.R.int(S.cluster[0], S.cluster[1]);
        for (let i = 0; i < k; i++)
          smoke.push({ u: S.u + (U.R() - 0.5) * 14, v: S.v + (U.R() - 0.5) * 4, age: -U.R() * 0.2, ph: U.R() * 6.28,
                       life: S.life * (0.8 + U.R() * 0.4), dr: S.drift * (0.6 + U.R() * 0.8) });
      }
    }
    for (const p of smoke) p.age += dt;
    smoke = smoke.filter((p) => p.age < p.life);

    // ---- sao băng ----
    const SS = L.shootingStar;
    if (!ENV.reduced && (state === "XMAS_DRAW" || state === "XMAS_IDLE" || state === "LETTER")) {
      if (shoot.active) {
        shoot.t += dt;
        if (shoot.t > SS.duration) { shoot.active = false; shoot.next = U.R.range(SS.every); }
      } else {
        shoot.next -= dt;
        if (shoot.next <= 0) {
          shoot.active = true; shoot.t = 0;
          shoot.x = STAGE.W * U.R.range(SS.areaX); shoot.y = STAGE.groundY * U.R.range(SS.areaY);
        }
      }
    } else shoot.active = false;
  }

  function glow(ctx, color, x, y, r, a) {
    if (a <= 0.003 || r <= 0) return;
    ctx.globalAlpha = Math.min(1, a);
    ctx.drawImage(U.glowSprite(color), x - r, y - r, r * 2, r * 2);
  }

  // 5–6: trăng (quầng), xe tuần lộc, sao băng
  function drawSky(ctx, state, t, time) {
    const s = STAGE.s;
    const M = L.moon;
    const mv = vis(state, t, "moon", M.cy);
    if (mv > 0) {
      ctx.globalCompositeOperation = "source-over";
      glow(ctx, P.moon, STAGE.x(M.cx), STAGE.y(M.cy), M.glowR * s, FX.glows.moon.a * mv);
    }
    if (fxA > 0.003) {
      ctx.globalCompositeOperation = "lighter";
      // vệt mờ
      const dot = U.dotSprite(P.sleigh), ts = SH.trail.size * STAGE.pxK;
      for (const p of trail) {
        ctx.globalAlpha = fxA * SH.trail.alpha * (1 - p.age / SH.trail.life);
        ctx.drawImage(dot, STAGE.x(p.u) - ts / 2, STAGE.y(p.v) - ts / 2, ts, ts);
      }
      if (sleigh.active) {
        const bob = Math.sin(time * SH.bob.freq) * SH.bob.amp;
        const ox = sleigh.x, oy = L.sleigh.v + bob;
        ctx.fillStyle = P.sleigh;
        ctx.globalAlpha = fxA * 0.95;
        const px = Math.max(1, 1.2 * STAGE.pxK);
        for (const p of sleighPts) ctx.fillRect(STAGE.x(ox + p[0]) - px / 2, STAGE.y(oy + p[1]) - px / 2, px, px);
      }
      if (shoot.active) {
        const SS = L.shootingStar;
        const k = shoot.t / SS.duration;
        const ang = (SS.angleDeg * Math.PI) / 180;
        const dx = Math.cos(ang), dy = -Math.sin(ang); // màn hình: y hướng xuống
        const len = SS.length * s, travel = SS.length * SS.travel * s;
        const hx = shoot.x + dx * travel * k, hy = shoot.y + dy * travel * k;
        const g = ctx.createLinearGradient(hx, hy, hx - dx * len, hy - dy * len);
        g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.globalAlpha = fxA * Math.sin(Math.PI * k);
        ctx.strokeStyle = g; ctx.lineWidth = SS.width; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - dx * len, hy - dy * len); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  // 9: glow lớn (cửa sổ, đèn lồng, ngôi sao, quầng nón)
  function drawGlows(ctx, state, t) {
    const s = STAGE.s, H = L.house, G = FX.glows;
    const hv = (v) => vis(state, t, "house", v);
    ctx.globalCompositeOperation = "lighter";
    const rw = H.roundWindow, bw = H.bigWindow, sw = H.sideWindow;
    glow(ctx, P.window, STAGE.x(rw.cx), STAGE.y(rw.cy), rw.r * G.roundWindow.rK * s, G.roundWindow.a * hv(rw.cy + rw.r));
    glow(ctx, P.window, STAGE.x(bw.u + bw.w / 2), STAGE.y(bw.v + bw.h / 2), bw.w * G.bigWindow.rK * s, G.bigWindow.a * hv(bw.v + bw.h));
    glow(ctx, P.window, STAGE.x(sw.u + sw.w / 2), STAGE.y(sw.v + sw.h / 2), sw.w * G.sideWindow.rK * s, G.sideWindow.a * hv(sw.v + sw.h));

    // đèn lồng (khi tan còn le lói một chấm vàng tới lanternLinger)
    const Lp = L.lamp, lt = Lp.lantern;
    let la = vis(state, t, "lamp", lt.cy + lt.h / 2), lr = 1;
    if (state === "EXPLODE") {
      const w = TL.explode.dissolve.lamp, D = SPEC.particles.dust;
      const p = U.prog(t, w);
      lr = U.lerp(1, D.lanternDot, p);
      la = p < 1 ? 1 - 0.6 * p : 0.4 * (1 - U.prog(t, [w[1], D.lanternLinger]));
    }
    glow(ctx, P.lamp, STAGE.x(lt.cx), STAGE.y(lt.cy), Lp.glowR * s * lr, G.lantern.a * la);
    // quầng hình nón
    const ca = G.cone.a * vis(state, t, "lamp", lt.cy + lt.h / 2);
    if (ca > 0.003) {
      const c = Lp.cone, tx = STAGE.x(c.top[0]), ty = STAGE.y(c.top[1]), gy = STAGE.y(SPEC.stage.groundV);
      const g = ctx.createLinearGradient(0, ty, 0, gy);
      g.addColorStop(0, U.css(P.lamp, ca)); g.addColorStop(1, U.css(P.lamp, ca * 0.25));
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(tx - 4 * s, ty); ctx.lineTo(tx + 4 * s, ty);
      ctx.lineTo(STAGE.x(c.groundR), gy); ctx.lineTo(STAGE.x(c.groundL), gy);
      ctx.closePath(); ctx.fill();
    }
    // ngôi sao: bừng sáng rồi dịu
    const St = L.tree.star;
    const sv = vis(state, t, "star", St.cy);
    if (sv > 0) {
      let k = 1;
      if (state === "XMAS_DRAW") k = 1 + (G.star.flash - 1) * Math.sin(Math.PI * Math.min(1, sv));
      glow(ctx, P.star, STAGE.x(St.cx), STAGE.y(St.cy), G.star.r * s * k, G.star.a * sv * k);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    return hv(bw.v + bw.h); // độ sáng cửa sổ → ánh vàng trên tuyết
  }

  // 11: khói
  function drawSmoke(ctx) {
    if (fxA <= 0.003 || !smoke.length) return;
    const S = L.smoke, s = STAGE.s, spr = U.dotSprite(P.smoke);
    for (const p of smoke) {
      if (p.age < 0) continue;
      const k = p.age / p.life;
      const u = p.u + p.dr * k + Math.sin(p.age * 2 + p.ph) * S.wobble;
      const v = U.lerp(p.v, S.riseTo, U.ease.outCubic(k) * 0.6 + k * 0.4);
      const size = U.lerp(S.size[0], S.size[1], k) * s;
      ctx.globalAlpha = fxA * S.alpha * Math.min(1, p.age * 5) * (1 - k);
      ctx.drawImage(spr, STAGE.x(u) - size, STAGE.y(v) - size, size * 2, size * 2);
    }
    ctx.globalAlpha = 1;
  }

  return { init, reset, update, vis, drawSky, drawGlows, drawSmoke };
})();
