import {tickRate} from './match-clock.js'

// A pointer ID can be reused before the next simulation tick. Keep a
// separate contact for each press and cancel only its own reservation.
export function cancelAttack(contact,input){
  contact.canceled=true
  if(contact.buffer&&contact.buffer===input.bufferedAttack)input.bufferedAttack=null
}

// An applicable lock names one life just like a direct click. Pass it
// only on the press so a hold can retarget on the following step.
export function lockedPress(lock,mode='basic'){
  if(!lock||!(mode==='basic'||mode==='hero'&&lock.target.hero))return null
  return {target:lock.target,life:lock.life,lock}
}

// Keep press edges separate from holds. Only an actual press may reserve
// a swing during recovery, even if several steps run before the next draw.
export function attackInput(commands){
  const queue=[],pointers=new Map()
  // Keyboard holds stay live under a pointer. A specialized button
  // takes priority over Basic until it is released or interrupted.
  function mode(keys,contacts){
    if(!contacts)return keys
    let result=keys
    for(const c of contacts)if(!(c.source??c).canceled&&(!result||c.mode!=='basic'))result=c.mode
    return result||null
  }
  function current(keys){
    return pointers.size?mode(keys,pointers.values()):keys
  }
  let held=null
  function clear(){
    queue.length=0
    held=null
  }
  function record(at,keys,press=null,aim=null,target=null,id,direct=null){
    if(queue.length)at=Math.max(at,queue.at(-1).at)
    if(queue.length>=256)held=queue.shift()
    // A slide is a fresh press. Keep the newest filter last in the map
    // so its hold and reservation agree even if that finger landed first.
    const owner=pointers.get(id)
    if(press&&owner?.slide&&pointers.size>1){
      pointers.delete(id)
      pointers.set(id,owner)
    }
    // Snapshot only on input changes. Later cancellation also applies
    // to intermediate steps in a backlog, even when other fingers stay.
    // A sliding thumb can change filters several times between frames.
    // Keep its filter for this tick but share cancellation and buffer ownership.
    const contacts=pointers.size?Array.from(pointers.values(),c=>c.slide?{mode:c.mode,source:c}:c):null
    const lock=direct?direct.lock:press&&commands?.lock
    direct??=lockedPress(lock,press)
    queue.push({at,keys,contacts,press,owner,aim,target,life:target?.life,direct,lock,order:press&&commands?.order})
  }
  // Only the last cursor position per simulation step matters for a hold.
  // Keep every button edge, including a tap that ends inside that step.
  function move(at,aim,origin){
    const last=queue.at(-1),state=last||held
    if(!state||!mode(state.keys,state.contacts))return
    if(last?.moveEnd!=null&&at<=last.moveEnd+1e-6){
      last.aim=aim
      return
    }
    const step=Math.max(1,Math.ceil((at-origin-1e-6)*tickRate/1000))
    record(Math.max(at,origin),state.keys,null,aim)
    queue.at(-1).moveEnd=origin+step*1000/tickRate
  }
  function sample(deadline,physical,input){
    let due=0
    while(due<queue.length&&queue[due].at<=deadline+1e-6)due++
    if(due)held=queue[due-1]
    const down=due<queue.length?(held&&mode(held.keys,held.contacts)):physical
    let tap=null
    for(let i=0;i<due;i++){
      const edge=queue[i]
      if(!edge.press||edge.owner?.canceled||edge.at<deadline-1000/tickRate-1e-6)continue
      // A new walk or pursuit settles all earlier ticks before committing.
      // Discard an older unsampled tap, while leaving physical holds live.
      if(input.order&&edge.order!==input.order)continue
      // A later portrait or bar tap can reserve a swing in this same
      // step. Even an older Last Hit or Tower tap must yield to it.
      if(input.lock&&input.lock!==edge.lock&&(edge.direct||input.bufferedAttack?.lock===input.lock))continue
      // A filter held when Basic landed may lift before the next tick.
      // Preserve its press or reservation unless that contact was canceled.
      if(edge.press==='basic'){
        const active=mode(edge.keys,edge.contacts)
        if(active&&active!=='basic')continue
      }
      tap=edge
    }
    if(due){
      if(due===queue.length)queue.length=0
      else queue.splice(0,due)
    }
    const choice=tap?.press||down||null
    input.attackPressed=!!tap
    // A released edge still gets one attempt, but cannot retarget like
    // a live hold if the enemy disappears later in the same step.
    input.tapReleased=!!tap&&!down
    input.attackMode=choice
    input.attack=!!choice
    return input.attackPressed?tap:held
  }
  // A command can supersede released taps between ticks. Keep each
  // contact and its aim so an intentional hold still reaches the sampler.
  function discardTaps(){
    for(const edge of queue)edge.press=null
  }
  return {clear,discardTaps,record,move,sample,pointers,current}
}
