import {starScans,starLaunch,starburn} from './starburn.js'
import {coversStrike,strikeRange} from './strike-shapes.js'
import {targetable} from './targeting.js'

export const activeStar=(a,team)=>a.star?.hit&&a.team===team&&a.hp&&!a.retired&&a.life===a.star.life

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
  if(!events.length)return
  events.sort((a,b)=>a.area.at-b.area.at)
  let next=0
  function advance(t,bodies,hit){
    while(next<events.length&&events[next].area.at<=t+1e-8){
      const event=events[next++],{area,seen}=event
      for(const [e,b] of bodies){
        if(e.kind!=='minion'&&!e.buff||seen.has(e)||b.returning||!targetable(b,t)||
           !coversStrike(area,area.origin,area.v,b))continue
        seen.add(e)
        hit(event,b)
      }
    }
  }
  return {advance,last:events.at(-1).area.at}
}
