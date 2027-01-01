import {skillCost} from './skill-mana.js'
import {drawInterrupted} from './control.js'
import {pulseWave} from './pulse-aim.js'
import {afterglow,areaLanding,arrowsOfGold,goldenBlessing,breeze,shape,skillLockChange} from './aim.js'
import {blastDash,areaSlot,groundDelay,blastSlot,blastRelease,blastOrigin,tapArea,groundImpact,breezePoint,goldZone,pulsePoint} from './area-aim.js'
import {garudaDamage,featherSlow,wingShield,blessingDuration} from './garuda.js'
import {activeField} from './pulse-fields.js'
import {windZone,windWarning,windHit,windLaunch} from './qiao-timing.js'
import {fallingMeteor,dodgesMeteor} from './meteor-contacts.js'
import {fanPreview} from './fan-aim.js'
import {qiaoDamage} from './xiao-qiao.js'
import {controlDuration} from './boots.js'
import {afterglowDamage,afterglowScale,afterglowSlow} from './hou-yi.js'
import {hammerPlan} from './hammer-aim.js'
import {shockAndAwe,hammerDamage,slamScale,hurricaneHammer,hammerScale} from './wuyan.js'
import {bombRadius,grenadeDamage,ordnanceSlow} from './luban.js'
import {laneSpellContacts} from './lane-spells.js'
import {campName} from './jungle.js'
import {bossName} from './river.js'
import {airBomb,blowfish} from './projectiles.js'
import {skillDelay} from './skill-buffer.js'
import {tickRate,advanceTime,impactTime,impactCountdown,pulseLabel} from './match-clock.js'
import {dist,shieldTotal} from './kits.js'
import {enemyDistance} from './targeting.js'
import {canPetrify,iceArmorGrant,visibleIceAbsorption} from './contact-control.js'
import {farmHits} from './counter-contacts.js'
import {projectSequence} from './team-aid.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

// Rerank a tap at the predicted release point. Never call lockedHero here,
// since losing a mark while rendering must not change the pending request.
function queuedAim(g,q,origin,spec){
  if(!q.portrait&&q.aim)return q.aim
  const lock=q.lock?.target.hero&&q.lock.target
  const release=blastRelease(g,q.i)
  const target=q.portrait||lock||g.tapTarget(q.i,spec,false,origin,release)
  if(!target)return g.player.face
  const point=release?release(target):target
  const distance=dist(origin,point)
  const direct={x:(point.x-origin.x)/(distance||1),y:(point.y-origin.y)/(distance||1),distance}
  if(q.portrait||!target.hero)return direct
  return tapArea(g,spec,target,direct,lock,origin)??direct
}

export function blastPreview(g){
  const {player:u,input:i,time:t}=g,ice=u.hero.id===152
  const blessing=u.hero.id===110&&(i.preview?i.shape===goldenBlessing:i.bufferedSkill?.i===1)
  const slot=blessing?1:ice?(i.preview?areaSlot(u.hero,i.shape):i.bufferedSkill?.i):blastSlot(u.hero.id)
  if(slot==null||slot>2||!u.hp||g.botPlayer||g.replay||g.winner!=null||i.cancel||i.castError)return
  const q=i.bufferedSkill,spec=shape(u.hero,slot)
  if(i.preview?i.shape!==spec:q?.i!==slot||q.life!==u.life||q.until<t)return
  if(!u.ranks?.[slot]||u.cd[slot]>t||u.mana<skillCost(u,slot)||u.teleport||u.recall)return
  const delay=skillDelay(g,slot)
  if(delay&&(!delay.queue||!delay.ticks))return
  const wait=(delay?.ticks??0)/tickRate
  if(!i.preview&&t+wait>q.until+1e-8)return
  const origin=blastOrigin(g,slot,wait)
  if(!i.preview){
    const change=skillLockChange(g,q)
    if(change==='changed'||change==='lost')return
    if(q.portrait&&(q.portrait.life!==q.portraitLife||!g.portraitVisible(q.portrait)))return
  }
  // Blessing hits at cast time, before the unlock tick's movement.
  // Its 500 ms recovery is not a windup or a second damage window.
  if(blessing)return {spec,slot,origin,wait,center:origin,at:advanceTime(t,wait),damage:garudaDamage(u,slot),shield:wingShield(u)}
  const aim=i.preview||queuedAim(g,q,origin,spec)
  if(!aim)return
  const center=areaLanding(origin,spec,aim),at=impactTime(t,wait+groundDelay(u.hero,spec))
  if(ice)return {spec,slot,origin,wait,center,at}
  if(spec===shockAndAwe)return {spec,origin,wait,center,at,base:hammerDamage(u,slot)}
  if(spec===arrowsOfGold)return {spec,origin,wait,center,at,field:goldZone(center,t+wait),
    damage:garudaDamage(u,slot),slow:featherSlow(u)}
  if(spec===breeze)return {spec,origin,wait,center,at,zone:windZone(center,t+wait),damage:qiaoDamage(u,slot)}
  return {spec,origin,wait,center,at,rank:u.ranks[slot]-1,bonus:u.bonus?.attack||0}
}

