import * as T from './lib/three.module.min.js'
import {animate,loadActor,motion} from './models.js'
import {lightBody,shadowStage} from './lighting.js'
import {portraitYaw} from './lineup.js'
import {art,cardArt} from './heroes.js'
import {canvasStage} from './canvas-stage.js'

// Frame the active skin from its posed vertices. Ignore alternate forms,
// hidden armor and other geometry which can extend far beyond the idle pose.
function idleBounds(body,idle){
  const box=new T.Box3()
  for(const fraction of [0,.33,.67]){
    animate(body,idle,fraction*(idle.rows.length-1)/idle.rate)
    body.updateMatrixWorld(true)
    body.traverseVisible(m=>{
      if(m.isSkinnedMesh)box.expandByObject(m,true)
    })
  }
  return box
}

export function banPickStage(stage,settings){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,3,-.3,.1,50)
  const quality=settings.quality,reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let renderer,body,idle,box,turn=0,drag,version=0,active
  try{
    renderer=new T.WebGLRenderer({antialias:quality!=='eco',alpha:true})
    renderer.setPixelRatio(Math.min(quality==='eco'?1:2,devicePixelRatio))
  }catch{
    renderer=canvasStage(quality)
  }
  const shadow=renderer.isWebGLRenderer&&settings.shadows?shadowStage(scene,renderer,quality,true):null
  const canvas=renderer.domElement
  const portrait=new Image()
  portrait.alt=''
  stage.append(portrait,canvas)
  let dirty=true
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight
    if(!w||!h||!box)return
    const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3())
    const height=Math.max(size.y,size.x*h/w)*1.13,width=height*w/h
    camera.position.set(center.x,center.y,9)
    Object.assign(camera,{left:-width/2,right:width/2,top:height/2,bottom:-height/2})
    camera.updateProjectionMatrix()
    renderer.setSize(w,h,false)
    dirty=true
  }
  const observer=new ResizeObserver(resize)
  observer.observe(stage)
  function release(){
    if(!body)return
    scene.remove(body)
    body.traverse(part=>{
      if(!part.isMesh)return
      part.geometry.dispose()
      part.skeleton?.dispose()
      part.material.map?.dispose()
      part.material.dispose()
    })
    body=box=null
  }
  async function show(hero){
    if(hero.id===active)return
    const token=++version
    active=hero.id
    stage.hidden=false
    stage.dataset.hero=hero.id
    stage.setAttribute('aria-label',hero.name+' · Drag or use left and right arrows to rotate')
    stage.setAttribute('aria-busy','true')
    portrait.src=cardArt(hero)||art(hero)
    portrait.hidden=false
    canvas.hidden=true
    release()
    drag=null
    try{
      const result=await Promise.all([loadActor(hero.id,quality,!!renderer.isWebGLRenderer,true),motion(hero.id,'Idle')])
      if(token!==version)return
      ;[body,idle]=result
      turn=body.rotation.y=portraitYaw[hero.id]
      lightBody(body,quality)
      box=idleBounds(body,idle)
      scene.add(body)
      resize()
      frame(performance.now())
    }catch(error){
      if(token!==version)return
      release()
      stage.setAttribute('aria-busy','false')
      stage.setAttribute('aria-label',hero.name)
      console.warn(error)
    }
  }
  function frame(now){
    if(!body||!box||reduced.matches&&!dirty)return
    animate(body,idle,reduced.matches?0:now/1000)
    body.rotation.y=turn
    renderer.render(scene,camera)
    if(canvas.hidden){
      canvas.hidden=false
      portrait.hidden=true
      stage.setAttribute('aria-busy','false')
    }
    dirty=false
  }
  renderer.setAnimationLoop(frame)
  stage.onpointerdown=e=>{
    if(!body||drag||e.button!==0)return
    stage.setPointerCapture(e.pointerId)
    drag={x:e.clientX,id:e.pointerId}
  }
  stage.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    turn+=(e.clientX-drag.x)*.016
    drag.x=e.clientX
    dirty=true
  }
  stage.onpointercancel=stage.onlostpointercapture=()=>{drag=null}
  stage.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      turn+=e.key==='ArrowLeft'?-.35:.35
      dirty=true
    }
  }
  function dispose(){
    version++
    observer.disconnect()
    renderer.setAnimationLoop(null)
    release()
    shadow?.dispose()
    renderer.dispose()
  }
  return {show,dispose}
}
