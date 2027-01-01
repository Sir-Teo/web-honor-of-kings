import {activeField,fixedField,nextScan} from './pulse-fields.js'
import {slowFeather} from './garuda.js'
import {chill,freezeDuration} from './zhaojun.js'
import {activeCloud,cloudFrames} from './ying.js'
import {moonslash} from './ying-timing.js'
import {coversStrike,strikeRange} from './strike-shapes.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'

const active=(f,team)=>fixedField(f)&&f.u.team===team&&activeField(f)
const prison=(w,team)=>w.kind==='prison'&&w.strike?.u.team===team&&
  w.strike.u.life===w.strike.life&&!w.strike.u.retired

const releasedCut=({fn,u,life},team)=>(fn.cut&&fn.field?.kind==='moonslash'||fn.cloud&&activeCloud(u)===fn.cloud)&&
  u.team===team&&u.hp&&u.life===life&&!u.retired

export function pendingPulses(g,team){
  return !g.replay&&(g.pulseFields.some(f=>active(f,team))||g.warnings.some(w=>prison(w,team))||
    g.queue.some(job=>releasedCut(job,team)))
}

// Copy only the upcoming scans. Read repeat deadlines from the original
// life once, then spend visits on private bodies, even when a hit is blocked.
export function lanePulses(g,team,seconds,zones,aim){
  if(g.replay)return
  const end=g.time+seconds+1e-8,events=[]
  function add(field,u,slot,power,slow,mark){
    const {times,next,stride,radius}=field
    if(times[next]>end)return
    const visits=new Map()
    zones.push({center:field,radius})
    for(let i=next;i<times.length&&times[i]<=end;i++){
      events.push({at:times[i],start:field.show==null?Infinity:field.show-(field.warning||0),center:field,u,slot,power,slow,radius,mark,
        eligible(b){
          const first=visits.get(b)??nextScan(b.original,field)
          if(i<first)return false
          visits.set(b,i+stride)
          return true
        }})
    }
  }
  function single(z){
    if(z.at>end)return
    zones.push(z)
    events.push(z)
  }
  for(const f of g.pulseFields)if(active(f,team))
    add(f,f.u,f.slot,f.power,f.slow,aim?.source===f?aim.mark:undefined)
  for(const w of g.warnings)if(prison(w,team))
    single({at:impactTime(g.time,w.at-g.time),start:w.start,center:w,radius:w.radius,
      u:w.strike.u,power:w.strike.power(),slot:1,mark:aim?.source===w?aim.mark:undefined})
  // Each strip can touch a soldier once, even through immunity. The
  // trail and the wider closing slash share one visit history.
  function visit(seen,area,origin,v){
    return b=>{
      if(seen.has(b.original)||!coversStrike(area,origin,v,b))return false
      seen.add(b.original)
      return true
    }
  }
  // Each Moonslash cut has a separate active window. A late entrant
  // can be launched on any scan, then held in place for the second cut.
  for(const job of g.queue)if(releasedCut(job,team)){
    const {u,fn:{field,cut,cloud}}=job
    if(cloud){
      const seen=new Set(cloud.seen)
      const zone={center:cloud.wave.p,radius:0}
      for(const area of cloudFrames(g.time,cloud,u.stun)){
        if(area.at>end)break
        const {origin:center,at,point,v}=area
        const radius=strikeRange(area)+1e-8
        zone.radius=Math.max(zone.radius,radius)
        events.push({u,center,at,point,radius,start:job.at,cloud,power:cloud.power,eligible:visit(seen,area,center,v)})
      }
      if(zone.radius)zones.push(zone)
      continue
    }
    const first=impactTime(g.time,job.at-g.time)
    if(first>end||first>=cut.until-1e-8)continue
    const zone={center:field.origin,radius:strikeRange(moonslash)+1e-8}
    zones.push(zone)
    const slash={...zone,u,start:job.at,power:field.power,cut,
      eligible:visit(new Set(cut.seen),moonslash,field.origin,field.v)}
    for(let at=first;at<=end&&at<cut.until-1e-8;at=advanceTime(at,1/tickRate))
      events.push({...slash,at})
  }
  if(aim&&!aim.source){
    if(aim.burst)single({...aim.burst,u:aim.u,slot:-1,mark:aim.mark,start:Infinity})
    if(aim.field)add(aim.field,aim.u,aim.slot,aim.power,aim.slow,aim.mark)
    else single({...aim,start:aim.slot===0?-Infinity:Infinity})
  }
  if(!events.length)return
  events.sort((a,b)=>a.at-b.at||a.start-b.start)
  let index=0
  function resolve(frame,hit){
    while(index<events.length&&events[index].at<=frame.time+1e-8){
      const z=events[index++],{u,slot}=z
      for(const b of frame.enemies(u,z.radius,z.center)){
        if(b.kind!=='minion'||z.eligible&&!z.eligible(b))continue
        if(z.center.item){
          hit(u,b,z.power,'pulse',{secondary:true,point:z.center})
          continue
        }
        if(z.cut||z.cloud){
          const landed=hit(u,b,z.power,'pulse',{magic:false,point:z.point,stun:z.cut?.first?moonslash.launch:0})
          if(landed&&z.cloud)slowFeather(frame,b,z.cloud.slow)
          continue
        }
        const hp=b.hp
        if(!hit(u,b,z.power,'pulse',{stun:slot===1?freezeDuration:0,freeze:slot===1,burst:slot===-1}))continue
        if(u.hero.id===110)slowFeather(frame,b,z.slow)
        else chill(u,b,frame.time)
        if(hp>b.hp)z.mark?.(b,hp,z.at,slot)
      }
    }
  }
  return {last:events.at(-1).at,resolve}
}
