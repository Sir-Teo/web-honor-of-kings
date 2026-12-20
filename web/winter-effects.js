import {rangedHeight,rangedRise} from './ranged.js'
import {effectPool,sample} from './effect-pool.js'
import * as T from './lib/three.module.min.js'
import {inSight} from './vision.js'
import {winterInterval,winterPulses} from './zhaojun.js'
import {particleFrame} from './particle-frame.js'

// The final two frames hold at ground level. Align first contact with damage.
export function fallPhase(age,fall){
  const contact=fall.rows.length-2
  const n=Math.floor((age+contact/fall.rate+1e-9)/winterInterval)
  if(n<0||n>=winterPulses)return null
  const dt=age-n*winterInterval
  if(dt>.14)return null
  const frame=Math.max(0,Math.min(contact,contact+dt*fall.rate))
  const i=Math.floor(frame),a=fall.rows[i],b=fall.rows[i+1]
  const sample=j=>a[j]+(b[j]-a[j])*(frame-i)-fall.rows[contact][j]
  return {height:sample(1),depth:sample(2),scale:Math.min(1,1-dt/.14),pulse:n}
}

export function dropShard(mesh,fall,phase,x,z,size,travel){
  const angle=phase.pulse*2.4
  mesh.position.set(x+Math.sin(angle)*phase.depth*travel,phase.height*travel,z+Math.cos(angle)*phase.depth*travel)
  mesh.quaternion.fromArray(fall.rotation)
  mesh.rotateOnWorldAxis(up,angle)
  mesh.scale.setScalar(size*phase.scale)
  // Anchor the point of the tilted shard to the sampled path.
  mesh.translateY(1.338726*mesh.scale.y)
}
const up=new T.Vector3(0,1,0)

export async function winterPools(scene,withShield=true){
  const loader=new T.TextureLoader()
  const [data,boltMap,iceMap,frost,trail,glow,rim]=await Promise.all([
    fetch('assets/winter.json').then(r=>r.json()),
    loader.loadAsync('assets/winter-bolt.png'),loader.loadAsync('assets/winter-ice.png'),
    loader.loadAsync('assets/frost.png'),loader.loadAsync('assets/kaizer-trail.png'),
    withShield&&loader.loadAsync('assets/level-glow_shan.png'),
    withShield&&loader.loadAsync('assets/winter-rim.png')
  ])
  const bolts=effectPool(scene,data.bolt,boltMap,{blending:T.AdditiveBlending})
  const ice=effectPool(scene,data.ice,iceMap,{opacity:.82})
  const pools={bolts,ice}
  for(const name of ['burst','storm','cage'])pools[name]=effectPool(scene,data[name],frost,{color:0x95e7ff})
  for(const name of ['wind','spiral'])pools[name]=effectPool(scene,data[name],trail,{blending:T.AdditiveBlending})
  if(withShield){
    const add={blending:T.AdditiveBlending}
    rim.wrapS=rim.wrapT=T.RepeatWrapping
    pools.boundary=effectPool(scene,data.warning.model,rim,add)
    pools.ring=effectPool(scene,data.shatter.ring.model,trail,add)
    pools.flash=effectPool(scene,data.shatter.flash.model,glow,add)
  }
  return {pools,fall:data.fall,frost,shatter:data.shatter,warning:data.warning}
}

// Normalize the prefab's stationary ring to the actual spell radius. Its
// second emitter contracts independently and expires before the freeze.
export function winterBoundary(place,warning,x,z,r,age,storm,enemy,pitch=-Math.PI/2){
  if(!storm&&!enemy)return
  const base=storm?(enemy?'enemy':'ally'):'danger'
  const scale=2*r/warning[base].width[0][1]
  function ring(name){
    const frame=particleFrame(warning[name],age)
    if(!frame)return
    const m=place('boundary',x,.2,z,scale*frame.width,frame.alpha,pitch)
    const [red,green,blue]=frame.rgb
    m.material.color.setRGB(red/255,green/255,blue/255,T.SRGBColorSpace)
  }
  ring(base)
  if(!storm)ring('contract')
}

export function prisonSpiral(place,warning,x,z,r,age,pitch=-Math.PI/2){
  const clip=warning.spiral
  const [sx,sy,ox,oy,red,green,blue,alpha]=sample(clip,age)
  if(alpha<=0)return
  const m=place('spiral',x,.2,z,r/3.272,clip.gain*alpha,pitch)
  const mat=m.material
  // Keep the pixels shared with the wind, but give each cast its own UVs.
  if(!m.userData.scroll){
    mat.map=mat.map.clone()
    m.userData.scroll=true
  }
  if(mat.alphaMap)mat.alphaMap=mat.map
  mat.map.repeat.set(sx,sy)
  mat.map.offset.set(ox,oy)
  mat.color.setRGB(red,green,blue,T.SRGBColorSpace)
}

