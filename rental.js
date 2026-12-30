const $ = s => document.querySelector(s)
const $$ = s => Array.from(document.querySelectorAll(s))
const header = $('.mast'), menu = $('.menu'), dialog = $('#viewer')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let model, api, buffer
const progress = 0
const form = $('form')
const parts = $('.pieces')
const estimate = $('.estimate')
const prices = {'pkg-dj':250, 'pkg-sound':400, 'pkg-full':650}
const date = form.elements.event_date
const now = new Date()
date.min = [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-')
function rate(){
  const pkg = $('input[name=package]:checked')
  const custom = pkg?.id === 'pkg-alc'
  parts.hidden = !custom
  for(const input of parts.querySelectorAll('input')) input.disabled = !custom
  if (!pkg) {estimate.textContent='';return}
  const count = name => Math.max(0,form.elements[name].valueAsNumber || 0)
  const amount = custom ? count('players')*100+count('mixers')*50 : prices[pkg.id]
  estimate.textContent = amount ? '$'+amount.toLocaleString('en-US')+' per night before extras' : 'We’ll quote your event individually.'
}
for(const link of $$('[data-choice]')){
  link.addEventListener('click',()=>{
    const {choice,piece} = link.dataset
    $('#pkg-'+choice).checked = true
    if(piece && !Number(form.elements[piece].value)) form.elements[piece].value = 1
    rate()
  })
}
form.addEventListener('input',rate)
window.addEventListener('pageshow',rate)
rate()

// The same Blood oscillator that drives the main site's wave draws the radial trace.
const canvas = $('#halo'), context = canvas.getContext('2d')
const hero = $('.rental-hero'), image = $('.stage-art img')
const samples = 241
let raf = 0, previous = -1, lastSize = 0
function paint(){
  raf = 0
  header.classList.toggle('past',scrollY>20)
  if(scrollY>hero.offsetHeight || !context) return
  const t = reduced.matches ? 0 : scrollY/hero.offsetHeight
  image.style.marginTop = Math.round(t*hero.offsetHeight*.15)+'px'
  const size = Math.min(2048,Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio)))
  if(!size || (previous===t && lastSize===size)) return
  if(canvas.width!==size) canvas.width=canvas.height=size
  lastSize=size
  previous=t
  context.setTransform(size,0,0,size,size/2,size/2)
  context.clearRect(-.5,-.5,1,1)
  const dark = document.documentElement.dataset.theme==='dark'
  const rgba = dark ? '124,196,255' : '24,81,226'
  const tau = Math.PI*2
  for(let i=0;i<3;i++){
    context.beginPath()
    context.arc(0,0,[.29,.36,.43][i],0,tau)
    context.lineWidth=.0008
    context.strokeStyle='rgba('+rgba+',.28)'
    context.stroke()
  }
  context.save()
  context.rotate(t*.85)
  for(let j=0;j<240;j++){
    context.rotate(tau/240)
    const major = j%10===0
    context.fillStyle='rgba('+rgba+','+(major ? .84 : .42)+')'
    context.fillRect(.36,0,major ? .014 : .006,.0012)
  }
  context.restore()
  if(!api)return
  const points = new Float64Array(api.memory.buffer,buffer,samples)
  for(let j=0;j<28;j++){
    const u=j/27
    api.ps_wave(buffer,samples,u,t*1.2,t)
    context.beginPath()
    for(let i=0;i<samples;i++){
      const a=tau*i/(samples-1)
      const r=.278+.05*u+.094*(points[i]-.5)*Math.sin(a/2)
      context.lineTo(r*Math.cos(a),r*Math.sin(a))
    }
    context.strokeStyle='rgba('+rgba+','+(.32+.42*Math.sin(Math.PI*u))+')'
    context.lineWidth=.00076
    context.stroke()
  }
}
function schedule(){if(!raf)raf=requestAnimationFrame(paint)}
function refresh(){lastSize=0;schedule()}
window.addEventListener('scroll',schedule,{passive:true})
window.addEventListener('resize',refresh)
window.addEventListener('palettechange',refresh)
reduced.addEventListener('change',refresh)
schedule()
async function start(){
  const bytes=await (await fetch('assets/tour.wasm?v=ts3')).arrayBuffer()
  const {instance}=await WebAssembly.instantiate(bytes)
  api=instance.exports
  api.__wasm_call_ctors?.()
  buffer=api.blood_alloc(samples*8,16)
  refresh()
}
start().catch(()=>{api=null})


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
    image.src='assets/stack/'+(expanded?60:0)+'.webp?v=ts3'
    image.alt=expanded?'Separated speaker cabinets':'Two assembled speaker towers'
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
  loadViewer ??= import('./assets/viewer.js?v=ts3').then(mod=>mod.create($('#scene'),$('.separate'),$('.reset'),setButton,api,'assets/stack.glb?v=ts3')).catch(fallback)
  model=await loadViewer
  if(dialog.open) model.show(progress>=.385)
}
dialog.onclose=()=>model?.stop?.()