// Keep the original location, rank and damage through recovery or a
// subsequent upgrade. A stun can only cancel the draw, never the flight.
function pending(g,slot){
  const {player:u,input:i,time:t}=g
  if(i.preview||i.aiming||i.bufferedSkill)return
  const spec=shape(u.hero,slot),grenade=spec===blowfish
  if(spec===shockAndAwe){
    const cast=u.quake
    if(!cast||cast.warning.strike.life!==u.life||cast.end<=t+1e-8)return
    return {spec,center:cast.center,at:impactTime(t,cast.end-t),base:cast.power}
  }
  if(spec===arrowsOfGold){
    const field=g.pulseFields.findLast(f=>f.u===u&&f.slot===slot&&activeField(f))
    if(!field)return
    return {spec,field,center:field,at:field.times[field.next],damage:field.power,slow:field.slow,
      drawing:t<field.show-1e-8,active:field.next>0}
  }
  if(spec===breeze){
    const cast=u.windCast
    if(!cast||cast.life!==u.life||cast.zone.at<=t+1e-8)return
    const {center,zone,power,start}=cast
    return {spec,center,zone,at:impactTime(t,zone.at-t),damage:power,drawing:t<start+windWarning,start,active:t>=start+windHit-1e-8}
  }
  const shot=grenade?u.grenadeCast:u.afterglow
  if(shot){
    if(shot.sourceLife!==u.life||drawInterrupted(u,impactTime(t,0)))return
    const at=impactTime(t,shot.release+(grenade?spec.flight:spec.warning)-t)
    return {spec,center:shot.center,at,rank:shot.rank,bonus:shot.bonus,damage:shot.damage,drawing:true}
  }
  if(grenade){
    const bomb=g.bombs.find(b=>b.kind==='grenade'&&b.u===u&&b.sourceLife===u.life&&b.at>t+1e-8)
    if(bomb)return {spec,bomb,center:bomb.center,at:impactTime(t,bomb.at-t),rank:bomb.rank,damage:bomb.damage}
    // Give a manual throw priority. A scout has no impact site until
    // the scan has rolled and registered a real ground warning.
    if(u.recall||u.teleport)return
    const air=g.bombs.find(b=>b.kind==='air'&&b.u===u&&b.at>t+1e-8)
    if(air)return {spec:airBomb,slot:2,bomb:air,center:air.center,at:impactTime(t,air.at-t),rank:air.rank,damage:air.damage}
    return
  }
  const zone=g.warnings.find(w=>w.kind==='afterglow'&&w.strike?.u===u&&w.at>t+1e-8)
  if(zone)return {spec,center:zone,at:impactTime(t,zone.at-t),rank:zone.strike.rank,power:zone.strike.power}
}

