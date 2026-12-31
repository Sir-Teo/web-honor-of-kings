import {spearDirections,spearRunOffsets,cloudSpeed,cloudStride,restTiming} from './assets/hero-transitions.js'
import {runSeconds,spearAge} from './locomotion.js'
import {moonslash,chase,chargeWeight,spin,sweep,starburn,peaceTiming,thrustTiming,fireTiming} from './ying-timing.js'
import {attackClock,attackFraction} from './attack-motion.js'
import {contactFraction} from './melee.js'

// Spell3 holds the opening pose, then Spell3_1 starts from frame zero.
// Fit the follow-up contacts to the middle of their respective clips.
export function starElapsed(remaining,age,clip,circle=false){
  if(remaining===2)return Math.min(starburn.windup,age)
  if(remaining)return Math.min(age,26/clip.rate)
  const cast=circle?spin:sweep
  const f=age<cast.hit?age/cast.hit:1+(age-cast.hit)/(cast.recovery-cast.hit)
  return Math.min(1,f/2)*(clip.rows.length-1)/clip.rate
}
export function moonElapsed(age){
  const [first,second]=moonslash.hits
  const frame=age<first?3*age/first:age<second?3+9*(age-first)/(second-first):12+30*(age-second)
  return frame/30
}

// The control lock ends before the animation. At rest, continue the
// original clip without delaying movement, attacks or the next cast.
export function yingFollowThrough(slot,length){
  if(slot===0)return moonslash.hits[1]+length-12/30
  if(slot===1)return length/cloudSpeed
}

// Only project to the next contact. Playback and the menu already supply
// an exact sample time, while a live frame can be ahead of the combat tick.
function spearFraction(u,a,t,now){
  const duration=u.busy-u.attackAt
  const current=(t-u.attackAt)/duration
  if(now<=t)return current
  const form=a==='Spell4_Run'?peaceTiming:a==='Spell5'?thrustTiming:fireTiming
  const next=form.hits.find(hit=>hit>current*form.duration+1e-8)
  return Math.min((now-u.attackAt)/duration,next==null?1:next/form.duration)
}

export const yingClips=[
  ...Object.values(spearDirections),'Spell3','Spell5','Spell6',cloudStride.intro,cloudStride.loop,'Spell2_2','Spell3_1','Spell3_2','Spell3_3',
  'Atk1_Run','Atk2_Run','Atk3_Run','Run01','Run_Idle','Idle01','Idle01_Up','Run_Rest',
  'Spell2_1','Spell4_Idle','Spell5_Idle01','Spell6_1'
]

// Automatic exits begin before the source clip stops. Advance both
// clips through the blend, then carry the incoming pose into its loop.
function transition(u,m,t,name,from,next,distance){
  const entering=m.last===from||from==='Run01'&&m.last==='Atk_Rest01'
  if(!entering&&m.last!==name)return {name:next}
  const {cycles,blend}=restTiming['538-'+name],clip=m.clips[name]
  const start=entering?t:m.since
  const exit=start+cycles*(clip.rows.length-1)/clip.rate
  const elapsed=Math.max(0,t-start),age=t-exit
  if(age<0)return {name,elapsed,once:true}
  if(age>=blend)return {name:next,since:exit}
  const running=next==='Run'
  return {name,elapsed,base:next,weight:1-age/blend,
    baseTime:running?runSeconds(u,distance,next):age,yaw:running?u.runYaw:undefined}
}

// All three MoveState trees use Idle01 when stopped. The running
// introduction exits at 75% of its playable frames. The action (not the
// last movement change) starts the final 700 ms of the hold.
function chargingPose(u,m,t,distance){
  const {idle,intro,loop,finish,exit,rate,blend}=cloudStride
  const age=Math.max(0,t-u.chargingAt)
  const weight=chargeWeight(u,t)
  const idleTime=age*rate
  if(weight<=0)return {name:idle,elapsed:idleTime,once:false}
  const clip=m.clips[intro]
  const opening=u.cloudStep?.intro?exit*(clip.rows.length-1)/clip.rate:0
  const closing=age+1e-8>=chase.closing
  const name=closing?finish:age+1e-8<opening?intro:loop
  const elapsed=closing?Math.max(0,age-chase.closing):name===intro?age:Math.max(0,age-opening)*rate
  const pose={name,elapsed,once:name!==loop,yaw:u.moving?u.runYaw:undefined}
  if(weight<1)return {...pose,base:idle,baseTime:idleTime,weight}
  if(name===intro&&age<blend){
    const base=spearAge(u,u.chargingAt)<3?'Run01':'Run'
    return {...pose,base,baseTime:runSeconds(u,distance,base),weight:age/blend}
  }
  return pose
}

