import * as T from './lib/three.module.min.js'
import {effectPool,spriteTile} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'
import {windBloom,windWarning,windHit,windEnd} from './qiao-timing.js'

// Stable samples of Unity's random ranges. Evaluate from the cast clock so
// scrubbing a replay, skipping a frame or opening a preview gives the same
// petals. The emitter is stationary, even if the caster walks away.
function petalTrack(data){
  const rows=[]
  const between=([a,b],f)=>a+(b-a)*f
  for(let i=1;i/data.rate<data.duration;i++){
    const start=i/data.rate
    if(rows.length>=data.limit&&start<rows.at(-data.limit).end)continue
    const f=i*.61803399%1
    const life=between(data.life,f)
    rows.push({...data,start,end:start+life,life,angle:i*2.399963,
      spin:between(data.spin,i*.47%1),size:between(data.size,i*.73%1),
      speed:between(data.speed,i*.37%1),distance:Math.sqrt(f)*data.radius})
  }
  return rows
}

export function breezeLayers(scene,pools,plane,data,maps,stage,low){
  const {breeze:b}=data
  const add={blending:T.AdditiveBlending,forceSinglePass:true}
  pools.wind=effectPool(scene,data.wind,maps.wind,add)
  pools.spiral=effectPool(scene,data.spiral,maps.spiral,add)
  pools.windFlower=effectPool(scene,{...plane,name:'dishang_fazhen'},maps.flower,add)
  const flower=low?b.flowerLow:b.flower,spiral=low?b.spiralLow:b.spiral
  let petals,redPetals
  if(!low){
    if(maps.warning)pools.warning=effectPool(scene,data.warning,maps.warning,add)
    if(maps.light)pools.windLight=effectPool(scene,{...plane,name:'guangshu01'},maps.light,add)
    if(maps.petals){
      pools.windPetals=effectPool(scene,{...plane,name:'dishang_huaban'},maps.petals,{forceSinglePass:true})
      petals=petalTrack(b.petals)
      redPetals=petalTrack(b.redPetals)
    }
  }
  const floor=stage?-1.25:-Math.PI/2
  function show(pool,layer,t,x,z,scale,reduced,flat=false,gain=1){
    if(!pool)return
    const age=Math.abs(t-layer.delay)<1e-8?0:t-layer.delay
    if(age+1e-8>=layer.life)return
    const frame=particleFrame(layer,age)
    if(!frame)return
    const m=pool.take(frame.alpha*gain)
    m.material.color.setRGB(frame.rgb[0]/255,frame.rgb[1]/255,frame.rgb[2]/255,T.SRGBColorSpace)
    const angle=layer.angle+(reduced?0:age*layer.spin)
    m.position.set(x,Math.max(.08,layer.height*scale),z)
    if(flat)m.rotation.set(floor,0,angle)
    else m.rotation.set(0,-angle,0)
    m.scale.setScalar(frame.width*scale)
    if(stage&&flat)m.material.alphaMap=m.material.map
  }

  pools.wind.draw=(time,x,z,scale,enemy,reduced)=>{
    if(time<windWarning||time>=windEnd)return
    const tell=time-windWarning,impact=time-windBloom
    // S2B2 plays before the knock-up. Only the enemy version includes
    // the red circle. The UI separately marks the exact collision radius.
    if(time<windHit)show(pools.wind,enemy?b.danger:b.rim,tell,x,z,scale*.7,reduced)
    if(!low){
      if(enemy)show(pools.warning,b.warning,tell,x,z,scale,reduced,true)
      if(!reduced){
        if(enemy)show(pools.windLight,b.flare,tell,x,z,scale,false,true,.55)
        show(pools.windLight,b.light,impact,x,z,scale,false,true,.55)
        if(petals)for(const p of enemy?redPetals:petals){
          if(tell<p.start)break
          const age=tell-p.start,frame=particleFrame(p,age)
          if(!frame)continue
          const m=pools.windPetals.take(frame.alpha)
          const angle=p.angle+age*p.spin,d=(p.distance-age*p.speed)*scale
          m.position.set(x+Math.cos(angle)*d,(p.height+age*p.speed)*scale,z+Math.sin(angle)*d)
          m.rotation.set(stage?-.48:-.85,0,angle)
          m.scale.setScalar(frame.width*p.size*scale)
          spriteTile(m,maps.petals,p,age,false,false)
        }
      }
    }
    // The main prefab is attached 100 ms after release. Its ground
    // flower starts immediately and the funnel's own delay ends at impact.
    // Limit additive buildup where both sides of the funnel overlap the
    // floor sprites. Keep the warning ring at full intensity.
    show(pools.windFlower,flower,impact,x,z,scale,reduced,true,.8)
    show(pools.spiral,spiral,impact,x,z,scale,reduced,false,.4)
  }
}
