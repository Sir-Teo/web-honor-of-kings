import {garudaDurations} from './garuda-motion.js'
import {mechPose,mechDurations,empowerDuration} from './mech-timing.js'
import {gaoDuration,gaoCastElapsed} from './gao-motion.js'
import {actorFrames} from './assets/actor-frames.js'
import {advanceTime} from './match-clock.js'
import {leapDuration,leapSequence,leapPose,halberdDuration,slashPose} from './lu-bu.js'
import {groundRun,runSeconds} from './locomotion.js'
import {iceDuration,icePose} from './zhaojun-timing.js'
import {movingCasts} from './assets/hero-transitions.js'
import {magmaRecovery,tremorRecovery,lianDurations,lianPose} from './lian-po-timing.js'
import {kaizerDuration,kaizerCastTime} from './kaizer-motion.js'
import {dianCastElapsed,dianDuration} from './dian-motion.js'
import {spinInterval,slamPose} from './wuyan.js'
import {cannonOrigin,grenadeOrigin} from './assets/shot-origins.js'
import {rocketWindup,blowfish} from './projectiles.js'
import {excaliburDuration,excaliburPose} from './arthur-timing.js'
import {projectileTrack,projectilePose} from './projectile-pose.js'
import {timeDuration,timePose} from './time-motion.js'
import {dajiDuration,dajiPose} from './daji-timing.js'
import {qiaoDuration,qiaoPose} from './qiao-timing.js'
import {oakDuration,oakPose,vaultDuration,vaultPose} from './yu-timing.js'

// Casts that can blend directly to Idle or Run. Other
// actions (the steerable beam, Shadow's dash) have dedicated pose clocks.
export function recoverableCast(id,i){
  return id===105&&i===0||[106,109,112,118,152,174,184,193].includes(id)||
    (id===110||id===114||id===117||id===123||id===142||id===153)&&i<2||(id===169||id===166||id===129)&&i>0
}

export function beginCastMotion(u,i,t,face){
  const id=u.hero.id
  if(!recoverableCast(id,i)||u.tremor||u.hurricane){
    u.castMotion=null
    return
  }
  const song=id===184&&i!==1
  const armored=id===193&&i<2&&u.armorUntil>t
  const track=projectileTrack(id,i)
  // Oak Bolt releases on frame 30 of 75 intervals. Keep the speed tier
  // from cast time through the rest of the clip, even if a buff expires.
  const duration=id===105?lianDurations[0]:
    id===110?garudaDurations[i]:
    id===114&&mechDurations[u.action]?mechDurations[u.action]:
    id===166&&i===2?excaliburDuration:
    track?track.duration:
    id===193?kaizerDuration(i,armored):
    id===118&&i!==1?timeDuration[i]:
    id===109?dajiDuration[i]:
    id===106?qiaoDuration[i]:
    id===112&&i===0?blowfish.release+(grenadeOrigin[1]-grenadeOrigin[0])/30:
    id===112&&i===1?rocketWindup+(cannonOrigin[1]-cannonOrigin[0])/30:
    id===174&&i===0?oakDuration/u.oak.rate:
    id===174&&i===2?vaultDuration:
    song?(i===0?u.songEnd:u.tuneEnd)-t:
    id===123?halberdDuration[i]:
    id===153?gaoDuration[i]:id===129?dianDuration[i]:id===152?iceDuration[i]:
    actorFrames[id][u.action.toLowerCase()]/30
  const pair=movingCasts[id]?.[u.action]
  u.castMotion={start:t,slot:i,action:u.action,yaw:Math.atan2(face.x,face.y),duration,song,pair,step:Infinity}
  if(id===193)u.castMotion.armored=armored
}

const blend=.16
export function recoverCast(u,t,channel){
  const cast=u.castMotion
  if(!cast||u.halberdSlash)return
  // Once the player walks out of recovery, a quick stop must not resume
  // the spell. Record the step even if this hero is outside the camera.
  if(!cast.song&&!cast.pair&&u.moving&&(u.hero.id===105||t>=u.busy-blend))cast.step=Math.min(cast.step,t)
  if(!u.hp||u.stun>t||u.recall||u.moonUntil>t||channel===u||u.action!==cast.action||u.mechSpin&&t>=u.busy||
    u.volley&&t>=u.busy||t>=cast.step+blend||t>=advanceTime(cast.start,cast.duration))u.castMotion=null
}

