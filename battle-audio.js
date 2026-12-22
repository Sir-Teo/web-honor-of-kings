import {primeSound,sound} from './audio.js'
import {speaker} from './voices.js'
import {latestSignal,threatenedStructure,urgency} from './signals.js'

const warning=['','tower','high-ground','crystal']
const commands={attack:'attack',retreat:'retreat',gather:'gather'}
function signalLine(call){
  if(call.local&&call.type==='attack')return 'charge'
  if(call.local&&call.type==='retreat')return 'fall-back'
  if(call.local&&call.type==='gather')return 'assemble'
  return commands[call.type]
}

// One speech channel across both speakers. An accepted command can replace
// another, but a crystal warning takes precedence over tactical chatter.
export function battleCalls(g,play=sound){
  const hero=speaker(g.player.hero.id,g.settings,play)
  let active,previous,rank=0,ready=0,deployed=false,lastTower=-Infinity
  function stop(){
    hero.stop()
    active?.controller.abort()
    active=null
  }
  async function call(line,effect,priority,guide=false){
    const spoken=line&&g.settings.announcerVolume!==0
    if(!g.settings.sound||active?.priority>priority)return
    if(!guide){
      if(effect)g.recordSound?.(null,'battle-call-'+effect,'team')
      if(spoken)g.recordSound?.(null,'announcer-'+line,'team')
    }
    if(!spoken){
      if(effect)play('battle-call-'+effect,.19)
      return
    }
    stop()
    const voice=active={priority,guide,controller:new AbortController(),at:g.time}
    const {signal}=voice.controller
    if(effect)play('battle-call-'+effect,.19,signal)
    const node=await play('announcer-'+line,.64,signal)
    if(active!==voice)return
    if(!node){active=null;return}
    voice.started=true
    node.addEventListener('ended',()=>{if(active===voice)active=null},{once:true})
  }
  function update(){
    if(active&&!active.started&&g.time-active.at>1)stop()
    const target=threatenedStructure(g)
    const ping=latestSignal(g)
    const fresh=ping&&ping!==previous&&ping.until>g.time&&g.time-ping.at<=1
    previous=ping
    // Leave a short window for a command to finish. Several towers lost
    // in the same fight only need one announcement.
    let down=-Infinity
    if(!g.practice)for(const d of g.defenses){
      if(d.team!==g.player.team&&d.kind==='tower'&&!d.hp&&d.destroyedAt>down)down=d.destroyedAt
    }
    if(target&&(g.time>=ready||urgency(target)>rank)&&!(active?.priority>urgency(target))){
      rank=urgency(target)
      ready=g.time+10
      call(warning[rank],'warning',rank)
    }else if(fresh&&!(active&&target&&ping.objective===target)){
      const effect=ping.type==='gather'||ping.type==='retreat'?ping.type:'warning'
      call(signalLine(ping),effect,2)
    }else if((!active||active.priority<0)&&!target&&!g.practice){
      if(down>lastTower&&g.time-down<=2){
        lastTower=g.time+2
        call('tower-down',null,0)
      }else if(!deployed&&g.time-g.firstDeployment<=1){
        deployed=true
        call('move-out',null,0)
      }
    }
    return target
  }
  function guide(line,urgent){
    if(!line){
      if(active?.guide)stop()
      return
    }
    if(active&&(!urgent||active.priority>0)||!urgent&&hero.busy())return false
    call('guide-'+line,null,urgent?0:-1,true)
    return true
  }
  return {update,stop,guide,hero:event=>{if(!active)return hero(event)}}
}

// Prepare just the winning or losing bank layers during crystal destruction.
// Skip, reduced motion and a normal banner all share the same one-shot cue.
export function resultCall(winner,signal,play=sound,prime=primeSound){
  const layers=winner?[
    ['battle-call-defeat',.23],
    ['battle-call-defeat-hit',.15],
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
