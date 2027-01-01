import {attackRate} from './attack-speed.js'
import {arrowOrigin,icicles,rangedArrival,rangedContact,rangedLaunch,rangedTiming} from './ranged.js'
import {iciclesReady} from './zhaojun.js'

// Trace the next homing attack from its windup pose. The item preview
// needs the first unblocked primary. Defense checks need every arrival,
// including Yu's secondary bolt, before applying immunity per damage type.
export function rangedTimes(g,u,v,start,p,until,point,all,onArrival){
  const id=u.hero.id
  const yaw=p.x===u.x&&p.y===u.y?Math.atan2(u.face.x,u.face.y):Math.atan2(p.x-u.x,p.y-u.y)
  const duration=rangedTiming[id].recovery/(1000*attackRate(u,start))
  const index=id===174&&u.nextBolt>start?3:0
  const ice=id===152&&iciclesReady(u,start)
  const count=ice?icicles.length:index===3&&all?2:1
  const times=[]
  for(let i=0;i<count;i++){
    const s={v,ice,offset:i-1,dryad:index===3&&i===1}
    const {arrow,delay}=rangedLaunch(id,index,duration,s)
    s.speed=arrow.speed/1000
    if(delay)s.launch={arrow,yaw,at:start+delay}
    else Object.assign(s,arrowOrigin(u,p,arrow,yaw),{hitRadius:arrow.depth/2000})
    const at=all?rangedArrival(g,u,s,start,until,point):
      rangedContact(g,u,s,start,times[0]??until,point)
    // Each later icicle follows the path left by earlier hits.
    if(at!=null&&onArrival)onArrival(s,at)
    if(all)times.push(at)
    else if(at!=null)times[0]=at
  }
  return times
}