// Both particles occupy the same plane. The ring mesh has a diameter of
// one and reaches size ten, so scale the whole pair to the damage radius.
export function shieldBreak(place,layers,x,z,r,age,pitch=-Math.PI/2){
  for(const key of ['ring','flash']){
    const frame=particleFrame(layers[key],age)
    if(!frame||!frame.width)continue
    const flash=key==='flash'
    const m=place(key,x,flash?.14:.18,z,frame.width*r/5,frame.alpha*(flash?.75:1),pitch)
    const [red,green,blue]=frame.rgb
    m.material.color.setRGB(red/255,green/255,blue/255,T.SRGBColorSpace)
  }
}

// The APK surfaces lie in XY, with relief along local Z. Fit each footprint
// to its gameplay radius and spin around that normal in both camera views.
export function winterSurface(place,name,x,z,r,age,k,pitch=-Math.PI/2){
  const draw=(key,scale,alpha,spin,height)=>{
    const mesh=place(key,x,height,z,r*scale,alpha*k,pitch)
    mesh.rotateZ(spin)
    return mesh
  }
  if(name==='storm'){
    draw('storm',.2,.24,age*.22,.09)
    draw('wind',.245,.96,-age*2.7,.12+r*.06)
  }else if(name==='cage'){
    draw('cage',.45,.49,-age*1.2,.12).scale.z*=1.4
  }else if(name==='burst'){
    draw('burst',.2,.56,age*1.6,.13)
  }
}

export async function winterEffects(scene,game){
  const {pools,fall,shatter,warning}=await winterPools(scene,game.heroes.some(u=>u.hero.id===152))
  const {bolts,ice}=pools
  function place(key,x,y,z,size,opacity,pitch){
    const m=pools[key].take(opacity)
    m.position.set(x,y,z)
    m.rotation.set(pitch,0,0)
    m.scale.setScalar(size)
    return m
  }
  const forward=new T.Vector3(-1,0,0),direction=new T.Vector3()
  return (hidden,visible,reduced,flight=game)=>{
    const t=game.time,team=game.player.team
    for(const shot of flight.shots){
      if(shot.launch||shot.u.hero?.id!==152||!visible(shot)||!inSight(game,shot,team))continue
      const dx=shot.v.x-shot.x,dy=shot.v.y-shot.y,d=Math.hypot(dx,dy)||1
      const offset=(shot.offset||0)*Math.min(.66,d*.27,shot.travel*.42)
      const mesh=bolts.take()
      mesh.position.set(shot.x-dy/d*offset,rangedHeight(shot)+offset*.48,shot.y+dx/d*offset)
      mesh.quaternion.setFromUnitVectors(forward,direction.set(dx,rangedRise(shot),dy).normalize())
      mesh.scale.setScalar(shot.ice?1.84:1.45)
    }
    for(const u of game.units){
      if(!(u.frozen>t)||hidden.has(u)||!visible(u))continue
      const size=(u.hero?1:.64)*Math.min(1,(u.frozen-t)*6)
      winterSurface(place,'cage',u.x,u.y,1.2*size,t-u.frozen,1)
      for(let i=0;i<5;i++){
        const a=i*2*Math.PI/5,mesh=ice.take()
        mesh.position.set(u.x+.62*Math.sin(a)*size,.7*size,u.y+.62*Math.cos(a)*size)
        mesh.rotation.set(.27,a,0,'YXZ')
        mesh.scale.set(1.6*size,(i%2?1.45:1.1)*size,1.6*size)
      }
    }
    for(const f of game.fx){
      if(!(f.iceBurst||f.shatter||f.kind==='prison'||f.kind==='winter')||!visible(f.p)||!inSight(game,f.p,team))continue
      const age=t-f.start,a=age/f.duration
      if(f.shatter){
        if(!reduced)shieldBreak(place,shatter,f.p.x,f.p.y,f.r,age)
        continue
      }
      if(f.iceBurst){
        winterSurface(place,'burst',f.p.x,f.p.y,f.r*(.6+.4*Math.min(1,a*3)),age,1-a)
        continue
      }
      if(f.kind==='prison'){
        if(f.team==null)continue
        prisonSpiral(place,warning,f.p.x,f.p.y,f.r,age)
        winterBoundary(place,warning,f.p.x,f.p.y,f.r,age,false,f.team!==team)
        continue
      }
      if(f.caster.life!==f.life)continue
      winterBoundary(place,warning,f.p.x,f.p.y,f.r,age,true,f.caster.team!==team)
      winterSurface(place,'storm',f.p.x,f.p.y,f.r,age,Math.min(1,(1-a)*10))
      const phase=fallPhase(t-f.start,fall)
      if(!phase)continue
      const landed=f.pulse===phase.pulse
      const candidates=landed?f.impacts:game.enemies(f.caster,f.r,f.p)
      for(const point of candidates){
        const u=landed?point.unit:point
        if(!u.hp||hidden.has(u)||!visible(point)||u.kind==='tower'||u.kind==='base'||u.invulnerable>t)continue
        const mesh=ice.take()
        dropShard(mesh,fall,phase,point.x,point.y,u.hero||u.boss?1.05:.7,1)
        mesh.scale.x*=1.5
        mesh.scale.z*=1.5
      }
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
