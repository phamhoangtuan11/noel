/* lock.js — màn khóa mật mã (DOM) */
const LOCK = (() => {
  const UI = SPEC.ui;
  let root, card, dots, entered = "", busy = false, onUnlock = null, allowKeys = true;

  function init(cb) {
    onUnlock = cb;
    root = document.getElementById("lock");
    card = document.getElementById("lockCard");
    dots = Array.from(document.querySelectorAll("#dots i"));
    document.getElementById("lockTitle").textContent = CONFIG.lockTitle;
    document.getElementById("hint").textContent = CONFIG.hint;
    card.insertAdjacentHTML("afterbegin", `<div class="snow-cap">${U.snowCapSVG(7)}</div>`);

    // ảnh polaroid (lỗi → placeholder gradient)
    const ph = document.getElementById("lockPhoto");
    const im = new Image();
    im.onload = () => { ph.style.backgroundImage = `url("${CONFIG.lockPhoto}")`; ph.classList.add("has-img"); };
    im.src = CONFIG.lockPhoto;

    // bàn phím
    const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "⌫"];
    const pad = document.getElementById("keypad");
    const bsIcon = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 9l6 6M18 9l-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
    pad.innerHTML = keys.map((k) => `<button type="button" class="key" data-k="${k}" aria-label="${k === "⌫" ? "Xóa" : k}">${k === "⌫" ? bsIcon : k}</button>`).join("");
    pad.addEventListener("pointerdown", (e) => {
      const b = e.target.closest(".key");
      if (!b) return;
      e.preventDefault();
      flash(b);
      press(b.dataset.k);
    });
    document.addEventListener("keydown", (e) => {
      if (!allowKeys || root.classList.contains("hidden") || ENV.debug) return;
      if (/^[0-9]$/.test(e.key)) { press(e.key); flash(pad.querySelector(`[data-k="${e.key}"]`)); }
      else if (e.key === "Backspace") { press("⌫"); flash(pad.querySelector(`[data-k="⌫"]`)); }
      else if (e.key === "Escape") { press("C"); flash(pad.querySelector(`[data-k="C"]`)); }
    });
  }

  function flash(b) {
    if (!b) return;
    b.classList.remove("pressed"); void b.offsetWidth; b.classList.add("pressed");
    setTimeout(() => b.classList.remove("pressed"), 140);
  }

  function render(popIdx = -1) {
    dots.forEach((d, i) => {
      d.classList.toggle("on", i < entered.length);
      if (i === popIdx) { d.classList.remove("pop"); void d.offsetWidth; d.classList.add("pop"); }
    });
  }

  function press(k) {
    if (busy) return;
    const len = CONFIG.passcode.length;
    if (k === "C") entered = "";
    else if (k === "⌫") entered = entered.slice(0, -1);
    else if (entered.length < len) entered += k;
    render(k !== "C" && k !== "⌫" ? entered.length - 1 : -1);
    if (entered.length === len) check();
  }

  function check() {
    if (entered === CONFIG.passcode) {
      busy = true;
      card.classList.add("ok");
      if (onUnlock) onUnlock();
    } else {
      busy = true;
      card.classList.add("wrong");
      if (!ENV.reduced) { card.classList.remove("shake"); void card.offsetWidth; card.classList.add("shake"); }
      setTimeout(() => {
        card.classList.remove("wrong", "shake");
        entered = ""; render(); busy = false;
      }, UI.wrongShow * 1000);
    }
  }

  // p: 0 → 1 (mờ dần + nhòe + thu nhỏ)
  function setFade(p) {
    const ul = SPEC.timeline.unlock;
    card.style.opacity = 1 - p;
    card.style.filter = p > 0 ? `blur(${ul.cardBlur * p}px)` : "";
    card.style.transform = `translate(-50%,-50%) scale(${U.lerp(1, ul.cardScale, p)})`;
  }

  function show() {
    entered = ""; busy = false; render();
    card.classList.remove("ok", "wrong", "shake");
    setFade(0);
    root.classList.remove("hidden");
  }
  function hide() { root.classList.add("hidden"); }
  function skip() { if (!busy) { entered = CONFIG.passcode; render(); check(); } }

  return { init, show, hide, setFade, skip };
})();
