import {projectSequence} from './team-aid.js'
import {dajiDamage,reductionPerStack,charmDuration} from './daji.js'
import {heartCount,dajiRelease} from './daji-timing.js'
import {dajiContact,heartTravel} from './daji-contacts.js'
import {controlDuration} from './boots.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'
import {impactTime} from './match-clock.js'
import {dist} from './kits.js'

// Let earlier contacts consume shields and stack Captivate. Only charge
// HP loss to the held spell. A wave already drawing is itself the preview.
export function dajiForecast(g,u,v,i,wave){
  if(v.teleportGuards||g.practice?.guard.has(v))return {protection:'Immune'}
  const hits=[],t=g.time
  for(const p of g.dajiShots){
    if(p.u!==u||p.drawing&&(!i&&!p.i||u.life!==p.sourceLife))continue
    const wait=dajiContact(t,p,v)
    if(wait!=null)hits.push({at:impactTime(t,wait),u,shot:p,power:p.power,magic:true,spell:true,stun:p.i===1})
  }
  const shot={struck:new Set(),reduction:reductionPerStack(u)}
  const power=wave?.power??dajiDamage(u,i)
  const travel=i?heartTravel(i,dist(u,v)):0
  const count=i===2?heartCount:1
  for(let order=0;order<count;order++){
    const at=wave?.at??impactTime(t,dajiRelease(i,order)+travel)
    hits.push({at,u,shot,power,magic:true,spell:true,stun:i===1})
  }
  const result={hpLoss:0}
  let blocked,landed=false
  for(const event of projectSequence(g,v,hits)){
    const {hit,hp,cleansed}=event
    if(event.blocked==='Recall'){blocked='Recall';break}
    if(hit.shot!==shot){
      if(hp===0&&!landed)return {protection:'Earlier hit'}
      continue
    }
    if(event.blocked){blocked??=event.blocked;continue}
    landed=true
    result.hpLoss+=event.hpLoss
    if(!hp){
      if(curtainReady(v,hit.at))result.protection='Destiny'
      else if(sanctuaryReady(v,hit.at))result.protection='Revive'
      else result.lethal=true
      break
    }
    if(i===1){
      if(v.indomitable>hit.at)result.control='Resist'
      else if(cleansed)result.control='Cleanse'
      else result.control='Charm '+(charmDuration*controlDuration(v,hit.at)).toFixed(2).replace(/0$/,'')+'s'
    }
  }
  if(!landed)result.protection=blocked
  else if(!result.hpLoss)result.protection='Shielded'
  return result
}

export function heartCaption(g,u,v,i,size){
  if(i===2&&size>1)return {text:'1 in '+size+' per heart'}
  const {protection,lethal,hpLoss,control}=dajiForecast(g,u,v,i)
  const prefix=i===2?heartCount+' hearts':control||'Charm'
  const outcome=protection||(lethal?'KO':'−'+Math.round(hpLoss)+' HP')
  return {text:prefix+' · '+outcome,lethal}
}
