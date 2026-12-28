import {tickRate} from './match-clock.js'

const idle={x:0,y:0}
const moving=d=>d.x||d.y

// The HUD follows the latest physical input immediately. The simulation
// samples transitions at each tick boundary, including across catch-up frames.
export function movementInput(game){
  const queue=[]
  let current=idle,life,order
  function clear(){
    queue.length=0
    current=idle
    game.input.flick=undefined
    game.input.sampledFlick=false
  }
  // A respawn or new destination (including a minimap click) supersedes
  // unsampled movement. Walking can itself clear the current order.
  function sync(){
    if(life!==game.player.life||game.input.order&&order!==game.input.order)clear()
    life=game.player.life
    order=game.input.order
  }
  function record(at,direction,release=false,origin){
    sync()
    const last=queue.at(-1)
    // Preserve dispatch order even if two devices report overlapping times.
    if(last)at=Math.max(last.at,at)
    // High-rate thumb samples can fill the queue during a slow draw.
    // The floating base has already followed the entire path. Only the
    // final heading in each tick matters, and releases stay separate.
    let end
    if(origin!=null&&!release){
      if(last?.end!=null&&at<=last.end+1e-6){
        last.at=at
        last.direction=direction
        return
      }
      const step=Math.max(1,Math.ceil((at-origin-1e-6)*tickRate/1000))
      end=origin+step*1000/tickRate
    }
    if(queue.length>=256)current=queue.shift().direction
    queue.push({at,direction,release,end})
  }
  function read(deadline,physical,consume){
    let heading=current,continuing=moving(heading)
    let tap=null,n=0
    while(n<queue.length&&queue[n].at<=deadline+1e-6){
      const {at,direction,release}=queue[n++]
      // A fresh flick between ticks moves once. Resting a thumb back
      // at center preserves that step until a new heading supersedes it.
      if(moving(direction))tap=null
      else if(release&&!continuing&&moving(heading)&&at>=deadline-1000/tickRate-1e-6)tap=heading
      // A full lift ends the old hold. A separate flick can still land
      // before this tick, even if both gestures arrive in one frame.
      if(release&&!moving(direction))continuing=false
      heading=direction
    }
    // A held pointer can change direction as the camera moves.
    if(n===queue.length)heading=physical
    const flick=tap&&!moving(heading)?tap:undefined
    if(consume){
      if(n)queue.splice(0,n)
      current=heading
      // A buffered cast can resolve before this sample is walked.
      game.input.flick=undefined
      game.input.sampledFlick=!!flick
    }
    return flick??heading
  }
  function sample(deadline,physical){
    sync()
    return read(deadline,physical,true)
  }
  // A short, completed flick can still displace a stationary player on
  // the next tick. Drawing it must never spend or revive that step.
  function flick(deadline){
    if(!queue.length||life!==game.player.life||game.input.order&&order!==game.input.order)return
    const next=read(deadline,idle,false)
    if(moving(next))return next
  }
  return {record,sample,flick,clear}
}
