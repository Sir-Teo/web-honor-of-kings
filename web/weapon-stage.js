import {airBomb,airSupport,blowfish} from './projectiles.js'
import {supportScan,bombImpact,bombWarning} from './air-support.js'
import {echoPools,ascent,landing} from './echo-effects.js'
import {judgmentCast} from './devara-motion.js'
import {cannonPools,cannonFlight,cannonImpact} from './shark-cannon.js'
import {cannonOrigin,grenadeOrigin} from './assets/shot-origins.js'
import {judgment,judgmentPools} from './garuda-effects.js'
import {volleyRecovery,scatterStart,formationWarning,formationFade,garudaDurations,readyTime,volleyTime,volleyCount,volleyDue} from './garuda-motion.js'
import {wuyanPools,spinLayers} from './wuyan-effects.js'
import {warningLayers} from './wuyan-warning.js'
import {hammerDuration,shockAndAwe,spinAngle,spinDuration} from './wuyan.js'
import {contactPose} from './attack-motion.js'
import {meleeTiming,contactFraction} from './melee.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {slamPools,ramLayers} from './lian-po-effects.js'
import {spearPools,fireCell,firePattern} from './spear-effects.js'
import {moonslash,spin,sweep,chase} from './ying-timing.js'
import {starburn,starProgress} from './starburn.js'
import {spearContact,spearForms,spearHits} from './ying.js'

// The viewer uses the same recast windows as the battle simulation.
export function previewRecast(id,age){
  if(id===538&&age>=starburn.windup&&age<starburn.window){
    const spin=age<starburn.back
    return {clip:spin?'Spell3_3':'Spell3_2',spin}
  }
  if(id===110&&age>=volleyRecovery&&volleyDue(age)<volleyCount)return {clip:'Spell3_4',arrows:volleyCount-volleyDue(age)}
}

const hammerSwing=meleeTiming.hammer.recovery/1000
const hammerHit=meleeTiming.hammer.contact/1000
export const hammerPose=progress=>contactPose(progress,hammerHit/hammerSwing,contactFraction(117,2))
export function weaponDuration(id,slot,remaining,recast){
  if(id===110&&slot!=null&&slot<2)return garudaDurations[slot]
  if(id===537&&slot===1&&remaining)return judgmentCast
  if(id===117&&slot===0)return remaining?hammerDuration(false):hammerSwing
  if(id===538&&slot===2)return remaining===2?starburn.windup:remaining?starburn.duration-starburn.windup:
    recast?.spin?spin.recovery:sweep.recovery
  if(slot!==2||!remaining)return
  if(id===110)return remaining===2?readyTime:volleyTime-readyTime
}

const ramp=x=>Math.max(0,Math.min(1,x))
const fade=(t,end)=>ramp(t*13)*ramp((end-t)*7)
const add={blending:T.AdditiveBlending}

// The cast animation ends before the feathers and shield fade. On Low
// the default horizontal camera would hide both ground effects.
export function garudaHeight(slot,t,base,reduced){
  const end=slot===0?formationWarning+formationFade:slot===1?3:0
  if(!end||t>=end)return
  const tilt=reduced?1:ramp(Math.min(t*5,(end-t)*2.5))
  return base+((slot===0?4.15:2.45)-base)*tilt
}

async function sprites(body,sheet,entries,extras){
  const loader=new T.TextureLoader()
  const [models,...textures]=await Promise.all([
    sheet&&fetch('assets/'+sheet+'.json').then(r=>r.json()),
    ...entries.map(([,name])=>loader.loadAsync('assets/'+name+'.png'))
  ])
  const plane=new T.PlaneGeometry()
  const quad={position:plane.attributes.position.array,uv:plane.attributes.uv.array,index:Array.from(plane.index.array)}
  const pools=extras?await extras(body,models):{}
  entries.forEach(([key,name,grid],i)=>{
    const map=textures[i],mesh=models?.[key]
    if(mesh){
      map.wrapS=map.wrapT=T.RepeatWrapping
      pools[key]=effectPool(body,mesh,map,{})
    }else if(grid){
      for(const frame of grid.frames){
        const part=map.clone(),n=grid.side
        part.repeat.setScalar(1/n)
        part.offset.set(frame%n/n,1-(Math.floor(frame/n)+1)/n)
        pools[key+frame]=effectPool(body,{...quad,name},part,grid.additive?add:{})
      }
    }else pools[key]=effectPool(body,{...quad,name},map,add)
  })
  return pools
}

