// Aetheria views: load after app.js.
// Scrolling plays the turn. When it stops, the scene glides to the next painted view and sharpens to 4K.
ctx.imageSmoothingEnabled = true
ctx.imageSmoothingQuality = 'high'
const views = [9, 33, 57, 85, 113]
const viewPos = views.map(n => n <= mid ? (n - first) / (mid - first) / 2 : .5 + (n - mid) / (last - mid) / 2)
const stillURL = n => 'assets/still/' + String(n).padStart(3, '0') + '.webp'
const nearest = p => viewPos.reduce((best, v, i) => Math.abs(v - p) < Math.abs(viewPos[best] - p) ? i : best, 0)
const onView = p => Math.abs(viewPos[nearest(p)] - p) < .002
let shown = first, wanted = -1, settleTimer = 0, glideTimer = 0, rest = 0, heading = 1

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
function glideTo(i) {
 goal = viewPos[i]
 travel = { from: position, time: performance.now(), duration: 260 + Math.abs(goal - position) * 2600 }
 schedule()
}
// even a small scroll carries on to the next view in that direction
function settleOnView() {
 if (dialog.open || touch !== null) { glideTimer = setTimeout(settleOnView, 200); return }
 if (position !== goal || onView(position)) return
 const ahead = viewPos.map((v, i) => i).filter(i => (viewPos[i] - position) * heading > 0)
 const next = ahead.length ? (heading > 0 ? ahead[0] : ahead[ahead.length - 1]) : nearest(position)
 const moved = Math.abs(position - viewPos[rest])
 glideTo(moved < .02 ? rest : next)
}
const baseScrub = scrub
scrub = function (amount) {
 if (amount) heading = Math.sign(amount)
 clearTimeout(glideTimer)
 baseScrub(amount)
}
detail.onload = null
resolveDetail = function (k, p) {
 if (Math.abs(goal - p) > .0005) { wanted = -1; hideDetail(); return }
 clearTimeout(glideTimer)
 if (!onView(p)) { wanted = -1; hideDetail(); glideTimer = setTimeout(settleOnView, 220); return }
 rest = nearest(p)
 const n = views[rest]
 if (wanted === n) return
 wanted = n
 hideDetail()
 settleTimer = setTimeout(async () => {
  try {
   if (shown !== n) { detail.src = stillURL(n); shown = n }
   await detail.decode()
  } catch { shown = -1; return }
  showDetail(n)
 }, 40)
}
addEventListener('load', () => setTimeout(() => {
 for (const n of views.slice(1)) { const im = new Image(); im.fetchPriority = 'low'; im.src = stillURL(n) }
}, 1500))
render(position)
