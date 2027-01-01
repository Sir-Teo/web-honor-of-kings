import {roamingActions} from './assets/roaming-actions.js'
import {mirrorInterval,mirrorDuration} from './roaming.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {particleBatch} from './particle-batch.js'
import {particleFrame} from './particle-frame.js'

export async function mirrorEffects(scene,game,camera){
  const loader=new T.TextureLoader()
  const [layers,line,smoke,rays,light]=await Promise.all([
    fetch('assets/mirror-domain.json').then(r=>r.json()),
    ...['roam-line','roam-smoke','cudgel-ray','roam-glow'].map(key=>loader.loadAsync('assets/'+key+'.png'))
  ])
  const marks=mirrorBatches(scene,game,camera,layers,line,smoke,rays,light)
  const field=scanBatches(scene,game,camera,layers.scan,line,smoke,light)
  return (hidden,visible,point,reduced,time)=>{
    field(hidden,visible,point,reduced,time)
    marks(hidden,visible,point,reduced,time)
  }
}

export function mirrorBatches(scene,game,camera,{orbit,rise,glow},line,smoke,rays,light){
  const options={blending:T.AdditiveBlending,alphaMap:smoke}
  const rings=effectPool(scene,orbit.part,line,options)
  const shafts=effectPool(scene,{name:rise.name,position:[-.5,0,0,.5,0,0,-.5,1,0,.5,1,0],
    uv:[0,0,1,0,0,1,1,1],index:[0,1,2,2,1,3]},rays,options)
  const lights=particleBatch(scene,glow.name,light,{additive:true,capacity:16})
  const center=new T.Vector3()
  function scroll(map,uv,time){
    map.repeat.fromArray(uv)
    map.offset.x=uv[2]*time/20
  }
  function paint(mesh,layer,time){
    const m=mesh.material
    if(m.alphaMap===smoke){
      m.map=m.map.clone()
      m.alphaMap=smoke.clone()
      m.alphaMap.wrapS=m.alphaMap.wrapT=T.RepeatWrapping
      if(layer===orbit)m.map.wrapS=T.RepeatWrapping
    }
    m.color.fromArray(layer.tint).multiplyScalar(layer.level*layer.gain)
    // The rising rays use the stationary texture with the noise scrolling over it.
    scroll(m.map,layer===orbit?layer.uv0:layer.uv1,time)
    scroll(m.alphaMap,layer===orbit?layer.uv1:layer.uv0,time)
  }
  function halo(p,time,envelope){
    const t=time*glow.speed
    center.set(p.x,glow.height,p.y)
    for(let i=Math.floor(t*glow.rate);i>=0;i--){
      const age=t-i/glow.rate
      if(age>=glow.life)break
      const frame=particleFrame(glow,age)
      if(!frame)continue
      // Reconstruct each particle from its emission index, including after a seek.
      const size=frame.width*T.MathUtils.lerp(glow.minSize,1,(i+1)*.618034%1)
      const angle=T.MathUtils.lerp(...glow.angle,i*.414214%1)
      const tint=(i+1)*.732051%1
      for(let j=0;j<3;j++)frame.rgb[j]*=glow.tint[j]*glow.level*T.MathUtils.lerp(glow.minColor[j],1,tint)
      lights.add(center,camera.quaternion,size*glow.scale[0],size*glow.scale[1],angle,frame.rgb,
        frame.alpha*glow.tint[3]*envelope)
    }
  }
  return (hidden,visible,point,reduced,time=game.time)=>{
    for(const u of game.heroes){
      if(!u.hp||!(u.mirrorRevealedUntil>game.time)||hidden.has(u)||!visible(u))continue
      const age=time-u.mirrorRevealedAt
      if(!(age>=0))continue
      // Fit the fade to the remaining sight window. Late arrivals still
      // rotate at the same speed as heroes found by the opening pulse.
      const phase=reduced?.4:age/(u.mirrorRevealedUntil-u.mirrorRevealedAt)
      const ring=particleFrame(orbit,phase*orbit.life),shaft=particleFrame(rise,phase*rise.life)
      if(!ring||!shaft)continue
      const p=point(u),clock=reduced?0:age
      const mesh=rings.take(ring.alpha*orbit.tint[3])
      mesh.position.set(p.x,orbit.height,p.y)
      mesh.quaternion.fromArray(orbit.rotation).normalize()
      mesh.rotateZ(clock*orbit.spin)
      // Fit the spiral around the field rig's shoulders and weapon.
      mesh.scale.fromArray(orbit.scale).multiplyScalar(ring.width*1.65)
      paint(mesh,orbit,clock)
      const beam=shafts.take(shaft.alpha*rise.tint[3])
      beam.position.set(p.x,rise.height+rise.speed*clock,p.y)
      beam.scale.set(shaft.width*rise.scale[0]*1.65,shaft.height*rise.scale[1]*rise.stretch,1)
      paint(beam,rise,clock)
      if(!reduced)halo(p,clock,shaft.alpha)
    }
    rings.finish()
    shafts.finish()
    lights.finish()
  }
}

// The caster has a ground sweep, separate from each target's gold mark.
// Rebuild from the field deadline even for a miss or a backwards seek.
export function scanBatches(scene,game,camera,scan,line,smoke,light){
  const {part,edge,mist,flash,pool}=scan
  const scale=roamingActions.mirror.scale
  const options={blending:T.AdditiveBlending,alphaMap:smoke}
  const bands=effectPool(scene,part,line,options)
  const glows=particleBatch(scene,'chuyingjingshi',light,{additive:true,capacity:4})
  const center=new T.Vector3()
  function scroll(map,uv,t){
    map.repeat.fromArray(uv)
    map.offset.set(uv[2]*t/20,uv[3]*t/20)
  }
  function paint(layer,p,age,clock){
    const frame=particleFrame(layer,age)
    if(!frame||frame.width<=0)return
    const {rgb,width,alpha}=frame
    for(let i=0;i<3;i++)rgb[i]*=layer.tint[i]*layer.gain
    const opacity=alpha*layer.tint[3]
    if(!layer.rotation){
      center.set(p.x,layer.height,p.y)
      glows.add(center,camera.quaternion,width*scale,width*scale,0,rgb,opacity)
      return
    }
    const mesh=bands.take(opacity),m=mesh.material
    mesh.position.set(p.x,layer.height,p.y)
    mesh.quaternion.fromArray(layer.rotation)
    mesh.scale.setScalar(width*scale)
    if(m.map===line){
      m.map=line.clone()
      m.alphaMap=smoke.clone()
      for(const texture of [m.map,m.alphaMap]){
        texture.wrapS=texture.wrapT=T.RepeatWrapping
        texture.needsUpdate=true
      }
    }
    m.color.setRGB(rgb[0]/255,rgb[1]/255,rgb[2]/255)
    scroll(m.map,layer.uv0,clock)
    scroll(m.alphaMap,layer.uv1,clock)
  }
  return (hidden,visible,point,reduced,time=game.time)=>{
    for(const u of game.heroes){
      if(!u.hp||!(u.mirrorEnd>game.time)||hidden.has(u)||!visible(u))continue
      const elapsed=mirrorDuration-(u.mirrorEnd-time)
      if(elapsed< -1e-8||elapsed>=mirrorDuration)continue
      const age=Math.max(0,elapsed),p=point(u)
      const sample=reduced?.64:age,clock=reduced?0:age
      paint(mist,p,sample,clock)
      paint(edge,p,sample,clock)
      paint(pool,p,sample,clock)
      if(!reduced)paint(flash,p,age%mirrorInterval,clock)
    }
    bands.finish()
    glows.finish()
  }
}