export const weaponPools={
  105:slamPools,
  538:async b=>{
    const [fire,layers]=await Promise.all([
      sprites(b,null,[['flame','fire-pulse',{side:3,frames:[0,1,2,3,4,5,6,7,8],additive:true}]]),
      spearPools(b)
    ])
    return {...fire,...layers}
  },
  117:async (b,quality)=>{
    const [base,layers]=await Promise.all([
      sprites(b,null,[['impact','hammer-impact'],['rock','hammer-rocks',{side:2,frames:[0,1,2,3]}]]),
      wuyanPools(b,quality)
    ])
    return {...base,...layers}
  },
  112:b=>sprites(b,'luban-projectiles',[['grenade','luban-grenade'],['air','luban-air'],['glow','luban-glow']],cannonPools),
  537:b=>sprites(b,'echo',[['ringFx','thunder-ring'],['flash','thunder-flash'],['core','thunder-core']],echoPools),
  110:(b,quality)=>sprites(b,'feathers',[],
    (body,data)=>judgmentPools(body,data,quality))
}

export function weaponFraming(id,slot,t,aspect,remaining){
  if(slot==null)return
  const fit=(width,max,offset=1)=>{
    const zoom=Math.min(aspect/width,max)
    return {zoom,rise:offset*(1/zoom-1)}
  }
  if(id===105){
    if(slot===1)return fit(1.14,.74,-.38)
    if(slot!==2)return fit(.99,.8,.44)
    const first=ramp(t*4)*ramp((.94-t)*4)
    const last=ramp((t-1.68)*4.5)*ramp((2.87-t)*3.1)
    const span=1.36+first*.94+last*1.59
    return {zoom:1/Math.max(span,1.12/aspect),rise:1.55*first+2.48*last}
  }
  if(id===538){
    // Keep the projected floor fixed across phases. The spear can sweep
    // below the feet, so reserve the lowest vertex in each clip.
    // Widen during the return so the automatic sweep starts in place.
    const returning=remaining===2?0:remaining?ramp((t+starburn.windup-starburn.back)/(starburn.duration-starburn.back)):1
    const width=slot===0?1.66:slot===1?1.63:1.72+.38*returning
    const below=slot===0?.81:slot===1?.51:.43*(1+returning)
    const zoom=Math.min(aspect/width,slot===1?.74:.58)
    const floor=Math.min(1.31,1.61-below*zoom)
    return {zoom,rise:floor/zoom-1.35}
  }
  if(id===110&&slot===0){
    const {zoom,rise}=fit(1.63,.68,1.3)
    return {zoom,rise:rise-.38}
  }
  if(id===110)return fit(1.63,slot===2&&remaining===0?.65:.78,1.35)
  if(id===112)return slot===1?fit(1.58,.74,1.27):slot===2?fit(1.74,.7,.96):fit(1.39,.82,1.02)
  // Keep the same framing through the dash, low sweep and overhead recovery.
  if(id===117)return slot===0?fit(1.28,.68,.48):fit(slot===1?1.08:1.55,.85,.92)
  return fit(.92,.87,1.2)
}

function slam(place,slot,t){
  if(slot===0){
    ramLayers(t,(key,size,opacity)=>{
      if(key==='glow')return place(key,0,.94,.1,size*.47,opacity,0)
      if(key==='ram'){
        const mesh=place(key,0,.93,.85,1,opacity,0)
        mesh.scale.set(size*.45,size*.41,.55)
        return mesh
      }
      const trail=place(key,0,.08,0,1,opacity,-1.33,Math.PI/2)
      trail.scale.set(29,19,1)
      return trail
    })
    return
  }
}

