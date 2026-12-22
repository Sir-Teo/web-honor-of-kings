import {doubleDuration} from './double-motion.js'
import {prepareDouble,shadeDouble} from './wukong-double.js'
import {doubleRate,slamRelease} from './wukong.js'
import * as T from './lib/three.module.min.js'
import {animate,motion} from './models.js'
import {landing,slashContact,leapDuration,leapSequence} from './lu-bu.js'
import {leapFraming} from './cast-motion.js'
import {previewRush,stompShock,stompFracture,stompWave,leapImpact,cleaveTime,previewSwing,dianFade,dianWave} from './dian-motion.js'

const ramp=x=>Math.min(1,Math.max(0,x))
const fade=(age,duration)=>ramp(age*12)*ramp((duration-age)*6)
const luTime=(t,remaining)=>remaining===0?t+leapDuration:t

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
      const k=remaining?0:ramp((t-.32)*4)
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
      // The blade drops 1.73 units below the pivot on landing. Ease
      // back to the platform as it rises into the follow-up sweep.
      const settle=ramp((age-leapDuration)*3.5)
      const clearance=.43+.7*(1-settle*settle*(3-2*settle))
      return {zoom,rise:Math.max(0,1.65*(1/zoom-1)-.35-clearance*sweep)}
    }
    return fit(1.62,.94)
  }
}

export async function meleeStage(body,id,place,cudgel,vault){
  // The parent already mirrors the rig on X. Keep the second rig in the
  // same space and offset it to show the strike behind the vault.
  const double=id===167?prepareDouble(body.makeDouble()):null
  const attack=double&&await motion(id,'DoubleStrike')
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
      if(remaining)place('rush',0,.1,0,1.9,fade(t,previewRush),-1.35,t*5)
      else{
        const hit=cleaveTime
        if(t+1e-8<hit||t>=previewSwing)return
        const a=Math.max(0,t-hit)/(previewSwing-hit),k=dianFade(a)
        place('cleave',0,.6,.3,10,k,-1.4,a*4)
        place('swing',0,1,.4,2.1,k,-1.3,(a-.5)*Math.PI)
        place('burst',0,.2,.3,1.1,k*.8,-1.45,-a*5)
      }
      return
    }
    const age=t-(slot===1?stompShock:leapImpact)
    if(age< -1e-8||age>=stompWave)return
    const a=Math.max(0,age)/stompWave,k=dianFade(a),size=1.13*dianWave(a)
    if(slot===2||t>=stompFracture)place('fracture',0,.09,.25,.93,k)
    place('shock',0,.15,.25,size,k,-1.46,a*2)
    place('burst',0,.19,.25,size*1.45,k*(slot===2?1:.55),-1.45,-a*4)
    if(slot===2)place('rush',0,.18,.25,size*2,k,-1.45,a*4)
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
    }else{
      const age=luTime(t,remaining)-landing
      if(age<0){
        place('warning',0,.08,0,5.7,.8,-Math.PI/2,t*2)
        return
      }
      const k=fade(age,leapSequence-landing)
      place('arena',0,0,0,.45,1,0,-.34).pose(age,leapSequence-landing)
      place('rim',0,.12,0,5.8,k,-Math.PI/2,age)
      if(age<.55)place('impact',0,.23,0,1.42,1-age/.55,-Math.PI/2,age*5)
    }
  }
  function monkey(slot,t,remaining,reduced,camera){
    double.visible=slot===1&&remaining===0&&t>=0&&t<doubleDuration
    if(double.visible){
      animate(double,attack,t*doubleRate,false,true)
      shadeDouble(double,t)
    }
    if(!slot){
      place('guard',0,.12,0,2.3,fade(t,.7),-Math.PI/2,t*4)
    }else if(slot===1)vault.preview(t,remaining,double,camera,reduced)
    else if(t>=slamRelease)cudgel(t-slamRelease,0,.85,.4,0,reduced)
  }
  const cast=id===129?dian:id===123?halberd:monkey
  return (slot,t,remaining,reduced,camera)=>{
    if(slot!=null&&t>=0)cast(slot,t,remaining,reduced,camera)
    else if(double)double.visible=false
  }
}
