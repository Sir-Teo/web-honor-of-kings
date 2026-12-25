import {audibleTo} from './impact-audio.js'
import {samples,variants} from './sound-clips.js'
import {deferVoice,lineFor,lineRank} from './voices.js'

// The live mixer only hears one viewpoint. Save sources before its sight,
// distance and voice limits, then mix them for the chosen hero after play.
export function soundRecorder(g,sounds=[]){
  const turns=new Map(),speakers=new Map(),recalls=new Map(),moved=new Set()
  let announcement
  function cue(source,key,kind='effect',gap=.12){
    if(!Object.hasOwn(samples,key))return
    // Rotate takes on the match timeline so scrubbing returns to the same
    // sound even if other menus have played that event in between.
    const take=turns.get(key)||0
    if(variants[key])turns.set(key,(take+1)%variants[key])
    const clip=take?key+'-alt'+(take+1):key
    const item={at:g.time,until:g.time+samples[clip]/24000,key,clip,kind,gap}
    if(source){
      item.hero=source.hero?.id
      item.x=source.x
      item.y=source.y
      if(kind==='voice'||kind==='personal'||key==='revive')item.sight=1<<source.team
      else item.sight=Number(audibleTo(g,source,0))+2*Number(audibleTo(g,source,1))
    }
    if(kind==='team')item.sight=1<<g.player.team
    if(key.startsWith('announcer-')){
      if(announcement)announcement.until=Math.min(announcement.until,g.time)
      announcement=item
      // A seek past the warning must not resume an interrupted line.
      for(const u of g.heroes)if(u.team===g.player.team){
        const last=speakers.get(u.hero.id)
        if(last)last.item.until=Math.min(last.item.until,g.time)
        speakers.delete(u.hero.id)
      }
    }
    sounds.push(item)
    return item
  }
  function voice(u,event){
    if(u.team===g.player.team&&announcement?.until>g.time)return
    const id=u.hero.id,line=lineFor(id,event),last=speakers.get(id)
    if(!line){
      if(last&&event==='death'){
        last.item.until=Math.min(g.time,last.item.until)
        speakers.delete(id)
      }
      return
    }
    const rank=lineRank(line)
    if(last&&last.item.until>g.time){
      if(deferVoice(last,line,rank))return
      last.item.until=g.time
    }
    const item=cue(u,'voice-'+id+'-'+line,'voice')
    if(item)speakers.set(id,{item,rank,line})
  }
  g.recordSound=cue
  g.recordVoice=voice
  for(const u of g.heroes)voice(u,'start')
  function capture(){
    for(const u of g.heroes){
      const last=speakers.get(u.hero.id)
      if(last?.next&&last.item.until<=g.time)voice(u,last.next)
      if(u.moving&&!moved.has(u)){
        moved.add(u)
        voice(u,'firstmove')
      }
      const active=recalls.get(u),recalling=u.recall>g.time&&!u.nimbus
      if(active&&(!recalling||active.end!==u.recall)){
        active.item.until=Math.min(active.item.until,g.time)
        recalls.delete(u)
      }
      if(recalling&&!recalls.has(u)){
        const item=cue(u,'recall','personal')
        item.until=Math.min(item.until,u.recall)
        recalls.set(u,{item,end:u.recall})
      }
    }
  }
  function finish(){
    delete g.recordSound
    delete g.recordVoice
    return sounds
  }
  return {capture,finish}
}
