import * as T from './lib/three.module.min.js'
import {effectPool,impactSprites,sample} from './effect-pool.js'
import {particleFrame,curveValue} from './particle-frame.js'
import {inSight} from './vision.js'
import {shieldData} from './shield-effects.js'

// Keep the same sampled particle paths on both renderers. Resolve the
// random ranges once, independently of the simulation's combat RNG.
function sparks(layer){
  const items=[]
  const mix=([a,b],k)=>a+(b-a)*k
  for(let i=0;i<layer.count+layer.duration*layer.rate;i++){
    const seed=(i*.618034+.38)%1
    const yaw=2*Math.PI*seed
    const angle=(.35+.65*seed)*layer.angle*Math.PI/180
    items.push({...layer,
      at:layer.delay+(i<layer.count?0:(i-layer.count+1)/layer.rate),
      life:mix(layer.life,seed),speed:mix(layer.speed,1-seed),spin:mix(layer.spin,seed),
      width:layer.widths[0],mix:seed,size:mix(layer.size,(3*seed)%1),radius:layer.radius*Math.sqrt(seed),
      dx:Math.cos(yaw),dz:Math.sin(yaw),rise:Math.cos(angle),spread:Math.sin(angle)})
  }
  return items
}

function distance(p,t){
  if(p.speed<=p.limit)return p.speed*t
  // Integrate the excess speed damped toward the limit at 60 Hz.
  const k=1-p.damp
  return p.limit*t+(p.speed-p.limit)*(1-k**(60*t))/(60*p.damp)
}

export async function disruptEffects(scene,game,tex){
  const [layers,{models,tower},band,streak,light,icon]=await Promise.all([
    fetch('assets/disrupt.json').then(r=>r.json()),
    shieldData(),
    ...['healing-band','healing-streak','song-flash','skills/common-disrupt'].map(tex)
  ])
  const masks={lizi_zhezhao:band,lizi_baohu01:streak,lizi_baohu02:band}
  const pools={}
  for(const [key,map] of Object.entries(masks)){
    map.wrapS=map.wrapT=T.RepeatWrapping
    const {mesh}=key==='lizi_zhezhao'?models.wall:models.guard
    pools[key]=effectPool(scene,{...mesh,name:key},map,{blending:T.AdditiveBlending})
  }
  for(const key of ['lizi_guanq_02','lizi_bao','lizi_01','lizi_02'])
    pools[key]=impactSprites(scene,key,light,true)
  const marker=impactSprites(scene,'Disrupt · Disabled',icon,false)
  const embers={lizi_01:sparks(layers.lizi_01),lizi_02:sparks(layers.lizi_02)}
  function tint(part,frame,factor){
    const [r,g,b]=frame.rgb
    part.material.color.setRGB(r/255,g/255,b/255,T.SRGBColorSpace)
    part.material.opacity=frame.alpha*factor
  }
  function shield(d,age,reduced){
    const size=d.kind==='base'?1.48:1.2
    const [rimOffset,offset]=sample(tower,age)
    for(const key in masks){
      const layer=layers[key],local=age-layer.delay
      const frame=particleFrame(layer,local)
      if(!frame)continue
      const shell=pools[key].take(1),wall=key==='lizi_zhezhao'
      shell.position.fromArray(layer.position)
      shell.position.x+=d.x
      shell.position.z+=d.y
      shell.quaternion.fromArray(layer.rotation)
      shell.rotateZ(local*layer.spin)
      shell.scale.fromArray(layer.scale).multiplyScalar(size*frame.width)
      tint(shell,frame,wall?.38:.41)
      const mat=shell.material
      if(!shell.userData.scroll)shell.userData.scroll=mat.map=mat.map.clone()
      mat.map.repeat.set(wall?1:6,wall?2:1)
      mat.map.offset.set(wall?0:rimOffset,wall?offset:0)
    }
    for(const key of ['lizi_bao','lizi_guanq_02']){
      const layer=layers[key],local=age-layer.delay
      const frame=particleFrame(layer,local)
      if(!frame)continue
      const glow=pools[key].take()
      glow.position.set(d.x,layer.position[1],d.y+layer.position[2])
      glow.material.rotation=local*layer.spin
      glow.scale.setScalar(size*frame.width)
      tint(glow,frame,.8)
    }
    if(reduced||game.settings.quality==='eco')return
    for(const key in embers)for(const p of embers[key]){
      const t=age-p.at,frame=particleFrame(p,t)
      if(!frame)continue
      const length=distance(p,t),radius=(p.radius+length*p.spread)*size
      const sprite=pools[key].take()
      sprite.position.set(d.x+p.dx*radius,p.position[1]+length*p.rise,d.y+p.dz*radius)
      sprite.material.rotation=p.spin*t
      const width=T.MathUtils.lerp(frame.width,curveValue(p.widths[1],t/p.life),p.mix)
      sprite.scale.setScalar(width*p.size)
      tint(sprite,frame,.9)
    }
  }
  const end=layers.lizi_baohu01.life+layers.lizi_baohu01.delay
  const activePools=Object.values(pools)
  return (hidden,visible,reduced,ending)=>{
    const t=game.time
    if(!ending)for(const d of game.defenses){
      if(!(d.disabledBySpellUntil>t||d.fortifiedUntil>t)||!d.hp||hidden.has(d)||!visible(d)||!inSight(game,d,game.player.team))continue
      if(d.fortifiedUntil>t){
        // A repeat cast extends the steady middle without replaying the flash.
        const age=t-d.fortifiedAt,left=d.fortifiedUntil-t
        const phase=age+left<end?end*age/(age+left):left<.5?end-left:Math.min(age,end-.5)
        shield(d,reduced?1:phase,reduced)
      }
      if(d.disabledBySpellUntil>t&&d.stun>t){
        const badge=marker.take()
        badge.position.set(d.x,3.6,d.y)
        badge.scale.setScalar(d.kind==='base'?1.8:1.45)
        badge.material.depthTest=false
        badge.renderOrder=10
      }
    }
    marker.finish()
    for(const pool of activePools)pool.finish()
  }
}
