import {windLayers} from './yu-winds.js'
import {windsDuration} from './traits.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {rangedHeight,rangedRise} from './ranged.js'
import {inSight} from './vision.js'
import {curveValue,particleFrame} from './particle-frame.js'
import {trailStrip} from './meteor-storm.js'
import {oakPoint,oakCharge,oakRelease,oakTail} from './oak-bolt.js'
import {oakSpeed} from './projectiles.js'
import {vaultContact} from './vault-shot.js'
import {vaultLayers} from './yu-vault.js'

// Stretched particle billboards. Local Y runs from the leading edge back
// toward the bow. Keep the ribbon facing the camera as the model turns.
function boltLayers(scene,pools,tracks,ray,halo,trail,low){
  const blend={blending:T.AdditiveBlending,forceSinglePass:true}
  const plane={position:[-.5,0,0,.5,0,0,-.5,1,0,.5,1,0],uv:[1,0,1,1,0,0,0,1],index:[0,1,2,2,1,3]}
  pools.ray=effectPool(scene,{...plane,name:'Ray_a_0022'},ray,blend)
  pools.halo=effectPool(scene,{...plane,name:'Glow_h_0000'},halo,blend)
  pools.trail=effectPool(scene,{...trailStrip(tracks.trail),name:'tuowei00'},trail,blend)
  // Frame selection belongs to the individual projectile. Texture clones
  // share the same image, but the two crossbows can occupy different cells.
  function tile(mesh,layer,age,reduced){
    const material=mesh.material
    if(material.map===ray){
      material.map=ray.clone()
      material.map.repeat.set(1/layer.columns,1/layer.rows)
      material.map.needsUpdate=true
    }
    const total=layer.columns*layer.rows
    const i=reduced?0:Math.min(total-1,Math.floor(total*curveValue(layer.frames,age/layer.life)))
    material.map.offset.set(i%layer.columns/layer.columns,1-(1+Math.floor(i/layer.columns))/layer.rows)
    if(!scene.isScene)material.alphaMap=material.map
  }
  const basic=Object.entries(low?tracks.basic.eco:tracks.basic.standard)
  const tail=new T.Vector3(),right=new T.Vector3(),normal=new T.Vector3(),basis=new T.Matrix4()
  function bolt(x,y,z,age,distance,camera,dx,dy,dz,size,opacity,reduced){
    tail.set(-dx,-dy,-dz).normalize()
    if(!tail.lengthSq())tail.set(0,0,-1)
    normal.set(0,0,1).applyQuaternion(camera)
    right.crossVectors(tail,normal)
    if(right.lengthSq()<1e-8)right.set(1,0,0).applyQuaternion(camera)
    normal.crossVectors(right.normalize(),tail)
    basis.makeBasis(right,tail,normal)
    for(const [key,layer] of basic){
      // A retreating target can extend travel beyond the prefab lifetime.
      const t=Math.min(age,layer.life*layer.opacity.at(-2)[0])
      const frame=particleFrame(layer,t)
      if(!frame)continue
      const mesh=pools[key].take(opacity*frame.alpha*layer.tint[3]*layer.gain)
      const width=frame.width*size
      const length=Math.min(width*Math.abs(layer.stretch),Math.max(distance,.55*size))
      mesh.position.set(x,y,z)
      mesh.quaternion.setFromRotationMatrix(basis)
      mesh.scale.set(width,length,1)
      mesh.material.color.setRGB(...frame.rgb.map((v,j)=>v*layer.tint[j]*layer.gain/255),T.SRGBColorSpace)
      if(key==='ray')tile(mesh,layer,t,reduced)
      else if(!scene.isScene)mesh.material.alphaMap=halo
    }
  }
  function oak(point,yaw,age,distance,size,reduced,stage=false,roll=0){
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
      if(key==='ray')tile(mesh,layer,age,reduced)
      mesh.material.color.setRGB(...frame.rgb.map(v=>v/255),T.SRGBColorSpace)
    }
  }
  return {pools,oak,bolt}
}

export async function yuPools(scene,quality){
  const loader=new T.TextureLoader()
  const base=fetch('assets/consort-yu.json').then(r=>r.json())
  const [data,tracks,vault,protection,light,glow,ray,halo,line]=await Promise.all([
    base,
    fetch('assets/oak.json').then(r=>r.json()),
    base.then(data=>vaultLayers(scene,data,quality==='eco',loader)),
    base.then(data=>windLayers(scene,data,quality==='eco',loader)),
    ...['bow-light','luban-glow','oak-ray','meteor-impact','oak-trail']
      .map(k=>loader.loadAsync('assets/'+k+'.png'))
  ])
  const pools={vault,protection}
  for(const [name,map] of Object.entries({glow,wake:light,hit:light})){
    pools[name]=effectPool(scene,data[name],map,{color:0x93ffac,blending:T.AdditiveBlending})
  }
  return boltLayers(scene,pools,tracks,ray,halo,line,quality==='eco')
}

export async function yuEffects(scene,game,camera){
  const {pools,oak,bolt}=await yuPools(scene,game.settings?.quality)
  function place(name,p,height,yaw,size,opacity,pitch=-Math.PI/2){
    const m=pools[name].take(opacity)
    m.position.set(p.x,height,p.y)
    m.rotation.set(pitch,yaw,0,'YXZ')
    m.scale.setScalar(size)
    return m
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
      else bolt(s.x,rangedHeight(s),s.y,s.travel/s.speed,s.travel,camera.quaternion,
        s.v.x-s.x,rangedRise(s),s.v.y-s.y,1,1,reduced)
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
