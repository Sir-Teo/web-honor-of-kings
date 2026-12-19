// Wwise events matched to individual parts of the same cast.
export function skillContact(id,slot,repeat,age,stun){
  if(id===538){
    if(slot===0)return age<.28?'538-cut':'538-return'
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
}

export function contact(g,target,key){
  if(!key||!g.onSound||g.concealed(target,g.player.team))return
  // Collapse a group strike into one contact. Throttle sustained beams
  // separately from the browser's general voice limit.
  const recent=g.lastContact??=new Map()
  const delay=key==='142-beam'?.45:key==='142-flame'||key==='538-star'?.35:.14
  if(g.time-(recent.get(key)??-Infinity)<delay)return
  const volume=target===g.player?1:Math.max(0,1-Math.hypot(target.x-g.player.x,target.y-g.player.y)/18)
  if(!volume)return
  recent.set(key,g.time)
  g.onSound(key,volume*.62)
}
