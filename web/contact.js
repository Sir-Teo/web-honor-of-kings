import {contacts} from './assets/contacts.js'
import {particleFrame,particleVariation} from './particle-frame.js'

export const contactLayers=quality=>contacts[quality==='eco'?4:3]

// Keep the simulation independent of texture load times. Individual bursts
// can end earlier than the event (Luban) or begin after contact (Lian Po).
export function strikeContact(g,v,key){
  const layers=contactLayers(g.settings.quality)[key]
  if(!layers||g.concealed(v,g.player.team))return
  const duration=Math.max(...layers.map(l=>l.life+l.delay))
  const f=g.effect('contact',v,v,null,duration)
  f.height=v.kind==='minion'?.72:1.25
  f.contact=key
  return key
}

export function contactFrame(layer,age,seed,index,reduced){
  const elapsed=age-layer.delay
  if(elapsed<0||elapsed>=layer.life||reduced&&index)return
  const variation=particleVariation(seed,index)
  const life=layer.minLife?layer.minLife+(layer.life-layer.minLife)*variation:layer.life
  if(elapsed>=life)return
  const frame=particleFrame(layer,elapsed*layer.life/life)
  if(!frame)return
  const [start,end]=layer.rotation
  frame.rotation=start+(end-start)*variation
  frame.alpha*=layer.tint[3]*(reduced?.45:1)
  return frame
}
