const $ = s => document.querySelector(s)
const $$ = s => Array.from(document.querySelectorAll(s))
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const header = $('.mast'), menu = $('.menu'), dialog = $('#viewer')
const tour = $('.tour'), studio = $('.studio'), intro = $('.intro'), inside = $('.inside')
const still = $('#stack'), motion = $('#motion'), brush = motion.getContext('2d')
const field = $('#field'), pen = field.getContext('2d')
const count = 181, frames = new Map([[0,still]])
const compact = matchMedia('(max-width: 760px), (max-aspect-ratio: 9/10)')
let api, buffer, model, frame = 0, current = 0, progress = 0, lastPaint = 0
let waveShift = 0, waveTarget = 0, lastWave = -10, lastWidth = 0
let pending = false, started = false
const clamp = t => Math.max(0, Math.min(1,t))
const saving = navigator.connection?.saveData
function closeMenu(){
  header.classList.remove('expanded')
  menu.setAttribute('aria-expanded','false')
}
menu.onclick = () => menu.setAttribute('aria-expanded',header.classList.toggle('expanded'))
document.addEventListener('click', e => { if (!menu.contains(e.target)) closeMenu() })
document.addEventListener('keydown', e => {
  if(e.key === 'Escape' && header.classList.contains('expanded')) {closeMenu(); menu.focus()}
})
header.addEventListener('focusout', e => {if(e.relatedTarget && !header.contains(e.relatedTarget)) closeMenu()})
$('#year').textContent = new Date().getFullYear()
$('.assembled').onclick = () => {history.replaceState(null,'','#top'); window.scrollTo({top:0})}
$('.exploded').onclick = () => {history.replaceState(null,'','#inside'); $('#inside').scrollIntoView()}
$('.choose').onclick = () => {
  const index = $$('.choices details').findIndex(o=>o.open)
  if(index >= 0) $$('input[name=system_type]')[index].checked = true
}
function deepLink(){
  if(['#home-systems','#live-systems'].includes(location.hash)) $(location.hash).open = true
  if(location.hash === '#approach') $('#process').scrollIntoView()
}
window.addEventListener('hashchange',deepLink)
deepLink()

// Only fetch intermediate frames on approach. Let the browser release decoded pixels.
function requestFrame(i){
  if (frames.has(i)) return frames.get(i)
  const img = new Image()
  frames.set(i,img)
  img.decoding = 'async'
  img.onload = () => { if(Math.abs(frame - i) <= Math.abs(frame-current)) schedule() }
  img.src = 'assets/stack/'+i+'.webp?v=e1cb6c1'
  return img
}
function preload(){
  if(started || reduced.matches || saving || !api) return
  started = true
  const queue = []
  for(const stride of [8,4,2,1]) for(let i=stride;i<60;i+=stride*2) queue.push(i)
  async function load(){
    while(queue.length && !reduced.matches) {
      const image = requestFrame(queue.shift())
      if(!image.complete) await new Promise(resolve => {
        image.addEventListener('load',resolve,{once:true})
        image.addEventListener('error',resolve,{once:true})
      })
    }
  }
  for(let i=0;i<4;i++) load()
}
// Project each sub's footprint with the same orbit and 58 mm lens as the renders.
const shadows=$$('.shade i')
function ground(t){
  const yaw=(17-41*t)*Math.PI/180, sn=Math.sin(yaw), cs=Math.cos(yaw)
  const tilt=.24+.05*t, norm=Math.hypot(1,tilt)
  const dist=(5.7+1.63*t)*norm, z=-1.17-.35*t
  for(const [i,el] of shadows.entries()){
    const center=(2*i-1)*(.60+.27*t)
    const pts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{
      const x=center+.31115*u, y=.27+.854075*v
      const along=x*sn-y*cs
      const f=100*58/36/(dist-(along+z*tilt)/norm)
      return (50+f*(x*cs+y*sn)).toFixed(2)+'% '+(50-f*(z-tilt*along)/norm).toFixed(2)+'%'
    })
    el.style.setProperty('--footprint','polygon('+pts.join(',')+')')
  }
}
ground(0)
function renderFrame(){
  requestFrame(frame)
  let best = 0
  for(const [n,img] of frames){
    if(img.complete && img.naturalWidth && Math.abs(n-frame)<Math.abs(best-frame)) best = n
  }
  if(best === current)return
  const img = frames.get(best)
  if(best !== 0){
    if(motion.width !== img.naturalWidth) motion.width = motion.height = img.naturalWidth
    brush.clearRect(0,0,motion.width,motion.height)
    brush.drawImage(img,0,0)
  }
  motion.style.visibility = best ? 'visible' : 'hidden'
  still.style.opacity = best ? '0' : '1'
  ground(best/60)
  current = best
}

