import {drawLayers} from './yu-oak.js'
import {windLayers} from './yu-winds.js'
import {windsDuration} from './traits.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {rangedHeight,rangedRise,rangedPoint} from './ranged.js'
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
  const textures=new T.TextureLoader(),images=new Map()
  // The smoke material appears in both skills with different UV tiling.
  // Share the decoded image while keeping the texture matrices independent.
  const loader={loadAsync(url){
    if(images.has(url))return images.get(url).then(map=>map.clone())
    const pending=textures.loadAsync(url)
    images.set(url,pending)
    return pending
  }}
  const base=fetch('assets/consort-yu.json').then(r=>r.json())
  const oak=fetch('assets/oak.json').then(r=>r.json())
  const low=quality==='eco'
  const [tracks,vault,protection,draw,ray,halo,line]=await Promise.all([
    oak,
    base.then(data=>vaultLayers(scene,data,low,loader)),
    base.then(data=>windLayers(scene,data,low,loader)),
    Promise.all([base,oak]).then(([data,tracks])=>drawLayers(scene,data,tracks,low,loader)),
    ...['oak-ray','meteor-impact','oak-trail'].map(k=>loader.loadAsync('assets/'+k+'.png'))
  ])
  return boltLayers(scene,{vault,protection,draw},tracks,ray,halo,line,low)
}

export async function yuEffects(scene,game,camera){
  const {pools,oak,bolt}=await yuPools(scene,game.settings?.quality)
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
        const p=oakCharge(displayPoint(u),v,age)
        pools.draw.charge(age,p,Math.atan2(v.x,v.y),camera.quaternion,.82,reduced)
      }
      if(u.vault?.impact){
        const a=u.vault,age=flight.time-a.start,p=displayPoint(u)
        pools.vault.jump(age-vaultContact,p.x,p.y,Math.atan2(u.face.x,u.face.y),camera.quaternion,reduced)
        if(seen(a.impact))pools.vault.contact(age,a.impact.x,a.impact.y,reduced)
      }
    }
    for(const b of flight.oakBolts){
      const age=b.distance/oakSpeed,yaw=Math.atan2(b.v.x,b.v.y)
      // A missile entering vision must not reveal a concealed muzzle.
      if(age<.3&&b.origin&&!hidden.has(b.u)&&seen(b.origin)){
        const p=oakCharge(b.origin,b.v,oakRelease)
        pools.draw.release(age,p,b.origin,yaw,camera.quaternion,.82,reduced)
      }
      if(seen(b))oak(oakPoint(b),yaw,age,oakTail(game,b),.82,reduced)
    }
    for(const s of flight.shots){
      if(s.u.hero?.id!==174||s.launch||!seen(s))continue
      if(s.yuBolt)pools.vault.flying(s,flight.time,camera.quaternion,reduced,seen)
      else{
        const p=rangedPoint(s)
        bolt(p.x,rangedHeight(s),p.y,s.travel/s.speed,s.travel,camera.quaternion,
          s.v.x-p.x,rangedRise(s),s.v.y-p.y,1,1,reduced)
      }
    }
    for(const f of game.fx){
      if(f.kind!=='yuHit'||contacts?.has(f.contactKey)||!seen(f.p))continue
      if(f.bowHeight!=null){
        pools.vault.hit(f,flight.time,camera.quaternion,reduced,seen)
        continue
      }
      pools.vault.impact(flight.time-f.start,f.p.x,f.p.y,camera.quaternion,reduced)
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
