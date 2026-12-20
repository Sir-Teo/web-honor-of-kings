import {excaliburContact} from './arthur.js'
import {doubleDuration,splitElapsed,splitSlash} from './double-motion.js'
import {arthurPreview} from './arthur-effects.js'
import {kaizerPools} from './kaizer-effects.js'
import {brandRelease,tempestSlash,tempestLaunch} from './kaizer-motion.js'
import {gaoPools} from './gao-effects.js'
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
  const width=id===193?[1.47,1.69,1.04]:id===153?[1.24,1.1,1.3]:[1.29]
  const zoom=Math.min(aspect/(width[slot]||1.09),id===193&&slot===1?.74:.93)
  // Keep the floor under Kaizer when portrait screens pull back for his sword.
  const rise=1.14*(1/zoom-1)
  return {zoom,rise:id===193&&slot===1?rise-.25*ramp((aspect-.9)/.35):rise}
}

export async function fighterStage(body,id,place){
  if(id===166)return (slot,t,remaining,aspect,reduced)=>{
    const group=body.shields
    group.visible=slot===1&&t>=0&&t<5
    if(group.visible){
      group.rotation.set(.4,body.rotation.y,0)
      group.scale.setScalar(Math.min(.73,aspect*.59))
      group.pose(t,reduced)
    }
    if(slot===0&&remaining&&t<.85){
      const wave=place('rush',0,1,.6,1,fade(t,.85),0,Math.PI)
      wave.scale.set(1.6,1.6,3.1)
    }
    if(slot!==2)return
    const age=t-excaliburContact
    if(age<0||age>=5)return
    const k=fade(age,5),pulse=ramp(1-age%1*3)
    place('seals',0,.12,.42,40,k*(.55+.3*pulse),-1.36).rotateZ(-age*.5)
    place('rims',0,.14,.42,2.42,k*.8,-1.36).rotateZ(age*2)
    place('column',0,.16,.42,1.62,k*(.28+.3*pulse),-Math.PI/2,age*1.4).scale.z=.53+.65*pulse
    if(age<.5)place('rays',0,.18,.42,1.35,1-age*2,-Math.PI/2,age*5)
  }
  if(id===193){
    const blades=[body.normal,body.suit].map(vortexBlade)
    for(const blade of blades){
      blade.name='Vortex Brand'
      blade.material.transparent=true
      body.add(blade)
    }
    return (slot,t)=>{
      for(const blade of blades)blade.visible=false
      const armored=body.suit.visible
      if(armored)place('wind',0,.13,0,2.24,.5,-Math.PI/2,t*4).scale.z=2
      if(slot===0&&t>=brandRelease&&t<brandRelease+.96){
        const blade=blades[Number(armored)],age=t-brandRelease,p=age/.96
        blade.visible=true
        blade.material.opacity=fade(age,.96)
        blade.scale.setScalar(.46)
        blade.rotation.set(.22,age*22,.2,'YXZ')
        blade.position.set(.68*Math.sin(2*Math.PI*p),1.28+.15*Math.sin(9*p),.6+1.72*Math.sin(Math.PI*p))
      }
      if(slot===1&&t>=tempestSlash&&t<tempestLaunch+.25){
        const up=t>=tempestLaunch,p=(t-(up?tempestLaunch:tempestSlash))/.25
        const k=fade(p,1),angle=(p-.5)*(up?-2:2)
        const y=up?.36+1.36*p:1.48-.85*p
        place('arc',0,y,0,36,k,-Math.PI/2,angle*.28).scale.x=28
        place('slash',Math.sin(angle)*.86,y,Math.cos(angle)*.86,.79,k,-Math.PI/2,angle+Math.PI/2)
      }
      if(slot!==2)return
      if(t<1){
        place('coil',0,.14,0,.63-.28*t,.75,-Math.PI/2,t*5)
        place('rise',0,.15+t*2,0,1.46,.83,-Math.PI/2,-t*7)
        place('wind',0,.12,0,2.36,.76,-Math.PI/2,t*6).scale.z=3+4*t
      }else if(t<1.43){
        place('pulse',0,.15,0,2,fade(t-1,.43),-Math.PI/2,t*3)
        place('flash',0,.21,0,36,fade(t-1,.43),-Math.PI/2,t*2)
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
  return (slot,t,remaining)=>{
    double.visible=slot===0&&t>=0&&t<doubleDuration
    if(double.visible){
      animate(double,attack,splitElapsed(attack,t),false,true)
      fadeBody(double,.55*fade(t,doubleDuration))
      place('split',0,1,0,1.8,fade(t,.48),-Math.PI/2,t*5)
      const opacity=splitSlash(t)
      if(opacity)place('double',-.49,1,-.34,2.28,opacity,-Math.PI/2,t*7)
    }
    if(slot===1&&t>=.13&&t<.87){
      const age=t-.13,k=fade(age,.74)
      place('trail',0,1.18,.43+age*3,.71,k,-Math.PI/2,-Math.PI/2)
      place('dagger',0,1.18,.34+age*3,2.7,k,0,Math.PI)
    }
    if(slot!==2)return
    if(remaining)place('charge',0,.18,0,2.7,fade(t,.53),-Math.PI/2,t*5)
    else if(t<.56){
      const k=fade(t,.56)
      place('dash',0,1,-1.42,1.35,k,-Math.PI/2,-Math.PI/2)
      place('strike',0,.78,.7,.75,k,-Math.PI/2,t*9)
    }
  }
}
