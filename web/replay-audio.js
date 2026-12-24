import {playClip} from './audio.js'
import {samples} from './sound-clips.js'
import {relativeMix} from './impact-audio.js'

const center={volume:1,pan:0}

function mix(cue,follow,listener,settings){
  const local=!!follow&&cue.hero===follow.hero.id
  // Match entry plays once for the current viewpoint, even across teams.
  if(cue.key==='born')return {gain:.35,pan:0}
  if(cue.kind==='voice')return local&&settings.voices&&{gain:.48,pan:0}
  if(cue.kind==='team'){
    // Recorded commands and warnings describe the original player's team.
    if(!follow||follow.team||cue.key.startsWith('announcer-')&&settings.announcerVolume===0)return
    return {gain:cue.key.startsWith('announcer-')?.64:.19,pan:0}
  }
  if(cue.kind==='personal'||cue.key==='revive')return local&&{gain:.35,pan:0}
  const source=local?center:relativeMix(listener,cue)
  if(!source)return
  const weight=cue.kind==='hit'?.62:local?1:.55
  return {gain:.35*weight*source.volume,pan:source.pan}
}

export function replayAudio(sounds,settings,play=playClip,live=false){
  const active=new Map(),recent=new Map()
  const span=sounds.reduce((n,c)=>Math.max(n,c.until-c.at),0)
  let previous,hero,speed,index,vision
  function stop(){
    for(const controller of active.values())controller.abort()
    active.clear()
    recent.clear()
    previous=undefined
  }
  function startAt(t){
    if(live)return 0
    let lo=0,hi=sounds.length
    while(lo<hi){
      const mid=(lo+hi)>>1
      if(sounds[mid].at<t-span)lo=mid+1
      else hi=mid
    }
    return lo
  }
  function update(time,rate,follow,listener,team=null){
    // An exhibition feeds only new events and never seeks backwards.
    // Keep unfinished cues for refocusing and discard expired batches
    // even while fast-forwarding without sound.
    if(live&&sounds.length>=128&&sounds[0].until<=time){
      let count=1
      while(count<sounds.length&&sounds[count].until<=time)count++
      sounds.splice(0,count)
      index=Math.max(0,(index||0)-count)
    }
    if(!settings.sound||!rate||rate>2){
      if(previous!=null)stop()
      return
    }
    if(previous==null||time<previous||time-previous>.5||hero!==follow||speed!==rate||vision!==team){
      stop()
      index=startAt(time)
      vision=team
      hero=follow
      speed=rate
    }
    previous=time
    for(const [cue,controller] of active){
      if(cue.until<=time){
        controller.abort()
        active.delete(cue)
      }
    }
    while(index<sounds.length&&sounds[index].at<=time){
      const cue=sounds[index++]
      if(cue.until<=time||!Object.hasOwn(samples,cue.clip))continue
      if(team!=null&&cue.sight!=null&&!(cue.sight&(1<<team))&&cue.key!=='born')continue
      const source=mix(cue,follow,listener,settings)
      if(!source||cue.at-(recent.get(cue.key)??-Infinity)<cue.gap)continue
      const controller=new AbortController()
      recent.set(cue.key,cue.at)
      active.set(cue,controller)
      play(cue.clip,source.gain,controller.signal,time-cue.at,true,source.pan,rate)
    }
  }
  return {update,stop}
}
