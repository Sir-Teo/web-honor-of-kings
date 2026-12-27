import {laneSpellContacts} from './lane-spells.js'
import {impactCountdown,tickRate} from './match-clock.js'

// Follow one repeat window. Soldiers can enter on different scans and a
// shield burst can finish a nearby soldier before the first storm scan.
export function pulseWave(g,hidden,aim){
  const {field}=aim,marks=new Map(),u=g.player
  const end=field?field.times[Math.min(field.next+field.stride,field.times.length)-1]:aim.at
  const limit=Math.round((end-g.time)*tickRate)
  function mark(b,hp,at,slot){
    const target=b.original,remaining=b.hp,prior=marks.get(target)
    const loss=(prior?.loss??0)+hp-remaining
    const name=slot===-1?'Burst':slot===1?'Prison':slot===2?prior?'Burst + Storm':'Storm':field?'Pulse':'Ice'
    marks.set(target,{target,at,remaining,loss,name,slot,color:remaining?'#97ffea':'#ffab98'})
  }
  laneSpellContacts(g,u.team,limit,undefined,{...aim,u,hidden,mark})
  let first=Infinity,kos=0
  for(const m of marks.values()){
    if(m.slot!==-1)first=Math.min(first,m.at)
    if(!m.remaining)kos++
  }
  for(const m of marks.values()){
    const name=m.at>first?impactCountdown(m.at,g.time):m.name
    m.label=name+' · '+(m.remaining?'−'+Math.round(m.loss)+' HP':'KO')
  }
  const count=marks.size
  const summary=count?count+(count===1?' minion':' minions')+' · '+kos+' KO':undefined
  return {marks,first,summary}
}
