import {doubleDuration} from './double-motion.js'
import {staffRate} from './wukong.js'
import * as T from './lib/three.module.min.js'
import {animate,fadeBody,loadBody,motion} from './models.js'
import {landing,slashContact} from './lu-bu.js'
import {leapFraming} from './cast-motion.js'

const ramp=x=>Math.min(1,Math.max(0,x))
const fade=(age,duration)=>ramp(age*12)*ramp((duration-age)*6)
const luTime=(t,remaining)=>remaining===0?t+58/30:t

// Horizontal spans include the staff and axe tips at full extension.
// Scale the vertical offset separately so ground strikes stay visible.
export function meleeFraming(id,slot,t,aspect,remaining){
  const fit=(width,zoom,rise=0)=>{
    const scale=Math.min(zoom,aspect/width)
    return {zoom:scale,rise:rise+1.25*(1/scale-1/zoom)}
  }
  if(id===167){
    if(slot===1)return fit(1.56,.74,.48)
    if(slot===2)return fit(1.27,.59,.83)
    return fit(.94,1)
  }
  if(id===129){
    if(slot===0){
      const k=remaining?0:ramp(t*4)
      return fit(2.05-.68*k,.77,.32)
    }
    if(slot===1)return fit(1.12,.84)
    if(slot===2){
      const k=ramp(t*5)*ramp((.83-t)*3)
      return fit(.93,1/(1.18+1.3*k),2*k)
    }
  }
  if(id===123){
    if(slot===0)return fit(2.16,.77,.47)
    if(slot===2){
      const age=luTime(t,remaining)
      const frame=leapFraming(age,aspect)
      const sweep=ramp((age-1.25)*4)
      const zoom=Math.min(frame.zoom,aspect/(1.51+.89*sweep),.8-.33*sweep)
      return {zoom,rise:Math.max(0,1.65*(1/zoom-1)-.35-1.36*sweep)}
    }
    return fit(1.62,.94)
  }
}

export async function meleeStage(body,id,place){
  // The parent already mirrors the rig on X. Keep the second rig in the
  // same space and offset it to show the strike behind the vault.
  const [double,attack]=id===167?await Promise.all([loadBody(id),motion(id,'Atk4_2')]):[]
  if(double){
    double.name='Furious Advance double'
    double.scale.setScalar(.84)
    double.position.set(.33,.03,-.42)
    double.visible=false
    body.add(double)
  }
  const weapon=body.getObjectByName('Bip001 Prop1')
  const inverse=new T.Matrix4()
  function dian(slot,t,remaining){
    // The axe mesh uses the same Prop1 transform as the battle model.
    const axe=place('axe',0,0,0,1,.9)
    weapon.updateWorldMatrix(true,false)
    axe.matrixAutoUpdate=false
    axe.matrix.multiplyMatrices(inverse.copy(body.matrixWorld).invert(),weapon.matrixWorld)
    axe.matrixWorldNeedsUpdate=true
    if(slot===0){
      if(remaining)place('rush',0,.1,0,1.9,fade(t,22/30),-1.35,t*5)
      else{
        const age=t-.19
        if(age<0||age>.54)return
        place('cleave',0,.6,.3,10,fade(age,.54),-1.4,age*6)
        place('swing',0,1,.4,2.1,fade(age,.54),-1.3,age*7)
      }
      return
    }
    const age=t-(slot===1?9:15)/30
    if(age<0||age>.53)return
    const k=fade(age,.53),size=.45+.68*Math.sqrt(age/.53)
    place('fracture',0,.09,.25,.93,k)
    place('shock',0,.15,.25,size,k,-1.46,age*6)
    place('burst',0,.19,.25,size*1.45,k*.78,-1.45,-age*8)
  }
  function halberd(slot,t,remaining){
    if(!slot){
      const age=t-slashContact
      if(age<0||age>.35)return
      place('blade',0,.73,0,.4,fade(age,.35),-1.44,Math.PI)
      place('slash',0,.69,0,6,.75*fade(age,.35),-1.44,0)
    }else if(slot===1){
      const k=fade(t,.65)
      if(k)place('soul',0,.6,.3,1,k,-1.3,Math.PI).scale.set(4,2.6*(1-ramp(t/.65)),1)
      if(t>.32)place('shield',0,1.2,0,5.2,.6*fade(t-.32,.8),-Math.PI/2,t*4)
    }else{
      const age=luTime(t,remaining)-landing
      if(age<0){
        place('warning',0,.08,0,5.7,.8,-Math.PI/2,t*2)
        return
      }
      const k=fade(age,89/30-landing)
      place('arena',0,0,0,.45,1,0,-.34).pose(age,89/30-landing)
      place('rim',0,.12,0,5.8,k,-Math.PI/2,age)
      if(age<.55)place('impact',0,.23,0,1.42,1-age/.55,-Math.PI/2,age*5)
      else place('swing',0,1,0,2.7,fade(age-.55,.52),-1.4,age*7)
    }
  }
  function monkey(slot,t,remaining){
    double.visible=slot===1&&remaining===0&&t>=0&&t<doubleDuration
    if(double.visible){
      animate(double,attack,t*staffRate,false,true)
      fadeBody(double,.72*ramp((doubleDuration-t)*8))
    }
    if(!slot){
      place('guard',0,.12,0,2.3,fade(t,.7),-Math.PI/2,t*4)
    }else if(slot===1){
      const k=fade(t,.54)
      if(remaining)place('vault',0,.28,0,1,k).scale.set(19,38,1)
      else place('swing',0,1.14,0,1,k,-.45,t*6).scale.set(27,27,1)
    }else{
      const age=t-.09
      if(age<0||age>.74)return
      const k=fade(age,.74),size=1.3*(1-.55*(age/.74)**2)
      place('staff',0,.616*size,1,size,k,-Math.PI/2,age*6)
      const radius=.55+1.4*Math.sqrt(age/.74)
      place('blast',0,.13,.4,radius,k,-Math.PI/2,age*3).scale.z=.8
      place('wave',0,.16,.4,radius,.85*k,-Math.PI/2,-age*3).scale.z=1.6*k
    }
  }
  const cast=id===129?dian:id===123?halberd:monkey
  return (slot,t,remaining)=>{
    if(slot!=null&&t>=0)cast(slot,t,remaining)
    else if(double)double.visible=false
  }
}