export function yingPose(u,m,a,t,now=t,distance){
  if(a===cloudStride.intro&&u.chargingAt!=null)
    return chargingPose(u,m,Math.max(t,now),distance)
  const name=a==='Idle'&&m.last===u.action&&!u.recall?u.action:a
  if(u.yingCast&&(name==='Spell1'||name==='Spell2_2')){
    const clip=m.clips[name],age=Math.max(0,t-u.yingCast.start)
    const elapsed=name==='Spell1'?moonElapsed(age):age*cloudSpeed
    if(elapsed*clip.rate<clip.rows.length-1)
      return {name,elapsed,yaw:u.yingCast.yaw,once:true}
  }
  if(u.yingCast&&['Spell3','Spell3_1','Spell3_2','Spell3_3'].includes(a)){
    const {start,yaw,dashAt}=u.yingCast
    const left=a==='Spell3'?2:a==='Spell3_1'?1:0
    const local=Math.max(0,t-(left===1?dashAt??start:start))
    return {name:a,elapsed:starElapsed(left,local,m.clips[a],a==='Spell3_3'),yaw,once:true}
  }
  if(a==='Idle'||a==='Run'){
    const age=spearAge(u,t)
    if(!Number.isFinite(age))return
    if(age<3)return a==='Run'?{name:'Run01'}:transition(u,m,t,'Run_Idle','Run01','Idle01')
    if(a==='Run')return transition(u,m,t,'Run_Rest','Run01','Run',distance)
    return transition(u,m,t,'Idle01_Up','Idle01','Idle')
  }
  if(u.attackAt==null)return
  if(!/^Atk[123]$/.test(a)&&!['Spell4_Run','Spell5','Spell6'].includes(a))return
  const ordinary=a.startsWith('Atk')
  const f=Math.min(.99999,ordinary?attackFraction(u,attackClock(u,t,now)):spearFraction(u,a,t,now))
  const yaw=u.yingAim
  const frame=(name,index)=>({name,elapsed:index/m.clips[name].rate,yaw})
  if(ordinary){
    const standing=m.clips[a].rows.length-1,motion=u.swingMotion
    // Preserve the standing hit sample if movement and damage share a tick.
    if(!u.yingMoving&&(motion?.action!==a||motion.start!==u.attackAt||
       motion.step==null||t<motion.step||t===motion.landed))return frame(a,f*standing)
    const name=a+'_Run',end=m.clips[name].rows.length-1
    let progress,index
    if(u.yingMoving){
      // Running strikes share the opening frames but have a shorter recovery.
      const hit=Math.round(standing*contactFraction(538,u.swing))
      progress=Math.max(0,(f*standing-hit)/(standing-hit))
      index=Math.min(hit,f*standing)+progress*(end-hit)
    }else{
      // The controller jumps directly into the moving follow-through. Use
      // the recorded step so a seek never starts the transition over.
      const offset=spearRunOffsets[a],duration=(motion.poseEnd??u.busy)-motion.step
      progress=Math.min(1,Math.max(0,(now-motion.step)/duration))
      index=end*(offset+(1-offset)*progress)
    }
    const pose=frame(name,index)
    pose.once=true
    if(u.moving){
      const turn=(u.runYaw??yaw)-yaw
      pose.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*progress
    }
    return pose
  }
  if(a==='Spell4_Run'){
    // The side and back steps each contain one full spin.
    if(!u.moving){
      // Four alternating sweeps occupy the first 32 frames. Play the
      // follow-through after the last pulse without extending the lock.
      const pose=frame('Spell4_Idle',f<.75?32*f:24+144*(f-.75))
      return {...pose,weight:1}
    }
    // Convert the walk direction to SpellX/SpellY in the spear's local frame.
    // All four clips finish one spin at frame 24. Later samples contain
    // different exits, including a large change of stance in the left step.
    const turn=(u.runYaw??yaw)-yaw,x=-Math.sin(turn),y=Math.cos(turn)
    const side=spearDirections[x<0?'x-':'x+'],forward=spearDirections[y<0?'y-':'y+']
    const index=(f*2%1)*24
    if(Math.abs(x)<1e-7)return frame(forward,index)
    if(Math.abs(y)<1e-7)return frame(side,index)
    // The two projections give the relative weights on the edge between
    // the neighboring directions. Diagonal inputs sample both equally.
    return {...frame(side,index),base:forward,baseTime:index/m.clips[forward].rate,
      weight:Math.abs(x)/(Math.abs(x)+Math.abs(y))}
  }
  if(a==='Spell5'){
    const [first,second,last]=thrustTiming.hits
    const time=f*thrustTiming.duration
    if(time<first)return frame(a,2*time/first)
    if(time<second)return frame(a,2+6*(time-first)/(second-first))
    if(time<last)return frame(a,8+14*(time-second)/(last-second))
    const progress=(time-last)/(thrustTiming.duration-last)
    if(progress<.65)return frame(a,22+14*progress/.65)
    const end=(progress-.65)/.35
    return u.moving?frame(a,36+16*end):frame('Spell5_Idle01',7*end)
  }
  const hit=fireTiming.hits[0]/fireTiming.duration
  if(f<hit)return frame(a,30*f/hit)
  const progress=(f-hit)/(1-hit)
  if(progress<.6)return frame(a,30+12*progress/.6)
  return frame('Spell6_1',20*(progress-.6)/.4)
}

// The thrown spear peaks near frame 150 of Idle_Rest. Keep the floor
// anchored while widening the view for the throw and the second vault.
export function yingFraming(pose,aspect){
  if(pose?.name!=='Idle_Rest'&&pose?.name!=='Idle_Rest01')return
  const frame=pose.elapsed*30
  const ramp=x=>{
    const p=Math.min(1,Math.max(0,x))
    return p*p*(3-2*p)
  }
  const visible=ramp((frame+9)/10)*ramp((190-frame)/10)
  const toss=pose.name==='Idle_Rest'?ramp((frame-121)/25)*ramp((178-frame)/23):0
  const span=3.3+visible*(Math.max(4.8,6.3/aspect)-3.3)+toss*4.8
  return {zoom:3.3/span,rise:(span-3.3)*.46-.15*visible,weight:visible}
}
