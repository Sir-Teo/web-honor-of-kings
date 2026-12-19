import {variants} from './assets/audio/variants.js'

const turns=new Map()
// Rotate after throttling so skipped cues never consume a take.
function sample(key){
  const count=variants[key]
  if(!count)return key
  const index=turns.get(key)||0
  turns.set(key,(index+1)%count)
  return index?key+'-alt'+(index+1):key
}

// A context is opened only from a user gesture. Delayed fetches from a
// previous screen are invalidated when that screen is closed.
let context,enabled=true,epoch=0
const buffers=new Map(),playing=new Set(),last=new Map()
export const voiced=new Set([105,142,169,538,537])
export const skillAudio=id=>voiced.has(id)||id===110
export function unlock(){
  if(!enabled)return
  try{
    context??=new AudioContext()
    if(context.state!=='running')context.resume().catch(()=>{})
  }catch{}
}
export function stopSounds(){
  epoch++
  for(const node of playing)node.stop()
  playing.clear()
  last.clear();turns.clear()
}
const menuCues=new Set(['button','start','select','clear'])
function channel(key){
  if(key.startsWith('voice-'))return 'voiceVolume'
  if(menuCues.has(key)||key.endsWith('-select'))return 'interfaceVolume'
  return 'effectsVolume'
}
const levels={effectsVolume:1,interfaceVolume:1,voiceVolume:1}
export function configureAudio(settings){
  enabled=settings.sound
  for(const key of Object.keys(levels)){
    const value=settings[key]
    levels[key]=Number.isFinite(value)?Math.min(100,Math.max(0,value))/100:1
  }
  if(!enabled)stopSounds()
}
export async function sound(key,volume=.35,signal,offset=0,sync=false,pan=0){
  if(!enabled||!context||document.hidden)return
  const group=channel(key)
  if(!levels[group])return
  const now=performance.now()
  if(now-(last.get(key)??-Infinity)<120)return
  last.set(key,now)
  key=sample(key)
  const token=epoch
  try{
    if(!buffers.has(key)){
      buffers.set(key,fetch('./assets/audio/'+key+'.wav').then(r=>{
        if(!r.ok)throw Error('Missing sound '+key)
        return r.arrayBuffer()
      }).then(data=>context.decodeAudioData(data)))
    }
    const buffer=await buffers.get(key)
    if(!levels[group]||signal?.aborted||token!==epoch||document.hidden||context.state!=='running')return
    // A late crystal download should still match the camera's frame.
    if(sync)offset+=(performance.now()-now)/1000
    if(offset>=buffer.duration)return
    const node=context.createBufferSource(),gain=context.createGain()
    gain.gain.value=volume*levels[group]
    node.buffer=buffer
    const stereo=pan&&context.createStereoPanner?context.createStereoPanner():null
    node.connect(gain)
    if(stereo){
      stereo.pan.value=pan
      gain.connect(stereo).connect(context.destination)
    }else gain.connect(context.destination)
    if(playing.size>=8){
      const oldest=playing.values().next().value
      oldest.stop();playing.delete(oldest)
    }
    playing.add(node)
    const stop=()=>node.stop()
    signal?.addEventListener('abort',stop,{once:true})
    node.onended=()=>{
      signal?.removeEventListener('abort',stop)
      playing.delete(node);node.disconnect();gain.disconnect();stereo?.disconnect()
    }
    node.start(0,offset)
    return node
  }catch{
    buffers.delete(key)
  }
}
