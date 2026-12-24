import {clips} from './assets/audio/combat/clips.js'
import {inSight} from './vision.js'

// Check the event source at emission, before its owner moves or a hit
// reveals the brush. Replays retain this decision independently of distance.
export function audibleTo(g,source,team){
  return source.team===team||(source.hero?!g.concealed(source,team):inSight(g,source,team))
}

// Visibility belongs to the team even when the camera is following an ally.
// Keep the player's own feedback centered during a map drag.
export function acoustics(g,source){
  const player=g.player
  if(source===player)return {volume:1,pan:0}
  if(!audibleTo(g,source,player.team))return
  return relativeMix(g.audioView||player,source)
}

export function relativeMix(listener,source){
  const dx=source.x-listener.x,dy=source.y-listener.y
  const volume=1-Math.hypot(dx,dy)/18
  if(volume<=0)return
  const pan=Math.max(-.85,Math.min(.85,dx/(listener.halfWidth||18)))
  return {volume,pan}
}

// Atk1–4 and Atk5–8 repeat the same four stances on opposite hands.
export function thunderSound(index,legacy){
  const stance=['attack','close','enhanced','close-enhanced'][index%4]
  return (legacy?'537-legacy-':'537-')+stance
}

export function basicSound(id){
  const key=id+'-hit'
  if(id===142||id===538||clips[key])return key
}

// Wwise events matched to individual parts of the same cast.
export function skillContact(id,slot,repeat,stun){
  if(id===538){
    if(slot===0)return stun?'538-cut':'538-return'
    if(slot===1)return '538-rush'
    return repeat?'538-sweep':'538-star'
  }
  if(id===142){
    if(slot===0)return '142-flame'
    if(slot===1)return stun?'142-vortex':'142-pulse'
    return '142-beam'
  }
  if(id===105)return slot===0?'105-ram':slot===1?'105-magma':null
  if(id===537)return slot===0?'537-dash':slot===1?'537-judgment':'537-echo'
  if(clips[id+'-impact'])return id+'-impact'
}

export function contact(g,target,key){
  if(!key)return
  // Collapse a group strike into one contact. Throttle sustained beams
  // separately from the browser's general voice limit.
  let delay=.14
  if(key==='142-beam')delay=.45
  else if(key==='142-flame'||key==='538-star')delay=.35
  else if(clips[key]&&key.endsWith('-impact'))delay=.25
  g.recordSound?.(target,key,'hit',delay)
  if(!g.onSound)return
  const recent=g.lastContact??=new Map()
  if(g.time-(recent.get(key)??-Infinity)<delay)return
  const mix=acoustics(g,target)
  if(!mix)return
  recent.set(key,g.time)
  g.onSound(key,mix.volume*.62,mix.pan)
}
