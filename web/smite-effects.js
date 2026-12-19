import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'

export async function smiteEffects(scene,game,camera){
  const loader=new T.TextureLoader()
  const [{mesh,plane,frames,rate},map,light,impact]=await Promise.all([
    fetch('assets/smite.json').then(r=>r.json()),
    ...['smite','bow-flare','hammer-impact'].map(key=>loader.loadAsync('assets/'+key+'.png'))
  ])
  const blades=effectPool(scene,mesh,map,{depthTest:false})
  const additive={depthTest:false,blending:T.AdditiveBlending}
  const trail=effectPool(scene,plane,light,additive)
  const pulse=effectPool(scene,plane,impact,additive)
  return (visible,reduced)=>{
    for(const fx of game.fx){
      if(fx.kind!=='smite'||!visible(fx.p)||!inSight(game,fx.p,game.player.team))continue
      const frame=Math.min(frames.length-1,(game.time-fx.start)*rate)
      const i=Math.floor(frame),a=frames[i],b=frames[i+1]||a
      const height=reduced?frames.at(-1)[0]:T.MathUtils.lerp(a[0],b[0],frame-i)
      const blade=blades.take(T.MathUtils.lerp(a[1],b[1],frame-i))
      // Tilt the blade toward the orthographic camera and keep its tip
      // planted at the impact point even when the slain monster disappears.
      blade.quaternion.copy(camera.quaternion)
      blade.position.set(fx.p.x,0,fx.p.y)
      blade.translateY(1.95+height*.72)
      blade.scale.setScalar(1.65)
      blade.renderOrder=8
      // The APK plane is 0.1 units wide. Reuse the bow flare and hammer
      // impact masks for the vertical streak and the expanding ground light.
      if(!reduced&&frame<21){
        const ray=trail.take(.7*Math.min(1,(21-frame)/9))
        ray.quaternion.copy(camera.quaternion)
        ray.rotateZ(-Math.PI/2)
        ray.position.copy(blade.position)
        ray.scale.set(65,39,1)
        ray.renderOrder=9
      }
      if(frame>=8&&frame<29){
        const t=(frame-8)/21
        const ring=pulse.take((1-t)*.95)
        ring.position.set(fx.p.x,.1,fx.p.y)
        ring.rotation.x=-Math.PI/2
        ring.scale.setScalar(reduced?68:34+78*t)
        ring.renderOrder=7
      }
    }
    blades.finish();trail.finish();pulse.finish()
  }
}
