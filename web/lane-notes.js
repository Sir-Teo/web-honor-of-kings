import {projectilePoint} from './kaizer.js'
import {advanceNote,noteRate,noteStun,noteBodyHealth} from './cai-yan.js'
import {bounceRadius,bounceSpeed,noteSpeed} from './song-timing.js'
import {projectSequence} from './team-aid.js'
import {projectHalberd} from './lu-bu.js'
import {tickRate} from './match-clock.js'

// A locked bounce is tied to one visible life. Losing sight of that
// destination ends the forecast instead of creating a new first leg.
export const releasedNote=(g,n,team)=>!g.replay&&!n.drawing&&!n.u.retired&&n.u.team===team&&
  (!n.target||n.target.hp&&n.target.life===n.life&&!g.concealed(n.target,team))

export function noteZones(g,team,seconds,include){
  return g.notes.filter(n=>{
    if(!releasedNote(g,n,team))return false
    const first=n.target?0:Math.hypot(Math.min(n.left,seconds*noteSpeed)+n.front,n.width)
    // A competitor outside the remaining travel distance can still win
    // the next choice, preventing a bounce to a closer marching soldier.
    return include(n,first+seconds*bounceSpeed+bounceRadius,n.u)
  })
}

export function noteFlight(g,notes,bodies,frame,hit,pack){
  // Copy the visits by identity. The real note's damage callback and
  // visual trail must never run during a HUD draw or a bot decision.
  const flights=[]
  const jumping=[],dashing=[]
  for(const [e,b] of bodies)if(b!==e){
    if(e.halberd)jumping.push(b)
    if(e.tempestDash)dashing.push(b)
  }
  for(const n of notes){
    const target=bodies.get(n.target)
    if(n.target&&!target)continue
    const visits=new Map()
    for(const [e,count] of n.visits)if(bodies.has(e))visits.set(bodies.get(e),count)
    flights.push({...n,target,visits,trail:null,hit:null})
  }
  function land({time:at},n,b,elapsed,count){
    const e=b.original,rate=noteRate(count),power=n.damage*rate
    if(e.kind==='minion'||pack?.includes(b))
      return hit(n.u,b,power,'note',{stun:noteStun*rate,repeat:!!count,bounce:n.contacts>0})
    // Heroes and monsters can also carry a return, die or stop the chain.
    if(b.invulnerable>at||b.shroud>at)return hit(n.u,b,power,'note')
    if(e.hero){
      if(e.teleportGuards||g.practice?.guard.has(e)){
        if(e.tempestDash&&!(e.indomitable>at))b.noteStopped=true
        return true
      }
      b.noteHits??=[]
      b.noteHits.push({u:n.u,at,power,magic:true,spell:true,stun:true})
      const event=projectSequence(g,e,b.noteHits,e,n.u.team).at(-1)
      if(event.blocked)return false
      if(e.tempestDash&&!(e.indomitable>at)&&!event.controlImmune&&!event.cleansed)b.noteStopped=true
      b.hp=event.hp
    }else b.hp=noteBodyHealth(g,n.u,e,b.hp,power,at,{})
    return true
  }
  return {
    flights,
    advance(){
      // Landing precedes the throw and each bounce. Losing a lock at
      // takeoff ends the chain, even if the hero later lands in range.
      for(const b of jumping)projectHalberd(b,b.original,frame.time)
      // Tempest takes its step before a note can stop the next step.
      for(const b of dashing)if(!b.noteStopped){
        const p=projectilePoint(g,b.original,frame.time)
        b.x=p.x;b.y=p.y
      }
      for(let i=0;i<flights.length;){
        if(advanceNote(frame,flights[i],1/tickRate,land))i++
        else flights.splice(i,1)
      }
    }
  }
}
