import {clips,variants} from './sound-clips.js'

const turns=new Map(),showcaseTurns=new Map()
// Rotate after throttling so skipped cues never consume a take.
function sample(key){
  const count=variants[key]
  if(!count)return key
  // Switching preview models stops the previous clip, but the next selection
  // of that hero should advance to a different recording.
  const cycle=key.startsWith('voice-')&&key.endsWith('-select')?showcaseTurns:turns
  const index=cycle.get(key)||0
  cycle.set(key,(index+1)%count)
  return index?key+'-alt'+(index+1):key
}

// A context is opened only from a user gesture. Delayed fetches from a
// previous screen are invalidated when that screen is closed.
let context,resuming,enabled=true,epoch=0
const buffers=new Map(),playing=new Map(),last=new Map()
export function unlock(){
  if(!enabled)return
  try{
    context??=new AudioContext()
    if(context.state!=='running'){
      // A touch can unlock WebKit after a small WAV is already decoded.
      // Retry on each gesture, but never queue a stale cue until the next tap.
      resuming=context.resume().catch(()=>{})
    }
  }catch{}
}
export function stopSounds(){
  epoch++
  for(const node of playing.keys())try{node.stop()}catch{}
  playing.clear()
  last.clear();turns.clear()
}
const menuCues=new Set(['button','start','select','clear'])
function channel(key){
  if(key.startsWith('announcer-'))return 'announcerVolume'
  if(key.startsWith('voice-'))return 'voiceVolume'
  if(menuCues.has(key)||key.endsWith('-select'))return 'interfaceVolume'
  return 'effectsVolume'
}
const levels={effectsVolume:1,interfaceVolume:1,voiceVolume:1,announcerVolume:1}
export function configureAudio(settings){
  enabled=settings.sound
  for(const key of Object.keys(levels)){
    const value=settings[key]
    levels[key]=Number.isFinite(value)?Math.min(100,Math.max(0,value))/100:1
  }
  if(!enabled)stopSounds()
}
// A hero's actions share a decode. Bound retained PCM using the actual
// device sample rate and channel count. Active nodes keep their own buffer.
const sizes=new Map(),budget=24*1024*1024
let bytes=0
function decoded(key){
  const path=clips[key]?'combat/'+clips[key][0]:key
  if(sizes.has(path)){
    const size=sizes.get(path)
    sizes.delete(path);sizes.set(path,size)
  }
  if(!buffers.has(path)){
    buffers.set(path,fetch('./assets/audio/'+path+'.wav').then(r=>{
      if(!r.ok)throw Error('Missing sound '+key)
      return r.arrayBuffer()
    }).then(data=>context.decodeAudioData(data)).then(buffer=>{
      const size=buffer.length*buffer.numberOfChannels*4
      sizes.set(path,size)
      bytes+=size
      while(bytes>budget){
        const first=sizes.keys().next().value
        bytes-=sizes.get(first)
        sizes.delete(first);buffers.delete(first)
      }
      return buffer
    }).catch(error=>{
      buffers.delete(path)
      throw error
    }))
  }
  return buffers.get(path)
}
export function primeSound(key){
  if(enabled&&context&&levels[channel(key)]&&!document.hidden)decoded(key).catch(()=>{})
}
export async function sound(key,volume=.35,signal,offset=0,sync=false,pan=0){
  if(!enabled||!context||document.hidden)return
  if(!levels[channel(key)])return
  const now=performance.now()
  if(now-(last.get(key)??-Infinity)<120)return
  last.set(key,now)
  return playClip(sample(key),volume,signal,offset,sync,pan)
}

// Replays already resolved the recording and throttle on their own clock.
// Share the live context, decoded buffers, channel gains and voice limit.
export async function playClip(key,volume,signal,offset,sync,pan,rate=1){
  const group=channel(key)
  if(!enabled||!context||!levels[group]||signal?.aborted||document.hidden)return
  const now=performance.now()
  const token=epoch
  try{
    const buffer=await decoded(key)
    if(context.state!=='running'&&resuming){
      await new Promise(resolve=>{
        const timeout=setTimeout(resolve,500)
        resuming.then(()=>{clearTimeout(timeout);resolve()})
      })
    }
    if(!levels[group]||signal?.aborted||token!==epoch||document.hidden||context.state!=='running')return
    // A late download should still match the camera's frame.
    if(sync)offset+=rate*(performance.now()-now)/1000
    const clip=clips[key],duration=clip?clip[2]/24000:buffer.duration
    if(offset>=duration)return
    // Evict the oldest sound in the least important audible group first.
    const priority=group==='announcerVolume'?4:group==='voiceVolume'?3:group==='interfaceVolume'?2:volume>=.3?1:0
    if(playing.size>=8){
      let victim,lowest=priority+1
      for(const [node,rank] of playing)if(rank<lowest){victim=node;lowest=rank}
      if(!victim)return
      try{victim.stop()}catch{}
      playing.delete(victim)
    }
    const node=context.createBufferSource(),gain=context.createGain()
    gain.gain.value=volume*levels[group]
    node.buffer=buffer
    if(rate!==1)node.playbackRate.value=rate
    const stereo=pan&&context.createStereoPanner?context.createStereoPanner():null
    node.connect(gain)
    if(stereo){
      stereo.pan.value=pan
      gain.connect(stereo).connect(context.destination)
    }else gain.connect(context.destination)
    // A negative offset is an event delay on the audio clock.
    const when=offset<0?context.currentTime-offset:0,from=Math.max(0,offset)
    try{
      if(clip)node.start(when,clip[1]/24000+from,(duration-from)/rate)
      else node.start(when,from)
    }catch(error){
      node.disconnect?.();gain.disconnect?.();stereo?.disconnect?.()
      throw error
    }
    playing.set(node,priority)
    const stop=()=>{try{node.stop()}catch{}}
    signal?.addEventListener('abort',stop,{once:true})
    node.onended=()=>{
      signal?.removeEventListener('abort',stop)
      playing.delete(node);node.disconnect();gain.disconnect();stereo?.disconnect()
    }
    return node
  }catch{
    return
  }
}
