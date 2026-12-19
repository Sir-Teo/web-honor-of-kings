import * as T from './lib/three.module.min.js'
import {animate} from './models.js'

// Yaw and camera height in battle units for each APK idle pose.
const framing={
  167:[-1.93,1.35],106:[.28,1.32],109:[.12,1.27],152:[.16,1.3],
  123:[-.08,1.4],112:[-.23,1.88],114:[-.24,1.96],117:[.05,1.22],
  153:[-.2,1.36],129:[.49,1.49],184:[.03,1.98],118:[.03,1.43],193:[.14,1.22]
}

// Reuse the battle renderer while its canvas is hidden behind the loading
// screen. Each ready model needs one frame, with no additional WebGL context.
export function lineupStage(renderer){
  const scene=new T.Scene(),center=new T.Vector3()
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
    if(!head||!framing[id])return
    const parent=body.parent,angle=body.rotation.y
    const card=document.createElement('canvas')
    card.width=240;card.height=320
    const ctx=card.getContext('2d')
    if(!ctx)return
    try{
      scene.add(body)
      const [yaw,height]=framing[id]
      body.rotation.y=yaw
      animate(body,body.clips.Idle,.35)
      head.getWorldPosition(center)
      const camera=new T.OrthographicCamera(-height*.375,height*.375,height*.4,-height*.6,.1,40)
      camera.position.copy(center)
      camera.position.z+=9
      if(renderer.domElement.width!==card.width||renderer.domElement.height!==card.height)
        renderer.setSize(card.width,card.height,false)
      renderer.render(scene,camera)
      ctx.drawImage(renderer.domElement,0,0)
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
  }
  return {show,dispose}
}
