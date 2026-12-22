import {contacts} from './assets/contacts.js'
import {particleFrame} from './particle-frame.js'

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
  // Independent of frame rate, redraws and combat rolls.
  const phase=Math.sin(seed*37.71+index*17.31)*43758.5453
  const variation=phase-Math.floor(phase)
  const life=layer.minLife?layer.minLife+(layer.life-layer.minLife)*variation:layer.life
  if(elapsed>=life)return
  const frame=particleFrame(layer,elapsed*layer.life/life)
  if(!frame)return
  const [start,end]=layer.rotation
  frame.rotation=start+(end-start)*variation
  frame.alpha*=layer.tint[3]*(reduced?.45:1)
  return frame
}