function spear(place,slot,t,remaining,recast){
  if(slot===3){
    const n=recast.stacks
    const radius=spearForms[n].reach*.32
    for(let j=0;j<spearHits[n];j++){
      const age=(t-spearContact(n,j))/(n===1?.18:n===3?.4:.2)
      if(age<0||age>=1)continue
      const opacity=Math.min(1,3*(1-age))
      if(n===1)place('spin',0,.94,0,radius/3.88,opacity,-1.42,age*2*Math.PI)
      else{
        const form=spearForms[n]
        const reach=n===3?Math.min(radius,(form.hi+form.speed*age*.4)*.32):radius
        place('cut',0,1,reach*.5,1,opacity,-1.41,-Math.PI/2+age*.65-.32).scale.set(reach/6.27,.23,.96)
      }
    }
    return
  }
  if(slot===0){
    for(const at of moonslash.hits){
      const age=t-at
      if(age>=0&&age<.24)place('cut',0,.94,.67,1,fade(age,.24),-1.41,-Math.PI/2+age-.12).scale.set(.44,.34,1.3)
    }
  }else if(slot===1){
    const k=remaining?fade(t,.7):fade(t,chase.active)
    if(k)place('rush',0,.22,remaining?0:t*2,.32,k,-1.45,-Math.PI/2).scale.z=.55
    if(!remaining&&t>=chase.finish)place('cut',0,.94,1.2,.48,fade(t-chase.finish,.25),-1.41,-Math.PI/2)
  }else if(remaining===1){
    const elapsed=t+starburn.windup,back=elapsed>=starburn.back,age=back?elapsed-starburn.back:t
    if(age<starburn.trail)place('rush',0,.31,starProgress(elapsed),.37,ramp(3*(1-age/starburn.trail)),-1.3,back?Math.PI/2:-Math.PI/2)
  }else if(!remaining&&slot===2){
    const circle=recast?.spin,cast=circle?spin:sweep
    const age=t-cast.hit,fire=t-cast.launch
    if(age>=0&&age<.3){
      if(circle)place('spin',0,1,0,.45,fade(age,.3),-1.42,age*13)
      else place('cut',0,1,.6,1,fade(age,.3),-1.41,-Math.PI/2).scale.set(.57,.37,1.4)
    }
    if(fire<0||fire>=cast.duration)return
    if(circle)place('burn',0,.12,0,2.46,fade(fire,cast.duration),-1.36,fire*3)
    const scale=circle?.42:.36
    firePattern(circle?0:cast.radius,cast.radius,(i,along,side,size)=>{
      place('flame'+fireCell(fire,i),side*scale,.18,along*scale,size*scale*2,.78*fade(fire,cast.duration),-.55)
    },!circle)
  }
}

function hammer(place,slot,t,remaining){
  const dash=slot===0&&remaining,spin=slot===2
  const hit=slot===1?shockAndAwe.delay:slot===0&&!dash?hammerHit:0
  const age=Math.max(0,t-hit)
  if(t+1e-8<hit){
    if(slot===0)return
    warningLayers((key,y,size,opacity)=>place(key,0,.04+y*.34,.82,size*.34,opacity,-1.32),false,t)
    place('impact',0,.08,.82,2.3,.62+(t-hit)*.55,-1.32)
    return
  }
  const duration=slot===0?.32:.48
  const k=spin?fade(age,spinDuration):dash?ramp(3*(1-age/hammerDuration(false))):ramp(1-age/duration)
  if(!k)return
  if(spin){
    spinLayers((name,y,size,alpha,yaw)=>place(name,0,.08+y*.34,0,size*.34,alpha,-1.5,yaw),spinAngle(t),k)
  }else if(!dash){
    place('shock',0,.19,.82,(slot===0?1.7:2.38)*(.2+.8*Math.sqrt(age/duration)),k,-1.31)
  }
  place('impact',0,.16,spin?0:.82,spin?3.2:1+age*5,k,-1.31)
  for(let i=0;i<12;i++){
    const a=spin?spinAngle(t)-i*.17:i*2.4
    const r=spin?1.04+i*.055:.3+age*2.4
    const y=spin?1.26-i*.074:age*(duration-age)*(8+i%4*3)
    place('rock'+i%4,Math.sin(a)*r,.14+y,Math.cos(a)*r+(spin?0:.82),.22-i*.007,k,0).rotateZ(a+t*6)
  }
}

const blastFade=.4
export const airPreviewEnd=(airSupport.scans-1)*airSupport.interval+airBomb.delay+blastFade

