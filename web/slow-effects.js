import * as T from './lib/three.module.min.js'
import {slowLayers} from './assets/slow-trail.js'
import {particleBatch} from './particle-batch.js'
import {slowTrails,siegeRipples} from './slow-trail.js'

// The two materials share a white alpha mask. Tint once per variant on
// Canvas and use vertex colors in a single ground batch on WebGL.
export function slowEffects(scene,map,game,point,skillScene,camera,loadSnow){
  const trails=slowTrails()
  const batch=scene&&particleBatch(scene,'JianSu_tongyong_01',map,{additive:true})
  const flat=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2)
  const pos=new T.Vector3(),colors={},masks={}
  for(const [kind,layer] of Object.entries(slowLayers)){
    const rgb=colors[kind]=layer.tint.map((v,i)=>Math.min(255,510*v*layer.color[0][i+1]))
    if(batch)continue
    const mask=masks[kind]=document.createElement('canvas')
    mask.width=map.image.width;mask.height=map.image.height
    const ctx=mask.getContext('2d')
    ctx.drawImage(map.image,0,0)
    ctx.globalCompositeOperation='source-in'
    ctx.fillStyle='#'+new T.Color().fromArray(rgb.map(c=>c/255)).getHexString()
    ctx.fillRect(0,0,mask.width,mask.height)
  }
  function place(kind,p,width,angle,alpha){
    pos.set(p.x,slowLayers[kind].height,p.y)
    batch.add(pos,flat,width,width,angle,colors[kind],alpha)
  }
  // Load the airborne atlas on the first visible ice slow only. Equipment
  // can trigger this even when Wang Zhaojun isn't in the lineup.
  let particles,requested=false
  function flake(x,y,z,size,angle,rgb,alpha,tile){
    if(!requested){
      requested=true
      loadSnow().then(map=>{
        if(!map)return
        particles=particleBatch(skillScene,'Lizi02',map)
        game.onReplayAsset?.()
      }).catch(console.warn)
    }
    particles?.add(pos.set(x,y,z),camera.quaternion,size,size,angle,rgb,alpha,tile,2,2)
  }
  return (hidden,visible,reduced,ctx,screen,s,aspect)=>{
    const paint=(kind,p,width,angle,alpha)=>{
      const [x,y]=screen(p,slowLayers[kind].height)
      ctx.save()
      ctx.translate(x,y)
      ctx.scale(s,s*aspect)
      ctx.rotate(-angle)
      ctx.globalCompositeOperation='lighter'
      ctx.globalAlpha=alpha
      ctx.drawImage(masks[kind],-width/2,-width/2,width,width)
      ctx.restore()
    }
    const low=game.settings.quality==='eco',draw=batch?place:paint
    trails(game.heroes,game.time,hidden,visible,point,low,reduced,draw,flake)
    siegeRipples(game.units,game.time,hidden,visible,point,low,reduced,draw)
    particles?.finish()
    batch?.finish()
  }
}
