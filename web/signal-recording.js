import {liveCall,gankPing,signalChoices,signalIcon,specialSignals} from './signals.js'
import {riverPing} from './river-team.js'
import {floor} from './replay-motion.js'

export function primarySignal(g){
  return liveCall(g)?g.call:riverPing(g)||gankPing(g)
}

export const raisedSignal=c=>!!(c.spawnAt||c.heroTarget||c.waveTarget)
const names=new Map(signalChoices)
const icons=new Set([...names.keys(),...specialSignals])

// Save exactly the two markers the player could see. Keep the authored
// pulse clock separate from visibility so an interrupted call doesn't
// fade in anticipation of a switch or restart when it returns.
export function signalRecorder(g){
  const orders=[],reports=[],events=[]
  const announced=new WeakMap()
  function sample(rows,c){
    const last=rows.at(-1)
    if(!c){
      if(last)rows.push(g.time,null)
      return
    }
    const icon=signalIcon(c),raised=raisedSignal(c)
    const hero=c.heroTarget?g.heroes.indexOf(c.heroTarget):-1
    if(announced.get(c)!==c.at){
      announced.set(c,c.at)
      events.push({at:g.time,name:c.label||names.get(c.type)+'!'})
    }
    if(last&&last.at===c.at&&last.until===c.until&&last.type===c.type&&
      last.icon===icon&&last.hero===hero&&last.raised===raised){
      const p=last.points
      if(p.at(-2)!==c.x||p.at(-1)!==c.y)p.push(g.time,c.x,c.y)
      return
    }
    rows.push(g.time,{at:c.at,until:c.until,type:c.type,icon,hero,raised,points:[g.time,c.x,c.y]})
  }
  function capture(){
    sample(orders,primarySignal(g))
    sample(reports,g.signalReport?.until>g.time?g.signalReport:null)
  }
  // Input can arrive between simulation ticks, including just before a
  // moving target vanishes. Sample before the next visibility update.
  g.recordSignal=capture
  return {capture,finish(){
    delete g.recordSignal
    return {orders,reports,events}
  }}
}

export function signalsAt(track,time,heroes){
  const calls=[]
  if(!track)return calls
  for(const rows of [track.orders,track.reports]){
    if(!Array.isArray(rows)||rows.length%2)continue
    const c=rows[floor(rows,time,2)+1]
    if(!(c?.at<=time&&time<c.until)||!names.has(c.type)||!icons.has(c.icon))continue
    const p=c.points
    if(!Array.isArray(p)||p.length%3)continue
    const i=floor(p,time,3)
    if(i<0||!Number.isFinite(p[i+1])||!Number.isFinite(p[i+2]))continue
    calls.push({at:c.at,until:c.until,type:c.type,icon:c.icon,raised:c.raised,
      x:p[i+1],y:p[i+2],heroTarget:heroes[c.hero]})
  }
  return calls
}
