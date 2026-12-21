import {windLayers} from './yu-winds.js'
import {windsDuration} from './traits.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {rangedHeight,rangedRise} from './ranged.js'
import {inSight} from './vision.js'
import {particleFrame} from './particle-frame.js'
import {trailStrip} from './meteor-storm.js'
import {oakPoint,oakCharge,oakRelease,oakTail} from './oak-bolt.js'
import {oakSpeed} from './projectiles.js'
import {vaultContact} from './vault-shot.js'
import {vaultLayers} from './yu-vault.js'

// Stretched particle billboards. Local Y runs from the leading edge back
// toward the bow. Keep the ribbon facing the camera as the model turns.
function oakLayers(scene,pools,tracks,ray,halo,trail){
  const blend={blending:T.AdditiveBlending}
  const plane={position:[-.5,0,0,.5,0,0,-.5,1,0,.5,1,0],uv:[0,0,0,1,1,0,1,1],index:[0,1,2,2,1,3]}
  pools.ray=effectPool(scene,{...plane,name:'Ray_a_0022'},ray,blend)
  pools.halo=effectPool(scene,{...plane,name:'Glow_h_0000'},halo,blend)
  pools.trail=effectPool(scene,{...trailStrip(tracks.trail),name:'tuowei00'},trail,blend)
  return (point,yaw,age,distance,size,reduced,stage=false,roll=0)=>{
    const {x,y,height}=point
    function place(key,width,length,opacity){
      const m=pools[key].take(opacity)
      m.position.set(x,height,y)
      m.rotation.set(-Math.PI/2,yaw,0,'YXZ')
      if(roll)m.rotateY(roll)
      m.scale.set(width,length,1)
      if(stage)m.material.alphaMap=m.material.map
      return m
    }
    if(!reduced&&age<tracks.trail.end&&distance>0){
      place('trail',size,Math.min(distance,oakSpeed*tracks.trail.life),1)
    }
    for(const key of ['halo','ray']){
      const layer=tracks[key],frame=particleFrame(layer,age)
      if(!frame)continue
      const width=frame.width*size
      const length=Math.min(width*Math.abs(layer.stretch),Math.max(distance,.55*size))
      const mesh=place(key,width,length,frame.alpha)
      mesh.material.color.setRGB(...frame.rgb.map(v=>v/255),T.SRGBColorSpace)
    }
  }
}

export async function yuPools(scene,quality){
  const loader=new T.TextureLoader()
  const base=fetch('assets/consort-yu.json').then(r=>r.json())
  const [data,tracks,vault,protection,arrow,light,glow,ray,halo,line]=await Promise.all([
    base,
    fetch('assets/oak.json').then(r=>r.json()),
    base.then(data=>vaultLayers(scene,data,quality==='eco',loader)),
    base.then(data=>windLayers(scene,data,quality==='eco',loader)),
    ...['bow-arrow','bow-light','luban-glow','oak-ray','meteor-impact','oak-trail']
      .map(k=>loader.loadAsync('assets/'+k+'.png'))
  ])
  const pools={vault,protection}
  for(const [name,map] of Object.entries({bolt:arrow,glow,wake:light,hit:light})){
    pools[name]=effectPool(scene,data[name],map,{color:0x93ffac,blending:T.AdditiveBlending})
  }
  return {pools,oak:oakLayers(scene,pools,tracks,ray,halo,line)}
}

export async function yuEffects(scene,game,camera){
  const {pools,oak}=await yuPools(scene,game.settings?.quality)
  function place(name,p,height,yaw,size,opacity,pitch=-Math.PI/2){
    const m=pools[name].take(opacity)
    m.position.set(p.x,height,p.y)
    m.rotation.set(pitch,yaw,0,'YXZ')
    m.scale.setScalar(size)
    return m
  }
  // The YuJi skill3 arrow points along local +Z.
  function bolt(p,h,dx,dy,size,rise=0){
    const yaw=Math.atan2(dx,dy)
    const pitch=-Math.atan2(rise,Math.hypot(dx,dy))
    place('bolt',p,h,yaw,size,1,pitch)
    place('glow',p,h,yaw,size,.85,pitch).scale.z*=1.6
  }
  return (hidden,visible,displayPoint=u=>u,flight=game,contacts,reduced)=>{
    const t=game.time,seen=p=>visible(p)&&inSight(game,p,game.player.team)
    for(const u of game.heroes){
      if(u.hero.id!==174||hidden.has(u)||!visible(u))continue
      if(u.winds>t){
        const p=displayPoint(u)
        pools.protection.draw(windsDuration+flight.time-u.winds,p.x,p.y,1,reduced)
      }
      if(u.oak){
        const {v,start,rate}=u.oak
        const age=Math.min(oakRelease,(flight.time-start)*rate)
        const p=oakCharge(displayPoint(u),v,age),k=age/oakRelease
        place('glow',p,p.height,reduced?0:age*5,.6+k,.9,0)
        place('wake',p,p.height,Math.atan2(v.x,v.y),1.2-.7*k,.8,0)
      }
      if(u.vault?.impact){
        const a=u.vault,age=flight.time-a.start,p=displayPoint(u)
        pools.vault.jump(age-vaultContact,p.x,p.y,Math.atan2(u.face.x,u.face.y),camera.quaternion,reduced)
        if(seen(a.impact))pools.vault.contact(age,a.impact.x,a.impact.y,reduced)
      }
    }
    for(const b of flight.oakBolts){
      if(!seen(b))continue
      const p=oakPoint(b)
      oak(p,Math.atan2(b.v.x,b.v.y),b.distance/oakSpeed,oakTail(game,b),.82,reduced)
    }
    for(const s of flight.shots){
      if(s.u.hero?.id!==174||s.launch||!seen(s))continue
      if(s.yuBolt)pools.vault.flying(s,flight.time,camera.quaternion,reduced,seen)
      else bolt(s,rangedHeight(s),s.v.x-s.x,s.v.y-s.y,s.dryad?1.1:1.4,rangedRise(s))
    }
    for(const f of game.fx){
      if(f.kind!=='yuHit'||contacts?.has(f.contactKey)||!seen(f.p))continue
      if(f.bowHeight!=null){
        pools.vault.hit(f,flight.time,camera.quaternion,reduced,seen)
        continue
      }
      const a=(t-f.start)/f.duration
      place('hit',f.p,1,a*3,f.r*(.55+a),1-a)
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
