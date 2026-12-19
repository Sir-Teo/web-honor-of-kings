import * as T from './lib/three.module.min.js'
import {dajiPools} from './daji-effects.js'
import {mechPools} from './mech-effects.js'
import {yuPools} from './yu-effects.js'

const loaders={109:dajiPools,114:mechPools,174:yuPools}
const ramp=x=>Math.max(0,Math.min(1,x))
const fade=(t,end)=>ramp(t*8)*ramp((end-t)*6)

// Keep the floor in frame as the jump rises or the mech extends its arms.
export function stageFraming(id,slot,t,aspect,pull,remaining){
  if(id===114){
    const base=Math.min(.91,aspect*.86)
    if(slot===0&&remaining===3)pull=ramp((.9-t)*4)
    if(slot===0&&pull){
      const zoom=base-(base-.46)*pull
      return {zoom,rise:1.14*(base/zoom-1)}
    }
    if(slot===1)return {zoom:Math.min(.9,aspect*.68),rise:0}
    if(slot===2)return {zoom:Math.min(.74,aspect*.47),rise:.23}
    return {zoom:base,rise:0}
  }
  if(id===109)return {zoom:Math.min(1,aspect*1.17),rise:0}
  if(id!==174)return
  const base=Math.min(1,aspect*1.14)
  if(slot==null)return {zoom:base,rise:0}
  if(slot===2){
    const amount=ramp(t*8)*ramp((1.45-t)*3)
    return {zoom:base-(base-.53)*amount,rise:1.12*amount}
  }
  const amount=fade(t,slot===0?76/30:46/30)
  const zoom=Math.min(.9,aspect*(slot===0?.77:.87))
  return {zoom:base-(base-zoom)*amount,rise:0}
}

export async function stageEffects(body,id){
  if(!loaders[id])return
  const pools=await loaders[id](body)
  const point=new T.Vector3(),rotation=new T.Quaternion()
  const bone=name=>body.getObjectByName('Bip001 '+name)
  const left=bone('L Hand'),right=bone('R Hand'),bow=bone('Prop2')
  function joint(b){
    return body.worldToLocal(b.getWorldPosition(point))
  }
  function place(name,x,y,z,size,opacity=1,pitch=-Math.PI/2,yaw=0){
    const m=pools[name].take(opacity)
    // On the transparent menu canvas the dark background of additive
    // textures would otherwise cover the lobby behind the hero.
    if(m.material.blending===T.AdditiveBlending)m.material.alphaMap=m.material.map
    m.position.set(x,y,z)
    m.scale.setScalar(size)
    m.rotation.set(pitch,yaw,0,'YXZ')
    return m
  }
  function daji(slot,t,span,camera){
    if(slot===0){
      // Both palms meet at frame 14 of Spell1.
      const age=t-14/30
      if(age<0||age>.7)return
      const p=age/.7
      const m=place('wave',0,1.55-.5*p,.6+2.6*p,span*(.45+p),fade(age,.7),-Math.PI/2,-Math.PI/2)
      m.scale.x*=1.4
      place('wake',0,1.35-.45*p,.55+2*p,.7*span,fade(age,.7),-Math.PI/2,Math.PI/2)
      return
    }
    const charm=slot===1
    body.getWorldQuaternion(rotation).invert().multiply(camera.quaternion)
    for(let i=0;i<(charm?1:5);i++){
      const age=t-(charm?.25:.04+i*.12),length=charm?1.12:.61
      if(age<0||age>=length)continue
      const p=age/length,k=fade(age,length),hand=joint(charm||i%2?left:right)
      const x=hand.x*(1-p)+(charm?0:(i-2)*.44*span)*Math.sin(p*Math.PI)
      const y=hand.y*(1-p)+1.5*p+Math.sin(Math.PI*p)*(charm?.25:.5+(i%3)*.19)
      const z=hand.z*(1-p)+2.5*p+.17
      const size=(charm?1.9:1.15)*k
      const heart=place(charm?'charm':'heart',x,y,z,size)
      heart.quaternion.copy(rotation)
      heart.rotateZ(.2*Math.sin(t*12+i))
      heart.rotateX(-Math.PI/2)
      const halo=place('halo',x,y,z,7*size,.8*k)
      halo.quaternion.copy(rotation)
      halo.rotateZ(t*5)
    }
  }
  function yu(slot,t,span){
    if(slot===1){
      const k=fade(t,46/30)
      place('winds',0,.08,0,1.12*span,k,-Math.PI/2,t*5)
      place('gust',0,.26,0,1.5*span,k,-Math.PI/2,-t*8)
      return
    }
    const vault=slot===2
    if(vault&&t<1.3)place('vault',0,.25+2.1*Math.sin(Math.PI*t/1.3),0,1.9,fade(t,1.3),0,t*4)
    if(vault&&t>=1.18)place('landing',0,.07,0,span*(.6+2*(t-1.18)),fade(t-1.18,.5))
    const age=t-(vault?.45:1),length=vault?.65:.8
    if(age>=length||age<0&&(vault||t<.45))return
    const p=ramp(age/length),k=vault?fade(age,length):fade(t-.45,1.35)
    const hand=joint(bow)
    const x=hand.x*(1-p),y=hand.y*(1-p)+(vault?.24:1.2)*p,z=hand.z*(1-p)+.28+2.75*p
    const pitch=vault?.83:0
    place('glow',x,y,z,.72,k,-Math.PI/2+pitch)
    place('wake',x,y,z,.47,k,pitch)
    if(age>=0)place('bolt',x,y,z,vault?1.1:1.4,k,pitch)
  }
  function mech(slot,t,leftClips){
    if(!slot){
      if(leftClips>0)place('charge',0,1.4,0,5.5,.46,0,3*t)
      else if(t<20/30)place('warning',0,.08,1.45,1.45,.75)
      else if(t<1.12)place('ground',0,.09,1.45,1.8+t,fade(t-20/30,.45))
    }else if(slot===1){
      for(const hand of [left,right]){
        const p=joint(hand)
        place('charge',p.x,p.y,p.z,1.9,fade(t,.8),0,5*t)
      }
      const age=t-14/30
      if(age>=0&&age<.48)place('claw',0,1,2,.27+.22*age,fade(age,.48),0,5*age)
    }else{
      const k=fade(t,121/30)
      place('spin',0,.12,0,3.2,k,-Math.PI/2,t*9)
      place('rim',0,.2,0,.51,.55*k,-Math.PI/2,-t*6)
    }
  }
  return (slot,t,aspect,leftClips,camera)=>{
    if(slot!=null&&t>=0){
      const span=Math.min(1,aspect)
      if(id===109)daji(slot,t,span,camera)
      if(id===174)yu(slot,t,span)
      if(id===114)mech(slot,t,leftClips)
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
