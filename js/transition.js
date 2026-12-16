/* transition.js — tan thành bụi → quả cầu, và chiều ngược lại.
 * env(state, t) trả về toàn bộ tham số nền/hiệu ứng cho frame hiện tại. */
const TRANS = (() => {
  const TL = SPEC.timeline;

  function cloud() {
    const D = SPEC.particles.dust.cloud, s = STAGE.s;
    return { u: STAGE.u(SPHERE.cx), v: STAGE.v(SPHERE.cy), ru: (SPHERE.R * D.rx) / s, rv: (SPHERE.R * D.ry) / s };
  }

  function startExplode() { SPHERE.layout(); PARTS.prepareExplode(cloud()); SPHERE.resetHighlight(); }
  function startBack() { SPHERE.layout(); PARTS.prepareBack(cloud(), SPHERE.tileRects()); }

  // unlockT: thời gian từ lúc nhập đúng (LOCK), -1 nếu chưa
  function env(state, t, unlockT) {
    const e = { lockMix: 0, rise: 1, bokehA: 0, spaceMix: 0, groundA: 1, snowA: 1, skyStarsA: 1,
                spaceStarsA: 0, fxA: 1, sparkleA: 0, photo: null, sphere: false, card: 0 };
    const U_ = U;
    switch (state) {
      case "LOCK": {
        e.lockMix = 1; e.rise = 0; e.bokehA = 1; e.skyStarsA = 0; e.fxA = 0;
        if (unlockT >= 0) {
          const ul = TL.unlock;
          e.rise = U_.ease.outCubic(U_.prog(unlockT, [0, ul.groundRise]));
          e.card = U_.prog(unlockT, [ul.cardHold, ul.cardHold + ul.cardFade]);
          e.bokehA = 1 - e.card;
          e.lockMix = 1 - U_.prog(unlockT, [0, SPEC.bg.lockToScene]);
          e.skyStarsA = 1 - e.lockMix;
        }
        break;
      }
      case "XMAS_DRAW": case "XMAS_IDLE": case "LETTER": break;
      case "EXPLODE": {
        const X = TL.explode;
        e.fxA = 1 - U_.prog(t, [X.letterOut, X.letterOut + SPEC.fx.sceneFadeOut]);
        e.spaceMix = U_.ease.inOutCubic(U_.prog(t, X.bgLerp));
        e.groundA = 1 - U_.prog(t, X.groundFade);
        e.snowA = e.groundA;
        e.skyStarsA = 1 - e.spaceMix;
        e.spaceStarsA = U_.prog(t, X.starsIn);
        e.sphere = t >= X.photosIn[0];
        e.photo = { mode: "in", t };
        e.sparkleA = U_.prog(t, X.dustOut);
        break;
      }
      case "SPHERE":
        Object.assign(e, { spaceMix: 1, groundA: 0, snowA: 0, skyStarsA: 0, spaceStarsA: 1, fxA: 0, sparkleA: 1,
                           sphere: true, photo: { mode: "full", t } });
        break;
      case "BACK": {
        const B = TL.back;
        const p = U_.ease.inOutCubic(U_.prog(t, B.bgLerp));
        e.spaceMix = 1 - p; e.spaceStarsA = 1 - p; e.skyStarsA = p;
        e.groundA = U_.prog(t, B.groundIn); e.snowA = e.groundA;
        e.sparkleA = 1 - U_.prog(t, B.photosOut);
        e.sphere = t < B.photosOut[1];
        e.photo = { mode: "out", t };
        e.fxA = U_.prog(t, [B.reform[1] - 0.4, B.reform[1]]);
        break;
      }
    }
    return e;
  }

  return { startExplode, startBack, env, cloud };
})();
