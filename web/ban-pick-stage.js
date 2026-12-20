import * as T from './lib/three.module.min.js'
import {animate,loadActor,motion} from './models.js'
import {lightBody,shadowStage} from './lighting.js'
import {portraitYaw,previewScale} from './lineup.js'
import {art,cardArt,attackClips} from './heroes.js'
import {stageEffects,stageFraming} from './stage-effects.js'
import {shotFraming,arcHeight} from './shot-stage.js'
import {sound,voiced} from './audio.js'
import {thunderSound} from './impact-audio.js'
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
  let attack,effects,combo=0,request=0,aspect,restHeight,pixels
  const center=new T.Vector3(),origin=new T.Vector3()
  try{
    renderer=new T.WebGLRenderer({antialias:quality!=='eco',alpha:true})
    renderer.localClippingEnabled=true
    renderer.setPixelRatio(Math.min(quality==='eco'?1:2,devicePixelRatio))
  }catch{
    renderer=canvasStage(quality,settings.shadows)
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
    const size=box.getSize(new T.Vector3())
    box.getCenter(center)
    aspect=w/h
    restHeight=Math.max(size.y*1.21,size.x/aspect*1.13,center.y/.4)
    pixels=h
    frameCamera()
    renderer.setSize(w,h,false)
    dirty=true
  }
  function frameCamera(t,progress){
    let height=restHeight,x=center.x,y=center.y,tilt=.85
    if(attack&&progress!=null){
      const base=stageFraming(active,null,t,aspect,0,0,true)
      const target=shotFraming(active,attack.index,aspect,turn,body.scale.y,progress,base)
      const mix=reduced.matches?0:Math.min(1,progress*8,(1-progress)*5)
      height+=mix*Math.max(0,3.3/(target?.zoom||1)-height)
      x*=1-mix
      // The library leaves room for controls above each hero. This tall
      // panel has none, so keep long swings near the center as we pull out.
      y+=mix*Math.min(1.35+(target?.rise||0)-y,.07*(height-restHeight))
      const targetTilt=active===193?2.4:arcHeight(active,attack.index)??1.35
      tilt+=mix*(targetTilt-tilt)
    }
    const width=height*aspect
    camera.position.set(x,y+tilt,9)
    camera.lookAt(x,y,0)
    Object.assign(camera,{left:-width/2,right:width/2,top:height/2,bottom:-height/2})
    camera.updateProjectionMatrix()
    // Center the pedestal in draft.png on the projected ground beneath
    // the hero. Its bright inner ring is off-center in the source image.
    camera.updateMatrixWorld()
    origin.set(0,0,0).project(camera)
    const w=pixels*Math.min(1.63*aspect,1.56)
    const left=(1+origin.x)*pixels*aspect/2-.555*w
    const floor=(1-origin.y)*pixels/2
    const top=floor-.74*pixels
    stage.style.setProperty('--floor',Math.round(floor)+'px')
    stage.style.setProperty('--platform',`${Math.round(left)}px ${Math.round(top)}px/${Math.round(w)}px 100%`)
  }
  const observer=new ResizeObserver(resize)
  observer.observe(stage)
  function release(){
    request++
    combo=0
    attack=effects=null
    if(!body)return
    scene.remove(body)
    body.traverse(part=>{
      if(!part.isMesh&&!part.isSprite)return
      if(part.isMesh)part.geometry.dispose()
      part.skeleton?.dispose()
      part.material.map?.dispose()
      if(part.material.alphaMap!==part.material.map)part.material.alphaMap?.dispose()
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
    stage.setAttribute('aria-label',hero.name+' · Preview basic attack · Drag or use left and right arrows to rotate')
    stage.setAttribute('aria-disabled','true')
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
      body.scale.multiplyScalar(previewScale(hero.id))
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
  async function strike(){
    if(!body||!box)return
    const token=++request,clips=attackClips(active),index=combo++%clips.length
    // Keep the ready screen lightweight until the first tap. A hero trade
    // or another tap can supersede the request while this clip downloads.
    effects??=stageEffects(body,active,quality).catch(console.warn)
    try{
      const [clip,draw]=await Promise.all([motion(active,clips[index]),effects])
      if(token!==request)return
      attack={clip,index,draw,start:performance.now(),duration:(clip.rows.length-1)/clip.rate}
      if(voiced.has(active))sound(active===537?thunderSound(index,false):active+'-attack')
    }catch(error){console.warn(error)}
  }
  function frame(now){
    if(!body||!box||reduced.matches&&!dirty&&!attack)return
    body.rotation.y=turn
    if(attack){
      const {clip,start,index,draw,duration}=attack
      const t=Math.max(0,(now-start)/1000),progress=t/duration
      if(progress>=1){
        attack=null
        frameCamera()
        draw?.(null,t,aspect,0,camera,1)
      }else{
        frameCamera(t,progress)
        animate(body,clip,t)
        draw?.(null,t,aspect,0,camera,progress,t,null,index)
      }
    }
    if(!attack)animate(body,idle,reduced.matches?0:now/1000)
    renderer.render(scene,camera)
    if(canvas.hidden){
      canvas.hidden=false
      portrait.hidden=true
      stage.setAttribute('aria-disabled','false')
      stage.setAttribute('aria-busy','false')
    }
    dirty=false
  }
  renderer.setAnimationLoop(frame)
  stage.onpointerdown=e=>{
    if(!body||drag||e.button!==0)return
    stage.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,turn,id:e.pointerId}
  }
  stage.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return
    drag.moved=true
    turn=drag.turn+(e.clientX-drag.x)*.016
    dirty=true
  }
  stage.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)strike()
    drag=null
  }
  stage.onclick=e=>{if(!e.detail)strike()}
  stage.onpointercancel=stage.onlostpointercapture=()=>{drag=null}
  stage.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    if(e.key===' '||e.key==='Enter'){
      e.preventDefault()
      if(!e.repeat)strike()
    }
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
