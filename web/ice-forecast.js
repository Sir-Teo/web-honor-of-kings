import {drawInterrupted} from './control.js'
import {pulseWave} from './pulse-aim.js'
import {blastPreview} from './blast-aim.js'
import {halberdPoint} from './lu-bu.js'
import {groundPoint,winterZone,pulsePoint} from './area-aim.js'
import {activeField} from './pulse-fields.js'
import {shape} from './aim.js'
import {enemyDistance} from './targeting.js'
import {iceContact,iceRelease} from './zhaojun-timing.js'
import {chill,freezeDuration,frostDamage,iceBurstPower,iceBurstRadius,willBurst} from './zhaojun.js'
import {controlDuration} from './boots.js'
import {impactTime,impactCountdown} from './match-clock.js'
import {projectSequence} from './team-aid.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

function icePoint(g,v,at){
  return v.halberd?halberdPoint(v,at):groundPoint(g,v,at-g.time)
}

function prison(u,v,at,power){
  return {u,at,power,spell:true,magic:true,chill:true,stun:true,freeze:freezeDuration*controlDuration(v,at)}
}

// Spend protection on earlier spells without including their HP loss
// in the new label. Shattered Ice resolves before the queue. Tied
// queued hits follow the order in which their fields were released.
function forecast(g,u,v,plan,hits){
  if(v.teleportGuards||g.practice?.guard.has(v))return {protection:'Immune'}
  const {slot,field,center}=plan,end=hits.at(-1).at
  const registered=slot===0?-Infinity:field?.show??center.start??Infinity
  const prior=[]
  for(const w of g.warnings){
    if(w===center||w.kind!=='prison'||w.strike?.u!==u||w.strike.life!==u.life||w.at<=g.time+1e-8)continue
    const at=impactTime(g.time,w.at-g.time)
    if(at>end||at===end&&w.start>=registered)continue
    const point=icePoint(g,v,at)
    if(point&&enemyDistance(u,v,w,w.radius,at,point)>=0)
      prior.push({...prison(u,v,at,w.strike.power()),pending:'Prison',start:w.start})
  }
  for(const f of g.pulseFields){
    if(f===field||f.u!==u||f.slot!==2||!activeField(f))continue
    let index=f.next
    const pace=winterPace(g,v)
    while(f.times[index]<=end){
      const scan=pulsePoint(g,v,f,index,pace)
      if(scan.at==null||scan.at>end||scan.at===end&&f.show>=registered)break
      prior.push({u,at:scan.at,power:f.power,spell:true,magic:true,chill:true,pending:'Storm',start:f.show})
      index=scan.index+f.stride
    }
  }
  if(prior.length)hits.unshift(...prior.sort((a,b)=>a.start-b.start))
  let hpLoss=0,freeze=0,cleansed=false,burst=false,storm=false,blocked
  for(const event of projectSequence(g,v,hits)){
    const {hit}=event
    if(hit.pending){
      if(event.blocked==='Recall')return {protection:'Recall'}
      if(event.hp===0)return {protection:hit.pending+' first'}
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

// During the draw the spell can still be stopped. After release use
// the live warning or field instead, including its original damage.
function pendingIce(g){
  const {player:u,input:i,time:t}=g,cast=u.iceCast
  if(i.preview||i.aiming||i.bufferedSkill)return
  if(cast&&cast.life===u.life&&!drawInterrupted(u,impactTime(t,0))){
    const {slot,center,power}=cast
    const at=impactTime(t,u.shotReady-t+iceContact[slot]-iceRelease[slot])
    return {slot,center,power,at,origin:u,release:u.shotReady,drawing:true}
  }
  let pending
  for(const w of g.warnings){
    if(w.kind!=='prison'||w.strike?.u!==u||w.strike.life!==u.life||w.at<=t+1e-8)continue
    if(!pending||w.at<pending.at)pending={slot:1,center:w,power:w.strike.power(),at:impactTime(t,w.at-t)}
  }
  // Prefer the single freeze deadline over a repeating storm. If
  // several Practice storms overlap, follow the most recent cast.
  if(pending)return pending
  const field=g.pulseFields.findLast(f=>f.u===u&&f.slot===2&&activeField(f))
  if(field)return {slot:2,center:field,field,power:field.power,at:field.times[field.next]}
}

// A burst applies chill before the first walk on its release tick.
// Preserve the observed heading and let the movement penalty wear off.
// Never change a live target while testing a hypothetical burst.
function winterPace(g,v,burst){
  if(!g.settings?.leadAim||!v.observed||!g.walkSpeed)return
  let chilled
  if(burst){
    const event=projectSequence(g,v,[burst])[0]
    if(event?.hp&&!event.cleansed){
      chilled=Object.create(v)
      chill(g.player,chilled,burst.at)
    }
  }
  if(!chilled&&!(v.frostEnd>g.time))return
  return (at,speed,dir)=>{
    if(chilled&&at>=burst.at)return g.walkSpeed(chilled,dir,at)
    return v.frostEnd>g.time?g.walkSpeed(v,dir,at):speed
  }
}

// Show only the next eligible storm pulse for each hero. Once the
// shield bursts, its damage is already reflected in the health bars.
export function iceGuide(g,hidden,preview=blastPreview(g)){
  const {player:u,input:i,time:t}=g
  if(u.hero.id!==152||!u.hp||g.replay||g.botPlayer||g.winner!=null||i.cancel||i.castError)return
  const plan=preview||pendingIce(g)
  if(!plan)return
  const {slot,center,at,origin,wait=0}=plan
  const radius=shape(u.hero,slot).width
  const power=plan.power??frostDamage(u.ranks[slot]-1,u.magic||0,slot)
  const release=plan.release??impactTime(t,wait+iceRelease[slot])
  const burst=slot===2&&origin&&willBurst(u,t,release)
  const field=slot===2&&(plan.field??winterZone(center,release))
  let earliest=Infinity
  const contacts=[],trails=[],dodges=[]
  for(const v of g.heroes){
    if(!v.hp||v.team===u.team||hidden.has(v))continue
    const hits=[]
    const near=burst&&icePoint(g,v,release)
    if(near&&enemyDistance(u,v,origin,iceBurstRadius,release,near)>=0)
      hits.push({u,at:release,power:iceBurstPower(u),magic:true,chill:true,burst:true})
    const scan=field&&pulsePoint(g,v,field,0,winterPace(g,v,hits[0]))
    const point=field?scan.point:icePoint(g,v,at)
    if(!point){
      if(Math.hypot(v.x-center.x,v.y-center.y)<=radius)dodges.push(v)
      continue
    }
    const inside=field?scan.at!=null:enemyDistance(u,v,center,radius,at,point)>=0
    if(point!==v&&(inside||v===i.castTarget||Math.hypot(v.x-center.x,v.y-center.y)<=radius))
      trails.push({target:v,p:point,inside})
    const due=scan?.at??at
    if(inside){
      hits.push(slot===1?prison(u,v,due,power):{u,at:due,power,magic:true,chill:true,spell:true})
      earliest=Math.min(earliest,due)
    }
    if(!hits.length)continue
    const hit={target:v,slot,delay:due-t,inside,...forecast(g,u,v,plan,hits)}
    if(inside&&point===v.halberd?.to)hit.landing=true
    if(field&&inside){
      hit.left=scan.left
      hit.repeat=field.visits?.get(v)?.life===v.life
    }
    contacts.push(hit)
  }
  const wave=pulseWave(g,hidden,{slot,field,center,radius,power,at,
    source:plan.field??(center.kind==='prison'?center:undefined),
    burst:burst&&{at:release,center:origin,radius:iceBurstRadius,power:iceBurstPower(u)}})
  if(field?.next&&!contacts.length&&!wave.marks.size)return
  if(!contacts.length)earliest=wave.first
  const timer=impactCountdown(earliest===Infinity?at:earliest,t)
  let hint=slot===0?'Ice '+timer:slot===1?'Prison '+timer:
    (burst?'Burst '+impactCountdown(release,t)+' · ':'')+'Storm '+timer
  const left=contacts[0]?.left
  if(field?.next&&left&&contacts.every(h=>h.left===left))
    hint+=left===1?' · Last pulse':' · Up to '+left+' left'
  if(dodges.length&&!contacts.length)hint+=' · '+dodges[0].hero.name+' dodges'
  else if(contacts.length===1&&contacts[0].landing)hint+=' · Landing'
  const description=[hint,...dodges.slice(contacts.length?0:1).map(v=>v.hero.name+' dodges'),...contacts.map(h=>{
    if(h.left&&h.delay>earliest-t+1e-8)h.later=impactCountdown(h.delay,0)
    return h.target.hero.name+' · '+iceCaption(h)
  }),wave.summary].filter(Boolean).join(' · ')
  return {slot,center,radius,drawing:plan.drawing,contacts,dodges,wave:wave.marks,trails,hint,description}
}

export function icePreview(g,hidden){
  return iceGuide(g,hidden)?.contacts
}

export function iceCaption({slot,delay,hpLoss,burst,storm,protection,freeze,cleansed,lethal,repeat,later}){
  const result=protection||(lethal?'KO':'−'+Math.round(hpLoss)+' HP')
  if(protection&&protection!=='Shielded')return result
  let detail
  if(slot===2){
    const pulse=later||(repeat?'Pulse':'1st hit')
    detail=burst?storm?'Burst + '+(later||'1st'):'Burst':pulse
  }
  else if(slot===1&&!lethal)detail=freeze?'Freeze '+freeze.toFixed(1)+'s':cleansed?'Cleanse':'Resist'
  else detail=impactCountdown(delay??iceContact[slot],0)
  return detail+' · '+result
}
