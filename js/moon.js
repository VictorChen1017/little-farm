// 6.0.5 月亮照真實月相：用手機日期算月齡（從 2000/1/6 的新月往後數，一個朔望月 29.53 天，誤差大約半天）
// 北半球看到的樣子：上弦（月初）亮在右邊，下弦（月底）亮在左邊；新月那兩三天只留很淡的輪廓
const SYN = 29.530588853, REF = Date.UTC(2000, 0, 6, 18, 14);
export const moonAge = (t = Date.now()) => (((t - REF) / 864e5) % SYN + SYN) % SYN; // 0 新月、7.4 上弦、14.8 滿月、22.1 下弦
export const moonLit = a => (1 - Math.cos(2 * Math.PI * a / SYN)) / 2; // 亮的比例 0–1
export function drawMoon(x, cx, cy, r, a = moonAge(), fill = '#fff3c4') {
  const f = a / SYN, lit = moonLit(a);
  x.save(); x.translate(cx, cy);
  if (lit > .45) { const g = x.createRadialGradient(0, 0, r * .6, 0, 0, r * 2.4); g.addColorStop(0, `rgba(255,243,196,${.28 * lit})`); g.addColorStop(1, 'rgba(255,243,196,0)'); x.fillStyle = g; x.fillRect(-r * 2.4, -r * 2.4, r * 4.8, r * 4.8); }
  // 暗的部分：很淡的整顆輪廓（新月時就只看得到這個）
  x.beginPath(); x.arc(0, 0, r, 0, 7); x.fillStyle = 'rgba(255,243,196,.10)'; x.fill(); x.strokeStyle = 'rgba(255,243,196,.28)'; x.lineWidth = 1.2; x.stroke();
  if (lit > .03) {
    if (f > .5) x.scale(-1, 1); // 下弦：左右相反
    const k = Math.cos(2 * Math.PI * (f > .5 ? 1 - f : f)); // >0 彎月、<0 凸月
    x.beginPath(); x.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false); // 亮的那半邊外緣
    x.ellipse(0, 0, Math.max(.01, Math.abs(k) * r), r, 0, Math.PI / 2, -Math.PI / 2, k > 0); // 明暗交界
    x.closePath(); x.fillStyle = fill; x.fill();
  }
  x.restore();
}
