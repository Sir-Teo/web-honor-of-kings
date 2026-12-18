import {dist} from './kits.js'

export const commands=[
  ['attack','Attack','j'],['retreat','Retreat','u'],
  ['gather','Assemble','i'],['caution','Caution','o']
]

// Snapshot responders so a late arrival or respawn can't inherit an old call.
export function sendSignal(g,type,point){
  const command=commands.find(([key])=>key===type)
  if(!command||g.winner!==null||g.call?.ready>g.time||
    !Number.isFinite(point.x)||!Number.isFinite(point.y))return false
  const bound=n=>Math.min(98,Math.max(2,n))
  const fallback=type==='retreat'||type==='caution'
  const call={x:bound(point.x),y:bound(point.y),type,at:g.time,ready:g.time+1,
    until:g.time+(type==='retreat'?4:type==='caution'?2:7)}
  const allies=g.heroes.filter(u=>u!==g.player&&u.team===g.player.team&&u.hp&&!u.recall&&
    dist(u,call)<=(fallback?16:34))
  allies.sort((a,b)=>dist(a,call)-dist(b,call))
  call.responders=new Map(allies.slice(0,fallback?4:2).map(u=>[u,u.life]))
  g.call=call
  g.notice(command[1]+'!')
  return true
}

export function activeCall(g,u){
  const c=g.call
  return c&&g.time<c.until&&c.responders.has(u)&&c.responders.get(u)===u.life?c:null
}

export function signalTarget(g,u,call){
  if(call.type==='attack'){
    const enemies=g.enemies(u,5,call).filter(e=>g.canFocus(e)&&dist(e,u)<=14)
    enemies.sort((a,b)=>dist(a,call)-dist(b,call))
    if(enemies.length)return enemies[0]
  }
  return g.target(u,Math.max(5,u.range))
}
