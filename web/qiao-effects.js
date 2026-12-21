import {fanRelease,fanSpeed,stormDuration,meteorHit} from './qiao-timing.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'
import {shape} from './aim.js'
import {bloomTrail,stormLayers} from './meteor-storm.js'
import {fanMotion} from './assets/fan-motion.js'
import {fanOrigin} from './assets/shot-origins.js'
import {fanTrail} from './fan-trail.js'

export async function qiaoPools(scene,stage=false,quality){
  const loader=new T.TextureLoader()
  const [data,fan,glow,light,flower,meteor,trailMask,storm]=await Promise.all([
    fetch('assets/xiao-qiao.json').then(r=>r.json()),
    ...['blossoming-fan','soul-blast','kaizer-trail','storm-flower'].map(k=>loader.loadAsync('assets/'+k+'.png')),
    loader.loadAsync('assets/meteor.png'),
    quality!=='eco'&&loader.loadAsync('assets/fan-trail.png'),
    Promise.all([
      fetch('assets/meteor-storm.json').then(r=>r.json()),
      ...['trail','impact','cast'].map(k=>loader.loadAsync('assets/meteor-'+k+'.png'))
    ]).catch(()=>null)
  ])
  for(const map of [light,glow])map.wrapS=map.wrapT=T.RepeatWrapping
  const pools={}
  for(const [name,map] of Object.entries({fan,spiral:glow,wind:light,warning:glow})){
    pools[name]=effectPool(scene,data[name],map,name==='fan'?{transparent:false,depthWrite:true}:{blending:T.AdditiveBlending})
  }
  // Spell03 supplies a particle texture without a mesh. Lay it on the ground.
  const plane=new T.PlaneGeometry()
  const sprite={position:plane.attributes.position.array,
    uv:plane.attributes.uv.array,index:Array.from(plane.index.array)}
  if(trailMask)pools.fanWake=effectPool(scene,{...sprite,name:'zhongxin01'},trailMask,{blending:T.AdditiveBlending})
  pools.meteor=effectPool(scene,{...sprite,name:'meteor'},meteor,{blending:T.AdditiveBlending})
  pools.flower=effectPool(scene,{...sprite,name:'huazhen_xjj_02_1'},flower,{blending:T.AdditiveBlending,color:0xff8add})
  if(storm){
    const [track,trail,impact,cast]=storm
    stormLayers(scene,pools,sprite,track,{trail,impact,cast,flower},stage)
  }
  return pools
}

function drawTrail(pool,stage){
  if(!pool)return
  const sample=fanTrail()
  return (owner,age,blade)=>{
    sample(owner,age,blade?.position,(p,frame,angle)=>{
      const particle=pool.take(frame.alpha)
      particle.position.set(p.x,p.y-.04,p.z)
      particle.scale.setScalar(frame.width*blade.scale.x/fanMotion.size)
      particle.rotation.set(stage?-.72:-Math.PI/2,0,stage?-angle:angle)
      particle.material.color.setRGB(...frame.rgb.map(n=>n/255),T.SRGBColorSpace)
      if(stage)particle.material.alphaMap=particle.material.map
    })
  }
}

export async function qiaoEffects(scene,game){
  const pools=await qiaoPools(scene,false,game.settings?.quality)
  const trail=drawTrail(pools.fanWake,false)
  const storm=pools.meteor,scale=1/1.11
  const blooms=storm.track&&bloomTrail(storm.track.bloom)
  function place(name,p,y,yaw,size,opacity){
    const mesh=pools[name].take(opacity)
    mesh.position.set(p.x,y,p.y)
    mesh.rotation.set(name==='spiral'||name==='wind'?0:-Math.PI/2,yaw,0,'YXZ')
    mesh.scale.setScalar(size)
    return mesh
  }
  function draw(hidden,visible,reduced,displayPoint,flight){
    const t=game.time,seen=p=>visible(p)&&inSight(game,p,game.player.team)
    for(const u of game.heroes){
      if(u.hero.id!==106)continue
      const f=flight.fans.get(u)
      if(f){
        const angle=reduced?0:-f.age*fanMotion.spin
        const blade=place('fan',f,f.height,angle,fanMotion.size*1.25)
        blade.rotation.x=0
        blade.castShadow=true
        trail?.(u,f.age,reduced?null:blade)
      }else trail?.(u,0,null)
      if(u.meteorUntil>t&&!hidden.has(u)&&visible(u)){
        const left=u.meteorUntil-t
        const fade=Math.min(1,(stormDuration-left)*4,left*3)
        const origin=displayPoint(u)
        place('flower',origin,.12,left*.4,shape(u.hero,2).reach*2,.28*fade)
        storm.cast?.(stormDuration-left,origin.x,origin.y,scale,Math.atan2(u.face.x,u.face.y),reduced)
        blooms?.(u,reduced?null:stormDuration-left,(p,age)=>{
          if(seen(p))storm.bloom(age,p.x,p.y,scale,p.angle)
        },origin)
      }else blooms?.(u,null)
    }
    for(const f of game.fx){
      if(f.kind==='meteor'&&storm.strike){
        const e=f.target
        if(e.hp&&e.life===f.life&&!hidden.has(e)&&seen(e)){
          const {x,y}=displayPoint(e)
          storm.strike(t-f.start,x,y,scale,0,reduced)
        }
        continue
      }
      if((f.kind!=='whirlwind'&&!f.flower)||!seen(f.p))continue
      const age=t-f.start,a=age/f.duration
      if(a<0||a>=1)continue
      if(f.flower){
        if(storm.strike)storm.strike(age+meteorHit,f.p.x,f.p.y,scale,0,reduced)
        else place('flower',f.p,.18,a*2,2*f.r*(.6+a),1-a)
        continue
      }
      const fade=Math.min(1,(1-a)*5)
      if(!f.active){
        place('warning',f.p,.18,age*4,2*f.r*(1-a),.9)
      }else{
        const vortex=place('spiral',f.p,.1,-age*6,f.r/6.7,.42*fade)
        vortex.scale.y=.5*Math.sin(Math.PI*a)
        place('wind',f.p,.28,age*6,f.r/2.44,fade)
      }
    }
    for(const pool of Object.values(pools))pool.finish()
  }
  draw.meteor=!!storm.strike
  return draw
}

// The hero viewer has no world target. Keep the fan inside the stage and
// blend its position with the animated hand at launch and catch.
export function previewFan(body,release,pools){
  const hand=body.getObjectByName('Bip001 Prop1'),point=new T.Vector3()
  const trail=drawTrail(pools.fanWake,true)
  return (time,aspect,reduced)=>{
    const elapsed=time-fanRelease,progress=elapsed*fanSpeed/(2*shape({id:106},0).reach)
    const flying=progress>=0&&progress<1
    release(flying)
    if(flying){
      const fan=pools.fan.take(),distance=1-Math.abs(2*progress-1)
      const [,,forward,side,height]=fanOrigin
      const reach=Math.min(1.2,aspect*.94)
      // The viewer reflects the local X axis and omits the 1.25 field scale.
      if(progress<.5)point.set(-side/1.25,height/1.25,forward/1.25)
      else body.worldToLocal(hand.getWorldPosition(point))
      fan.position.set(0,1.45,forward/1.25).lerp(point,Math.max(0,1-distance*3.75))
      fan.position.z+=reach*distance
      fan.rotation.set(.85,reduced?0:elapsed*fanMotion.spin,0)
      fan.scale.setScalar(Math.min(.68,aspect*.56))
      trail?.(body,elapsed,reduced?null:fan)
    }else trail?.(body,0,null)
  }
}
