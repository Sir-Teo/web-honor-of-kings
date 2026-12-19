import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'

// Each pulse belongs to a specific life. Recovery ends as soon as damage
// interrupts it, while an independent Heal or Healing Dew can still finish.
export function pulseVisible(fx,hidden){
  const u=fx.target
  return u.life===fx.life&&!hidden.has(u)&&
    (fx.source!=='recovery'||u.recoverUntil===fx.until)
}

export async function healingEffects(scene,game,camera){
  const loader=new T.TextureLoader()
  const [data,band,streak]=await Promise.all([
    fetch('assets/healing.json').then(r=>r.json()),
    ...['band','streak'].map(name=>loader.loadAsync('assets/healing-'+name+'.png'))
  ])
  const glow={color:0x64ffac,blending:T.AdditiveBlending}
  const rings=effectPool(scene,data.ring,band,glow)
  const spirals=effectPool(scene,data.spiral,streak,glow)
  // Sample the luminous center of the streak across the entire cross.
  const center=streak.clone()
  center.repeat.x=.32
  center.offset.x=.34
  const crosses=effectPool(scene,data.cross,center,{color:0x80ff99,depthTest:false})
  return (hidden,visible,reduced)=>{
    for(const fx of game.fx){
      if(fx.kind!=='healing'||!pulseVisible(fx,hidden)||!visible(fx.target))continue
      const u=fx.target,t=(game.time-fx.start)/fx.duration
      const fade=Math.min(1,(1-t)*2),rise=reduced?.45:t
      const ring=rings.take(.58*fade)
      ring.rotation.x=-Math.PI/2
      ring.position.set(u.x,.14,u.y)
      ring.scale.setScalar(fx.r*(1.15+rise))
      if(!reduced){
        const spiral=spirals.take(.53*fade)
        spiral.position.set(u.x,.1,u.y)
        spiral.rotation.set(Math.PI/2,t*Math.PI*1.5,0,'YXZ')
        spiral.scale.set(fx.r,fx.r,.14+.26*t)
      }
      const cross=crosses.take(.95*fade)
      // The cross lies in the prefab's YZ plane. Face it toward the camera
      // and leave the center of the hero clear for damage numbers.
      cross.quaternion.copy(camera.quaternion)
      cross.rotateY(Math.PI/2)
      const size=fx.source==='heal'?.9:.68
      cross.scale.setScalar(size)
      cross.position.set(u.x+1.28+.21*size,1.2+rise*1.6,u.y)
      cross.renderOrder=9
    }
    rings.finish();spirals.finish();crosses.finish()
  }
}
