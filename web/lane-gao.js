import {seekShadow} from './double-motion.js'
import {impactTime} from './match-clock.js'
import {coversStrike} from './strike-shapes.js'
import {splitRadius,strikeFrames} from './gao-motion.js'
import {slingStun} from './gao.js'
import {slingMark} from './contact-control.js'
import {targetable} from './targeting.js'

function active(job,team){
  const f=job.fn.field
  if(f?.kind!=='gao'&&f?.kind!=='split'&&!(f?.kind==='shadow'&&f.target?.kind==='minion'))return false
  const {u,life}=job
  return u.team===team&&!u.retired&&u.hp&&u.life===life
}

const moving=(u,team)=>u.strike&&u.team===team&&u.hp&&!u.retired&&u.life===u.strike.life

export function pendingGao(g,team){
  return !g.replay&&(g.heroes.some(u=>moving(u,team))||g.queue.some(job=>active(job,team)))
}

// A committed cut scans each soldier once. Never sample which soldier
// gets the follow-up. A confirmed shadow travels with the selected life.
export function laneGao(g,team,seconds,zones,hidden){
  if(g.replay)return
  const fields=[],sweeps=[]
  let last=0
  // Strike moves before queued spells and remains at its landing
  // for three further scans. Advance only a private contact history.
  function addSweep(dash,landed,seq){
    const frames=strikeFrames(g.time,dash,landed)
    if(!frames.length||frames[0].at>g.time+seconds+1e-8)return
    zones.push({center:dash,radius:Math.hypot(dash.left+dash.front,dash.width)})
    last=Math.max(last,frames.at(-1).at)
    sweeps.push({dash,frames,seq,seen:new Set(dash.seen)})
  }
  for(const u of g.heroes)if(moving(u,team))addSweep(u.strike,false,sweeps.length)
  for(const [seq,job] of g.queue.entries()){
    if(!active(job,team)||job.at>g.time+seconds+1e-8)continue
    const f=job.fn.field,at=impactTime(g.time,job.at-g.time)
    if(f.kind==='gao'){
      addSweep(f.strike,true,seq)
      continue
    }
    if(f.target){
      if(f.target.life!==f.life||!f.target.hp||hidden?.has(f.target)||g.concealed(f.target,team))continue
      zones.push({center:f.target,radius:0})
      last=Math.max(last,Math.min(g.time+seconds,f.flight.end))
    }else{
      zones.push({center:f.center,radius:splitRadius})
      last=Math.max(last,f.until)
    }
    fields.push({f,at,seq,u:job.u,flight:f.flight&&{...f.flight},seen:f.seen&&new Set(f.seen)})
  }
  if(!fields.length&&!sweeps.length)return
  function advance(frame,hit,bodies,tick){
    const t=frame.time
    function strike(u,b,power,seq,kind='split',point=u){
      if(b.immune>t)return
      const mark=slingMark(u,b,t)
      if(hit(u,b,power,kind,{magic:false,stun:mark?slingStun:0,seq,point})&&mark)b.dagger={...mark,triggered:true}
    }
    for(const {dash,frames,seq,seen} of sweeps){
      const area=frames[tick-frames[0].n]
      if(!area)continue
      const kind=area.queued?'tail':'strike'
      for(const b of frame.units){
        if(b.kind!=='minion'||seen.has(b.original)||!targetable(b,t)||!coversStrike(area,area.origin,area.v,b))continue
        seen.add(b.original)
        strike(dash.u,b,dash.power,seq,kind,area.point)
      }
    }
    for(const {f,at,seq,u,seen,flight} of fields){
      if(t+1e-8<at)continue
      if(f.target){
        const b=bodies.get(f.target)
        if(!b||flight.done)continue
        if(seekShadow(flight,b,t)){
          flight.done=true
          if(targetable(b,t,f.life))strike(u,b,f.field.power,seq)
        }else if(t>=flight.end)flight.done=true
      }else if(t+1e-8<f.until){
        for(const b of frame.enemies(u,splitRadius+1e-8,f.center)){
          if(b.kind!=='minion'||seen.has(b.original))continue
          seen.add(b.original)
          strike(u,b,f.power,seq)
        }
      }
    }
  }
  return {last,advance}
}
