import {primeSound,sound} from './audio.js'
import {speaker} from './voices.js'

const urgency=d=>d.kind==='base'?3:d.tier===1?2:1
const warning=['','tower','high-ground','crystal']

export function threatenedStructure(g){
  let target
  for(const d of g.defenses){
    if(!d.hp||d.team!==g.player.team||!(d.underAttackUntil>g.time))continue
    if(!target||urgency(d)>urgency(target)||urgency(d)===urgency(target)&&
      d.underAttackUntil>target.underAttackUntil)target=d
  }
  return target
}

const commands={attack:'attack',retreat:'retreat',gather:'gather'}
function signalLine(call){
  if(call.local&&call.type==='attack')return 'charge'
  if(call.local&&call.type==='retreat')return 'fall-back'
  return commands[call.type]
}

// One speech channel across both speakers. An accepted command can replace
// another, but a crystal warning takes precedence over tactical chatter.
export function battleCalls(g,play=sound){
  const hero=speaker(g.player.hero.id,g.settings,play)
  let active,previous,rank=0,ready=0
  function stop(){
    hero.stop()
    active?.controller.abort()
    active=null
  }
  async function call(line,effect,priority){
    const spoken=line&&g.settings.announcerVolume!==0
    if(!g.settings.sound||active?.priority>priority)return
    if(!spoken){
      play('battle-call-'+effect,.19)
      return
    }
    stop()
    const voice=active={priority,controller:new AbortController(),at:g.time}
    const {signal}=voice.controller
    play('battle-call-'+effect,.19,signal)
    const node=await play('announcer-'+line,.64,signal)
    if(active!==voice)return
    if(!node){active=null;return}
    voice.started=true
    node.addEventListener('ended',()=>{if(active===voice)active=null},{once:true})
  }
  function update(){
    if(active&&!active.started&&g.time-active.at>1)stop()
    const target=threatenedStructure(g)
    const ping=g.call
    const fresh=ping&&ping!==previous&&ping.until>g.time&&g.time-ping.at<=1
    previous=ping
    if(target&&(g.time>=ready||urgency(target)>rank)&&!(active?.priority>urgency(target))){
      rank=urgency(target)
      ready=g.time+10
      call(warning[rank],'warning',rank)
    }else if(fresh&&!(active&&target&&ping.objective===target)){
      const effect=ping.type==='gather'||ping.type==='retreat'?ping.type:'warning'
      call(signalLine(ping),effect,2)
    }
    return target
  }
  return {update,stop,hero:event=>{if(!active)return hero(event)}}
}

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
