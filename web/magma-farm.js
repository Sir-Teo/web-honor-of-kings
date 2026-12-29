import {pullMagma} from './lian-po.js'
import {magmaRadius} from './lian-po-timing.js'
import {impactTime,tickRate} from './match-clock.js'
import {enemyDistance} from './targeting.js'

export const activeMagma=({fn,u,life},team)=>fn.slamZone&&fn.slamZone.magma===u.magma&&
  u.team===team&&u.hp&&!u.retired&&u.life===life

// Homing shots use the same pull as spell forecasts. The final step
// happens before the damage scan, including a partial first pull.
export function pullSoldier(t,b,jobs){
  for(const {u} of jobs)if(t<=u.magma.end+1e-8&&enemyDistance(u,b,u.magma,magmaRadius,t)>=0)
    pullMagma(u.magma,b,t,1/tickRate)
}

// Hold the charge at its original point when Lian Po dashes out.
// The damage ring depends on terrain and the body position after pull.
export function magmaFields(g,team,include){
  if(g.replay)return
  const fields=[]
  for(const [order,job] of g.queue.entries()){
    if(!activeMagma(job,team))continue
    const {u}=job,zone=job.fn.slamZone,center=zone.magma
    if(include(center,magmaRadius,u,center))
      fields.push({u,order,center,power:zone.strike.power,at:impactTime(g.time,job.at-g.time)})
  }
  if(!fields.length)return
  return {last:Math.max(...fields.map(f=>f.at)),pull(frame){
    for(const {u,center,at} of fields)if(frame.time<=at)
      for(const b of frame.enemies(u,magmaRadius,center))pullMagma(center,b,frame.time,1/tickRate)
  },resolve(frame,hit){
    for(const f of fields)if(Math.abs(frame.time-f.at)<1e-8)
      for(const b of frame.enemies(f.u,magmaRadius,f.center))
        if(!(b.invulnerable>f.at))hit(f,b,f.power(b))
  }}
}
