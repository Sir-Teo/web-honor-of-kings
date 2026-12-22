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
  function record(at,mode,press=null,aim=null,target=null){
    if(queue.length)at=Math.max(at,queue.at(-1).at)
    if(queue.length>=256)held=queue.shift()
    queue.push({at,mode,press,aim,target,life:target?.life})
  }
  // Only the last cursor position per simulation step matters for a hold.
  // Keep every button edge, including a tap that ends inside that step.
  function move(at,aim,origin){
    const last=queue.at(-1),mode=(last||held)?.mode
    if(!mode)return
    if(last?.moveEnd!=null&&at<=last.moveEnd+1e-6){
      last.aim=aim
      return
    }
    const step=Math.max(1,Math.ceil((at-origin-1e-6)*tickRate/1000))
    record(Math.max(at,origin),mode,null,aim)
    queue.at(-1).moveEnd=origin+step*1000/tickRate
  }
  function sample(deadline,physical,input){
    let tap=null
    while(queue.length&&queue[0].at<=deadline+1e-6){
      held=queue.shift()
      if(held.press&&held.at>=deadline-1000/tickRate-1e-6)tap=held
    }
    const down=queue.length?held?.mode:physical
    // A last-hit, hero or tower tap overrides a held basic for one tick.
    const mode=tap&&tap.press!=='basic'?tap.press:down||tap?.press||null
    input.attackPressed=!!tap&&tap.press===mode
    input.attackMode=mode
    input.attack=!!mode
    return input.attackPressed?tap:held
  }
  return {clear,record,move,sample}
}