// The last activation pose (frame 26) meets frame zero of the charged idle.
// Both hovering loops share 40 frame intervals, independent of ground speed.
function chargedPose(u,t,moving=u.moving){
  if(u.hero?.id===166){
    if(moving&&u.valiantUntil>t)return {name:'Spell1_Run'}
    if(!moving&&u.charge>t)return {name:'Spell1_Idle'}
  }
  if(u.hero?.id===114&&u.slam>t)
    return {name:moving?'Spell1_run':'Spell1_idle',elapsed:Math.max(0,t-u.slam+empowerDuration-actorFrames[114].spell1_start/30)}
}

function recoveryPose(u,m,action,t,reduced,distance){
  const cast=u.castMotion
  if(!cast||u.action!==cast.action||u.recall||!u.hp||u.stun>t)return
  const kaizer=u.hero.id===193
  const current=kaizer?action.replace(/_Suit$/,''):action
  if(current!==cast.action&&current!=='Idle'&&current!=='Run'&&
    !(u.hero.id===105&&(action==='Idle_Suit'||action==='Run_Suit')))return
  // Both branches of a MoveState tree share a clock. Starting or stopping
  // mid-cast must never replay the first frame or restart the damage effect.
  const name=cast.pair?.[u.moving?1:0]??(cast.armored?cast.action+'_Suit':cast.action)
  const clip=m.clips[name],length=(clip.rows.length-1)/clip.rate
  const duration=cast.duration||length,age=t-cast.start
  if(age<0||age>=duration)return
  let elapsed=age*length/duration
  const track=cast.duration&&projectileTrack(u.hero.id,cast.slot)
  if(kaizer)elapsed=kaizerCastTime(cast.slot,cast.armored,age,clip,duration)
  else if(u.hero.id===166&&cast.slot===2)elapsed=excaliburPose(age,clip)
  else if(track)elapsed=projectilePose(track,age,clip)
  else if(u.hero.id===118&&cast.duration&&cast.slot!==1)elapsed=timePose(cast.slot,age,clip)
  else if(u.hero.id===109)elapsed=dajiPose(cast.slot,age,clip)
  else if(u.hero.id===114&&cast.duration&&mechDurations[name])elapsed=mechPose(name,age,clip)
  else if(u.hero.id===117&&cast.slot===1)elapsed=slamPose(age,clip)
  else if(u.hero.id===123&&!cast.slot)elapsed=slashPose(age)
  else if(u.hero.id===152)elapsed=icePose(cast.slot,age,clip)
  else if(u.hero.id===106)elapsed=qiaoPose(cast.slot,age,clip)
  else if(u.hero.id===174&&cast.slot===0)elapsed=oakPose(age*oakDuration/duration)
  else if(u.hero.id===174&&cast.slot===2&&cast.duration)elapsed=vaultPose(age)
  else if(u.hero.id===112&&cast.slot<2){
    // Fit the hand throw or raised launcher to the gameplay release.
    // Play the follow-through at the original frame rate.
    const windup=cast.slot===0?blowfish.release:rocketWindup
    const release=(cast.slot===0?grenadeOrigin:cannonOrigin)[0]/clip.rate
    elapsed=age<windup?release*age/windup:release+age-windup
  }
  else if(u.hero.id===153)elapsed=gaoCastElapsed(cast.slot,age,clip)
  else if(u.hero.id===129)elapsed=dianCastElapsed(cast.slot,age,clip)
  else if(u.hero.id===105)elapsed=lianPose(0,age)
  // Cai Yan's songs and MoveState casts travel with the player. Other
  // casters keep the launch bearing even when the simulation turns.
  const turn=u.moving&&u.runYaw!=null?u.runYaw:Math.atan2(u.face.x,u.face.y)
  const yaw=cast.song||cast.pair?turn:cast.yaw
  const start=Math.min(duration-blend,cast.step-cast.start)
  if(age<=start)return {name,elapsed,yaw,once:true}
  const charged=chargedPose(u,t)
  const suit=kaizer?u.armorUntil>t:u.hero.id===105&&u.ramHits===2
  const run=u.hero.id===129&&u.rush>t?'Run2':'Run'
  const base=charged?.name??((u.moving?run:'Idle')+(suit?'_Suit':''))
  if(reduced)return charged??{name:base}
  const f=Math.min(1,(age-start)/blend),weight=1-f*f*(3-2*f)
  const delta=turn-yaw
  return {name,elapsed,weight,base,baseTime:charged?.elapsed??(groundRun(u,base)?runSeconds(u,distance):age-start),
    yaw:yaw+(1-weight)*Math.atan2(Math.sin(delta),Math.cos(delta))}
}

