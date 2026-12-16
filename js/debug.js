/* debug.js — ?debug=1: FPS, nhảy cảnh, tua chậm, tạm dừng, lưới sân khấu, thanh timeline */
const DEBUG = (() => {
  const on = ENV.debug;
  const STATES = ["LOCK", "XMAS_DRAW", "XMAS_IDLE", "LETTER", "EXPLODE", "SPHERE", "BACK"];
  let el, info, slider, grid = false, fps = 60, acc = 0, frames = 0;

  function init(app, api) {
    if (!on) return;
    el = document.getElementById("debug");
    el.hidden = false;
    el.innerHTML = `<div id="dbgInfo"></div>
      <input id="dbgSlider" type="range" min="0" max="1" step="0.01" value="0">
      <div class="dbg-help">1–7 cảnh · S chậm · Space dừng · → 1 frame · G lưới · Enter bỏ mật mã</div>`;
    info = el.querySelector("#dbgInfo");
    slider = el.querySelector("#dbgSlider");
    slider.addEventListener("input", () => { app.t = +slider.value; });
    document.addEventListener("keydown", (e) => {
      if (e.target && e.target.tagName === "INPUT") return;
      const k = e.key;
      if (/^[1-7]$/.test(k)) { api.setState(STATES[+k - 1]); }
      else if (k === "s" || k === "S") app.speed = app.speed === 1 ? 0.25 : 1;
      else if (k === " ") { app.paused = !app.paused; e.preventDefault(); }
      else if (k === "ArrowRight") app.step = true;
      else if (k === "g" || k === "G") grid = !grid;
      else if (k === "Enter" && app.state === "LOCK") LOCK.skip();
    });
  }

  function update(dt, app, realDt) {
    if (!on) return;
    acc += realDt; frames++;
    if (acc >= 0.5) { fps = frames / acc; acc = 0; frames = 0; }
    const max = app.state === "XMAS_DRAW" ? SPEC.timeline.draw.total : app.state === "EXPLODE" ? SPEC.timeline.explode.total : 0;
    slider.hidden = !max;
    if (max) { slider.max = max; if (document.activeElement !== slider) slider.value = app.t; }
    info.textContent = `FPS ${fps.toFixed(0)} · hạt ${PARTS.count} · ${app.state} · t=${app.t.toFixed(2)}s` +
      `${app.speed !== 1 ? " · ×" + app.speed : ""}${app.paused ? " · ⏸" : ""}`;
  }

  function draw(ctx) {
    if (!on || !grid) return;
    const x0 = STAGE.x(0), y0 = STAGE.y(0), x1 = STAGE.x(SPEC.stage.w), y1 = STAGE.y(SPEC.stage.h);
    ctx.save();
    ctx.strokeStyle = "rgba(255,80,80,0.8)"; ctx.lineWidth = 1;
    ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    ctx.strokeStyle = "rgba(80,255,120,0.9)";
    ctx.beginPath(); ctx.moveTo(0, STAGE.groundY); ctx.lineTo(STAGE.W, STAGE.groundY); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.font = "10px Inter, sans-serif";
    for (let u = 0; u <= SPEC.stage.w; u += 100) {
      ctx.fillRect(STAGE.x(u), y0, 1, 6);
      ctx.fillText(u, STAGE.x(u) + 2, y0 + 14);
    }
    for (let v = 0; v <= SPEC.stage.h; v += 100) {
      ctx.fillRect(x0, STAGE.y(v), 6, 1);
      ctx.fillText(v, x0 + 8, STAGE.y(v) + 3);
    }
    PARTS.drawTargets(ctx);
    ctx.restore();
  }

  return { on, init, update, draw };
})();
