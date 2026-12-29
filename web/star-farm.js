import {starScans,starLaunch,starburn} from './starburn.js'
import {coversStrike,strikeRange} from './strike-shapes.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {targetable} from './targeting.js'

const activeStar=(a,team)=>a.star?.hit&&a.team===team&&a.hp&&!a.retired&&a.life===a.star.life

const activeFire=({u,fn,life},team)=>fn.field?.kind==='spearFire'&&u.team===team&&u.hp&&!u.retired&&u.life===life

export function pendingStar(g,team){
  return g.heroes.some(a=>activeStar(a,team))||g.queue.some(job=>activeFire(job,team))
}

// The outward and returning passes each visit a body once. Every stab
// is independent, including against soldiers launched by the first pass.
export function starFarm(g,team,horizon,include){
  const events=[]
  for(const a of g.heroes){
    if(!activeStar(a,team))continue
    const s=a.star
    if(s.start+starburn.windup>horizon+1e-8||!include(s.origin,strikeRange(starburn.pass)+1e-8,a,a))continue
    starScans(g.time,s,(frames,name,pass,visits)=>{
      const seen=new Set(visits)
      for(const area of frames){
        if(area.at>horizon+1e-8)break
        events.push({u:a,area,seen,power:pass?s.main:s.main/2,launch:pass?starLaunch:0,
          name:pass&&name==='Return'?'Starburn return':pass?name:'Starburn stab'})
      }
    })
  }
  // Roaring Sun replaces the dash with a fixed circle or sector.
  // Its physical strike shares one history across the active window.
  // The queued magic burns have independent visits and bypass Shroud.
  const queue=[],fields=new Map()
  for(const [order,job] of g.queue.entries()){
    if(job.at>horizon+1e-8||!activeFire(job,team))continue
    const {u,fn}=job,f=fn.field
    if(!fields.has(f))fields.set(f,include(f.origin,f.radius+1e-8,u,f.lit?f.origin:u))
    if(!fields.get(f))continue
    const burn=!!fn.spearBurn,seen=burn?null:new Set(f.seen)
    for(let at=impactTime(g.time,job.at-g.time);at<=horizon+1e-8;at=advanceTime(at,1/tickRate)){
      if(!burn&&at>=f.until-1e-8)break
      const area={at,origin:f.origin,v:f.v,radius:f.radius,cos:f.cos,point:u}
      queue.push({u,area,seen,burn,order,power:burn?f.burn:f.power,
        name:burn?'Spear burn':f.circle?'Spin':'Sweep'})
      if(burn)break
    }
  }
  if(!events.length&&!queue.length)return
  events.sort((a,b)=>a.area.at-b.area.at)
  queue.sort((a,b)=>a.area.at-b.area.at)
  return {advance:timeline(events),queued:timeline(queue),last:Math.max(events.at(-1)?.area.at??0,queue.at(-1)?.area.at??0)}
}

function timeline(events){
  let next=0
  return (t,bodies,hit)=>{
    while(next<events.length&&events[next].area.at<=t+1e-8){
      const event=events[next++],{area,seen}=event
      for(const [e,b] of bodies){
        if(e.kind!=='minion'&&!e.buff||seen?.has(e)||b.returning||!targetable(b,t)||
           !coversStrike(area,area.origin,area.v,b))continue
        seen?.add(e)
        hit(event,b)
      }
    }
  }
}