// Earlier Air Support bombs and unlimited Practice throws can use up
// Shroud or a shield. Equal-tick blasts resolve in launch order.
function priorBombs(g,v,plan){
  const hits=[]
  for(const b of g.bombs){
    if(b===plan.bomb)break
    if(b.u!==g.player)continue
    const at=impactTime(g.time,b.at-g.time)
    if(at>plan.at)continue
    const radius=bombRadius(b.kind)
    const p=groundImpact(g,v,at)
    if(!p||enemyDistance(b.u,v,b.center,radius,at,p)<0)continue
    hits.push({at,u:b.u,power:b.damage,spell:true,ordnance:b.kind,rank:b.rank,slowAfterDamage:true})
  }
  return hits
}

// An already thrown fan and already selected meteors can deplete a
// shield or spend Shroud. The match runs the spell queue before fan
// travel on ties. Never choose the storm's next target while aiming.
function beforeBreeze(g,v,plan,at,fan){
  const hits=[]
  for(const f of g.fx){
    if(f.owner!==g.player||f.target!==v||!fallingMeteor(f,g.time))continue
    const time=impactTime(g.time,f.start+f.duration-g.time)
    if(dodgesMeteor(v,g.time,time))continue
    if(time<at||time===at&&(plan.start==null||f.start<=plan.start))
      hits.push({at:time,u:f.owner,slot:2,magic:true,spell:true,power:f.power})
  }
  const entry=fan?.contacts.get(v)
  if(entry)for(const hit of entry.hits)if(hit.at<at)hits.push({...hit})
  return hits.sort((a,b)=>a.at-b.at||b.slot-a.slot)
}

// Practice can place a second formation before the first expires.
// On a tie the older field spends the target's defenses first.
function beforeGold(g,v,plan,at){
  const hits=[]
  for(const f of g.pulseFields){
    if(f===plan.field)break
    if(f.u!==g.player||f.slot!==0||!activeField(f))continue
    let start=f.next
    while(f.times[start]<=at){
      const scan=pulsePoint(g,v,f,start)
      if(scan.at==null||scan.at>at)break
      hits.push({at:scan.at,u:f.u,power:f.power,magic:true,spell:true,slowAfterDamage:true})
      start=scan.index+f.stride
    }
  }
  return hits
}