function drawField(travel){
  if (!api || !pen) return
  const width = field.clientWidth, height = field.clientHeight
  if(!width || !height) return
  const ratio = Math.min(2,devicePixelRatio)
  const phase = waveShift + travel * .58
  if(lastWidth === width && Math.abs(lastWave-phase) < .001) return
  lastWidth = width
  lastWave = phase
  const w = Math.round(width*ratio), h = Math.round(height*ratio)
  if(field.width !== w || field.height !== h){ field.width=w;field.height=h }
  pen.clearRect(0,0,w,h)
  const night = document.documentElement.dataset.theme === 'dark'
  const lines = compact.matches ? 36 : 62
  pen.lineWidth = ratio * (compact.matches ? .68 : .88)
  const points = new Float64Array(api.memory.buffer,buffer,count)
  for(let i=0;i<lines;i++){
    const u = i/(lines-1)
    api.ps_wave(buffer,count,u,waveShift,travel)
    const rgb = night ? [75+Math.round(57*u),121+Math.round(87*u),255] : [35,79,255]
    pen.strokeStyle = 'rgba('+rgb.join(',')+','+(.25+.46*Math.sin(u*Math.PI))+')'
    pen.beginPath()
    for(let j=0;j<count;j++) pen.lineTo(j*w/(count-1),points[j]*h)
    pen.stroke()
  }
}

function paint(now){
  pending = false
  const r = tour.getBoundingClientRect()
  header.classList.toggle('past',scrollY>20)
  const target = clamp(-r.top / Math.max(r.height-studio.offsetHeight,1))
  progress = api && !reduced.matches && !saving && r.bottom>=studio.offsetHeight*.96 ?
    api.ps_follow(progress,target,now-lastPaint) : target
  lastPaint = now
  if(progress!==target) schedule()
  if(target>0 && target<1)preload()
  if(api)api.ps_tour(buffer,6,progress,+reduced.matches)
  const end = progress >= .385
  const [step,op1,op2,offset,wave] = api ? new Float64Array(api.memory.buffer,buffer,6) :
    [end?60:0,+!end,+end,0,0]
  frame = saving ? (end ? 60 : 0) : Math.round(step)
  renderFrame()
  intro.style.opacity=op1
  inside.style.opacity=op2
  intro.style.transform='translateY('+-offset+'px)'
  inside.style.transform='translateY('+(reduced.matches||!api?0:32-offset)+'px)'
  intro.inert = op1 < .2
  inside.inert = op2 < .2
  $('.assembled').setAttribute('aria-pressed',!end)
  $('.exploded').setAttribute('aria-pressed',end)
  const cue = end?'Explore systems':'Scroll to explore'
  if($('#cue').textContent!==cue){
    $('#cue').textContent=cue
    $('.scroll').href=end?'#systems':'#inside'
  }
  if(r.bottom>0){
    field.style.opacity=wave
    waveShift += (waveTarget - waveShift)*.14
    drawField(step/60)
    if(Math.abs(waveShift-waveTarget)>.001) schedule()
  }
  for (const photo of $$('.photo img')){
    const box = photo.parentElement.getBoundingClientRect()
    if(box.top < innerHeight && box.bottom>0)photo.style.transform='translateY('+(reduced.matches?0:((innerHeight-box.top)/(innerHeight+box.height)-.5)*9)+'%)'
  }
}
function schedule(){if(!pending){pending=true;requestAnimationFrame(paint)}}
window.addEventListener('scroll',schedule,{passive:true})
for (const event of ['resize','palettechange']) window.addEventListener(event,()=>{lastWidth=0;schedule()})
reduced.addEventListener('change',()=>{waveTarget=waveShift=0;schedule()})
studio.addEventListener('pointermove',e=>{
  if(!reduced.matches && e.pointerType==='mouse'){
    waveTarget=.16*(e.clientX/innerWidth-.5)+.08*(e.clientY/innerHeight-.5)
    schedule()
  }
})
studio.addEventListener('pointerleave',()=>{waveTarget=0;schedule()})
schedule()
async function start(){
  const bytes=await (await fetch('assets/tour.wasm?v=ts3')).arrayBuffer()
  const {instance}=await WebAssembly.instantiate(bytes)
  api=instance.exports
  api.__wasm_call_ctors?.()
  buffer=api.blood_alloc(count*8,16)
  schedule()
}
start().catch(()=>{api=null;schedule()})
window.addEventListener('load',()=>{
  requestFrame(60)
  if(!compact.matches) setTimeout(preload,450)
  else window.addEventListener('touchstart',preload,{once:true,passive:true})
})

$('.close').onclick=()=>dialog.close()
dialog.addEventListener('click',e=>{
  const b=dialog.getBoundingClientRect()
  if(e.target===dialog && (e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)) dialog.close()
})
let loadViewer
function fallback(){
  $('.solo').hidden=true
  const image = new Image()
  $('#scene').replaceChildren(image)
  $('#hint').textContent='Still views available on this device.'
  function set(expanded){
    image.src='assets/stack/'+(expanded?60:0)+'.webp?v=e1cb6c1'
    image.alt=(expanded?'Separated speaker cabinets':'Two assembled speaker towers')+' with a 12 fl oz soda can for scale on the left subwoofer'
    setButton(expanded)
  }
  $('.separate').onclick=()=>set($('.separate').getAttribute('aria-pressed')!=='true')
  $('.reset').onclick=()=>set(false)
  return {show:set}
}
function setButton(expanded){
  $('.separate').textContent=expanded?'Assemble':'Explode'
  $('.separate').setAttribute('aria-pressed',expanded)
}
for(const button of $$('.view'))button.onclick=async()=>{
  dialog.showModal()
  loadViewer ??= import('./assets/viewer.js?v=ts3').then(mod=>mod.create($('#scene'),$('.separate'),$('.reset'),setButton,api,'assets/stack.glb?v=can355')).catch(fallback)
  model=await loadViewer
  if(dialog.open) model.show(progress>=.385)
}
dialog.onclose=()=>model?.stop?.()