function volley(place,slot,t,leftClips,recast,legacy,reduced){
  if(slot===1){
    const [frame,,forward,side,height]=cannonOrigin
    const age=t-frame/30,flight=.35
    if(age<0||age>=flight+.4)return
    // Undo the battle's scale and X reflection. The menu effects are
    // children of the rig, which applies that reflection to them too.
    const x=-side/1.25,z=forward/1.25
    if(age<flight){
      const p=age/flight
      cannonFlight(place,x,height/1.25,z+1.65*p,0,.48*Math.min(1,.2+1.5*p),1)
    }else cannonImpact(place,x,z+1.65,1.24,(age-flight)/.4)
    return
  }
  const air=slot===2
  if(air&&t>=airPreviewEnd)return
  // Incline the ground marks toward the front-facing preview camera.
  function ground(key,x,y,z,size,alpha,pitch,yaw){
    const m=place(key,x,y+.13,z,size,alpha,pitch+.42,yaw)
    m.material.color.setScalar(1.8)
    return m
  }
  if(air){
    if(t<airSupport.duration)supportScan(ground,0,.63,0,1.61,t,Math.min(1,(airSupport.duration-t)*4),false,reduced)
    // A new warning can overlap the previous blast. Keep the last
    // shell in flight even after the vision field has disappeared.
    const last=Math.min(airSupport.scans-1,Math.floor(t/airSupport.interval))
    for(let i=last;i>=0&&t-i*airSupport.interval<airBomb.delay+blastFade;i--)
      previewBomb(place,ground,true,t-i*airSupport.interval,.57*Math.sin(i*2.4+.9))
  }else previewBomb(place,ground,false,t-grenadeOrigin[0]/30,0)
}

function previewBomb(place,ground,air,age,x){
  const duration=air?airBomb.delay:blowfish.flight,p=age/duration
  if(age<0||age>=duration+blastFade)return
  const radius=air?1.61*airBomb.radius/airSupport.width:1.25
  if(p<1){
    bombWarning(ground,x,1.1,radius,p)
    if(air&&age<airBomb.release)return
    const flight=air?(age-airBomb.release)/(duration-airBomb.release):p
    const [, ,forward,side,height]=grenadeOrigin
    const px=air?x:-side/1.25*(1-p)
    const y=air?1.91*(1-flight*flight)+.22:height/1.25*(1-p)+.22*p+3.6*p*(1-p)
    const z=(air?.37:forward/1.25)*(1-flight)+1.1*flight
    place(air?'air':'grenade',px,y,z,air?.89:.88,1,air?0:p*6)
    place('glow',px,y+.04,z,.94,.77,0)
  }else bombImpact(place,x,1.1,radius,(age-duration)/blastFade)
}

function lightning(place,slot,t,leftClips,recast,legacy){
  if(slot===2){
    // The weapon is authored in hero units. Only compress the arena effects.
    const layer=(name,x,y,z,size,alpha,pitch,yaw)=>name==='weapon'?
      place(name,x,y,z,size,alpha,pitch,yaw):place(name,x*.5,y*.55,z*.5,size*.45,alpha,pitch,yaw)
    if(t<1.5)ascent(layer,t,0)
    else{
      if(t<1.95)landing(layer,(t-1.5)/.45)
      if(t<9.5)place('aura',0,.09,0,.59,.68,-1.37,t*1.6)
    }
  }
  if(slot===0){
    if(t<.53){
      const fadeOut=fade(t,.53)*Math.min(1,t*10)
      place(legacy?'legacyTrace':'trace',-.52,0,-1.1-t,1,.56*fadeOut,0)
    }
    if(t<.53)place('flash',0,1,.29,2.2,fade(t,.53),0,t*4)
    if(t<2.5)place('ringFx',0,.27,0,2.23,fade(t,2.5),-1.26).rotateZ(t*5)
  }else if(t<1.5){
    const n=Math.floor(t/.3),p=(t%.3)/.3
    const x=.9*Math.cos(n*2.4)
    place('flash',x,1,.51,2.1,1-p,0).rotateZ(Math.PI/2)
    place('core',x,.34,.51,1.12,1-p,0)
  }else if(t<2.12){
    const p=(t-1.5)/.62
    place('flash',0,1,.25,2.7,fade(p,1),0)
    place('ringFx',0,.12,0,2.62,1-p,-1.38)
  }
}

function feathers(place,slot,t,remaining,recast,legacy,reduced){
  if(slot===2){
    judgment((key,y,size,opacity,pitch)=>place(key,0,recast?.12:1.45,recast?0:-.26,size,opacity,pitch),
      recast?t-scatterStart:t,!!recast,recast?1.7:1.1,reduced)
  }
}

export const weaponStages={105:slam,538:spear,117:hammer,112:volley,537:lightning,110:feathers}
