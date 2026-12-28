import {impactTime} from './match-clock.js'
import {splitRadius} from './gao-motion.js'
import {slingMark} from './contact-control.js'
import {targetable} from './targeting.js'

function active(job,team){
  const f=job.fn.field
  if(f?.kind!=='split'&&!(f?.kind==='shadow'&&f.target?.kind==='minion'))return false
  const {u,life}=job
  return u.team===team&&!u.retired&&u.hp&&u.life===life
}

export function pendingSplit(g,team){
  return !g.replay&&g.queue.some(job=>active(job,team))
}

// A committed cut scans each soldier once. Never sample which soldier
// gets the follow-up. A confirmed shadow travels with the selected life.
export function laneSplit(g,team,seconds,zones,hidden){
  if(g.replay)return
  const fields=[]
  let last=0
  for(const [seq,job] of g.queue.entries()){
    if(!active(job,team)||job.at>g.time+seconds+1e-8)continue
    const f=job.fn.field,at=impactTime(g.time,job.at-g.time)
    if(f.target){
      if(!targetable(f.target,at,f.life)||hidden?.has(f.target)||g.concealed(f.target,team))continue
      zones.push({center:f.target,radius:0})
      last=Math.max(last,at)
    }else{
      zones.push({center:f.center,radius:splitRadius})
      last=Math.max(last,f.until)
    }
    fields.push({f,at,seq,u:job.u,seen:f.seen&&new Set(f.seen)})
  }
  if(!fields.length)return
  function advance(frame,hit,bodies){
    const t=frame.time
    for(const {f,at,seq,u,seen} of fields){
      if(t+1e-8<at)continue
      const strike=(b,power)=>{
        if(b.immune>t)return
        const mark=slingMark(u,b,t)
        if(hit(u,b,power,'split',{magic:false,stun:mark?1:0,seq})&&mark)b.dagger={...mark,triggered:true}
      }
      if(f.target){
        const b=bodies.get(f.target)
        if(Math.abs(t-at)<1e-8&&b&&targetable(b,t,f.life))strike(b,f.field.power)
      }else if(t+1e-8<f.until){
        for(const b of frame.enemies(u,splitRadius+1e-8,f.center)){
          if(b.kind!=='minion'||seen.has(b.original))continue
          seen.add(b.original)
          strike(b,f.power)
        }
      }
    }
  }
  return {last,advance}
}
