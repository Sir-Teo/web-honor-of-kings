import * as T from './lib/three.module.min.js'
import {particleFrame} from './particle-frame.js'
import {particleBatch} from './particle-batch.js'
import {effectPool,colorMask} from './effect-pool.js'
import {rescueDuration} from './roaming.js'

let tracks
function layers(){
  return tracks??=fetch('assets/rescue.json').then(r=>r.json()).catch(error=>{
    tracks=null
    throw error
  })
}
const texture=key=>new T.TextureLoader().loadAsync('assets/rescue-'+key+'.png')
export const needsRescue=game=>game.heroes.some(u=>u.roam?.skill?.name==='Rescue'||u.rescue>0&&u.rescueUntil>game.time)

// Mobile shield tracks last three seconds. Stretch just the sustained
// layers to the four-second gameplay deadline. The flash keeps its timing.
function sustained(layer,age,reduced){
  return particleFrame(layer,layer.life*(reduced?.5:age/rescueDuration),true)
}

export async function rescueShell(scene,model){
  const [{shell},noise,mask]=await Promise.all([layers(),texture('noise'),texture('mask')])
  return shellPool(scene,model,shell,noise,mask)
}

export function shellPool(scene,model,shell,noise,mask){
  mask.colorSpace=T.SRGBColorSpace
  for(const map of [noise,mask])map.wrapS=map.wrapT=T.RepeatWrapping
  const pool=effectPool(scene,model.mesh,noise,{blending:T.AdditiveBlending,alphaMap:mask})
  const [r,g,b,a]=shell.tint
  function draw(p,height,age,reduced){
    const f=sustained(shell,age,reduced)
    if(!f)return
    // Keep an outline visible even on the first tick and at the end of the fade.
    const mesh=pool.take(Math.max(.18,f.alpha*a))
    const m=mesh.material
    if(m.map===noise){
      m.map=noise.clone()
      colorMask(mesh)
    }
    m.map.offset.x=shell.offset+(reduced?0:age*.35)
    m.color.setRGB(r*f.rgb[0]/255,g*f.rgb[1]/255,b*f.rgb[2]/255,T.SRGBColorSpace)
    mesh.position.set(p.x,height+shell.height,p.y)
    mesh.scale.fromArray(model.scale).multiplyScalar(f.width)
    mesh.quaternion.fromArray(model.rotation)
    mesh.rotateZ(shell.angle[0])
  }
  return {draw,finish:pool.finish}
}

export async function rescueEffects(scene,game,camera){
  const names=game.settings.quality==='eco'?['core','pulse']:['core','pulse','halo','circle','light']
  const [data,...maps]=await Promise.all([layers(),...names.map(texture)])
  return rescueBatches(scene,game,camera,data,Object.fromEntries(names.map((name,i)=>[name,maps[i]])))
}

export function rescueBatches(scene,game,camera,data,maps){
  const center=new T.Vector3()
  const batches=Object.entries(maps).map(([key,map])=>{
    const layer=data[key]
    const batch=particleBatch(scene,'Rescue '+key,map,{additive:true,depthTest:layer.depthTest})
    return {layer,batch,shield:key==='circle'||key==='light'}
  })
  return (hidden,visible,point,reduced,elevation)=>{
    const t=game.time
    for(const u of game.heroes){
      if(!u.hp||!(u.rescue>0&&u.rescueUntil>t)||hidden.has(u)||!visible(u))continue
      const age=Math.max(0,rescueDuration-(u.rescueUntil-t)),p=point(u)
      const lift=elevation(u,t)
      for(const {layer,batch,shield} of batches){
        if(!shield&&reduced)continue
        const f=shield?sustained(layer,age,reduced):particleFrame(layer,age-layer.delay)
        if(!f||!f.alpha||!f.width)continue
        center.set(p.x,layer.height+lift,p.y)
        const [lo,hi]=layer.angle
        const seed=(Math.imul(u.hero.id*31+Math.round(1000*u.rescueUntil),2654435761)>>>0)/4294967296
        const rgb=f.rgb.map((v,i)=>Math.min(255,v*layer.tint[i]))
        // The activation lights overlap at the hero's chest. Leave room
        // for the model, hit flashes and shield rim in the additive pass.
        const alpha=Math.min(1,f.alpha*layer.tint[3])*(shield?1:.4)
        batch.add(center,camera.quaternion,f.width,f.height,lo+(hi-lo)*seed,rgb,alpha)
      }
    }
    for(const {batch} of batches)batch.finish()
  }
}