function contact(g,v,plan,point,priority,at,fan){
  const {center,rank,bonus}=plan,air=plan.spec===airBomb,wind=plan.spec===breeze
  const ordnance=air||plan.spec===blowfish
  const blessing=plan.spec===goldenBlessing,gold=plan.spec===arrowsOfGold||blessing,slam=plan.spec===shockAndAwe
  const spin=plan.spec===hurricaneHammer,hammer=slam||spin
  const scale=spin?hammerScale(Math.hypot(center.x-point.x,center.y-point.y)):
    slam?slamScale(center,point):ordnance||wind||gold?1:afterglowScale(center,point)
  const power=plan.damage??(hammer?plan.base*scale:plan.spec===blowfish?grenadeDamage(rank,bonus):
    plan.power?plan.power(point):afterglowDamage(rank,bonus)*scale)
  const guard=v.teleportGuards||g.practice?.guard.has(v)
  const hits=ordnance?priorBombs(g,v,plan):wind?beforeBreeze(g,v,plan,at,fan):gold?beforeGold(g,v,plan,at):[]
  const strike={at,u:g.player,spell:true,magic:!ordnance&&!hammer,stun:wind,slowAfterDamage:!wind&&!hammer&&!blessing,power}
  if(spin||blessing)strike.attackPoint=center
  hits.push(strike)
  if(guard)for(const hit of hits)hit.power=0
  const events=v.hero?projectSequence(g,v,hits):farmHits(g,v,hits)
  const event=events.find(e=>e.hit===strike)
  if(!event||event.blocked==='Recall')return
  let result=event.blocked,remaining=event.hp??v.hp,absorbed=0
  const launch=wind&&!result&&remaining>0&&!event.controlImmune&&!event.cleansed?windLaunch*controlDuration(v,at):0
  const rate=wind||hammer||blessing?0:gold?plan.slow:ordnance?ordnanceSlow(air?'air':'grenade',rank):afterglowSlow(rank,scale)
  const controlImmune=v.hero?event.controlImmune:v.indomitable>at
  const slow=!result&&remaining>0&&!controlImmune?rate:0
  if(!result){
    if(guard)result='Guarded'
    else if((ordnance||hammer)&&v.immune>at)result=air?'No damage':'Immune'
    else{
      absorbed=Math.min(shieldTotal(v,g.time),Math.max(0,event.damage-event.hpLoss))
      if(!remaining){
        if(v.hero&&curtainReady(v,at)){result='Destiny';remaining=1}
        else result=v.hero&&sanctuaryReady(v,at)?'Revive':'KO'
      }else if(!event.hpLoss)result='Shielded'
    }
  }
  // Physical immunity prevents the damage, but only a spell block or
  // invulnerability prevents the grenade from revealing its victim.
  let effect
  if(wind)effect=launch?'Launch':event.cleansed?'Cleanse':event.controlImmune?'Resist':''
  else if(air||gold)effect=''
  else if(ordnance)effect=event.blocked?'':'Reveal'
  else if(spin)effect=scale>1?'Edge':'Inner'
  else effect=(slam?scale>1:scale===1)?'Center':'Rim'
  // Petrification rolls only in combat. A fresh Ice Armor barrier can
  // turn a finishing blow into a survivable one. Shade the guaranteed loss.
  const grant=hammer&&!guard&&!event.blocked&&!(v.immune>at)&&canPetrify(g.player,v,at)&&iceArmorGrant(v,at)
  let hpWithoutIce
  if(grant){
    const [protectedHit]=projectSequence(g,v,[{...strike,stun:true}])
    if(protectedHit.hp>event.hp){
      hpWithoutIce=event.hp
      remaining=protectedHit.hp
      const low=Math.round(protectedHit.hpLoss),high=Math.round(event.hpLoss)
      if(!event.hp)result=(result||'KO')+' possible'
      else if(low!==high)result='−'+low+'–'+high+' HP'
    }
    absorbed=Math.min(shieldTotal(v,g.time),visibleIceAbsorption(v,at,grant,
      protectedHit.damage,protectedHit.damage-protectedHit.hpLoss))
  }
  const label=(effect?effect+' · ':'')+(result||'−'+Math.round(event.hpLoss)+' HP')
  const strong=ordnance||wind||gold?air||v===priority:effect==='Center'||effect==='Edge'
  const color=result==='KO'?'#ffab98':result?'#b5d9ec':strong?'#ffda72':'#a3ffb7'
  const edge=spin&&scale>1&&!guard&&!event.blocked&&!(v.immune>at)
  return {target:v,at,point,label,color,remaining,absorbed,slow,scale,launch,hpWithoutIce,edge}
}

const percent=rate=>Math.round(rate*1000)/10+'%'
function breezeGuide(t,plan,contacts,trails,hits,fan,dodge){
  if(plan.active&&!hits.length)return
  const first=hits.length?Math.min(...hits.map(h=>h.at)):plan.at
  const timer='Breeze '+impactCountdown(first,t)
  const airborne=h=>Math.round(h.launch*100)/100+'s airborne'
  const lines=hits.map(h=>h.target.hero.name+' · '+h.label+
    (h.at>first?' in '+impactCountdown(h.at,t):'')+(h.launch?' · '+airborne(h):''))
  if(dodge)lines.push(dodge.hero.name+' dodges')
  const lift=hits.find(h=>h.launch)
  const detail=dodge&&!hits.length?' · '+lines[0]:lift&&hits.every(h=>h.launch===lift.launch)?' · '+airborne(lift):''
  return {plan,contacts,trails,fan,hint:timer+detail,description:[timer,...lines].join(' · ')}
}

