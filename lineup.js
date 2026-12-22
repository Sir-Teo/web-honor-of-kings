import * as T from './lib/three.module.min.js'
import {animate} from './models.js'
import {canvasStage} from './canvas-stage.js'

// Face the camera in the APK idle pose. The lineup only needs a camera
// height for heroes that lack a painted loading card.
export const portraitYaw={
  166:.52,142:.14,169:.66,105:.12,538:.5,174:.28,167:-1.93,
  106:.28,109:.12,152:.16,123:-.08,112:-.23,114:-.24,117:.05,
  153:-.2,129:.49,184:.03,118:.03,193:.14,110:.2,537:.26
}
export function previewScale(id){
  return ({110:.81,537:.96,112:1.6,114:.91,123:.99,142:1.25,105:1.06})[id]??1.12
}
const heights={
  167:1.35,106:1.32,109:1.27,152:1.3,123:1.4,112:1.88,114:1.96,
  117:1.22,153:1.36,129:1.49,184:1.98,118:1.43,193:1.22
}

// Reuse the battle renderer while its canvas is hidden behind the loading
// screen. Each ready model needs one frame, with no additional WebGL context.
export function lineupStage(renderer){
  const scene=new T.Scene(),center=new T.Vector3()
  // The software stage produces a transparent frame at card resolution.
  // All cards share its depth buffer until the loading screen closes.
  const software=!renderer
  if(software)renderer=canvasStage('eco')
  const pending=[]
  let closed=false
  const sky=new T.TextureLoader().load('assets/lineup-sky.png',map=>{
    if(closed)return
    map.colorSpace=T.SRGBColorSpace
    scene.background=map
    for(const args of pending)show(...args)
    pending.length=0
  })
  function show(figure,body,id){
    if(closed||!figure?.isConnected)return
    if(!scene.background){pending.push([figure,body,id]);return}
    const head=body.getObjectByName('Bip001 Head')
    const height=heights[id]
    if(!head||!height)return
    const parent=body.parent,angle=body.rotation.y
    const card=document.createElement('canvas')
    card.width=240;card.height=320
    const ctx=card.getContext('2d')
    if(!ctx)return
    try{
      scene.add(body)
      body.rotation.y=portraitYaw[id]
      animate(body,body.clips.Idle,.35)
      head.getWorldPosition(center)
      const camera=new T.OrthographicCamera(-height*.375,height*.375,height*.4,-height*.6,.1,40)
      camera.userData.lineup=true
      camera.position.copy(center)
      camera.position.z+=9
      if(renderer.domElement.width!==card.width||renderer.domElement.height!==card.height)
        renderer.setSize(card.width,card.height,false)
      if(software){
        // Commit pixels to this card before reusing the raster buffer.
        // WebKit can defer drawImage from a shared canvas across frames.
        renderer.renderCard(scene,camera,ctx)
        ctx.globalCompositeOperation='destination-over'
        ctx.drawImage(scene.background.image,0,0,card.width,card.height)
        ctx.globalCompositeOperation='source-over'
      }else{
        renderer.render(scene,camera)
        ctx.drawImage(renderer.domElement,0,0)
      }
      figure.append(card)
      figure.classList.add('posed')
    }finally{
      body.rotation.y=angle
      scene.remove(body)
      parent?.add(body)
    }
  }
  function dispose(){
    closed=true
    pending.length=0
    sky.dispose()
    if(software)renderer.dispose()
  }
  return {show,dispose,get closed(){return closed}}
}

// Frame the active skin from its posed vertices. Ignore alternate forms,
// hidden armor and other geometry which can extend far beyond the idle pose.
export function idleBounds(body,idle){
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

export function releasePreview(body){
  body.removeFromParent()
  body.traverse(part=>{
    if(!part.isMesh&&!part.isSprite)return
    if(part.isMesh)part.geometry.dispose()
    part.skeleton?.dispose()
    part.material.map?.dispose()
    if(part.material.alphaMap!==part.material.map)part.material.alphaMap?.dispose()
    part.material.dispose()
  })
}
