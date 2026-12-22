import {sound} from './audio.js'

// Only events with linked media in the supplied APK's voice banks.
export const lines={
  105:['select','q','kill'],
  169:['select','q','e','r','death'],
  142:['select','e','r'],
  538:['firstmove','revive','q','e','r','first','kill','kill2','kill3','kill4','kill5','tp',
    ...[1311,1212,1211,1129,1411,1422,1423,1331,13310,1138,1137,1127].map(id=>'buy-'+id)],
  110:['start','death','revive','r','burst','first','kill','kill5','assist','tp'],
  537:['start','revive','q','e','r','legacy-q','legacy-e','kill','tp']
}

const priority={assist:2,r:2,burst:3,kill:4,first:5,kill2:6,kill3:7,kill4:8,kill5:9,death:10,revive:10}
export const lineRank=line=>line.startsWith('buy-')?0:priority[line]||1

export function heroVoice(g,u,event){
  if(u===g.player)g.onVoice?.(event)
  g.recordVoice?.(u,event)
}

export function lineFor(id,event){
  const available=lines[id]
  if(!available)return
  if(available.includes(event))return event
  if((event==='first'||event.startsWith('kill'))&&available.includes('kill'))return 'kill'
}

// Rapid upgrades can complete during a four-second purchase line.
// Hold only the latest distinct purchase on that speaker. Replacing the
// speaker for combat, death or an announcement discards its pending line.
export function deferVoice(active,line,rank){
  if(!active||rank>active.rank)return false
  if(rank===0&&active.rank===0)active.next=line===active.line?null:line
  return true
}

// One speaker per screen, including while the audio is being fetched.
export function speaker(id,settings,play=sound){
  let active
  function stop(){
    const prior=active
    active=null
    prior?.controller.abort()
  }
  async function say(event){
    if(!settings.sound||!settings.voices)return
    const line=lineFor(id,event)
    if(!line){
      if(event==='death')stop()
      return
    }
    const rank=lineRank(line)
    if(deferVoice(active,line,rank))return
    stop()
    const voice=active={line,rank,controller:new AbortController()}
    const release=()=>{
      if(active!==voice)return
      active=null
      if(voice.next)say(voice.next)
    }
    const node=await play('voice-'+id+'-'+line,.48,voice.controller.signal)
    if(!node)release()
    else node.addEventListener('ended',release,{once:true})
  }
  say.stop=stop
  say.busy=()=>!!active
  return say
}