// The HP number is for the next pulse only. Arrival and repeat
// clocks can differ even for two heroes standing side by side.
function goldGuide(g,hidden,plan,contacts,trails,hits){
  const t=g.time,{field}=plan
  const wave=pulseWave(g,hidden,{slot:0,field,power:plan.damage,slow:plan.slow,source:field.u?field:undefined})
  for(const [m,hit] of wave.marks)contacts.set(m,hit)
  if(plan.active&&!contacts.size)return
  const first=hits.length?Math.min(...hits.map(h=>h.at)):wave.summary?wave.first:plan.at
  const landing=hits.length===1&&hits[0].target.halberd?.to===hits[0].point
  const timer='Arrows '+impactCountdown(first,t)+(landing?' · Landing':'')
  const lines=hits.map(h=>{
    h.label=(h.at>first?impactCountdown(h.at,t):'Pulse')+' · '+h.label
    const slow=h.slow?' · '+percent(h.slow)+' slow':''
    const left=h.left===1?'Last pulse':'Up to '+h.left+' pulses'
    return h.target.hero.name+' · '+h.label+slow+' · '+left
  })
  if(wave.summary)lines.push(wave.summary)
  const detail=hits.length&&hits.every(h=>h.slow)?' · '+percent(plan.slow)+' slow':''
  return {plan,contacts,trails,hint:timer+detail,description:[timer,...lines].join(' · ')}
}

// Reuse the Last Hit simulation without caching a held cast as committed
// damage. After release, annotate the existing field instead of adding it twice.
function markWave(g,hidden,plan,contacts){
  const {spec,center,at,rank,bonus}=plan,grenade=spec===blowfish
  const blessing=spec===goldenBlessing,air=spec===airBomb
  if(!grenade&&!air&&!blessing&&spec!==afterglow)return
  const u=g.player,limit=Math.round((at-g.time)*tickRate)
  let count=0,kos=0
  const aim={kind:blessing?'blessing':air?'air':grenade?'grenade':'afterglow',u,hidden,at,rank,center,
    radius:blessing?spec.reach:air?spec.radius:spec.width,
    source:plan.bomb??(plan.power?center:undefined),
    damage:plan.damage??(grenade?grenadeDamage(rank,bonus):undefined),
    power:plan.power??(b=>afterglowDamage(rank,bonus)*afterglowScale(center,b)),
    mark(b,hp){
      const target=b.original,remaining=b.hp
      const tier=blessing?'Blessing':air?'Bomb':grenade?'Grenade':afterglowScale(center,b)===1?'Center':'Rim'
      const label=tier+' · '+(remaining?'−'+Math.round(hp-remaining)+' HP':'KO')
      contacts.set(target,{target,at,remaining,point:{x:b.x,y:b.y},label,color:remaining?'#97ffea':'#ffab98'})
      count++
      if(!remaining)kos++
    }}
  laneSpellContacts(g,u.team,limit,undefined,aim)
  if(count)return count+(count===1?' minion':' minions')+' · '+kos+' KO'
}

export function blastGuide(g,hidden,preview,flash){
  const {player:u,input:i}=g,slot=blastSlot(u.hero.id)
  if(slot==null||!u.hp||g.replay||g.botPlayer||g.winner!=null||i.cancel||i.castError)return
  const plan=preview||(u.hero.id===117&&hammerPlan(g,flash))||pending(g,slot)
  if(!plan)return
  const {center,spec}=plan
  const radius=spec===hurricaneHammer||spec===goldenBlessing?spec.reach:spec===airBomb?spec.radius:spec.width
  return blastDash(coverage(g,hidden,preview,plan,radius),center,radius)
}

