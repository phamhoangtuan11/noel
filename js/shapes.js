/* shapes.js — hình học từng vật thể + hàm lấy mẫu điểm (đơn vị sân khấu) */
const SHAPES = (() => {
  const L = SPEC.layout, P = SPEC.palette, PS = SPEC.particles;
  let R; // RNG có seed, khởi tạo mỗi lần build để kết quả luôn y hệt

  // ---------- đường (polyline) ----------
  const quadPts = (a, c, b, n = 24) => {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, m = 1 - t;
      out.push([m * m * a[0] + 2 * m * t * c[0] + t * t * b[0], m * m * a[1] + 2 * m * t * c[1] + t * t * b[1]]);
    }
    return out;
  };
  const arcPts = (cx, cy, r, a0, a1, n = 36) => {
    const out = [];
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    return out;
  };
  const circlePts = (cx, cy, r) => arcPts(cx, cy, r, 0, Math.PI * 2, Math.max(16, Math.round(r)));
  const rectPts = (u, v, w, h) => [[u, v], [u + w, v], [u + w, v + h], [u, v + h], [u, v]];
  const closed = (poly) => poly.concat([poly[0]]);

  function lineLen(line) {
    let d = 0;
    for (let i = 1; i < line.length; i++) d += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    return d;
  }
  // rải đúng `count` điểm đều dọc theo các đường
  function sampleLines(lines, count, jitter = 0.35) {
    const out = [];
    if (count <= 0) return out;
    const lens = lines.map(lineLen), total = lens.reduce((a, b) => a + b, 0);
    if (total <= 0) return out;
    const step = total / count;
    let acc = R() * step;
    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1], b = line[i];
        const seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
        while (acc <= seg && out.length < count) {
          const t = seg ? acc / seg : 0;
          out.push([a[0] + (b[0] - a[0]) * t + (R() - 0.5) * jitter, a[1] + (b[1] - a[1]) * t + (R() - 0.5) * jitter]);
          acc += step;
        }
        acc -= seg;
      }
    }
    return out;
  }
  // nét chấm theo khoảng cách (spacing 4–6 đơn vị)
  function sampleEdge(lines, spacing) {
    const total = lines.reduce((a, l) => a + lineLen(l), 0);
    return sampleLines(lines, Math.max(1, Math.round(total / spacing)));
  }

  // ---------- vùng lấp đầy ----------
  function pointInPoly(u, v, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (yi > v !== yj > v && u < ((xj - xi) * (v - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  function bboxOf(poly) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of poly) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    return [x0, y0, x1, y1];
  }
  // lưới có jitter → chấm phủ đều, dày; trả đúng n điểm
  function sampleArea(test, bb, n) {
    const out = [];
    if (n <= 0) return out;
    const [x0, y0, x1, y1] = bb;
    let hit = 0;
    const probes = 400;
    for (let i = 0; i < probes; i++) if (test(x0 + R() * (x1 - x0), y0 + R() * (y1 - y0))) hit++;
    const area = ((x1 - x0) * (y1 - y0) * Math.max(hit, 1)) / probes;
    const cell = Math.sqrt(area / n);
    for (let y = y0; y < y1; y += cell)
      for (let x = x0; x < x1; x += cell) {
        const px = x + R() * cell, py = y + R() * cell;
        if (test(px, py)) out.push([px, py]);
      }
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    let guard = 0;
    while (out.length < n && guard++ < n * 50) {
      const px = x0 + R() * (x1 - x0), py = y0 + R() * (y1 - y0);
      if (test(px, py)) out.push([px, py]);
    }
    return out.slice(0, n);
  }
  const sampleFill = (poly, n, exclude) =>
    sampleArea((u, v) => pointInPoly(u, v, poly) && !(exclude && exclude(u, v)), bboxOf(poly), n);
  const sampleDisk = (cx, cy, r, n, test) =>
    sampleArea((u, v) => (u - cx) ** 2 + (v - cy) ** 2 <= r * r && (!test || test(u, v)), [cx - r, cy - r, cx + r, cy + r], n);
  const sampleRect = (u, v, w, h, n) => sampleArea(() => true, [u, v, u + w, v + h], n);

  // ---------- gom điểm ----------
  let pts = [];
  function add(list, o) {
    const sizeR = o.size || PS.size;
    const alphaR = o.edge ? PS.alpha.edge : PS.alpha.fill;
    for (const p of list) {
      pts.push({ u: p[0], v: p[1], c: o.c, g: o.g, size: R.range(sizeR), a: o.a !== undefined ? o.a : R.range(alphaR),
                 amp: o.amp !== undefined ? o.amp : PS.twinkle.amp });
    }
  }
  const pick = (arr) => arr[Math.floor(R() * arr.length)];
  const nEdge = (n) => Math.round(n * PS.edgeRatio);

  // ---------- từng vật thể ----------
  function snowman(n) {
    const S = L.snowman, cx = S.cx;
    const balls = S.balls;
    const ballArea = balls.reduce((a, b) => a + b[1] * b[1], 0);
    const nBalls = Math.round(n * 0.78);
    balls.forEach(([cy, r]) => {
      const k = Math.round((nBalls * r * r) / ballArea);
      const ke = nEdge(k);
      // không lấp phần đè lên khối phía trên/dưới quá nhiều — chỉ cần chồng nhẹ
      add(sampleDisk(cx, cy, r, k - ke), { c: P.snowman, g: "snowman" });
      add(sampleLines([circlePts(cx, cy, r)], ke), { c: P.snowman, g: "snowman", edge: true });
    });
    const rest = n - nBalls;
    const H = S.hat;
    // mũ: vành trắng mảnh + thân mũ + dải tím
    add(sampleLines([[[cx - H.brimW / 2, H.brimV], [cx + H.brimW / 2, H.brimV]]], Math.round(rest * 0.16)),
        { c: P.roofSnow, g: "snowman", edge: true });
    add(sampleLines([rectPts(cx - H.crownW / 2, H.crownTop, H.crownW, H.brimV - H.crownTop)], Math.round(rest * 0.18)),
        { c: P.snowman, g: "snowman", edge: true });
    add(sampleRect(cx - H.crownW / 2, H.brimV - H.bandH - 1, H.crownW, H.bandH, Math.round(rest * 0.1)),
        { c: P.hatBand, g: "snowman", edge: true });
    // khăn đỏ quấn cổ + đuôi thõng bên phải
    add(sampleRect(cx - S.scarfW, S.scarfV - 3, S.scarfW * 2, 6, Math.round(rest * 0.16)), { c: P.scarf, g: "snowman", edge: true });
    add(sampleLines([S.scarfTail, S.scarfTail.map((p) => [p[0] + 4, p[1]])], Math.round(rest * 0.1)),
        { c: P.scarf, g: "snowman", edge: true });
    // tay que
    const arm = (a) => { const [p0, p1] = a; const mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
      const tw = [mid[0] + (p1[0] - p0[0]) * 0.1, mid[1] - 9]; return [[p0, p1], [mid, tw]]; };
    add(sampleLines([...arm(S.armL), ...arm(S.armR)], Math.round(rest * 0.22)), { c: P.arm, g: "snowman", edge: true });
    add(sampleLines([S.nose], Math.max(2, Math.round(rest * 0.04))), { c: P.nose, g: "snowman", edge: true, size: [1.4, 2] });
  }

  function treePoly() {
    const T = L.tree, J = T.jag;
    const apex = T.apex, bl = [T.baseL, T.baseV], br = [T.baseR, T.baseV];
    const jag = (a, b) => {
      const out = [], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(d / J.step));
      const nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
      for (let i = 0; i <= n; i++) {
        const t = i / n, off = i === 0 || i === n ? 0 : (i % 2 ? 1 : -0.4) * J.amp * (0.6 + R() * 0.6);
        out.push([a[0] + (b[0] - a[0]) * t + nx * off, a[1] + (b[1] - a[1]) * t + ny * off]);
      }
      return out;
    };
    const left = jag(apex, bl), right = jag(br, apex);
    return left.concat(right.slice(0, -1));
  }

  function tree(n, nTinsel, nOrn, nStar) {
    const T = L.tree;
    const poly = treePoly();
    const nTrunk = Math.round(n * PS.trunkShare);
    const nTree = n - nTrunk;
    const ke = nEdge(nTree);
    add(sampleFill(poly, nTree - ke), { c: P.tree, g: "tree" });
    add(sampleLines([closed(poly)], ke), { c: P.treeEdge, g: "tree", edge: true });
    // thân cây
    add(sampleRect(T.trunk.x - T.trunk.w / 2, T.baseV, T.trunk.w, L.groundV - T.baseV, nTrunk), { c: P.trunk, g: "tree", edge: true });
    // dây kim tuyến (võng giữa)
    const lines = T.tinsel.map(([a, b]) => quadPts(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + T.tinselSag], b));
    add(sampleLines(lines, nTinsel, 1.2), { c: P.tinsel, g: "tree", edge: true, size: [1.1, 2.2], amp: 0.45 });
    // quả châu
    const ap = T.apex, cxm = (T.baseL + T.baseR) / 2;
    const orn = [];
    let guard = 0;
    while (orn.length < nOrn && guard++ < 5000) {
      const v = U.lerp(ap[1] + 40, T.baseV - 8, R());
      const k = (v - ap[1]) / (T.baseV - ap[1]);
      const half = ((T.baseR - T.baseL) / 2) * k * 0.82;
      const u = U.lerp(cxm - half, cxm + half, R()) + (ap[0] - cxm) * (1 - k);
      if (orn.every((o) => Math.hypot(o[0] - u, o[1] - v) > 26)) orn.push([u, v]);
    }
    orn.forEach((o) => add([o], { c: pick(P.ornaments), g: "tree", size: PS.ornamentSize, a: 1, amp: PS.twinkle.ornamentAmp }));
    // ngôi sao 5 cánh
    const S = T.star, star = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? S.rIn : S.rOut, a = -Math.PI / 2 + (i * Math.PI) / 5;
      star.push([S.cx + Math.cos(a) * r, S.cy + Math.sin(a) * r]);
    }
    const se = Math.round(nStar * 0.45);
    add(sampleFill(star, nStar - se), { c: P.star, g: "star", size: PS.starSize, a: 1, amp: 0.15 });
    add(sampleLines([closed(star)], se), { c: P.star, g: "star", edge: true, size: PS.starSize, a: 1, amp: 0.15 });
  }

  function gifts(n) {
    const per = L.gifts.map(([u, w, h]) => 2 * (w + h) + h + w);
    const tot = per.reduce((a, b) => a + b, 0);
    L.gifts.forEach(([u, w, h], i) => {
      const k = Math.round((n * per[i]) / tot);
      const c = P.gifts[i % P.gifts.length];
      const top = L.groundV - h, cx = u + w / 2, br = w * L.giftBowK;
      const frame = sampleLines([rectPts(u, top, w, h)], Math.round(k * 0.55));
      add(frame, { c, g: "gifts", edge: true });
      add(sampleLines([[[cx, top], [cx, L.groundV]], [[u, top + h * 0.3], [u + w, top + h * 0.3]]], Math.round(k * 0.2)),
          { c: P.roofSnow, g: "gifts", edge: true, a: 0.8 });
      add(sampleLines([circlePts(cx - br, top - br * 0.8, br), circlePts(cx + br, top - br * 0.8, br)], Math.round(k * 0.15)),
          { c, g: "gifts", edge: true });
      add(sampleRect(u + 2, top + 2, w - 4, h - 4, Math.round(k * 0.1)), { c, g: "gifts", a: 0.45 });
    });
  }

  function house(n) {
    const Hh = L.house, S = L.houseSplit;
    const k = (key) => Math.round(n * S[key]);
    const rw = Hh.roundWindow, bw = Hh.bigWindow, dr = Hh.door, sw = Hh.sideWindow, ch = Hh.chimney;
    const inRect = (u, v, r, pad = 0) => u > r.u - pad && u < r.u + r.w + pad && v > r.v - pad && v < r.v + r.h + pad;
    const exclude = (u, v) =>
      (u - rw.cx) ** 2 + (v - rw.cy) ** 2 < (rw.r + 4) ** 2 || inRect(u, v, bw, 4) || inRect(u, v, dr, 3) || inRect(u, v, sw, 4);
    // thân nhà lấp đầy
    add(sampleFill(Hh.body, k("fill"), exclude), { c: P.house, g: "house" });
    // viền: tường trái, mép mái trái (1 hàng), mái hiên, tường phải
    const B = Hh.body;
    add(sampleLines([[B[0], B[1]], Hh.leftEdge, [B[3], B[4], B[5]]], k("outline")), { c: P.houseEdge, g: "house", edge: true });
    // mép mái phải phủ tuyết dày (nhiều hàng + răng cưa)
    const [ra, rb] = Hh.roofEdge;
    const len = Math.hypot(rb[0] - ra[0], rb[1] - ra[1]);
    const nx = (rb[1] - ra[1]) / len, ny = -(rb[0] - ra[0]) / len; // pháp tuyến hướng lên-phải (ra ngoài mái)
    const rows = Hh.roofEdgeRows, gap = Hh.roofRowGap, nRoof = k("roofSnow");
    for (let r = 0; r < rows; r++) {
      const off = (rows / 2 - r) * gap;
      const line = [[ra[0] + nx * off, ra[1] + ny * off], [rb[0] + nx * off, rb[1] + ny * off]];
      let p = sampleLines([line], Math.round(nRoof / (rows + 1)), 1.2);
      add(p, { c: P.roofSnow, g: "house", edge: true, size: PS.roofSnowSize, a: R.range(0.85, 1) });
    }
    // răng cưa nhỏ ở mép dưới lớp tuyết
    const teeth = sampleLines([[ra, rb]], Math.round(nRoof / (rows + 1)), 0).map((p, i) => {
      const off = -(rows / 2) * gap - (i % 3 === 0 ? Hh.roofTeeth : Hh.roofTeeth * 0.3);
      return [p[0] + nx * off, p[1] + ny * off];
    });
    add(teeth, { c: P.roofSnow, g: "house", edge: true, size: PS.roofSnowSize });
    // cửa sổ tròn
    const nRw = k("roundWindow");
    add(sampleDisk(rw.cx, rw.cy, rw.r, Math.round(nRw * 0.72)), { c: P.window, g: "house", size: PS.windowSize, amp: 0.4 });
    add(sampleLines([circlePts(rw.cx, rw.cy, rw.r + 3)], Math.round(nRw * 0.28)), { c: P.frame, g: "house", edge: true });
    // cửa sổ lớn: khung chấm trắng + song cửa + ruột vàng
    const nBw = k("bigWindow");
    add(sampleLines([rectPts(bw.u, bw.v, bw.w, bw.h), [[bw.u + bw.w / 2, bw.v], [bw.u + bw.w / 2, bw.v + bw.h]],
                     [[bw.u, bw.v + bw.h / 2], [bw.u + bw.w, bw.v + bw.h / 2]]], Math.round(nBw * 0.3)),
        { c: P.frame, g: "house", edge: true });
    add(sampleRect(bw.u + 3, bw.v + 3, bw.w - 6, bw.h - 6, Math.round(nBw * 0.7)), { c: P.window, g: "house", size: PS.windowSize, amp: 0.4 });
    // cửa hông
    const nSw = k("sideWindow");
    add(sampleRect(sw.u, sw.v, sw.w, sw.h, Math.round(nSw * 0.7)), { c: P.window, g: "house", size: PS.windowSize, amp: 0.4 });
    add(sampleLines([rectPts(sw.u - 2, sw.v - 2, sw.w + 4, sw.h + 4)], Math.round(nSw * 0.3)), { c: P.frame, g: "house", edge: true });
    // cửa ra vào: khung chấm + tay nắm
    const nDoor = k("door");
    add(sampleLines([[[dr.u, dr.v + dr.h], [dr.u, dr.v], [dr.u + dr.w, dr.v], [dr.u + dr.w, dr.v + dr.h]]], nDoor - 2),
        { c: P.frame, g: "house", edge: true });
    add([[dr.u + dr.w - 12, dr.v + dr.h * 0.58]], { c: P.window, g: "house", size: [2, 2.4], a: 1 });
    // vòng hoa
    const wr = Hh.wreath, nWr = k("wreath");
    add(sampleLines([circlePts(wr.cx, wr.cy, wr.r), circlePts(wr.cx, wr.cy, wr.r - 4)], Math.round(nWr * 0.85), 1.5),
        { c: P.wreath, g: "house", edge: true });
    add(sampleLines([circlePts(wr.cx, wr.cy, wr.r - 2)], Math.max(4, Math.round(nWr * 0.15)), 1),
        { c: P.wreathBerry, g: "house", edge: true, size: [1.6, 2.2], a: 1 });
    // hiên / lan can
    const po = Hh.porch, nPo = k("porch");
    const rails = po.rails.map((v) => [[po.u0, v], [po.u1, v]]);
    const posts = po.posts.map((u) => [[u, po.rails[0] - 6], [u, L.groundV]]);
    add(sampleLines([...rails, ...posts], Math.round(nPo * 0.75)), { c: P.frame, g: "house", edge: true });
    add(sampleLines([[[po.u0 - 2, po.rails[0] - 3], [po.u1 + 2, po.rails[0] - 3]]], Math.round(nPo * 0.25), 1.2),
        { c: P.roofSnow, g: "house", edge: true, size: PS.roofSnowSize });
    // ống khói: hai cạnh từ miệng xuống tới mái + miệng hình bình hành
    const roofV = (u) => ra[1] + ((u - ra[0]) / (rb[0] - ra[0])) * (rb[1] - ra[1]);
    const cu0 = ch.u, cu1 = ch.u + ch.w, nCh = k("chimney");
    const ct = ch.top + ch.capH;
    add(sampleLines([[[cu0, ct], [cu0, roofV(cu0)]], [[cu1, ct], [cu1, roofV(cu1)]]], Math.round(nCh * 0.35)),
        { c: P.frame, g: "house", edge: true });
    const cap = [[cu0 - ch.capOver, ch.top], [cu1 + ch.capOver, ch.top], [cu1 + ch.capOver - 3, ct], [cu0 - ch.capOver + 3, ct], [cu0 - ch.capOver, ch.top]];
    add(sampleLines([cap], Math.round(nCh * 0.3)), { c: P.roofSnow, g: "house", edge: true });
    const chPoly = [[cu0, ct], [cu1, ct], [cu1, roofV(cu1)], [cu0, roofV(cu0)]];
    add(sampleFill(chPoly, Math.round(nCh * 0.35)), { c: P.house, g: "house" });
  }

  function lamp(n) {
    const Lp = L.lamp, lt = Lp.lantern;
    const pole = [[Lp.poleU, L.groundV], [Lp.poleU, Lp.topV]];
    const hook = quadPts([Lp.poleU, Lp.topV], Lp.hookCtrl, Lp.hookTo, 16);
    const drop = [Lp.hookTo, [lt.cx, lt.cy - lt.h / 2]];
    const foot = [[Lp.poleU - 9, L.groundV], [Lp.poleU + 9, L.groundV]];
    add(sampleLines([pole, hook, drop, foot], Math.round(n * 0.42)), { c: P.lampPole, g: "lamp", edge: true });
    // đèn lồng: nắp + thân vàng
    const top = lt.cy - lt.h / 2;
    add(sampleLines([[[lt.cx - lt.w / 2 - 3, top], [lt.cx + lt.w / 2 + 3, top]], rectPts(lt.cx - lt.w / 2, top, lt.w, lt.h)],
                    Math.round(n * 0.18)), { c: P.lampPole, g: "lamp", edge: true });
    add(sampleRect(lt.cx - lt.w / 2 + 2, top + 2, lt.w - 4, lt.h - 4, Math.round(n * 0.28)), { c: P.lamp, g: "lamp", size: PS.windowSize, amp: 0.3 });
    // nơ đỏ
    const [bx, by] = Lp.bow, r = Lp.bowR;
    add(sampleLines([circlePts(bx - r, by, r), circlePts(bx + r, by, r), [[bx, by], [bx - 5, by + 12]], [[bx, by], [bx + 5, by + 12]]],
                    Math.round(n * 0.12)), { c: P.lampBow, g: "lamp", edge: true, a: 1 });
  }

  function moon(n) {
    const M = L.moon;
    const inside = (u, v) => (u - M.cx - M.cut[0]) ** 2 + (v - M.cy - M.cut[1]) ** 2 > M.r * M.r;
    const ke = Math.round(n * 0.4);
    add(sampleDisk(M.cx, M.cy, M.r, n - ke, inside), { c: P.moon, g: "moon" });
    // viền sáng bên trái (cung ngoài)
    const outer = arcPts(M.cx, M.cy, M.r, Math.PI * 0.32, Math.PI * 1.62, 40);
    add(sampleLines([outer], ke), { c: P.moon, g: "moon", edge: true });
  }

  // ---------- xe tuần lộc (tọa độ cục bộ, vẽ riêng) ----------
  function sleigh(n) {
    const S = SPEC.sleighShape;
    const lines = [S.runner, S.body, S.santa.body, S.santa.hat, S.reins,
                   circlePts(S.santa.head[0], S.santa.head[1], S.santa.head[2])];
    for (const d of S.deer) {
      lines.push(arcPts(d.x, d.y, S.deerBody.rx, 0, Math.PI * 2, 20).map((p) => [p[0], d.y + (p[1] - d.y) * (S.deerBody.ry / S.deerBody.rx)]));
      const legs = [-8, -3, 4, 9].map((dx, i) => [[d.x + dx, d.y + 3], [d.x + dx + (i % 2 ? 4 : -4), d.y + 3 + S.legLen]]);
      lines.push(...legs);
      lines.push(S.neck.map((p) => [d.x + p[0], d.y + p[1]]));
      const hx = d.x + S.neck[1][0], hy = d.y + S.neck[1][1];
      lines.push(circlePts(hx + 2, hy - 1, S.headR));
      for (const a of S.antlers) lines.push(a.map((p) => [d.x + p[0], d.y + p[1]]));
    }
    return sampleLines(lines, n, 0.3);
  }

  // ---------- build toàn cảnh ----------
  function build(total) {
    R = U.rng(SPEC.seed);
    pts = [];
    const Bd = PS.budget, nn = (k) => Math.round(total * Bd[k]);
    house(nn("house"));
    tree(nn("tree"), nn("tinsel"), L.tree.ornaments, nn("star"));
    snowman(nn("snowman"));
    gifts(nn("gifts"));
    lamp(nn("lamp"));
    moon(nn("moon"));
    const sl = sleigh(nn("sleigh"));
    return { points: pts, sleigh: sl, rng: R };
  }

  return { build, sampleEdge, sampleFill, sampleLines, pointInPoly };
})();