// Optional animation tails never extend the simulation's attack or movement locks.
export function castPose(u,m,action,t,reduced=false,distance){
  const recovery=recoveryPose(u,m,action,t,reduced,distance)
  if(recovery)return recovery
  const id=u.hero?.id
  if((id===114||id===166)&&(action==='Idle'||action==='Run'))return chargedPose(u,t,action==='Run')
  if(id===105&&u.action==='Spell3_Suit'&&(action==='Spell3_Suit'||m.last==='Spell3_Suit'&&
    (action==='Idle'||action==='Idle_Suit')&&!u.recall)){
    const age=t-(u.tremor?.start??u.busy-tremorRecovery)
    if(age>=0&&age<lianDurations[2])return {name:'Spell3_Suit',elapsed:lianPose(2,age),once:true}
  }
  if(id===105&&action==='Spell2_Suit')
    return {name:action,elapsed:lianPose(1,t-u.busy+magmaRecovery),once:true}
  if(id===123&&action==='Spell3_1'){
    const age=Math.max(0,t-u.halberdStart)
    return age+1e-8<leapDuration?{name:action,elapsed:leapPose(age)}:
      {name:'Spell3_2',elapsed:Math.max(0,age-leapDuration)}
  }
  if(id===117&&action==='Spell3'&&u.hurricane&&(u.moving||u.hammerDash)){
    // The travelling loop makes two turns in 24 frames. Keep the hammer
    // facing forward on every second pulse, even on a mid-spin dash.
    const loop=m.clips.Spell3_1
    const phase=(t-u.hurricane.start)/(2*spinInterval)
    return {name:'Spell3_1',elapsed:(phase-Math.floor(phase))*(loop.rows.length-1)/loop.rate}
  }
  if(u.recall||action!=='Idle'&&action!=='Idle_Suit')return
  let from,name,elapsed
  if(id===123){
    // Spell3_1 ends with the halberd at the exact start pose of Spell3_2.
    from='Spell3_1';name='Spell3_2';elapsed=t-u.halberdStart-leapDuration
  }else if(id===117){
    // The hammer returns to the front on the eighth damage pulse at frame 96.
    from=m.last==='Spell3_1'?'Spell3_1':'Spell3';name='Spell3_2';elapsed=t-u.spinEnd
  }else if(id===105){
    // The ground hold lasts through frame 30. Play the remaining rise only at rest.
    from=name='Spell2_Suit';elapsed=lianPose(1,t-u.busy+magmaRecovery)
  }else return
  if(m.last!==from&&m.last!==name)return
  const clip=m.clips[name]
  if(elapsed>=-1e-8&&elapsed*clip.rate<clip.rows.length-1)
    return {name,elapsed:Math.max(0,elapsed)}
}

// Lu Bu's leap reaches ten model units above the floor. Keep the floor in view
// during the ascent and ease back to the weapon sweep after the landing.
export function leapFraming(seconds,aspect){
  const rise=Math.max(0,Math.min(1,(seconds-.24)/.42,(1.75-seconds)/.35))
  // The second clip sweeps across eight units in its first twelve frames.
  const sweep=Math.min(1,Math.max(0,(seconds-1.3)/.45))
  const wide=Math.max(4.5,(6+2.25*sweep)/Math.max(.82,aspect))
  const settle=Math.min(1,Math.max(0,(leapSequence-seconds)/.55))
  const span=3.3+(wide-3.3+(13.9-wide)*rise)*settle
  return {zoom:3.3/span,rise:(span-3.3)/2}
}
