// Aetheria HQ: load after app.js. Shows the 4K frame sooner and never flashes a stale one.
ctx.imageSmoothingEnabled = true
ctx.imageSmoothingQuality = 'high'
const stillURL = n => 'assets/still/' + String(n).padStart(3, '0') + '.webp'
let shown = first, wanted = -1, settleTimer = 0
function hideDetail() {
 clearTimeout(settleTimer); settleTimer = 0
 detail.classList.remove('settled')
 detail.style.opacity = 0
}
function showDetail(n) {
 if (wanted !== n || position !== goal) return
 detail.classList.add('settled')
 detail.style.opacity = 1
}
detail.onload = null
resolveDetail = function (k, p) {
 const n = Math.round(k)
 if (Math.abs(goal - p) > .0005) { wanted = -1; hideDetail(); return }
 if (wanted === n) return
 wanted = n
 hideDetail()
 // decode off-screen first, so the swap from motion frame to 4K frame has no hitch
 settleTimer = setTimeout(async () => {
  try {
   if (shown !== n) { detail.src = stillURL(n); shown = n }
   await detail.decode()
  } catch { shown = -1; return }
  showDetail(n)
 }, 40)
}
// the three main views are fetched ahead of time, so they are sharp on arrival
addEventListener('load', () => setTimeout(() => {
 for (const n of [mid, last]) { const im = new Image(); im.fetchPriority = 'low'; im.src = stillURL(n) }
}, 2500))
render(position)
