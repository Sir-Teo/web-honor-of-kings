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
  }
  // A respawn or new destination (including a minimap click) supersedes
  // unsampled movement. Walking can itself clear the current order.
  function sync(){
    if(life!==game.player.life||game.input.order&&order!==game.input.order)clear()
    life=game.player.life
    order=game.input.order
  }
  function record(at,direction,release=false){
    sync()
    const last=queue.at(-1)
    // Preserve dispatch order even if two devices report overlapping times.
    if(last)at=Math.max(last.at,at)
    if(queue.length>=256)current=queue.shift().direction
    queue.push({at,direction,release})
  }
  function sample(deadline,physical){
    sync()
    const started=moving(current)
    let tap=null
    while(queue.length&&queue[0].at<=deadline+1e-6){
      const {at,direction,release}=queue.shift()
      // A press and release between ticks should still move once. Ignore
      // jitter at the end of a hold and expired taps after a suspension.
      if(release&&!started&&moving(current)&&at>=deadline-1000/tickRate-1e-6)tap=current
      else tap=null
      current=direction
    }
    // A held pointer can change direction as the camera moves.
    if(!queue.length)current=physical
    return tap&&!moving(current)?tap:current
  }
  return {record,sample,clear}
}
