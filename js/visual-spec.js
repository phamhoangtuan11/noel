/* =====================================================================
 * visual-spec.js — TẤT CẢ thông số hình ảnh (màu, tọa độ, kích thước,
 * mốc thời gian, vật lý). Các module khác chỉ đọc từ SPEC.
 * Tọa độ cảnh tính theo "sân khấu ảo" 1600 × 1000 (u, v).
 * ===================================================================== */
const SPEC = {
  seed: 2412,

  stage: {
    w: 1600, h: 1000, groundV: 852,
    centerU: 800,              // màn ngang: căn u=800 vào giữa
    portraitCenterU: 780,      // màn dọc: căn vùng u ∈ [300,1260] vào giữa
    portraitSpan: 960, portraitFill: 0.94,
    revealSpan: 480,           // quãng v mà "mặt sóng" hiện hạt quét qua
    pxMin: 0.62,               // hệ số phóng kích thước hạt tối thiểu (màn nhỏ)
  },

  palette: {
    lockCenter: "#2a597e", lockEdge: "#204268",
    lockGroundBack: "#4c6f95", lockGroundFront: "#9aafc8", lockGroundFrontLow: "#c4d3e4",
    sceneTop: "#183251", sceneMid: "#1c3b61", sceneLow: "#1a3353",
    sceneGlow: "rgba(64,150,170,0.28)",
    groundTop: "#d3dfeb", groundBottom: "#9aaec6", groundEdge: "#eef4fa",
    groundWarm: "rgba(255,214,140,0.30)",
    bokeh: ["#8fc6ff", "#c9b5ff", "#f3e3a0", "#7fb0e0"],
    snow: "#ffffff",
    house: "#d6ebf8", houseEdge: "#e8f5fd", roofSnow: "#ffffff",
    tree: "#a6eadb", treeEdge: "#d9fff5", tinsel: "#ecd57c",
    ornaments: ["#ff8fb1", "#ff5a6e", "#7ec8ff", "#ffd36b", "#ffffff"],
    star: "#fff3b0",
    window: "#ffe08a", frame: "#f4f9ff",
    wreath: "#bdf0c9", wreathBerry: "#ff5a6e",
    snowman: "#d3e0f7", scarf: "#ff6b81", hatBand: "#a77bd6", arm: "#c9a27e", nose: "#ffa45c",
    gifts: ["#f1e6a8", "#d7c6f2", "#bfe4f5", "#ffffff", "#c9f0d8", "#f5d0d8"],
    trunk: "#a0643a",
    lamp: "#ffe9a8", lampBow: "#ff4d5e", lampPole: "#cfe2f2",
    moon: "#f3eac0", sleigh: "#ffffff", smoke: "#f2f7fc",
    dustWhite: "#e2ecff",
    spaceCenter: "#3b386a", spaceMid: "#282456", spaceOuter: "#1a1c46", spaceEdge: "#131434",
    spaceStar: "#e8f0ff",
    letterTop: "#22476b", letterBottom: "#1b3a5c", letterBorder: "rgba(220,235,255,0.75)",
    letterTitle: "#f4e4b0", letterText: "#eef2f7",
    giftBtnA: "#fff0a8", giftBtnB: "#f6cf5a", giftBtnText: "#4a3410",
    overlay: "rgba(8,18,38,0.62)",
    heart: "#e8405a",
    btnXmas: "#2e4a66", btnSpace: "#1c2350", treeIcon: "#5fd37a",
  },
  // màu vẽ bằng "lighter" (cộng sáng)
  warmColors: ["window", "lamp", "star", "tinsel"],

  ground: {
    lockTop: 0.906, lockFrontTop: 0.935,
    sceneTop: 0.852,
    riseDuration: 0.3,
  },

  bg: {
    lockAt: [0.5, 0.45],
    sceneGlowAt: [0.42, 0.22], sceneGlowR: 0.35,
    spaceAt: [0.5, 0.48], spaceStops: [0.18, 0.35],      // theo W
    breathe: { amp: 0.04, period: 7 },
    bokeh: { count: [9, 12], rK: [0.05, 0.08], alpha: [0.18, 0.35], drift: [2, 6],
             avoid: [0.3, 0.22, 0.7, 0.78], sprite: 64 },
    snow: { size: [1, 2.5], speed: [10, 35], sway: [6, 18], swayFreq: [0.3, 0.9] },
    lockWave: { lengthK: 0.6, ampK: 0.012, frontPhase: 2.1, step: 8 },
    skyStars: { size: [0.6, 1.4], yMax: 0.62, speed: [0.8, 2.6], alpha: [0.35, 0.9] },
    spaceStars: { bandRatio: 0.4, bandWidthK: 0.13, bigSize: [2, 2.5], speed: [1, 3.2], alpha: [0.35, 0.95] },
    groundEdgeW: 1.5,
    warm: { u: [900, 1260], hK: 0.04 },
    lockToScene: 0.6,          // nền lerp sang tông cảnh Noel (s)
  },

  layout: {
    groundV: 852,
    snowman: { cx: 360, balls: [[822, 30], [772, 22], [735, 16]],
               hat: { brimV: 716, brimW: 50, crownTop: 680, crownW: 30, bandH: 7 },
               scarfV: 752, scarfW: 22, scarfTail: [[372, 752], [384, 792]],
               armL: [[340, 772], [298, 744]], armR: [[380, 772], [422, 744]],
               nose: [[360, 735], [372, 738]] },
    tree:    { apex: [582, 396], baseV: 799, baseL: 433, baseR: 733,
               star: { cx: 582, cy: 374, rOut: 17, rIn: 7 },
               trunk: { x: 573, w: 23 },
               tinsel: [ [[533, 492], [660, 537]], [[496, 588], [673, 620]],
                         [[467, 687], [727, 720]], [[429, 783], [718, 805]] ],
               tinselSag: 9,
               ornaments: 18,
               jag: { step: 22, amp: 5 } },
    gifts:   [ [482, 22, 27], [507, 27, 31], [538, 29, 34], [598, 22, 22], [622, 38, 38], [667, 33, 25] ],
    giftBowK: 0.2,
    house:   { body: [[700, 852], [700, 620], [889, 376], [1178, 660], [1156, 660], [1156, 852]],
               roofEdge: [[889, 376], [1178, 660]], roofEdgeRows: 4, roofRowGap: 3, roofTeeth: 3,
               leftEdge: [[700, 620], [889, 376]],
               roundWindow: { cx: 896, cy: 521, r: 34 },
               bigWindow: { u: 922, v: 678, w: 114, h: 105 },
               door: { u: 782, v: 711, w: 96, h: 141 }, wreath: { cx: 829, cy: 767, r: 22 },
               sideWindow: { u: 1104, v: 693, w: 25, h: 101 },
               porch: { u0: 1040, u1: 1170, rails: [760, 794, 828], posts: [1045, 1105, 1165] },
               chimney: { u: 1018, w: 66, top: 369, bottom: 534, capOver: 6, capH: 12 } },
    houseSplit: { fill: 0.46, outline: 0.07, roofSnow: 0.13, roundWindow: 0.05, bigWindow: 0.10,
                  sideWindow: 0.03, door: 0.04, wreath: 0.02, porch: 0.05, chimney: 0.05 },
    lamp:    { poleU: 1207, topV: 559, hookTo: [1165, 562], hookCtrl: [1196, 530],
               lantern: { cx: 1160, cy: 588, w: 30, h: 40 },
               bow: [1207, 626], bowR: 6, glowR: 55,
               cone: { top: [1160, 605], groundL: 1090, groundR: 1250 } },
    moon:    { cx: 1262, cy: 336, r: 38, cut: [15, -8], glowR: 85 },
    sleigh:  { v: 107, width: 167, speed: 67, enterAt: 1.1, gap: 4 },
    smoke:   { u: 1051, v: 358, rate: 5, riseTo: 225, drift: 22, life: 3.0, size: [3, 9],
               cluster: [3, 5], wobble: 4, alpha: 0.5 },
    shootingStar: { every: [4, 8], length: 80, angleDeg: 200, duration: 0.5, travel: 4,
                    areaX: [0.45, 0.95], areaY: [0.05, 0.3], width: 1.4, firstAt: 2.6 },
    skyStars: 45, snowflakes: { desktop: 70, mobile: 40 },
  },

  // Hình bóng xe tuần lộc (tọa độ cục bộ: x 0→167 trái→phải, y âm là lên trên)
  sleighShape: {
    runner:   [[0, 0], [52, 0], [60, -4], [58, -9]],
    body:     [[6, -4], [3, -20], [16, -16], [44, -16], [50, -4]],
    santa:    { head: [24, -30, 5], body: [[16, -16], [18, -25], [30, -25], [33, -16]], hat: [[20, -33], [28, -33], [33, -38]] },
    reins:    [[46, -18], [82, -20], [118, -20]],
    deer: [
      { x: 96,  y: -14 },
      { x: 142, y: -14 },
    ],
    deerBody: { rx: 12, ry: 5 }, legLen: 11, neck: [[10, -2], [16, -12]], headR: 3,
    antlers: [ [[16, -14], [14, -22]], [[15, -18], [10, -21]], [[17, -14], [20, -22]], [[18, -18], [23, -20]] ],
    bob: { amp: 3, freq: 1.6 },
    trail: { every: 0.04, life: 0.8, size: 1.6, alpha: 0.6 },
  },

  particles: {
    total: { desktop: 5500, mobile: 2600, reduced: 1500 },
    budget: { house: 0.40, tree: 0.24, tinsel: 0.04, ornaments: 0.01, star: 0.02,
              snowman: 0.07, gifts: 0.05, lamp: 0.04, moon: 0.03, sleigh: 0.03, pool: 0.07 },
    edgeRatio: 0.35,
    size: [0.8, 2.2],
    alpha: { fill: [0.5, 0.95], edge: [0.75, 1] },
    spacing: [4, 6],
    twinkle: { speed: [1.2, 3.5], amp: 0.35, ornamentAmp: 0.6, jitter: 0.4, jitterFreq: [0.8, 0.7] },
    reveal: { offset: [4, 12], grow: 0.6 },
    ornamentSize: [3, 4], starSize: [1.4, 2.4], roofSnowSize: [1.6, 2.6], windowSize: [1.2, 2.4],
    spriteMin: 1.5,           // hạt > 1.5px vẽ bằng sprite tròn
    trunkShare: 0.05,         // phần ngân sách cây dành cho thân cây
    dust: {
      speed: [15, 55], toCenter: [10, 30], up: [5, 20], damp: 0.6,
      alphaK: 0.55, sizeK: 0.8, whiten: 0.4, morph: 0.3,
      cloud: { rx: 1.3, ry: 0.85, power: 0.85 },
      shimmer: 1.5, shimmerFreq: 0.6,
      lanternDot: 0.25,        // glow đèn lồng co lại còn 25% rồi tắt ở lanternLinger
      lanternLinger: 1.9,
      backStagger: 0.18,
    },
  },

  fx: {
    glows: {
      roundWindow: { rK: 2.3, a: 0.55 }, bigWindow: { rK: 1.05, a: 0.45 }, sideWindow: { rK: 2.4, a: 0.45 },
      lantern: { a: 0.85 }, star: { r: 45, a: 0.85, flash: 1.9 }, moon: { a: 0.15 }, cone: { a: 0.16 },
    },
    sceneFadeOut: 0.5,
  },

  timeline: {
    unlock: { groundRise: 0.3, cardHold: 0.25, cardFade: 0.55, cardBlur: 6, cardScale: 0.96 },
    draw: {
      revealDur: 3.4, revealJitter: 0.35, particleFade: 0.4,
      starPopAt: 4.0, starPopDur: 0.45, starPopScale: 1.8,
      smokeStart: 3.6,
      total: 4.4,
    },
    letter: { open: 0.4, close: 0.25, scaleFrom: 0.94 },
    explode: {
      letterOut: 0.25,
      dissolve: { house: [0.10, 0.50], lamp: [0.10, 0.50], moon: [0.10, 0.50],
                  snowman: [0.40, 0.70], gifts: [0.40, 0.70], tree: [0.60, 1.00], star: [1.00, 1.15] },
      gather: [1.0, 1.9],
      bgLerp: [1.6, 2.4],
      groundFade: [1.7, 2.6],
      starsIn: [1.9, 2.9],
      photosIn: [2.0, 2.9],
      dustOut: [2.4, 3.4],
      total: 3.4,
    },
    back: {
      photosOut: [0.0, 0.5], bgLerp: [0.0, 0.8], groundIn: [0.3, 0.9], reform: [0.6, 1.6], total: 1.6,
      photoDust: [15, 25], photoDustAppear: [0.05, 0.3],
    },
  },

  sphere: {
    center: [0.5, 0.48],
    radiusK: 0.37, radiusPortraitK: 0.40,
    tiles: 26, focalK: 2.5,
    spinY: 0.38,
    tilt: 0.15,
    tileFrontK: 0.34, tileBackK: 0.17,
    aspect: 4 / 3,
    border: 2, radius: 3,
    backAlpha: 0.35, backTint: "rgba(30,28,90,0.45)", backBlurPx: 1.2,
    backRange: [-0.15, 0.75],      // z → mức "chìm" 0..1
    photoDelay: 0.03,
    bake: { w: 300, softW: 60, refTileW: 113, shadowA: 0.35, shadowBlur: 8, shadowDy: 4 },
    highlight: { widthK: 0.95, flyIn: 0.5, hold: 0.8, flyOut: 0.5, border: 3, radius: 6,
                 othersAlpha: 0.45, glow: 26 },
    drag: { k: 0.006, tiltClamp: 0.7, inertiaDecay: 0.08, tiltReturn: 0.1, clickPx: 6, clickMs: 300 },
    stars: { desktop: 1600, mobile: 700, size: [0.5, 1.8], big: 30, twinkleRatio: 0.25 },
    dustSparkles: 120,
    video: { iconK: 0.16, loadTimeout: 8, duckVolume: 0.12 },
    // ảnh bay quanh cây thông theo đường xoắn (thay cho quả cầu Fibonacci)
    orbit: {
      tiles: 16, turns: 2.25,
      yRange: [0.56, -0.62],          // từ gốc lên ngọn (đơn vị R, y hướng xuống)
      gap: 0.46,                      // khoảng cách ảnh → mặt nón cây
      tileFrontK: 0.25, tileBackK: 0.14,
      portraitYK: 1.6,                // dọc: kéo cây cao hơn
      portraitTileK: 1.35,            // dọc: ảnh to hơn
      centerShift: 0.12,
      bob: 0.03, bobSpeed: 0.9,       // ảnh nhấp nhô nhẹ
    },
    tree: {
      count: { desktop: 8500, mobile: 5000, reduced: 1800 },
      mobileSizeK: 1.35,
      top: -0.9, base: 0.8, rTop: 0.03, rBase: 0.68, tiers: 7, droop: 0.05,
      colors: ["#0e8f36", "#14b546", "#25d65e", "#5cf08a", "#b8ffcf"],
      colorW: [0.24, 0.3, 0.26, 0.14, 0.06],
      ornaments: { ratio: 0.045, colors: ["#ffd76a", "#ff5f7a", "#fff4cf"] },
      size: [1.2, 2.6], alpha: [0.6, 1],
      bodyGlow: { every: 9, k: 5, alpha: 0.13 },   // quầng mềm cho thân cây đầy đặn
      twinkle: [1.2, 3.6],
      ribbon: { count: 900, turns: 4.4, out: 0.035, colors: ["#fff3c2", "#ffd56b", "#ffffff"], size: [1.4, 2.8] },
      heart: { count: 520, size: 0.13, lift: 0.1, colors: ["#ff4d7d", "#ff9dbd", "#ffe0ea"], pulse: 0.06 },
      gift: { count: 260, w: 0.13, h: 0.1, colors: ["#fff6f8", "#ff5f7a"] },
      ring: { count: 760, r: [0.25, 1.45], colors: ["#25d65e", "#7cf0a2", "#ffe9a8"], alpha: [0.15, 0.6] },
      backDim: 0.55,                 // hạt phía sau mờ đi
      halo: { color: "rgba(50,210,110,0.26)", rK: 1.1 },
      reveal: [1.95, 3.4],           // trong EXPLODE: cây kết từ bụi (giây)
      spread: 0.35,                  // độ dài pha bay về của mỗi hạt (theo tiến trình 0..1)
      scatter: 1.1,                  // bán kính vị trí bắt đầu (đơn vị R)
    },
    sparkle: { rK: [0.85, 1.45], ry: 0.72, speed: [0.03, 0.16], size: [0.6, 1.7], alpha: [0.35, 1] },
    placeholders: [["#7b5fd6", "#e58fc0"], ["#4a6fd8", "#9be0f0"], ["#b45fb8", "#ffb3c7"],
                   ["#3d8bd0", "#c3a6ff"], ["#e07aa5", "#ffd59e"], ["#5b4bb7", "#7fd3e8"]],
  },

  ui: {
    lockCard: { cx: 0.5, cy: 0.495, widthK: 0.325, minW: 300, maxW: 480, portraitW: 0.92 },
    letter:   { widthK: 0.278, minW: 300, maxW: 420, heightK: 0.62, aspect: 0.72, portraitW: 0.86 },
    bottomBtn: { cy: 0.957, size: 40 },
    wrongShake: 0.4, wrongShow: 0.5,
  },
};
