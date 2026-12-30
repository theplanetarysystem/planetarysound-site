import { Scene, PerspectiveCamera, DirectionalLight, HemisphereLight, WebGLRenderer, PCFSoftShadowMap, Vector3, SRGBColorSpace, ACESFilmicToneMapping } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

export async function create(host, toggle, reset, label, blood, src='assets/stack.glb'){
  const gl = new WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
  gl.setPixelRatio(Math.min(devicePixelRatio,1.75))
  gl.outputColorSpace=SRGBColorSpace
  gl.shadowMap.enabled=true
  gl.shadowMap.type=PCFSoftShadowMap
  gl.toneMapping=ACESFilmicToneMapping
  gl.toneMappingExposure=1.05
  const scene = new Scene()
  const camera=new PerspectiveCamera(34,1,.05,60)
  const canvas=gl.domElement
  const orbit=new OrbitControls(camera,canvas)
  orbit.enablePan=false
  orbit.enableDamping=false
  orbit.rotateSpeed=.7
  orbit.minDistance=1.7
  orbit.maxDistance=14
  const {scene:rig}=await new GLTFLoader().loadAsync(src)
  rig.traverse(child=>{
    if(!child.isMesh) return
    child.castShadow=true
    child.receiveShadow=true
  })
  const parts = rig.children.map(o=>{
    const n=o.name, mid=n.includes('Mid'), sub=n.includes('Sub')
    const offset=new Vector3(Math.sign(o.position.x)*.27,sub ? 0 : mid ? .33 : .67,0)
    return {o,start:o.position.clone(),offset,group:mid?1:sub?0:2}
  })
  const key=new DirectionalLight(0xfffcf7,2.32)
  key.position.set(-3,5.1,4.3)
  key.target.position.set(0,1,0)
  key.castShadow=true
  Object.assign(key.shadow.camera,{left:-2.5,right:2.5,top:2.5,bottom:-2.5,near:.25,far:15})
  key.shadow.mapSize.set(1536,1536)
  key.shadow.normalBias=.003
  key.shadow.bias=-.00016
  const rim=new DirectionalLight(0xa5c2ff,2.5)
  rim.position.set(2,3,-2.5)
  const fill=new DirectionalLight(0xc3d7ff,.52)
  fill.position.set(2,.5,3)
  scene.add(rig,key,key.target,rim,fill,new HemisphereLight(0xe3eaff,0xaca49a,1.13))
  canvas.tabIndex=0
  canvas.setAttribute('aria-label','Speaker model. Rotate with arrow keys and zoom with plus or minus.')
  host.replaceChildren(canvas)
  let amount=0, dest=0, raf=0, last=0, active=false
  const solo=document.querySelector('.solo')
  let single=false
  function selectSub(value){
    single=value
    for(const {o} of parts) o.visible=!value || (o.name.includes('Sub') && o.name.endsWith('L'))
    solo.textContent=value?'Both towers':'Subwoofer'
    solo.setAttribute('aria-pressed',value)
    toggle.hidden=value
    document.getElementById('viewer-title').textContent=value?'Subwoofer':'Speaker towers'
    position()
    home()
  }
  solo.onclick=()=>selectSub(!single)
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  function render(){
    if(active) gl.render(scene,camera)
  }
  function position(){
    for (const {o,start,offset,group} of parts) {
      const t=blood?blood.ps_separate(group,amount):amount
      o.position.copy(start).addScaledVector(offset,t)
      if(single) o.position.x=0
    }
    const scale=single ? 1 : 1-.195*amount
    rig.position.y=single ? -.616 : -(1.196+.335*amount)*scale
    rig.scale.setScalar(scale)
    render()
  }
  function tick(now){
    const dt=Math.min(50,now-last)
    last=now
    const move=Math.sign(dest-amount)*dt/630
    amount=reduce.matches || Math.abs(move)>=Math.abs(dest-amount)?dest:amount+move
    position()
    raf=amount!==dest?requestAnimationFrame(tick):0
  }
  toggle.onclick=()=>{
    dest=1-dest
    label(!!dest)
    if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}
  }
  function fit(){
    if(!active || !host.clientHeight) return
    camera.aspect=host.clientWidth/host.clientHeight
    camera.updateProjectionMatrix()
    gl.setSize(host.clientWidth,host.clientHeight,false)
    home()
  }
  function home(){
    if(single){
      orbit.target.set(0,0,.33)
      camera.position.set(-.21,.13,1).multiplyScalar(Math.max(3.12,2.14/camera.aspect+.28)).add(orbit.target)
      orbit.update()
      render()
      return
    }
    orbit.target.set(0,-.095,.1)
    camera.position.set(.292,.24,.956).multiplyScalar(Math.max(5.91,4.44/camera.aspect))
    orbit.update()
    render()
  }
  reset.onclick=home
  orbit.addEventListener('change',render)
  canvas.onkeydown=e=>{
    const keys={ArrowLeft:[-.16,0],ArrowRight:[.16,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]}
    if(keys[e.key]){
      const [x,y]=keys[e.key]
      const a=orbit.getAzimuthalAngle()+x, b=Math.max(.01,Math.min(Math.PI-.01,orbit.getPolarAngle()+y))
      camera.position.setFromSphericalCoords(orbit.getDistance(),b,a).add(orbit.target)
    }else if(['+','=','-'].includes(e.key)){
      camera.position.sub(orbit.target).multiplyScalar(e.key==='-' ? 1.1 : .9).add(orbit.target)
    }else return
    e.preventDefault()
    orbit.update()
  }
  new ResizeObserver(fit).observe(host)
  return {
    show(expanded){
      active=true
      dest=amount=+expanded
      label(expanded)
      fit()
      selectSub(false)
    },
    stop(){active=false;cancelAnimationFrame(raf);raf=0}
  }
}


