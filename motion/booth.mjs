import { Scene, PerspectiveCamera, DirectionalLight, HemisphereLight, WebGLRenderer, PCFSoftShadowMap, SRGBColorSpace, ACESFilmicToneMapping, Vector3, Box3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
export { create } from './viewer.mjs'

export async function createBooth(host){
  const {scene:rig}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('assets/booth.glb?v=dj2')
  let loadFull, towers, stand
  function prepareFull(){
    return loadFull??=Promise.all(['assets/stack.glb?v=can355','assets/stand.glb'].map(url=>new GLTFLoader().loadAsync(url))).then(([pa,base])=>{
      towers=pa.scene
      stand=base.scene
      for(const part of towers.children)part.position.x+=Math.sign(part.position.x)*.77
      for(const item of [towers,stand]){
        item.visible=false
        item.traverse(o=>{
          if(!o.isMesh)return
          o.castShadow=o.receiveShadow=true
          if(o.material.name==='Planetary badge'){
            o.castShadow=false
            o.material.depthWrite=false
          }
        })
        scene.add(item)
      }
    })
  }
  const scene=new Scene(), camera=new PerspectiveCamera(33,1,.006,10)
  const gl=new WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
  gl.outputColorSpace=SRGBColorSpace
  gl.toneMapping=ACESFilmicToneMapping
  gl.toneMappingExposure=1.17
  gl.setPixelRatio(Math.min(2,devicePixelRatio))
  gl.shadowMap.enabled=true
  gl.shadowMap.type=PCFSoftShadowMap
  const key=new DirectionalLight(0xfff7f0,1.65)
  key.position.set(-1.5,2.1,1.1)
  key.castShadow=true
  Object.assign(key.shadow.camera,{left:-.69,right:.69,top:.6,bottom:-.6,near:.1,far:4})
  key.shadow.mapSize.set(1536,1536)
  key.shadow.normalBias=.00055
  key.shadow.bias=-.00004
  const fill=new DirectionalLight(0xd2e0ff,1.12)
  fill.position.set(0,.14,-2)
  const edge=new DirectionalLight(0x9ebfff,1.32)
  edge.position.set(1.8,.93,-1.85)
  const rim=new DirectionalLight(0xddeaff,.56)
  rim.position.set(-.3,.6,-1.8)
  scene.add(key,key.target,edge,rim,fill,new HemisphereLight(0xf3f5ff,0xb8c1d8,1.18),rig)
  rig.traverse(node=>{
    if(!node.isMesh)return
    node.castShadow=node.receiveShadow=true
    if(node.material.map) node.material.map.anisotropy=Math.min(8,gl.capabilities.getMaxAnisotropy())
  })
  const canvas=gl.domElement
  canvas.tabIndex=0
  const controls=new OrbitControls(camera,canvas)
  controls.enableDamping=false
  controls.enablePan=true
  controls.zoomToCursor=true
  controls.minDistance=.09
  controls.maxDistance=5
  controls.rotateSpeed=.7
  const groups=rig.children.map(o=>({o,start:o.position.clone()}))
  const center=new Vector3()
  let active=false, device='booth', angle='reset'
  function render(){if(active)gl.render(scene,camera)}
  function preset(view='reset'){
    angle=view
    const box=new Box3()
    for(const {o} of groups)if(o.visible)box.expandByObject(o)
    const full=device==='full'
    if(full)box.expandByObject(towers).expandByObject(stand)
    box.getCenter(center)
    if(full && view==='reset') center.set(0,1.09,.33)
    const up=view==='top', rear=view==='rear'
    const wide=device==='booth'
    const eye=up ? new Vector3(0,1,.0001) : rear ? new Vector3(0,full ? .53:.065,-1) : full ? new Vector3(0,.585,1) : wide ? new Vector3(.22,1.62,1) : new Vector3(.35,1.8,1)
    eye.normalize()
    const right=new Vector3().crossVectors(camera.up,eye).normalize()
    const vertical=new Vector3().crossVectors(eye,right)
    const span=Math.tan(camera.fov*Math.PI/360)
    let dist=0
    // Fit each cabinet separately to exclude empty corners of the full setup.
    const bounds=full?[...towers.children,stand,rig].map(part=>new Box3().setFromObject(part)):[box]
    for(const {min,max} of bounds){
      for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]){
        const pt=new Vector3(x,y,z).sub(center)
        const safe=Math.max(Math.abs(pt.dot(right))/camera.aspect,Math.abs(pt.dot(vertical)))
        dist=Math.max(dist,pt.dot(eye)+1.08*safe/span)
      }
    }
    controls.target.copy(center)
    camera.position.copy(center).addScaledVector(eye,dist)
    controls.update()
    render()
  }
  function resize(){
    if(!active || !host.clientWidth || !host.clientHeight)return
    camera.aspect=host.clientWidth/host.clientHeight
    camera.updateProjectionMatrix()
    gl.setSize(host.clientWidth,host.clientHeight,false)
    preset(angle)
  }
  new ResizeObserver(resize).observe(host)
  controls.addEventListener('change',render)
  canvas.onkeydown=e=>{
    const delta={ArrowLeft:[-.16,0],ArrowRight:[.16,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]}[e.key]
    if(delta){
      camera.position.setFromSphericalCoords(controls.getDistance(),controls.getPolarAngle()+delta[1],controls.getAzimuthalAngle()+delta[0]).add(controls.target)
    }else if(['+','=','-'].includes(e.key)){
      camera.position.sub(controls.target).multiplyScalar(e.key==='-'?1.15:.85).add(controls.target)
    }else return
    e.preventDefault()
    controls.update()
  }
  host.replaceChildren(canvas)
  return {
    prepareFull,
    show(which){
      active=true
      angle='reset'
      device=which
      const full=which==='full'
      if(towers)towers.visible=stand.visible=full
      rig.position.set(0,full ? .92:0,full ? .53:0)
      rig.rotation.y=full?Math.PI:0
      camera.far=full?50:10
      controls.maxDistance=full?32:5
      key.position.set(...(full?[-3,5.1,4.3]:[-1.5,2.1,1.1]))
      key.target.position.y=full?1:0
      const extent=full?2.65:.69
      Object.assign(key.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,far:full?15:4})
      key.shadow.camera.updateProjectionMatrix()
      key.shadow.normalBias=full ? .002:.00055
      key.intensity=full?2.1:1.65
      for(const {o,start} of groups){
        o.visible=full||which==='booth'||(which==='player'?start.x<-.1:Math.abs(start.x)<.1)
        o.position.copy(start)
        if(!full&&which!=='booth')o.position.x=0
      }
      rig.updateMatrixWorld(true)
      canvas.setAttribute('aria-label',document.querySelector('#viewer-title').textContent+'. Drag or use arrow keys to rotate. Use plus and minus to zoom.')
      resize()
    },
    preset,
    stop(){active=false}
  }
}
