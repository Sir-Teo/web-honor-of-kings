import {tickRate} from './match-clock.js'
import {groundRun,runSeconds} from './locomotion.js'

// APK hand positions are relative to the model, not the terrain plane.
export const fieldLift=.08

// One facing for the whole volley. Consort Yu's second hand releases later.
export function swingRelease(u,at){
  if(!u.face)return
  const motion=u.swingMotion
  if(motion&&motion.start===u.attackAt&&motion.action===u.action){
    motion.contact=Math.max(motion.contact,at)
    return motion.yaw
  }
  u.swingMotion={start:u.attackAt,action:u.action,contact:at,yaw:Math.atan2(u.face.x,u.face.y)}
  return u.swingMotion.yaw
}

// Yu queues her delayed right-hand bolt before the primary attack.
// Keep both cues independent of shot insertion order and target count.
export function aimShot(u,at){
  const yaw=swingRelease(u,at)
  if(yaw!=null){
    const m=u.swingMotion
    m.first=Math.min(m.first??at,at)
  }
  return yaw
}

// A held button re-evaluates candidates every tick. The strike already in
// progress keeps its own recipient through the final release sample. A
// directional barrage has no locked victim once the lane has been chosen.
export function striking(u,t){
  if(u.mechJump&&u.mechJump.start===u.attackAt&&u.lastStrike?.sweep?.kind==='slam')return !(u.stun>t)
  const m=u.swingMotion
  return !!m&&m.strafe==null&&m.start===u.attackAt&&m.action===u.action&&
    !(u.stun>t)&&(t<m.contact||t-m.contact<1/tickRate&&(m.landed===t||m.fired===t))
}

export function confirmShot(u,at,t){
  const m=u.swingMotion
  if(m?.first==null||m.start!==u.attackAt||m.action!==u.action||
     at!==m.first&&at!==m.middle&&at!==m.contact||m.released!=null&&at<=m.released)return
  m.released=at
  m.fired=t
}

// The hand turns with the attack clip, even if a target changes direction
// during windup. Only the caster's translation is sampled at release.
export function weaponOffset(u,at,[,,forward,side]){
  const yaw=aimShot(u,at)
  const x=Math.sin(yaw),y=Math.cos(yaw)
  return {x:x*forward+y*side,y:y*forward-x*side}
}

// Spells other than instant buffs can replace a basic attack. Only discard
// the unreleased part, including the second hand of a double shot. Skill
// follow-ups, heavy punches, icicles and charged volleys keep their hits.
export function cancelBasicWindup(g,u){
  const m=u.swingMotion
  if(!m||m.action!==u.action||m.start!==u.attackAt||m.strafe!=null||
     m.contact<=g.time||u.thunderWindup)return
  let cancelled=false
  if(u.hero.id===110){
    g.feathers=g.feathers.filter(p=>{
      if(p.u!==u||!p.hand)return true
      cancelled=true
      return false
    })
  }else{
    g.shots=g.shots.filter(s=>{
      if(s.u!==u||!s.launch&&s.meleeAt==null||s.empowered||s.valiant||
         s.hammer||s.ramHits===0||s.ice||s.enhanced||s.volley)return true
      cancelled=true
      return false
    })
  }
  if(!cancelled)return
  if(m.released==null)u.lastStrike=null
  u.swingMotion=null
}

// Hold the support foot through the strike or last hand release.
// Ying has moving attack clips. Luban steers to break his own barrage.
// Dashes and other scripted movement have separate travel timelines.
export function swingWalkStart(u){
  const m=u.swingMotion
  if(!m||u.hero.id===538||m.strafe!=null||m.start!==u.attackAt||m.action!==u.action||
     !m.melee&&m.first==null)return
  return m.walkAt??m.contact
}

// When contact falls inside a tick, use the rest of that tick for walking.
export function swingWalkTime(u,t,dt){
  const resume=swingWalkStart(u)
  return resume==null||resume<=t-dt?dt:Math.max(0,t-resume)
}

