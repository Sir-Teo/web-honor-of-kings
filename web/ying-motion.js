import {spearDirections,cloudSpeed,restTiming} from './assets/hero-transitions.js'
import {runSeconds,spearAge} from './locomotion.js'
import {starburn} from './starburn.js'
import {attackClock,attackFraction} from './attack-motion.js'
import {contactFraction} from './melee.js'

// Spell3_1 turns back at frame 20 and finishes the return near frame 26.
// Roaring Sun fits a separate forward or circular clip to its action lock.
export function starElapsed(first,age,clip){
  const end=clip.rows.length-1
  return first?Math.min(age,26/clip.rate):Math.min(1,age/starburn.sweep)*end/clip.rate
}

export const yingClips=[
  ...Object.values(spearDirections),'Spell5','Spell6','Spell2_Run01','Spell2_2','Spell3_1','Spell3_2','Spell3_3',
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

export function yingPose(u,m,a,t,now=t,distance){
  // While stationary Cloudchaser winds up once. Frame 20 meets the
  // opening stance of Spell2_2, so hold it until release or movement.
  if(a==='Spell2_Run01'&&u.chargingAt!=null&&!u.moving)
    return {name:'Spell2_1',elapsed:Math.min(20/30,t-u.chargingAt)}
  // The controller plays this non-looping clip at 1.4x. At rest its
  // recovery can finish after the lock without delaying another input.
  if(u.yingCast&&(a==='Spell2_2'||a==='Idle'&&m.last==='Spell2_2'&&u.action==='Spell2_2'&&!u.recall)){
    const clip=m.clips.Spell2_2,elapsed=Math.max(0,t-u.yingCast.start)*cloudSpeed
    if(elapsed*clip.rate<clip.rows.length-1)
      return {name:'Spell2_2',elapsed,yaw:u.yingCast.yaw,once:true}
  }
  if(u.yingCast&&['Spell1','Spell3_1','Spell3_2','Spell3_3'].includes(a)){
    const {start,yaw}=u.yingCast
    const age=Math.max(0,t-start)
    if(a!=='Spell1')return {name:a,elapsed:starElapsed(a==='Spell3_1',age,m.clips[a]),yaw}
    const end=m.clips[a].rows.length-1
    // Moonslash returns to the low strike at frame 12.
    const index=age<.28?12*age/.28:12+(end-12)*(age-.28)/.37
    return {name:a,elapsed:Math.min(index,end)/30,yaw}
  }
  if(a==='Idle'||a==='Run'){
    const age=spearAge(u,t)
    if(!Number.isFinite(age))return
    if(age<3)return a==='Run'?{name:'Run01'}:transition(u,m,t,'Run_Idle','Run01','Idle01')
    if(a==='Run')return transition(u,m,t,'Run_Rest','Run01','Run',distance)
    return transition(u,m,t,'Idle01_Up','Idle01','Idle')
  }
  if(u.attackAt==null)return
  const age=t-u.attackAt
  if(!/^Atk[123]$/.test(a)&&!['Spell4_Run','Spell5','Spell6'].includes(a))return
  const ordinary=a.startsWith('Atk')
  const f=Math.min(.99999,ordinary?attackFraction(u,attackClock(u,t,now)):age/(u.busy-u.attackAt))
  const yaw=u.yingAim
  const frame=(name,index)=>({name,elapsed:index/m.clips[name].rate,yaw})
  if(ordinary){
    const standing=m.clips[a].rows.length-1
    if(!u.yingMoving)return frame(a,f*standing)
    // Running strikes share the opening frames but have a shorter recovery.
    const name=a+'_Run',hit=Math.round(standing*contactFraction(538,u.swing))
    const end=m.clips[name].rows.length-1
    const progress=Math.max(0,(f*standing-hit)/(standing-hit))
    const pose=frame(name,Math.min(hit,f*standing)+progress*(end-hit))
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
    // The two thrusts and aerial strike occur at 0, .17 and .34 seconds
    // before attack-speed scaling. Both recoveries share frame 36.
    if(f<.25)return frame(a,2+24*f)
    if(f<.5)return frame(a,8+56*(f-.25))
    if(f<.8)return frame(a,22+14*(f-.5)/.3)
    const end=(f-.8)/.2
    return u.moving?frame(a,36+17*end):frame('Spell5_Idle01',7*end)
  }
  // Wildfire hits the ground at frame 30. Its recovery starts at frame 42.
  const hit=.35/.68
  if(f<hit)return frame(a,30*f/hit)
  if(f<.65)return frame(a,30+12*(f-hit)/(.65-hit))
  return frame('Spell6_1',21*(f-.65)/.35)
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
