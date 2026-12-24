import * as T from './lib/three.module.min.js'
import {skyClip} from './assets/sky-clip.js'
import {skyWitnessed} from './sky.js'
import {particleBatch} from './particle-batch.js'
import {particleFrame} from './particle-frame.js'

export async function skyEffects(scene,game,camera){
  const loader=new T.TextureLoader()
  const [burst,glow]=await Promise.all([
    loader.loadAsync('assets/sky-burst.png'),
    game.settings.quality!=='eco'&&loader.loadAsync('assets/level-glow_shan.png')
  ])
  return skyBatches(scene,game,camera,burst,glow)
}

export function skyBatches(scene,game,camera,burst,glow){
  const halo=glow&&particleBatch(scene,'sky-glow',glow)
  const rays=particleBatch(scene,'sky-burst',burst,{additive:true,depthTest:false})
  const center=new T.Vector3()
  function draw(batch,layer,p,age){
    const frame=particleFrame(layer,age-layer.delay)
    if(!frame)return
    const [x,h,z]=layer.offset,[r,g,b,a]=layer.tint
    const rgb=frame.rgb
    rgb[0]*=r
    rgb[1]*=g
    rgb[2]*=b
    center.set(p.x+x,h,p.y+z)
    batch.add(center,camera.quaternion,frame.width,frame.height,0,rgb,Math.min(1,a*frame.alpha))
  }
  return (hidden,visible,point,reduced,time=game.time)=>{
    // Only the original activation emits. A kill can move skyUntil
    // several times during this burst without moving its first frame.
    if(!reduced)for(const u of game.heroes){
      const age=time-u.skyAt
      if(!u.hp||!(age>=0&&age<skyClip.glow.life&&u.skyUntil>time)||
        hidden.has(u)||!skyWitnessed(u,game.player.team)||!visible(u))continue
      const p=point(u)
      if(halo)draw(halo,skyClip.glow,p,age)
      draw(rays,skyClip.burst,p,age)
    }
    if(halo)halo.finish()
    rays.finish()
  }
}
