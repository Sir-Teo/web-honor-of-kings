import {previewWait} from './skill-buffer.js'
import {groundPoint} from './area-aim.js'
import {areaLanding,shape} from './aim.js'
import {enemyDistance} from './targeting.js'
import {iceContact,iceRelease} from './zhaojun-timing.js'
import {freezeDuration,frostDamage,iceBurstPower,iceBurstRadius,willBurst} from './zhaojun.js'
import {controlDuration} from './boots.js'
import {impactTime,advanceTime,tenthsLeft} from './match-clock.js'
import {projectSequence} from './team-aid.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

function prison(u,v,at,power){
  return {u,at,power,spell:true,magic:true,chill:true,stun:true,freeze:freezeDuration*controlDuration(v,at)}
}

// During a combo, spend the earlier prison against the same defenses.
// Only show HP lost to the skill being aimed. On a tie Shattered Ice
// resolves in advanceIce, before queued prison, burst and storm contacts.
function forecast(g,u,v,slot,hits){
  if(v.teleportGuards||g.practice?.guard.has(v))return {protection:'Immune'}
  const end=hits.at(-1).at
  if(slot!==1)for(const w of g.warnings){
    if(w.kind!=='prison'||w.strike?.u!==u||w.strike.life!==u.life||w.at<=g.time+1e-8||
      enemyDistance(u,v,w,w.radius,g.time,groundPoint(g,v,w.at-g.time))<0)continue
    const at=impactTime(g.time,w.at-g.time)
    if(at<end||slot===2&&at===end)
      hits.unshift({...prison(u,v,at,w.strike.power()),pending:true})
  }
  let hpLoss=0,freeze=0,cleansed=false,burst=false,storm=false,blocked
  for(const event of projectSequence(g,v,hits)){
    const {hit}=event
    if(hit.pending){
      if(event.blocked==='Recall')return {protection:'Recall'}
      if(event.hp===0)return {protection:'Prison first'}
      continue
    }
    if(event.blocked){blocked=event.blocked;continue}
    hpLoss+=event.hpLoss
    if(hit.burst)burst=true
    else if(slot===2)storm=true
    if(!event.hp){
      if(curtainReady(v,hit.at))return {protection:'Destiny'}
      if(sanctuaryReady(v,hit.at))return {protection:'Revive'}
      return {hpLoss,burst,storm,lethal:true}
    }
    freeze=event.freeze||0
    cleansed=event.cleansed
  }
  const protection=hpLoss?undefined:blocked||'Shielded'
  return {hpLoss,burst,storm,freeze,cleansed,protection}
}

// Estimate each impact separately. A storm can scan ten times but only
// its opening scan is included, independently of the caster's burst.
export function icePreview(g,hidden){
  const {player:u,input:i,time:t}=g
  if(u.hero.id!==152||!u.hp||g.replay||g.winner!=null||u.iceCast||!i.preview||i.cancel||i.castError)return
  const slot=[0,1,2].find(n=>i.shape===shape(u.hero,n))
  if(slot==null||!u.ranks[slot])return
  const center=areaLanding(u,i.shape,i.preview)
  const wait=previewWait(g,slot),start=advanceTime(t,wait),delay=wait+iceContact[slot]
  const at=impactTime(t,delay),power=frostDamage(u.ranks[slot]-1,u.magic||0,slot)
  const burst=slot===2&&willBurst(u,start)
  const contacts=[]
  for(const v of g.heroes){
    if(v.team===u.team||hidden.has(v))continue
    const hits=[]
    if(burst&&enemyDistance(u,v,u,iceBurstRadius,t,groundPoint(g,v,wait+iceRelease[2]))>=0)
      hits.push({u,at:impactTime(start,iceRelease[2]),power:iceBurstPower(u),magic:true,chill:true,burst:true})
    if(enemyDistance(u,v,center,i.shape.width,t,groundPoint(g,v,delay))>=0)
      hits.push(slot===1?prison(u,v,at,power):{u,at,power,magic:true,chill:true,spell:true})
    if(hits.length)contacts.push({target:v,slot,delay,...forecast(g,u,v,slot,hits)})
  }
  return contacts
}

export function iceCaption({slot,delay,hpLoss,burst,storm,protection,freeze,cleansed,lethal}){
  const result=protection||(lethal?'KO':'−'+Math.round(hpLoss)+' HP')
  if(protection&&protection!=='Shielded')return result
  let detail
  if(slot===2)detail=burst?storm?'Burst + 1st':'Burst':'1st hit'
  else if(slot===1&&!lethal)detail=freeze?'Freeze '+freeze.toFixed(1)+'s':cleansed?'Cleanse':'Resist'
  else detail=tenthsLeft(delay??iceContact[slot],0)+'s'
  return detail+' · '+result
}
