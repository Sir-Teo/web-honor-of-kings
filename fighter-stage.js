import {splitSelect,slingDistance,strikeLaunch,strikeReach,strikeRetreat,strikeTravel} from './gao-motion.js'
import {excaliburContact,whirl} from './arthur-timing.js'
import {doubleDuration,splitElapsed,splitSlash} from './double-motion.js'
import {arthurPreview} from './arthur-effects.js'
import {kaizerPools} from './kaizer-effects.js'
import {brandRelease,tempestSlash,tempestLaunch} from './kaizer-motion.js'
import {gaoPools,slingPose,slingBurst} from './gao-effects.js'
import {slingOrigin} from './assets/shot-origins.js'
import {daggerSpeed} from './projectiles.js'
import {slingRelease} from './gao.js'
import {vortexBlade} from './fan.js'
import {motion,animate,fadeBody} from './models.js'

export const fighterPools={166:arthurPreview,193:kaizerPools,153:gaoPools}
const ramp=x=>Math.max(0,Math.min(1,x))
const fade=(t,d)=>ramp(t*12)*ramp((d-t)*6)

export function fighterFraming(id,slot,t,aspect){
  if(id===166&&slot===2){
    // Spell3 starts in midair and the sword reaches below the platform.
    const jump=ramp((.63-t)*4)
    const zoom=Math.min(aspect/1.47,1/(1.77+1.13*jump))
    return {zoom,rise:2.38*jump+.9*(1/zoom-1.77-1.13*jump)}
  }
  if(id===166&&slot===1){
    const zoom=Math.min(.72,aspect*.72)
    return {zoom,rise:1.26*(1/zoom-1)}
  }
  // The Low shock wave reaches a wider final diameter than the LOD3 ring.
  const width=id===193?[1.47,1.69,1.38]:id===153?[1.24,1.1,1.3]:[1.29]
  const zoom=Math.min(aspect/(width[slot]||1.09),id===193&&slot===1?.74:.93)
  // Keep the floor under Kaizer when portrait screens pull back for his sword.
  const rise=1.14*(1/zoom-1)
  return {zoom,rise:id===193&&slot===1?rise-.25*ramp((aspect-.9)/.35):rise}
}

export async function fighterStage(body,id,place,pools){
  if(id===166)return (slot,t,remaining,aspect,reduced)=>{
    const group=body.shields
    group.visible=slot===1&&t>=0&&t<whirl.duration
    if(group.visible){
      group.rotation.set(.4,body.rotation.y,0)
      group.scale.setScalar(Math.min(.73,aspect*.59))
      group.pose(t,reduced)
    }
    if(slot===0&&remaining&&t<.85){
      const wave=place('rush',0,1,.6,1,fade(t,.85),0,Math.PI)
      wave.scale.set(1.6,1.6,3.1)
    }
    if(slot===2)body.seal.draw(0,.42,1.42,t-excaliburContact,reduced)
  }
  if(id===193){
    const blades=[body.normal,body.suit].map(vortexBlade)
    for(const blade of blades){
      blade.name='Vortex Brand'
      blade.material.transparent=true
      body.add(blade)
    }
    return (slot,t,remaining,aspect,reduced)=>{
      for(const blade of blades)blade.visible=false
      const armored=body.suit.visible
      const age=slot===2?t:body.warriorAge
      pools.warrior.draw(age,null,reduced,.30)
      if(slot===0&&t>=brandRelease&&t<brandRelease+.96){
        const blade=blades[Number(armored)],age=t-brandRelease,p=age/.96
        blade.visible=true
        blade.material.opacity=fade(age,.96)
        blade.scale.setScalar(.46)
        blade.rotation.set(.22,age*22,.2,'YXZ')
        blade.position.set(.68*Math.sin(2*Math.PI*p),1.28+.15*Math.sin(9*p),.6+1.72*Math.sin(Math.PI*p))
      }
      if(slot===1&&t>=tempestSlash&&t<tempestLaunch+.25&&(t<tempestSlash+.25||t>=tempestLaunch)){
        const up=t>=tempestLaunch,p=(t-(up?tempestLaunch:tempestSlash))/.25
        const k=fade(p,1),angle=(p-.5)*(up?-2:2)
        const y=up?.36+1.36*p:1.48-.85*p
        place('arc',0,y,0,36,k,-Math.PI/2,angle*.28).scale.x=28
        place('slash',Math.sin(angle)*.86,y,Math.cos(angle)*.86,.79,k,-Math.PI/2,angle+Math.PI/2)
      }
      if(age>=1&&age<1.43){
        place('pulse',0,.15,0,2,fade(age-1,.43),-Math.PI/2,age*3)
        if(!reduced)place('flash',0,.21,0,36,fade(age-1,.43),-Math.PI/2,age*2)
      }
    }
  }
  const double=body.makeDouble(),attack=await motion(id,'Atk5')
  double.name='Split double'
  double.visible=false
  double.position.set(-.49,.06,-.34)
  double.scale.setScalar(.72)
  double.traverse(m=>{if(m.isMesh)m.material.color.set(0x78caff)})
  body.add(double)
  return (slot,t,remaining,aspect,reduced)=>{
    if(slot===0&&t>=0&&t<.35)place('split',0,1,0,1.8,fade(t,.35),-Math.PI/2,t*5)
    const shadowAge=t-splitSelect
    double.visible=slot===0&&shadowAge>=0&&shadowAge<doubleDuration
    if(double.visible){
      animate(double,attack,splitElapsed(attack,shadowAge),false,true)
      fadeBody(double,.55*fade(shadowAge,doubleDuration))
      const opacity=splitSlash(shadowAge)
      if(opacity)place('double',-.49,1,-.34,2.28,opacity,-Math.PI/2,t*7)
    }
    if(slot===1&&t>=slingRelease){
      const age=t-slingRelease,hit=slingDistance/daggerSpeed,progress=Math.min(1,age/hit)
      const [,,forward,side,height]=slingOrigin
      const x=-side*(1-progress)/1.25,y=height*(1-progress)/1.25+progress
      const z=forward/1.25+progress*1.12
      const data=pools.dagger.motion
      if(age<hit){
        const pose=slingPose(data,age,reduced)
        if(pools.trail&&!reduced){
          const trail=place('trail',x,y,z,.6,1,-Math.PI/2,-Math.PI/2)
          trail.scale.x*=pose.length
          trail.scale.y*=pose.width
        }
        place('dagger',x,y,z,2.7,1,0,Math.PI).rotateZ(pose.roll)
      }else slingBurst(pools,age-hit,reduced,(key,size,opacity)=>
        place(key,x,y,z+2.7*data.flight.tip,size*.56,opacity,0))
    }
    if(slot!==2)return
    if(remaining)place('charge',0,.18,0,2.7,fade(t,strikeLaunch),-Math.PI/2,t*5)
    else if(t<strikeTravel+.5){
      const age=t-strikeTravel
      place('dash',0,1,-1.42,1.35,fade(t,strikeTravel+.5),-Math.PI/2,-Math.PI/2)
      if(age<0)return
      if(!reduced)pools.blades.draw(age,0,.65,0,strikeReach+strikeRetreat,Math.min(.42,aspect*.4))
      place('strike',0,.78,.7,.75,fade(age,.5),-Math.PI/2,age*9)
    }
  }
}
