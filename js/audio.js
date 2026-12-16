/* audio.js — nhạc nền (chỉ phát sau cử chỉ người dùng) */
const AUDIO = (() => {
  const FADE = 2, VOL = 0.6;
  let el = null, ok = true, started = false, muted = false, btn = null;

  function init() {
    try {
      el = new Audio(CONFIG.music);
      el.loop = true; el.volume = 0; el.preload = "auto";
      el.addEventListener("error", () => { ok = false; if (btn) btn.hidden = true; });
    } catch (_) { ok = false; }
    btn = document.getElementById("musicBtn");
    if (btn) {
      btn.hidden = !CONFIG.showMusicButton || !ok;
      btn.addEventListener("click", toggle);
    }
  }

  function fadeTo(target) {
    if (!el) return;
    const v0 = el.volume, t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / (FADE * 1000));
      el.volume = v0 + (target - v0) * k;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function start() {
    if (!el || !ok || started) return;
    started = true;
    try {
      const p = el.play();
      if (p && p.catch) p.catch(() => { started = false; });
      fadeTo(VOL);
    } catch (_) { started = false; }
  }

  function toggle() {
    if (!el || !ok) return;
    if (!started) { start(); return; }
    muted = !muted;
    el.muted = muted;
    if (btn) btn.classList.toggle("off", muted);
  }

  // nhỏ nhạc nền khi video đang phát tiếng
  function duck(on) {
    if (!el || !ok || !started) return;
    fadeTo(on ? SPEC.sphere.video.duckVolume : VOL);
  }

  return { init, start, toggle, duck };
})();
