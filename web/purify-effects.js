import * as T from './lib/three.module.min.js'
import {commonSkills} from './common.js'
import {effectPool} from './effect-pool.js'
import {particleBatch} from './particle-batch.js'
import {curveValue,linearValue,particleAngle,particleFrame} from './particle-frame.js'

export async function purifyEffects(scene,game,camera,buffs){
  const loader=new T.TextureLoader()
  const map=name=>loader.loadAsync('assets/purify-'+name+'.png')
  const [{arc},...layers]=await Promise.all([buffs,fetch('assets/purify.json').then(r=>r.json()),
    map('arc'),map('glow'),map('flash'),game.settings.quality!=='eco'&&map('spark')])
  return purifyBatches(scene,game,camera,arc,...layers)
}

const mix=T.MathUtils.lerp
// Generate stable birth parameters once. A paused or rewound match can
// sample any particle directly without advancing a random stream.
function particles(layer){
  let seed=321
  function pick([a,b]=[0,1]){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return mix(a,b,seed/4294967296)
  }
  const count=Math.min(layer.limit,layer.burst+Math.floor(layer.span*layer.rate))
  return Array.from({length:count},(_,i)=>{
    const birth=layer.delay+Math.max(0,i+1-layer.burst)/layer.rate
    const tint=pick(),start=layer.start[0].map((v,j)=>mix(v,layer.start[1][j],tint)*layer.tint[j])
    const p={birth,start,life:pick(layer.life),size:pick(layer.size),angle:pick(layer.angle),blend:pick()}
    if(layer.spin)return {...p,tilt:pick(layer.tilt)}
    const y=pick([-1,1]),yaw=pick()*Math.PI*2,r=Math.sqrt(1-y*y)
    const cell=(layer.first+pick(layer.tile))%1
    return {...p,x:r*Math.sin(yaw),y,z:r*Math.cos(yaw),speed:pick(layer.speed),
      tile:Math.floor(cell*layer.rows*layer.columns)}
  })
}

export function purifyBatches(scene,game,camera,geometry,{arc,glow,flash,spark},ice,halo,flare,sheet){
  const arcs=effectPool(scene,geometry,ice,{blending:T.AdditiveBlending,depthTest:arc.depthTest})
  const batch=(name,map,layer,capacity)=>particleBatch(scene,'Purify '+name,map,
    {additive:true,depthTest:layer.depthTest,capacity})
  const lights=batch('glow',halo,glow,2),flashes=batch('flash',flare,flash,2)
  const sparks=sheet?batch('sparks',sheet,spark,40):null
  const blades=particles(arc),motes=sparks&&particles(spark)
  const center=new T.Vector3(),rgb=[0,0,0]
  const decay=-60*Math.log1p(-spark.dampen)

  function light(pool,layer,age){
    const f=particleFrame(layer,age-layer.delay)
    if(!f)return
    center.x+=layer.position[0]
    for(let i=0;i<3;i++)rgb[i]=f.rgb[i]*layer.tint[i]
    // Two additive lights overlap the hero. Preserve the silhouette in SDR.
    pool.add(center,camera.quaternion,f.width,f.height,0,rgb,.55*f.alpha*layer.tint[3])
    center.x-=layer.position[0]
  }

  function burst(x,y,z,age){
    center.set(x,y+glow.position[1],z)
    light(lights,glow,age)
    light(flashes,flash,age)
    for(const p of blades){
      const elapsed=age-p.birth,t=elapsed/p.life
      if(t<0||t>=1)continue
      const mesh=arcs.take(p.start[3]*linearValue(arc.opacity,t))
      mesh.position.set(x,y+arc.position[1],z)
      mesh.scale.fromArray(arc.scale).multiplyScalar(p.size*curveValue(arc.width,t))
      const angle=mix(particleAngle(p,elapsed,arc.spin[0]),particleAngle(p,elapsed,arc.spin[1]),p.blend)
      mesh.quaternion.fromArray(arc.rotation)
      mesh.rotateZ(angle)
      mesh.rotateX(p.tilt)
      for(let i=0;i<3;i++)rgb[i]=p.start[i]*linearValue(arc.color,t,i+1)
      mesh.material.color.setRGB(...rgb,T.SRGBColorSpace)
    }
    if(!sparks)return
    for(const p of motes){
      const elapsed=age-p.birth,t=elapsed/p.life
      if(t<0||t>=1)continue
      const size=p.size*mix(curveValue(spark.width[0],t),curveValue(spark.width[1],t),p.blend)
      // Integrate the damped radial speed and approximate noise with a
      // smooth offset, zero at birth, so a seek never leaves stray sparks.
      const r=spark.radius+spark.terminal*elapsed+(p.speed-spark.terminal)*(1-Math.exp(-decay*elapsed))/decay
      const drift=curveValue(spark.strength,t)*Math.sin(spark.scroll*elapsed)
      const phase=p.angle+r*spark.frequency
      center.set(x+p.x*r+drift*Math.cos(phase),y+spark.position[1]+p.y*r,z+p.z*r+drift*Math.sin(phase))
      for(let i=0;i<3;i++)rgb[i]=255*p.start[i]*linearValue(spark.color,t,i+1)
      sparks.add(center,camera.quaternion,size,size,p.angle,rgb,p.start[3]*linearValue(spark.opacity,t),
        p.tile,spark.columns,spark.rows)
    }
  }

  return (hidden,visible,point,reduced,elevation)=>{
    for(const u of game.heroes){
      if(u.common!=='cleanse'||!u.hp||hidden.has(u)||!visible(u))continue
      const left=u.purifyUntil-game.time,age=commonSkills.cleanse.duration-left
      if(!(left>1e-8&&age>=-1e-8))continue
      const {x,y:z}=point(u),y=elevation(u,game.time)
      if(!reduced)burst(x,y,z,Math.max(0,age))
      // Carry the immunity cue beyond the short mobile burst. Reduced
      // motion uses only these stationary arcs for the entire window.
      const gain=Math.min(1,left*5,reduced?1:Math.max(0,(age-.25)*3))
      if(gain>0)for(let i=0;i<2;i++){
        const mesh=arcs.take(.56*gain)
        mesh.position.set(x,y+arc.position[1],z)
        mesh.scale.setScalar(2.4)
        mesh.rotation.set(0,i*Math.PI,0)
        mesh.material.color.set(0x72edff)
      }
    }
    arcs.finish()
    lights.finish()
    flashes.finish()
    sparks?.finish()
  }
}
