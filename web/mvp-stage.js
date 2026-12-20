import * as T from './lib/three.module.min.js'
import {loadBody,animate,motion} from './models.js'
import {loadEntrance,entrancePose} from './entrance.js'
import {portraitYaw,previewScale} from './lineup.js'
import {canvasStage} from './canvas-stage.js'
import {lightBody,shadowStage} from './lighting.js'
import {art,cardArt} from './heroes.js'

function release(body){
  body?.traverse(m=>{
    if(!m.isMesh)return
    m.geometry.dispose()
    m.skeleton?.dispose()
    m.material.map?.dispose()
    if(m.material.alphaMap!==m.material.map)m.material.alphaMap?.dispose()
    m.material.dispose()
  })
}

// Keep one renderer while switching sides. The field is paused, but its
// camera and rig still belong to the battle and may be in a defeat pose.
export function mvpStage(slot,settings,staticPose){
  const quality=settings.quality||'standard'
  const camera=new T.OrthographicCamera(-2,2,3,-.3,.1,60)
  camera.position.set(0,1.35,9)
  camera.lookAt(0,0,0)
  const scene=new T.Scene()
  let renderer
  try{
    renderer=new T.WebGLRenderer({alpha:true,antialias:quality!=='eco'})
    renderer.setPixelRatio(Math.min(quality==='eco'?1:2,devicePixelRatio))
  }catch{renderer=canvasStage(quality)}
  const lighting=settings.shadows!==false&&renderer.isWebGLRenderer&&shadowStage(scene,renderer,quality,true)
  let body,idle,entry,token=0,aspect=1
  function frame(t){
    if(!body)return
    const pose=entry?.frame(t*1000,aspect)
    if(!pose){
      entry?.reset()
      entry=null
      animate(body,idle,staticPose ? .35 : t)
    }
    // Match the camera and platform used for the hero selection poses.
    camera.position.x=-(pose?.x||0)
    camera.zoom=pose?.zoom??Math.min(1,aspect/1.05)
    const rise=pose?.rise??1.35*(1/camera.zoom-1)
    camera.top=3+rise;camera.bottom=-.3+rise
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
  }
  function resize(){
    const w=slot.clientWidth,h=slot.clientHeight
    if(!w||!h)return
    aspect=w/h
    renderer.setSize(w,h,false)
    camera.right=aspect*1.65;camera.left=-camera.right
    if(staticPose)frame(0)
  }
  resize()
  const observer=new ResizeObserver(resize)
  observer.observe(slot)
  function clear(){
    token++
    if(body){
      scene.remove(body)
      release(body)
      body=null
    }
  }
  async function show(h,brief){
    clear()
    const version=token
    const portrait=new Image()
    portrait.src=cardArt(h)||art(h)
    portrait.alt=h.name
    slot.replaceChildren(portrait)
    const detailed=quality!=='eco'
    const [actor,loop,show]=await Promise.all([
      loadBody(h.id,detailed,detailed&&renderer.isWebGLRenderer),
      motion(h.id,'Idle'),loadEntrance(h.id,staticPose||brief)
    ])
    if(version!==token){release(actor);return}
    body=actor;idle=loop
    body.scale.multiplyScalar(previewScale(h.id))
    body.rotation.y=portraitYaw[h.id]??-.3
    lightBody(body,quality)
    scene.add(body)
    entry=show?entrancePose(body,h.id,show,0,'Show',idle):null
    frame(0)
    slot.replaceChildren(renderer.domElement)
  }
  function dispose(){
    observer.disconnect()
    clear()
    if(lighting)lighting.dispose()
    renderer.dispose()
    renderer.forceContextLoss?.()
  }
  return {show,frame,dispose}
}
