import {steerBefore,steeringInput} from './ground-steering.js'
import {arenaRadius,landing,leapDuration,slashArea,slashReach,sweepContact} from './lu-bu.js'
import {coversStrike} from './strike-shapes.js'
import {impactTime} from './match-clock.js'

export const activeHalberd=(u,team)=>(u.halberdSlash||u.halberd)&&u.team===team&&u.hp&&!u.retired

// Landing is fixed. The subsequent sweep and the 200-degree thrust
// follow Lu Bu, but walking and Flash cannot turn the thrust.
export function halberdFrames(g,team,seconds,include){
  if(g.replay)return
  const events=[],end=g.time+seconds+1e-8
  for(const u of g.heroes){
    if(!activeHalberd(u,team))continue
    const {halberd:jump,halberdSlash:slash}=u
    const origin=jump?.to??u,ring=arenaRadius+1e-8
    if(jump){
      const at=impactTime(g.time,jump.start+landing-g.time)
      if(at<=end&&include(origin,ring,u,origin))
        events.push({u,at,point:origin,radius:ring,power:0,launch:1,name:'Landing'})
    }
    const at=impactTime(g.time,(jump?jump.start+sweepContact:slash.at)-g.time)
    if(at>end)continue
    const moving=u===g.player&&!g.botPlayer&&steeringInput(g)
    const point=moving?steerBefore(g,u,at,jump?jump.start+leapDuration:g.time,origin):origin
    const thrust=!jump&&!slash.sweep
    const radius=thrust?slashReach:ring
    if(include(point,radius,u,origin))
      events.push({u,at,point,radius,dir:thrust&&slash.dir,power:(jump||slash).power,
        name:thrust?'Thrust':'Halberd sweep'})
  }
  if(!events.length)return
  events.sort((a,b)=>a.at-b.at)
  let next=0
  return {last:events.at(-1).at,advance(frame,hit){
    while(next<events.length&&events[next].at<=frame.time+1e-8){
      const event=events[next++],{u,at,point,radius,dir,launch}=event
      let targets=frame.enemies(u,radius,point)
      if(dir)targets=targets.filter(e=>coversStrike(slashArea,point,dir,e))
      // Only visible heroes in this private frame can grant enchantment.
      // Missing every hero strips it on Thrust, but preserves it on a sweep.
      const pure=!launch&&(!dir&&u.enchant>at||
        targets.some(e=>e.hero&&!(e.invulnerable>at||e.shroud>at)))
      for(const b of targets)if(!(b.invulnerable>at))hit(event,b,pure)
    }
  }}
}
