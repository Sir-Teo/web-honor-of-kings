import * as T from './lib/three.module.min.js'
import {loadWish} from './wish-effects.js'
import {effectPool} from './effect-pool.js'
import {judgmentLayers} from './judgment-effects.js'
import {dashDuration,echoRadius,echoRise} from './devara-motion.js'
import {judgmentPoint} from './devara.js'
import {inSight,teamEffectVisible} from './vision.js'

export async function echoPools(scene,data){
  const loader=new T.TextureLoader()
  const [dash,judgment,wish,weapon,ring,bolt,core,line]=await Promise.all([
    fetch('assets/thunderblaze.json').then(r=>r.json()),
    judgmentLayers(scene,data.judgment),loadWish(scene).catch(console.warn),
    ...['echo-weapon','thunder-ring','echo-bolt','thunder-core','healing-streak']
      .map(name=>loader.loadAsync('assets/'+name+'.png'))])
  // Both ring meshes unwrap their circumference along U.
  line.center.set(.5,.5)
  line.rotation=Math.PI/2
  line.wrapS=line.wrapT=T.RepeatWrapping
  const pools={judgment}
  if(wish)pools.wish=wish
  for(const [key,map] of Object.entries({weapon,rim:line,spread:line,aura:ring,cracks:core,rise:ring,lightning:bolt})){
    pools[key]=effectPool(scene,data[key],map,key==='weapon'?{}:{
      blending:T.AdditiveBlending,color:map===line?0x54dfff:0xffffff
    })
  }
  for(const key of ['trace','legacyTrace']){
    pools[key]=effectPool(scene,dash[key],null,{
      blending:T.AdditiveBlending,color:new T.Color(...dash.color),side:T.FrontSide
    })
  }
  return pools
}

export function ascent(place,t,yaw,reduced=false){
  const k=Math.min(1,t*6,(echoRise-t)*5)
  const pulse=reduced?.5:(t%.3)/.3
  const radius=2+2*(echoRise-t)
  place('rim',0,.15,0,2*radius,.65*k,-Math.PI/2)
  place('rise',0,.18,0,(2.5+1.5*pulse)*k,.62*(1-.7*pulse),-Math.PI/2,reduced?0:t*3)
  // Spell03_w's weapon pivot sits 2.19 units up and .62 behind the caster.
  const blade=place('weapon',-.62*Math.sin(yaw),2.19,-.62*Math.cos(yaw),2.2,k,-Math.PI/2,yaw)
  blade.rotateY(reduced?0:t*Math.PI*2)
}

export function landing(place,a,reduced=false){
  const k=1-a,r=echoRadius*(reduced?1:Math.sqrt(a))
  place('cracks',0,.13,0,2.15,.9*k,-Math.PI/2)
  place('spread',0,.22,0,r/.35,.86*k,-Math.PI/2)
  // The export includes the landing transform and per-vertex tip fades.
  place('lightning',0,0,0,1,.84*k,0)
}

// The prefab poses already lean forward along local Z. Leave each pose
// behind the caster at a fixed point on the actual wall-limited dash.
export function dashTraces(place,age,legacy,yaw,length){
  const key=legacy?'legacyTrace':'trace'
  const dx=Math.sin(yaw),dz=Math.cos(yaw)
  for(const fraction of [0,.34,.68]){
    const distance=length*fraction
    if(length-distance<1.6||age*length/dashDuration-distance<.7)continue
    const a=(age-dashDuration*fraction)/.27
    if(a<=0||a>=1)continue
    const center=distance-.85
    place(key,center*dx,0,center*dz,1.25,.74*Math.min(1,a*5)*(1-a),0,yaw)
  }
}

export async function echoEffects(scene,game,camera){
  const pools=await echoPools(scene,await fetch('assets/echo.json').then(r=>r.json()))
  const casters=game.heroes.filter(u=>u.hero.id===537)
  function at(p){
    return (key,x,y,z,size,opacity,pitch,yaw=0)=>{
      const mesh=pools[key].take(opacity)
      mesh.position.set(p.x+x,y,p.y+z)
      mesh.scale.setScalar(size)
      mesh.rotation.set(pitch,yaw,0,'YXZ')
      return mesh
    }
  }
  function draw(hidden,visible,reduced,flight){
    const t=game.time
    const seen=p=>visible(p)&&inSight(game,p,game.player.team)
    for(const hero of casters)if(hero.hp&&!hidden.has(hero)&&visible(hero)){
      const cast=hero.thunderCast
      if(!reduced&&cast?.origin&&t-cast.at<.46&&
        teamEffectVisible(game,hero.team,cast.origin))
        dashTraces(at(cast.origin),t-cast.at,cast.legacy,cast.yaw,cast.length)
      if(hero.rising>t)ascent(at(hero),Math.max(0,echoRise+t-hero.rising),Math.atan2(hero.face.x,hero.face.y),reduced)
      if(hero.legacyUntil>t)at(hero)('aura',0,.13,0,1.25,.6*Math.min(1,(hero.legacyUntil-t)*4),-Math.PI/2,reduced?0:t*1.6)
    }
    for(const p of flight.judgments){
      const {x,y,height}=judgmentPoint(p,pools.judgment.height)
      pools.judgment.flight(x,y,flight.time-p.release,p.detonate?Math.max(0,p.detonate-flight.time):0,camera.quaternion,reduced,1,height,p.center)
    }
    for(const f of game.fx){
      if(f.waveForm!=null){
        pools.wish?.draw(f.waveForm,flight.time-f.start,f.p.x,f.p.y,f.dx,f.dy,pools.weapon,camera.quaternion,reduced,seen)
        continue
      }
      if(!(f.echo||f.judgment)||!seen(f.p))continue
      if(f.echo)landing(at(f.p),(t-f.start)/f.duration,reduced)
      else pools.judgment.impact(f.p.x,f.p.y,t-f.start,camera.quaternion,reduced)
    }
    for(const pool of Object.values(pools))pool.finish()
  }
  draw.wish=!!pools.wish
  return draw
}
