import {latestSignal,liveCall,gankPing,signalChoices,signalIcon,specialSignals} from './signals.js'
import {canGesture,hasFollowMe} from './locomotion.js'
import {riverPing} from './river-team.js'
import {defensePing} from './base-defense.js'
import {floor} from './replay-motion.js'
import {rallyRecorder} from './rally-recording.js'

export function primarySignal(g){
  return liveCall(g)?g.call:defensePing(g)||riverPing(g)||gankPing(g)
}

export const raisedSignal=c=>!!(c.spawnAt||c.heroTarget||c.waveTarget)
const names=new Map(signalChoices)
const icons=new Set([...names.keys(),...specialSignals])

// Save exactly the two markers the player could see. Keep the authored
// pulse clock separate from visibility so an interrupted call doesn't
// fade in anticipation of a switch or restart when it returns.
export function signalRecorder(g){
  const orders=[],reports=[],events=[],gestures=[]
  const gesturesEnabled=hasFollowMe(g.player.hero.id)
  const announced=new WeakMap(),objectives=rallyRecorder(g)
  function sample(rows,c){
    const last=rows.at(-1)
    if(!c){
      if(last)rows.push(g.time,null)
      return
    }
    const icon=signalIcon(c),raised=raisedSignal(c),rally=objectives.sample(c)
    const hero=c.heroTarget?g.heroes.indexOf(c.heroTarget):-1
    if(announced.get(c)!==c.at){
      announced.set(c,c.at)
      const event={at:g.time,name:c.label||names.get(c.type)+'!'}
      if(rally!=null)event.rally=rally
      events.push(event)
    }
    if(last&&last.at===c.at&&last.until===c.until&&last.type===c.type&&
      last.icon===icon&&last.hero===hero&&last.raised===raised&&last.rally===rally){
      const p=last.points
      if(p.at(-2)!==c.x||p.at(-1)!==c.y)p.push(g.time,c.x,c.y)
      return
    }
    const row={at:c.at,until:c.until,type:c.type,icon,hero,raised,points:[g.time,c.x,c.y]}
    if(rally!=null)row.rally=rally
    rows.push(g.time,row)
  }
  // Only the local hero gestures. The marker can outlive an interrupted
  // clip, and a teammate's subsequent ping must never trigger it again.
  let lastAt,gesture
  function watchGesture(){
    const c=latestSignal(g),u=g.player,t=g.time
    if(!gesture&&c?.at===lastAt)return
    const idle=canGesture(g)&&!(u.busy>t||u.swingMotion?.poseEnd>t&&u.action===u.swingMotion.action||
      u.chargingAt!=null||u.hurricane)
    if(gesture&&(t>=gesture.until||c?.at!==lastAt||!idle)){
      gesture.until=Math.min(t,gesture.until)
      gesture=null
    }
    if(!c||lastAt===c.at)return
    lastAt=c.at
    if(!idle||(c.type!=='gather'&&c.type!=='coming')||t-c.at>=.15)return
    gesture={at:c.at,until:c.at+2,type:c.type}
    gestures.push(t,gesture)
  }
  function capture(){
    sample(orders,primarySignal(g))
    sample(reports,g.signalReport?.until>g.time?g.signalReport:null)
    if(gesturesEnabled)watchGesture()
  }
  // Input can arrive between simulation ticks, including just before a
  // moving target vanishes. Sample before the next visibility update.
  g.recordSignal=capture
  return {capture,finish(){
    delete g.recordSignal
    return {orders,reports,events,gestures,rallies:objectives.finish()}
  }}
}

export function gestureAt(track,time){
  const rows=track?.gestures
  if(!Array.isArray(rows)||rows.length%2)return
  const c=rows[floor(rows,time,2)+1]
  if(c?.at<=time&&c.until>time)return c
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