function coverage(g,hidden,preview,plan,radius){
  const {player:u,input:i,time:t}=g,{center,spec}=plan,contacts=new Map(),trails=[],dodges=[]
  const spin=spec===hurricaneHammer,air=spec===airBomb
  const fan=spec===breeze&&u.fan?fanPreview(g,u,null,e=>hidden.has(e)):undefined
  let dodge
  for(const v of air?g.units:g.heroes){
    if(!v.hero&&!v.buff||v.team===u.team||!v.hp||v.retired||hidden.has(v)||plan.zone?.struck?.has(v))continue
    const scan=plan.field?pulsePoint(g,v,plan.field):spec===breeze&&breezePoint(g,v,plan.zone)
    if(scan?.dodge)dodge=v
    const at=scan?scan.at:plan.at
    const point=scan?scan.point:groundImpact(g,v,at)
    if(!point){
      if(dist(v,center)<=radius)dodges.push(v)
      continue
    }
    const inside=scan?at!=null:enemyDistance(u,v,center,radius,at,point)>=0
    if(point!==v&&(!v.nimbus||g.settings.leadAim)&&(inside||v===i.castTarget||dist(v,center)<=radius))
      trails.push({target:v,p:point,inside})
    if(!inside)continue
    const hit=contact(g,v,plan,point,i.castTarget,at,fan)
    if(hit){
      if(plan.field)hit.left=scan.left
      contacts.set(v,hit)
    }
  }
  const hits=[...contacts.values()]
  const landing=hits.length===1&&hits[0].point===hits[0].target.halberd?.to
  const missed=dodges.map(v=>v.hero.name+' dodges')
  if(spec===goldenBlessing){
    const shieldLabel=Math.round(plan.shield)+' shield'
    const lines=hits.map(h=>h.target.hero.name+' · '+h.label)
    const wave=markWave(g,hidden,plan,contacts)
    if(wave)lines.push(wave)
    for(const v of g.units){
      if(!v.buff||v.retired||hidden.has(v)||enemyDistance(u,v,center,radius,plan.at)<0)continue
      const hit=contact(g,v,plan,v,i.castTarget,plan.at)
      if(!hit)continue
      contacts.set(v,hit)
      lines.push((v.name||'Monster')+' · '+hit.label)
    }
    const count=contacts.size,duration=blessingDuration+'s'
    const hint=(count?count+(count===1?' target':' targets'):'No visible hit')+' · '+duration+' speed boost'
    return {plan,contacts,trails,shieldLabel,hint,description:[shieldLabel+' until broken',duration+' speed boost',...lines].join(' · ')}
  }
  if(air){
    // Keep the next scan in the status line. The impact estimate belongs
    // on each visible victim and on the Air Support button alone.
    const lines=[]
    for(const hit of hits){
      const v=hit.target,name=v.hero?.name??(v.boss?bossName(v):campName(v))
      if(hit.slow)hit.label+=' · '+percent(hit.slow)+' slow'
      lines.push(name+' · '+hit.label)
      hit.label='Bomb · '+hit.label
    }
    const wave=markWave(g,hidden,plan,contacts)
    if(wave)lines.push(wave)
    const timer='Bomb in '+impactCountdown(plan.at,t)+(landing?' · Landing':'')
    return {plan,contacts,trails,dodges,description:[timer,...missed,...lines].join(' · ')}
  }
  if(spec===arrowsOfGold)return goldGuide(g,hidden,plan,contacts,trails,hits)
  if(spec===breeze)return breezeGuide(t,plan,contacts,trails,hits,fan,dodge)
  const rates=[...new Set(hits.map(h=>h.slow).filter(Boolean))].sort((a,b)=>b-a)
  const grenade=spec===blowfish
  const detail=rates.length?' · '+rates.map(percent).join('/')+' slow':grenade?' · Sight 2s':''
  const timer=(spin?'Hammer ':grenade?'Grenade ':spec===shockAndAwe?'Slam ':'Afterglow ')+impactCountdown(plan.at,t)
  const lines=hits.map(h=>h.target.hero.name+' · '+h.label+(h.slow?' · '+percent(h.slow)+' slow':'')+
    (h.hpWithoutIce!=null?' · Petrify may trigger Ice Armor':''))
  lines.unshift(...missed)
  if(spin){
    const edge=hits.some(h=>h.edge)
    const pulses=(edge?'Edge ×1.5 · ':'')+pulseLabel(plan.left)
    return {plan,contacts,trails,dodges,pulses,hint:timer,description:[timer,pulses,...lines].join(' · ')}
  }
  const motion=u.swingMotion
  const cancel=grenade&&preview&&!plan.wait&&motion?.strafe!=null&&motion.pulse<2
  const warning=cancel?'Stops Strafe':undefined
  const wave=markWave(g,hidden,plan,contacts)
  if(wave)lines.push(wave)
  const clock=timer+(landing?' · Landing':'')
  const notice=warning||!hits.length&&missed[0]
  if(grenade)lines.unshift('Sight 2s')
  if(warning)lines.unshift(warning)
  return {plan,contacts,trails,dodges,hint:clock+(notice?' · '+notice:detail),description:[clock,...lines].join(' · ')}
}
