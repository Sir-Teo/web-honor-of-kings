import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {inSight} from './vision.js'
import {heartSpeed,heartFront} from './daji-timing.js'
import {dajiPoint} from './daji.js'
import {dajiMotion as motion} from './assets/daji-motion.js'
import {particleFrame} from './particle-frame.js'

export async function dajiPools(scene,quality){
  const loader=new T.TextureLoader()
  const low=quality==='eco'
  const [data,heart,blast,wake,arc,ring,glow]=await Promise.all([
    fetch('assets/daji.json').then(r=>r.json()),
    ...['heart','soul-blast','daji-wake',low?null:'daji-arc','swing-ring',low?null:'level-glow_shan']
      .map(k=>k&&loader.loadAsync('assets/'+k+'.png'))
  ])
  // Sample the center of the supplied heart sprite on the solid geometry.
  const pink=heart.clone()
  pink.repeat.set(.24,.22)
  pink.offset.set(.38,.4)
  pink.needsUpdate=true
  if(arc)arc.wrapS=arc.wrapT=T.RepeatWrapping
  const pools={}
  const maps={heart:pink,charm:pink,wave:blast,wake:low?null:wake,crest:wake,pulse:ring,
    burst:pink,cage:arc,ring,loop:ring,glow,swirl:blast,halo:heart}
  for(const [name,map] of Object.entries(maps)){
    if(!map)continue
    const solid=name==='heart'||name==='charm'
    const part=name==='ring'||name==='loop'||name==='glow'?data.crest:data[name]
    pools[name]=effectPool(scene,part,map,solid?
      {transparent:false,depthWrite:true}:{blending:T.AdditiveBlending})
  }
  return pools
}

export function heartTurn(charm,age,reduced){
  return reduced?0:motion[charm?'charm':'heart'].speed*age
}

function tint(mesh,frame){
  const [r,g,b]=frame.rgb
  mesh.material.color.setRGB(r/255,g/255,b/255)
  return mesh
}

// The same three emitters run on the preview stage and the battlefield.
// The pointed edge of bo_01 faces local -X. The crest plane's UV origin
// is on +Y. Orient both toward the same target, with the wake behind.
export function soulWave(place,age,scale,yaw,reduced){
  const wave=particleFrame(motion.wave,age)
  if(!wave)return
  const mesh=tint(place('wave',wave.width*scale,wave.alpha,-Math.PI/2,yaw+Math.PI),wave)
  mesh.scale.x*=1.35
  const crest=particleFrame(motion.crest,age)
  if(crest)tint(place('crest',crest.width*scale,crest.alpha*.88,-Math.PI/2,yaw-Math.PI/2),crest)
  if(reduced)return
  const wake=particleFrame(motion.wake,age)
  if(!wake)return
  for(let i=0;i<motion.wake.count;i++){
    const trail=place('wake',wake.width*scale,wake.alpha,-Math.PI/2,yaw+Math.PI)
    if(!trail)break
    tint(trail,wake)
    trail.scale.x*=.48
    if(i)trail.scale.z*=-1
  }
}

export async function dajiSpells(scene,game,camera){
  const pools=await dajiPools(scene,game.settings?.quality)
  function place(name,p,y,yaw,size,opacity,pitch=-Math.PI/2){
    const mesh=pools[name]?.take(opacity)
    if(!mesh)return
    mesh.position.set(p.x,y,p.y)
    mesh.rotation.set(pitch,yaw,0,'YXZ')
    mesh.scale.setScalar(size)
    return mesh
  }
  function wave(p,s,age,reduced){
    soulWave((key,size,alpha,pitch,yaw)=>place(key,p,p.height??1,yaw,size,alpha,pitch),
      age,s.width/(.816*2.5),-Math.atan2(s.dy,s.dx),reduced)
  }
  function charm(p,age,reduced){
    const ring=particleFrame(motion.ring,age)
    if(ring)tint(place('ring',p,.2,0,10*ring.width,ring.alpha),ring)
    const cage=pools.cage&&particleFrame(motion.cage,age)
    if(cage){
      const [sx,sy,x,y]=sample(motion.uv,reduced?0:age)
      for(let i=0;i<motion.cage.count;i++){
        const mesh=tint(place('cage',p,1.3,i*Math.PI,2*cage.width,cage.alpha*.84),cage)
        const m=mesh.material
        if(!mesh.userData.scroll)mesh.userData.scroll=m.map=m.map.clone()
        m.map.repeat.set(sx,sy)
        m.map.offset.set(x,y)
      }
    }
    const phase=reduced?.4:age%motion.loop.life
    const loop=particleFrame(motion.loop,phase)
    if(loop)tint(place('loop',p,.95,0,18*loop.width,loop.alpha),loop)
    const glow=!reduced&&pools.glow&&particleFrame(motion.glow,phase)
    if(glow){
      const m=tint(place('glow',p,.95,0,10*glow.width,glow.alpha),glow)
      m.quaternion.copy(camera.quaternion)
    }
  }
  return (hidden,visible,reduced,displayPoint,flight)=>{
    const t=game.time,seen=p=>visible(p)&&inSight(game,p,game.player.team)
    for(const s of flight.dajiShots){
      if(!seen(s))continue
      if(!s.i){
        wave(dajiPoint(s,flight.time,1),s,s.age,reduced)
        continue
      }
      const big=s.i===1,age=flight.time-s.start
      const travelled=age*heartSpeed(s.i)
      const d=hidden.has(s.target)?0:Math.max(0,Math.hypot(s.target.x-s.x,s.target.y-s.y)-heartFront(s.i))
      const lift=Math.sin(Math.PI*travelled/(travelled+d||1))
      const p=dajiPoint(s,flight.time,1.45+lift*(big?.5:.65+.27*(s.order%3)))
      const name=big?'charm':'heart'
      const mesh=place(name,p,p.height,0,motion[name].size*(big?1.25:2))
      mesh.quaternion.copy(camera.quaternion)
      const turn=heartTurn(big,age,reduced)
      mesh.rotateZ(turn)
      mesh.rotateX(-Math.PI/2)
      const halo=place('halo',p,p.height,0,big?35:26,.85)
      halo.quaternion.copy(camera.quaternion)
      halo.rotateZ(turn)
    }
    for(const e of game.units){
      if(!(e.charmEnd>t&&e.stun>t&&e.captivated>t)||hidden.has(e)||!visible(e))continue
      charm(displayPoint(e),flight.time-(e.charmAt??e.stunStart??t),reduced)
    }
    for(const f of game.fx){
      if(f.kind!=='heartHit'&&f.kind!=='soulFade'||!seen(f.p))continue
      const age=flight.time-f.start
      if(age<0||age>=f.duration)continue
      if(f.kind==='soulFade'){
        wave(f.p,f,age,reduced)
      }else if(f.spell===0){
        // The prefab delays its burst relative to casting. Our clock begins
        // on the actual hit, even if the target is at point-blank range.
        const pulse=particleFrame(motion.pulse,age)
        if(pulse)tint(place('pulse',f.p,.25,0,pulse.width,pulse.alpha),pulse)
        const burst=particleFrame(motion.burst,age)
        if(burst){
          const mesh=tint(place('burst',f.p,1.43,0,burst.width,burst.alpha),burst)
          mesh.quaternion.copy(camera.quaternion)
        }
      }else{
        const a=age/f.duration
        place('swirl',f.p,.65,reduced?0:a*5,f.r*(.5+.5*a)/.07,1-a)
      }
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