// Record the first step after impact on the simulation clock. Releasing the
// joystick during recovery must not bring back the end of the attack clip.
export function recoverSwing(u,t){
  const motion=u.swingMotion
  if(!motion)return
  // Liu Shan can have less than a tick of recovery at high attack speed.
  // Keep the contact sample visible and allow the turn to finish without
  // extending the gameplay lock or delaying the next attack.
  if(motion.releasePose!=null){
    if((motion.landed===t||motion.fired===t)&&u.busy<=t)motion.poseEnd=t+1/30
    if(u.moving&&motion.step==null&&t>=motion.contact&&t<(motion.poseEnd??u.busy)&&u.busy<t+.2)
      motion.poseEnd=t+.2
  }
  if(!u.hp||u.stun>t||t>=(motion.poseEnd??u.busy)||u.action!==motion.action||u.attackAt!==motion.start||
     motion.poseEnd&&(u.recall||u.teleport)){
    u.swingMotion=null
    return
  }
  if(u.moving&&t>=motion.contact)motion.step??=t
}

// A contact between simulation ticks would otherwise display a pose that
// has already recoiled. Stop there until the hit is confirmed, then fit the
// remaining frames inside the original attack lock. Misses finish normally.
export function attackClock(u,t,now=t){
  const m=u.swingMotion
  if(!m||!m.melee&&m.first==null||m.start!==u.attackAt||m.action!==u.action)return t
  const tick=m.fired??m.landed,at=m.released??m.contact
  if(t===tick)return at
  if(m.first!=null&&t<m.first)return Math.min(now,m.first)
  if(t<m.middle)return Math.min(now,m.middle)
  if(t<m.contact)return Math.min(now,m.contact)
  // The second bolt can be cancelled if its target disappears after
  // the first. Do not replay part of the first hand's recovery.
  const end=m.poseEnd??u.busy
  if(at<m.contact||tick==null||tick>=end)return Math.min(now,end)
  const progress=Math.max(0,Math.min(1,(now-tick)/(end-tick)))
  return at+(end-at)*progress
}

// Align the hand with the release pose even when the action's windup
// occupies a different fraction of the attack than in the original clip.
export function attackFraction(u,clock){
  const m=u.swingMotion
  const duration=Math.max(.01,(m?.poseEnd??u.busy)-u.attackAt)
  const progress=(clock-u.attackAt)/duration
  if(m?.releasePose==null||m.start!==u.attackAt||m.action!==u.action)return progress
  if(m.first===m.start){
    // Delayed hands were sampled at windup. Extending the fade into a
    // running pose must not shift any of those releases to another frame.
    const final=Math.min(1,(m.contact-m.start)/(u.busy-m.start))
    if(m.contact===m.start)return m.releasePose+progress*(1-m.releasePose)
    const blend=contactPose(Math.min(1,progress),(m.contact-m.start)/duration,final)
    return m.releasePose+blend*(1-m.releasePose)
  }
  const release=(m.contact-m.start)/duration
  return contactPose(progress,release,m.releasePose)
}

export function contactPose(progress,release,pose){
  return progress<=release?progress*pose/release:pose+(progress-release)*(1-pose)/(1-release)
}

// Basic attack effects use the same contact hold as the skeleton. The
// normalized clock keeps playback in step when attack speed changes.
export function meleeMoment(u,t,now=t){
  const m=u.swingMotion
  if(!m?.melee||!u.hp||u.stun>t||m.start!==u.attackAt||m.action!==u.action||t>=u.busy)return
  const index=Number(m.action.slice(3))-1
  if(!(index>=0&&index<=3))return
  const progress=attackFraction(u,attackClock(u,t,now))
  if(m.step!=null&&now>=m.step+.16)return
  const fade=m.step==null?1:Math.min(1,(m.step+.16-now)/.16)
  return {index,progress,yaw:m.yaw,fade}
}

export function swingPose(u,action,t,legacy,distance){
  const m=u.swingMotion
  if(!m||t>=(m.poseEnd??u.busy)||u.attackAt!==m.start||u.action!==m.action||
    action!==m.action&&action!==m.action+'_Suit')return
  if(m.step==null)return {yaw:m.yaw}
  const f=Math.min(1,Math.max(0,(t-m.step)/Math.min(.16,(m.poseEnd??u.busy)-m.step)))
  const weight=f*f*(3-2*f)
  const direction=u.moving&&u.runYaw!=null?u.runYaw:Math.atan2(u.face.x,u.face.y)
  const turn=direction-m.yaw
  const run=u.hero.id===129&&u.rush>t?'Run2':'Run'
  const base=(u.moving?run:'Idle')+(u.hero.id===193&&u.armorUntil>t?'_Suit':'')
  return {yaw:m.yaw+weight*Math.atan2(Math.sin(turn),Math.cos(turn)),weight,base,
    elapsed:groundRun(u,base,legacy)?runSeconds(u,distance):t-m.step}
}
