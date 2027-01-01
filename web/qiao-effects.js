import {fanRelease,fanSpeed,stormDuration,meteorHit,windHit,windWarning} from './qiao-timing.js'
import * as T from './lib/three.module.min.js'
import {groundEffects,effectPool} from './effect-pool.js'
import {inSight} from './vision.js'
import {shape} from './aim.js'
import {bloomTrail,stormLayers} from './meteor-storm.js'
import {fallingMeteor} from './meteor-contacts.js'
import {fanMotion} from './assets/fan-motion.js'
import {fanOrigin} from './assets/shot-origins.js'
import {breezeLayers} from './qiao-wind.js'
import {fanTrail} from './fan-trail.js'
import {attackLayers} from './qiao-shot.js'
import {rangedPoint,rangedHeight,rangedRise} from './ranged.js'

export async function qiaoPools(scene,stage=false,quality){
  const loader=new T.TextureLoader()
  const low=quality==='eco'
  const optional=name=>loader.loadAsync('assets/'+name+'.png').catch(()=>null)
  const impactMap=optional('meteor-impact')
  const [data,fan,glow,wind,flower,meteor,trailMask,petals,light,warning,storm]=await Promise.all([
    fetch('assets/xiao-qiao.json').then(r=>r.json()),
    ...['blossoming-fan','soul-blast','halberd-wind_MainTex2','storm-flower'].map(k=>loader.loadAsync('assets/'+k+'.png')),
    loader.loadAsync('assets/meteor.png'),
    optional('fan-trail'),
    !low&&optional('petals'),
    impactMap,
    !low&&optional('mech-band'),
    Promise.all([
      fetch('assets/meteor-storm.json').then(r=>r.json()),
      loader.loadAsync('assets/meteor-trail.png'),
      loader.loadAsync('assets/meteor-cast.png')
    ]).catch(()=>null)
  ])
  for(const map of [wind,glow])map.wrapS=map.wrapT=T.RepeatWrapping
  const pools={fan:effectPool(scene,data.fan,fan,{transparent:false,depthWrite:true})}
  // Spell03 supplies a particle texture without a mesh. Lay it on the ground.
  const plane=new T.PlaneGeometry()
  const sprite={position:plane.attributes.position.array,
    uv:plane.attributes.uv.array,index:Array.from(plane.index.array)}
  breezeLayers(scene,pools,sprite,data,{wind,spiral:glow,light,warning,petals,flower},stage,low)
  attackLayers(scene,pools,sprite,data.attack,trailMask||meteor,meteor,stage,low)
  if(!low&&trailMask)pools.fanWake=effectPool(scene,{...sprite,name:'zhongxin01'},trailMask,{blending:T.AdditiveBlending})
  pools.meteor=effectPool(scene,{...sprite,name:'meteor'},meteor,{blending:T.AdditiveBlending})
  pools.flower=effectPool(scene,{...sprite,name:'huazhen_xjj_02_1'},flower,{blending:T.AdditiveBlending,color:0xff8add})
  if(storm&&light){
    const [track,trail,cast]=storm
    stormLayers(scene,pools,sprite,track,{trail,impact:light,cast,flower},stage)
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
  const place=groundEffects(pools)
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
        place('flower',origin,.12,reduced?0:left*.4,shape(u.hero,2).reach*2,.28*fade)
        storm.cast?.(stormDuration-left,origin.x,origin.y,scale,Math.atan2(u.face.x,u.face.y),reduced)
        blooms?.(u,reduced?null:stormDuration-left,(p,age)=>{
          if(seen(p))storm.bloom(age,p.x,p.y,scale,p.angle)
        },origin)
      }else blooms?.(u,null)
    }
    for(const shot of flight.shots){
      if(shot.spark||shot.u.hero?.id!==106)continue
      // The collider starts at the caster. Draw from the animated hand,
      // converging on the target as the front edge reaches it.
      const obscured=hidden.has(shot.v)
      const p=obscured?shot:rangedPoint(shot)
      const left=Math.hypot(shot.v.x-shot.x,shot.v.y-shot.y)-(shot.hitRadius||0)
      const rate=obscured||left<=0?0:shot.speed/left
      const age=shot.travel/shot.speed||0
      pools.shotWake.draw(age,p.x,rangedHeight(shot),p.y,
        (shot.v.x-p.x)*rate,rangedRise(shot)*rate,(shot.v.y-p.y)*rate,scale,1,reduced,null,seen)
    }
    for(const f of game.fx){
      if(f.kind==='meteor'&&storm.strike){
        const e=f.target
        if(fallingMeteor(f,t)&&!hidden.has(e)&&seen(e)){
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
        else place('flower',f.p,.18,reduced?0:a*2,2*f.r*(.6+a),1-a)
        continue
      }
      const enemy=f.team!=null&&f.team!==game.player.team
      pools.wind.draw(age+(f.active?windHit:windWarning),f.p.x,f.p.y,scale,enemy,reduced)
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
