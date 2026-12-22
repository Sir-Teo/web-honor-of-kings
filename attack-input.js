import {tickRate} from './match-clock.js'

// Keep press edges separate from holds. Only an actual press may reserve
// a swing during recovery, even if several steps run before the next draw.
export function attackInput(){
  const queue=[]
  let held=null
  function clear(){
    queue.length=0
    held=null
  }
  function record(at,mode,press=null){
    if(queue.length)at=Math.max(at,queue.at(-1).at)
    if(queue.length>=256)held=queue.shift().mode
    queue.push({at,mode,press})
  }
  function sample(deadline,physical,input){
    let tap=null
    while(queue.length&&queue[0].at<=deadline+1e-6){
      const {at,mode,press}=queue.shift()
      held=mode
      if(press&&at>=deadline-1000/tickRate-1e-6)tap=press
    }
    if(!queue.length)held=physical
    // A last-hit, hero or tower tap overrides a held basic for one tick.
    const mode=tap&&tap!=='basic'?tap:held||tap
    input.attackPressed=!!tap&&tap===mode
    input.attackMode=mode
    input.attack=!!mode
  }
  return {clear,record,sample}
}
