import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {reviveDelay} from './sanctuary.js'
import {teamEffectVisible} from './vision.js'

export async function sanctuaryEffects(scene,game){
  const loader=new T.TextureLoader()
  const [{models,clip,split,root},fire,glow,band]=await Promise.all([
    fetch('assets/sanctuary.json').then(r=>r.json()),
    ...['arthur-flame','ember','healing-band'].map(key=>loader.loadAsync('assets/'+key+'.png'))
  ])
  fire.wrapS=fire.wrapT=band.wrapS=band.wrapT=T.RepeatWrapping
  const pools={}
  const orientation=new T.Quaternion().fromArray(root.rotation)
  for(const [key,map] of Object.entries({fire,floor:glow,ray:band})){
    pools[key]=effectPool(scene,models[key].mesh,map,{blending:T.AdditiveBlending})
  }
  function place(key,p,opacity){
    const mesh=pools[key].take(opacity),node=models[key].transform
    mesh.position.fromArray(node.position).applyQuaternion(orientation)
    mesh.position.x+=p.x
    mesh.position.y+=root.position[1]
    mesh.position.z+=p.y
    mesh.quaternion.fromArray(node.rotation).premultiply(orientation)
    mesh.scale.fromArray(node.scale)
    return mesh
  }
  const start=split/clip.rate,end=(clip.frames.length-1)/clip.rate
  return (visible,reduced)=>{
    const t=game.time,team=game.player.team
    for(const u of game.heroes){
      const p=u.sanctuary||u.revivedAt
      if(!p||!u.sanctuary&&(!u.hp||t-p.time>=end-start))continue
      if(!visible(p)||game.concealed(u,team)||!teamEffectVisible(game,u.team,p))continue
      const age=u.sanctuary?start*(1-(u.deadUntil-t)/reviveDelay):start+t-p.time
      const fade=Math.min(1,(end-age)*3)
      const [,x,y,r,g,b,alpha,light,scroll,flash]=sample(clip,age)
      place('floor',p,fade*(reduced?.7:.55+flash*.22))
      if(u.sanctuary){
        const flame=place('fire',p,reduced?.4:alpha*1.8)
        flame.material.color.setRGB(r,g,b)
        if(!flame.userData.scroll)flame.userData.scroll=flame.material.map=fire.clone()
        flame.material.map.offset.set(reduced?0:x,reduced?0:y)
      }else{
        const ray=place('ray',p,fade*(reduced?.58:light*.72))
        ray.material.color.set(0xffda76)
        ray.scale.multiplyScalar(1.7)
        if(!ray.userData.scroll)ray.userData.scroll=ray.material.map=band.clone()
        ray.material.map.offset.y=reduced?0:scroll
      }
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
