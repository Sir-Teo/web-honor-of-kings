import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'
import {shieldTotal} from './kits.js'

// Only the aimed skill contributes to the caption. Include pending
// Cloudchaser damage and shield spending in the projected bars.
export function yingDamage(g,v,events,slot,guard){
  const strikes=events?.filter(e=>e.hit.slot===slot&&e.blocked!=='Recall')
  if(!strikes?.length)return
  const landed=strikes.filter(e=>!e.blocked)
  const first=strikes[0],last=events.filter(e=>e.hp!=null).at(-1)
  let remaining=last?.hp??v.hp
  const loss=landed.reduce((s,e)=>s+e.hpLoss,0)
  const shield=landed.reduce((s,e)=>s+e.damage-e.hpLoss,0)
  const spent=events.reduce((s,e)=>e.blocked?s:s+Math.max(0,e.damage-e.hpLoss),0)
  const absorbed=Math.min(shieldTotal(v,g.time),spent)
  let outcome
  if(!landed.length)outcome=first.blocked
  else if(guard)outcome='Guarded'
  else if(!remaining){
    if(v.hero&&curtainReady(v,last.hit.at)){remaining=1;outcome='Destiny'}
    else outcome=v.hero&&sanctuaryReady(v,last.hit.at)?'Revive':'KO'
  }else outcome=loss?'−'+Math.round(loss)+' HP':shield>0?'Shielded':'Immune'
  return {outcome,remaining,absorbed,count:landed.length,events:strikes,
    point:first.hit.point,at:first.hit.at,blocked:first.blocked}
}
