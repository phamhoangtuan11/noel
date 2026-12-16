/* letter.js — lá thư Giáng sinh (DOM) */
const LETTER = (() => {
  let layer, card, onClose = null, onGift = null;

  const deco = {
    tl: `<svg viewBox="0 0 120 90" class="deco deco-tl" aria-hidden="true">
      <path d="M2 10 Q 50 34 118 8" fill="none" stroke="#f4e9c8" stroke-width="1.2" opacity=".8"/>
      <path d="M22 18 l6 12 l6-10z M50 24 l5 12 l7-11z M84 20 l5 11 l7-12z" fill="none" stroke="#f4e4b0" stroke-width="1.1"/>
      <line x1="38" y1="23" x2="38" y2="58" stroke="#e8f1ff" stroke-width="1" opacity=".8"/>
      <circle cx="38" cy="66" r="8" fill="none" stroke="#a9dcff" stroke-width="1.4"/><rect x="35" y="56" width="6" height="3" fill="#a9dcff"/>
      <path d="M33 64 q5 3 10 0" stroke="#a9dcff" stroke-width="1" fill="none"/>
      <line x1="70" y1="23" x2="70" y2="42" stroke="#e8f1ff" stroke-width="1" opacity=".8"/>
      <circle cx="70" cy="47" r="5" fill="none" stroke="#f4d76b" stroke-width="1.3"/><rect x="68" y="40" width="4" height="2.5" fill="#f4d76b"/>
    </svg>`,
    tr: `<svg viewBox="0 0 90 70" class="deco deco-tr" aria-hidden="true">
      <path d="M40 14 a16 16 0 1 0 14 26 a13 13 0 1 1 -14 -26z" fill="none" stroke="#f4e4b0" stroke-width="1.4"/>
      <path d="M70 10 l1.6 4 l4 1.6 l-4 1.6 l-1.6 4 l-1.6-4 l-4-1.6 l4-1.6z" fill="#fff4cf"/>
      <path d="M18 44 l1.2 3 l3 1.2 l-3 1.2 l-1.2 3 l-1.2-3 l-3-1.2 l3-1.2z" fill="#fff4cf"/>
      <path d="M64 46 l1 2.4 l2.4 1 l-2.4 1 l-1 2.4 l-1-2.4 l-2.4-1 l2.4-1z" fill="#ffffff"/>
    </svg>`,
    bl: `<svg viewBox="0 0 80 80" class="deco deco-bl" aria-hidden="true">
      <g stroke="#e8f1ff" stroke-width="1.3" stroke-linecap="round" fill="none" transform="translate(30 46)">
        <path d="M0-18V18M-15.6-9L15.6 9M-15.6 9L15.6-9"/>
        <path d="M-4-14L0-10L4-14M-4 14L0 10L4 14M-14-3L-9-5L-11-10M14 3L9 5L11 10M-14 3L-9 5L-11 10M14-3L9-5L11-10"/>
      </g>
      <path d="M62 22 l1.2 3 l3 1.2 l-3 1.2 l-1.2 3 l-1.2-3 l-3-1.2 l3-1.2z" fill="#fff4cf"/>
      <path d="M66 58 l1 2.4 l2.4 1 l-2.4 1 l-1 2.4 l-1-2.4 l-2.4-1 l2.4-1z" fill="#ffffff"/>
    </svg>`,
    br: `<svg viewBox="0 0 70 90" class="deco deco-br" aria-hidden="true">
      <path d="M35 14 L20 38 H28 L14 60 H24 L10 80 H60 L46 60 H56 L42 38 H50Z" fill="none" stroke="#bdf0c9" stroke-width="1.3" stroke-linejoin="round"/>
      <rect x="31" y="80" width="8" height="7" fill="none" stroke="#c9a27e" stroke-width="1.2"/>
      <path d="M35 3 l2.4 5 l5.4 .6 l-4 3.6 l1.2 5.4 l-5-2.8 l-5 2.8 l1.2-5.4 l-4-3.6 l5.4-.6z" fill="#f4d76b"/>
    </svg>`,
  };

  function init(closeCb, giftCb) {
    onClose = closeCb; onGift = giftCb;
    layer = document.getElementById("letterLayer");
    card = document.getElementById("letter");
    card.insertAdjacentHTML("afterbegin", `<div class="snow-cap">${U.snowCapSVG(7)}</div>` + deco.tl + deco.tr + deco.bl + deco.br);
    document.getElementById("letterTitle").textContent = CONFIG.letterTitle;
    document.getElementById("letterBody").innerHTML = CONFIG.letterParagraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    document.getElementById("letterSign").textContent = CONFIG.letterSign;
    const gift = document.getElementById("giftBtn");
    gift.textContent = CONFIG.openGiftLabel;
    gift.addEventListener("click", () => onGift && onGift());
    document.getElementById("letterClose").addEventListener("click", () => onClose && onClose());
    layer.querySelector(".letter-overlay").addEventListener("click", () => onClose && onClose());
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && layer.classList.contains("open")) onClose && onClose(); });
  }

  function escapeHtml(s) { return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  function open() {
    const T = SPEC.timeline.letter;
    layer.style.setProperty("--dur", T.open + "s");
    layer.classList.add("visible");
    void layer.offsetWidth;
    layer.classList.add("open");
  }
  function close(fast) {
    const T = SPEC.timeline;
    const d = fast ? T.explode.letterOut : T.letter.close;
    layer.style.setProperty("--dur", d + "s");
    layer.classList.remove("open");
    clearTimeout(close._t);
    close._t = setTimeout(() => { if (!layer.classList.contains("open")) layer.classList.remove("visible"); }, d * 1000 + 30);
  }
  function hideNow() { layer.classList.remove("open", "visible"); }

  return { init, open, close, hideNow };
})();
