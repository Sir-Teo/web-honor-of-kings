import {mechOrigin} from './strike-aim.js'
import {mechContacts,mechSlow} from './liu-shan.js'
import {clawArea,clawContact,slamContact,slamRadius,spinRadius,spinTicks,mechPulseAt,slowingPulse,spinSlowDuration,clawStun,slamLaunch} from './mech-timing.js'
import {strikeRange} from './strike-shapes.js'
import {controlDuration} from './boots.js'
import {advanceTime,impactTime} from './match-clock.js'

export const activeMech=(u,team)=>(u.claw||u.mechJump||u.mechSpin?.count<spinTicks)&&
  u.team===team&&u.hp&&!u.retired

// The claw keeps its bearing but follows Liu Shan. The empowered slam
// fixes its center at takeoff. Both can land on an existing spin pulse.
export function mechFrames(g,team,seconds,include){
  if(g.replay)return
  const events=[],end=g.time+seconds+1e-8
  let walk
  for(const u of g.heroes){
    if(!activeMech(u,team))continue
    const {claw,mechJump:jump,mechSpin:spin}=u
    const time=when=>impactTime(g.time,when-g.time)
    const landing=jump&&time(jump.start+slamContact)
    if(u===g.player&&!g.botPlayer)walk=at=>mechOrigin(g,at,landing)
    function add(at,slot,cast,radius,name,slow=false){
      if(at>end)return
      const point=u===g.player&&walk?walk(at):u
      const center=slot?point:jump
      if(include(center,radius,u,u))
        events.push({u,at,slot,cast,center,point,name,slow,stun:slot===2?0:slot?clawStun:slamLaunch})
    }
    if(claw)add(time(claw.start+clawContact),1,claw,strikeRange(clawArea)+1e-8,'Robo Smash')
    if(jump)add(landing,0,jump,slamRadius,'Slam')
    if(spin)for(let i=spin.count;i<spinTicks;i++){
      const at=time(mechPulseAt(spin,i))
      if(at>end)break
      add(at,2,spin,spinRadius,'Mech spin',slowingPulse(i))
    }
  }
  if(!events.length)return
  // Stable ties use hero order, then claw, slam and spin. Immunity is
  // checked before Shroud in live mech combat, including the basic slam.
  events.sort((a,b)=>a.at-b.at)
  let next=0
  return {last:events.at(-1).at,walk,advance(frame,hit){
    while(next<events.length&&events[next].at<=frame.time+1e-8){
      const event=events[next++],{u,at,slot,cast,center,slow}=event
      let roll=cast.roll
      for(const b of mechContacts(frame,u,slot,cast.face,center)){
        if(b.invulnerable>at||b.immune>at)continue
        const blocked=b.shroud>at
        hit(event,b,roll)
        if(blocked)continue
        if(slow&&b.hp&&!(b.indomitable>at)){
          b.mechSlow=advanceTime(at,spinSlowDuration*controlDuration(b,at))
          b.mechRate=mechSlow(u)
        }
        if(!b.teleportGuards&&!g.practice?.guard.has(b.original??b))roll=null
      }
    }
  }}
}
