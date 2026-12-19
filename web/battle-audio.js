import {primeSound,sound} from './audio.js'

// Prepare just the winning or losing bank layers during crystal destruction.
// Skip, reduced motion and a normal banner all share the same one-shot cue.
export function resultCall(winner,signal,play=sound,prime=primeSound){
  const layers=winner?[
    ['battle-call-defeat',.23],
    ['announcer-defeat',.68,.3]
  ]:[
    ['battle-call-victory',.19],
    ['battle-call-victory-hit',.15],
    ['announcer-victory',.66]
  ]
  for(const [key] of layers)prime(key)
  let played=false
  return ()=>{
    if(played||signal.aborted)return
    played=true
    for(const [key,gain,delay] of layers)play(key,gain,signal,delay?-delay:0,!!delay)
  }
}
