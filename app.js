const $=s=>document.querySelector(s), dialog=$('dialog'), scene=$('#scene'), ctx=$('#orbit').getContext('2d'), reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp=n=>Math.min(1,Math.max(0,n))
const frames=[],first=9,last=113,mid=57
let position=0,goal=0,raf=0,stamp=0,travel=null
function loadFrame(n){
 const im=new Image()
 frames[n]=im
 im.onload=()=>{if(!raf&&(position>0||n===first))render(position)}
 im.src='assets/motion/'+String(n).padStart(3,'0')+'.webp'
}
const steps=[...document.querySelectorAll('.steps [data-view]')]
const compass=$('.compass'), needle=$('.compass svg'),orbit=$('#orbit')
// Keep only the current full-size frame decoded. The lighter sequence
// handles continuous motion without retaining several GB of textures.
const detail=$('#detail')
let requested=first
function resolveDetail(k,p){
 const nearest=Math.round(k)
 if(Math.abs(goal-p)>.0005){
  detail.style.opacity=0
  return
 }
 if(nearest!==requested){
  requested=nearest
  detail.style.opacity=0
  detail.src='assets/still/'+String(nearest).padStart(3,'0')+'.webp'
 }
 if(detail.complete&&detail.naturalWidth)detail.style.opacity=1
}
detail.onload=()=>{if(position===goal)detail.style.opacity=1}
function render(p){
 position=p
 const raw=p<.5?first+(mid-first)*p*2:mid+(last-mid)*(p-.5)*2
 const k=Math.abs(goal-p)<.0005?Math.round(raw):raw
 resolveDetail(k,p)
 let i=Math.floor(k),j=Math.ceil(k)
 while(i>=first&&!frames[i]?.naturalWidth)i--
 while(j<=last&&!frames[j]?.naturalWidth)j++
 if(i>=first||j<=last){
  ctx.globalAlpha=1
  ctx.drawImage(frames[i>=first?i:j],0,0)
  if(i>=first&&j<=last&&j>i){
   const mix=(k-i)/(j-i)
   ctx.globalAlpha=mix*mix*(3-2*mix)
   ctx.drawImage(frames[j],0,0)
  }
  orbit.style.opacity=1
 }
 $('.haze').style.setProperty('--glow',clamp(1-p*4))
 scene.style.translate=matchMedia('(max-aspect-ratio:4/5)').matches?5*p+'% 0':'0 0'
 needle.style.transform='rotate('+p*180+'deg)'
 compass.style.setProperty('--turn',p*100+'%')
 steps.forEach((el,i)=>el.classList.toggle('active',i===Math.round(p*2)))
 const back=p>.995
 const label=back?'Return to the start':'Enter the realm'
 if($('#enter span').textContent!==label){
  $('#enter span').textContent=label
  $('#scroll').textContent=back?'Scroll to return':'Scroll to explore'
 }
}
function tick(now){
 const dt=Math.min(48,Math.max(1,now-stamp));stamp=now
 let p=goal
 if(!reduced&&travel){
  const u=clamp((now-travel.time)/travel.duration)
  p=travel.from+(goal-travel.from)*u*u*(3-2*u)
 }else if(!reduced){
  p=position+(goal-position)*(1-Math.exp(-dt/82))
 }
 if(Math.abs(p-goal)<.00045){p=goal;travel=null}
 render(p)
 raf=p===goal?0:requestAnimationFrame(tick)
}
function schedule(){
 if(!raf){stamp=performance.now();raf=requestAnimationFrame(tick)}
}
function scrub(amount){
 if(dialog.open)return
 if(travel){goal=position;travel=null}
 goal=clamp(goal+amount)
 schedule()
}
function go(view){
 dialog.close()
 goal=view/2
 travel={from:position,time:performance.now(),duration:Math.max(260,Math.abs(position-goal)*2050)}
 schedule()
}
render(0)
for(let n=first;n<=last;n+=4)loadFrame(n)
for(let n=first;n<=last;n++)if(!frames[n])loadFrame(n)
$('#enter').onclick=()=>go(position>.995?0:2)
$('#scroll').onclick=()=>scrub(position>.995?-.12:.12)
window.addEventListener('wheel',e=>{
 if(dialog.open||e.ctrlKey||!e.deltaY)return
 e.preventDefault()
 const px=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?innerHeight:1)
 scrub(Math.max(-.128,Math.min(.128,px/1760)))
},{passive:false})
let touch=null
$('main').ontouchstart=e=>{touch=e.touches.length===1?e.touches[0].clientY:null}
$('main').ontouchmove=e=>{
 if(touch===null||e.touches.length!==1)return
 const y=e.touches[0].clientY
 scrub((touch-y)/(innerHeight*1.45))
 touch=y
}
$('main').ontouchend=()=>{touch=null}
onkeydown=e=>{
 if(dialog.open||e.ctrlKey||e.altKey||e.metaKey)return
 if(e.key==='Home')go(0)
 if(e.key==='End')go(2)
 if(['ArrowDown','ArrowRight','PageDown'].includes(e.key))scrub(.08)
 if(['ArrowUp','ArrowLeft','PageUp'].includes(e.key))scrub(-.08)
}
const panels={
 Menu:['','World','Stories','Archive','Companions','About'],
 World:['Choose a view of Aetheria.','Front view','Side view','Horizon view'],
 Stories:['','Echoes of the River','Lucid Bloom'],
 Archive:['World feed','Echoes of the River','Companions','Kyoto','Lucid Bloom'],
 Companions:['Yuki · Loyal','Yuki knows the way home by scent. Every blue stone on his collar holds the memory of a place you visited together.','Side view'],
 About:['記憶が光になる場所','In Aetheria, each light on the horizon is a memory someone chose to keep. Scroll down or swipe up to face the city. Reverse the gesture to return.','World'],
 'Lucid Bloom':['May 24 – Jun 02','Once each spring, the clouds beneath the city fill with wandering lights. Follow Yuki to the edge of the sky to see them rise.','Horizon view'],
 'Echoes of the River':['May 21','Yuki stopped where the river fell into the clouds. A voice rose from the water, calling him by a name I had almost forgotten. The little light in my hand grew warm.','Horizon view'],
 Kyoto:['May 12 · Exhibition in Kyoto','A study of light and memory. Three views trace the journey from a single lantern to a city above the clouds.','Front view','Side view','Horizon view']
}
function show(key){
 let [sub,...list]=panels[key]
 $('article').innerHTML='<small>✦　 AETHERIA</small><h2>'+key+'</h2><p>'+sub+'</p>'+list.map(s=>s.endsWith(' view')?'<button data-view="'+['Front view','Side view','Horizon view'].indexOf(s)+'">'+s+'</button>':panels[s]?'<button data-panel="'+s+'">'+s+'</button>':'<p>'+s+'</p>').join('')
 if(!dialog.open)dialog.showModal()
}
document.addEventListener('click',e=>{
 let el=e.target.closest('button')
 if(e.target===dialog||el===$('#close'))dialog.close()
 if(el?.dataset.panel)show(el.dataset.panel)
 if(el?.dataset.view!==undefined)go(+el.dataset.view)
})
let wind
$('#audio').onclick=async function(){
 if(!wind){
 wind=new AudioContext()
 let buf=wind.createBuffer(1,wind.sampleRate*7,wind.sampleRate),samples=buf.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=(Math.random()-.5)*.13
 let src=wind.createBufferSource(),filter=wind.createBiquadFilter(),lfo=wind.createOscillator(),gain=wind.createGain()
 filter.frequency.value=530;lfo.frequency.value=.13;gain.gain.value=250;lfo.connect(gain).connect(filter.frequency);lfo.start()
 src.buffer=buf;src.loop=true;src.connect(filter).connect(wind.destination);src.start()
 }
 let on=this.ariaPressed!=='true'
 await (on?wind.resume():wind.suspend())
 this.ariaPressed=String(on);this.querySelector('span').textContent=on?'Sound on':'Sound off'
}
let dust=$('#dust'),c=dust.getContext('2d'),stars=Array.from({length:85},()=>[Math.random(),Math.random(),Math.random(),Math.random()*6.28])
function sparkle(t){
 if(dust.width!==innerWidth||dust.height!==innerHeight){dust.width=innerWidth;dust.height=innerHeight}
 c.clearRect(0,0,innerWidth,innerHeight)
 if($('#lights').ariaPressed==='true')for(let [x,y,z,s] of stars){
 let u=((x+position*z*.46+1)%1)*innerWidth+Math.sin(t*.0003+s)*10,v=((y+1-(t*.000016*z)%1)%1)*innerHeight
 c.globalAlpha=(.4+.35*Math.sin(t*.001+s))*z;c.fillStyle=y>.5?'#ffdf97':'#e4f5ff';c.shadowBlur=6;c.shadowColor=c.fillStyle
 c.beginPath();c.arc(u,v,.4+z*1.35,0,7);c.fill()
 }
 if(!reduced)requestAnimationFrame(sparkle)
}
$('#lights').onclick=function(){this.ariaPressed=String(this.ariaPressed!=='true');if(reduced)sparkle(0)}
sparkle(0)
