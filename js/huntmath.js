// 挑戰模式的草叢路線、箭飛行時間與判定（5.7.1 放寬：判定半徑和畫出來的草叢差不多，最後一段飛行中擦到草叢也算中；
// 5.7.2 拿掉紅圈，玩家自己看草叢預判；BULL_R 內＝射中草叢正中央）。抽成這個不靠畫面的小檔，給 tools/check-hunt.mjs 算命中率
export const PRO = { W: 320, LEAD: .35, HIT_R: 36, BULL_R: 14, SWEEP: .75 };
export const proTgt = tt => [PRO.W / 2 + Math.sin(tt * 2.3) * 112 + Math.sin(tt * 5.1) * 22, 118 + Math.sin(tt * 3.1) * 36];
// 箭在飛行進度 e（0～1）時的位置：直線＋中段往上拱 18px（和畫面上畫的一樣）
export const arrowAt = (from, to, e) => [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e - Math.sin(e * Math.PI) * 18];
// t0 放箭、落點 to：回傳 { hit, fr: 草叢停住的位置, to: 箭最後插進的位置, d: 離草叢中心多遠 }
export function proShot(t0, from, to) {
  const fr = proTgt(t0 + PRO.LEAD), d0 = Math.hypot(to[0] - fr[0], to[1] - fr[1]);
  if (d0 < PRO.HIT_R) return { hit: true, fr, to, d: d0 };
  for (let e = PRO.SWEEP; e < 1; e += .05) { // 擦邊：飛行最後一段碰到當時的草叢，就讓箭停在草叢上同樣的相對位置
    const [ax, ay] = arrowAt(from, to, e), [bx, by] = proTgt(t0 + e * PRO.LEAD), d = Math.hypot(ax - bx, ay - by);
    if (d < PRO.HIT_R) return { hit: true, fr, to: [fr[0] + ax - bx, fr[1] + ay - by], d };
  }
  return { hit: false, fr, to, d: d0 };
}
