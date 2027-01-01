import {disable} from './rewards.js'
import {controlDuration} from './boots.js'
import {markLaunch} from './control.js'
import {travel} from './nav.js'
import {dist} from './kits.js'
import {inSight} from './vision.js'
import {advanceTime,impactTime} from './match-clock.js'
import {finishMonsterSwing} from './monster-motion.js'
import {riverActions} from './assets/river-actions.js'
import {falconGust} from './assets/falcon-actions.js'

export const riverMoves={sweep:'Sweep',pulse:'Roar',slam:'Slam',gust:'Gust',counter:'Thunder'}
// Each check rounds up from the cast, never from the previous tick.
// The fallback keeps older recordings and synthetic drills readable.
export const riverBeat=(z,index)=>z.scan==null?advanceTime(z.first,3*index/z.count):
  impactTime(z.start,(z.contact+z.scan*index)/1000)
const riverMove=(buff,dark,kind)=>buff==='overlord'?
  (kind==='sweep'?riverActions.sweep:riverActions.bash):buff==='tyrant'?
    (kind==='slam'?riverActions.jump:dark?riverActions.darkRoar:riverActions.roar):
    (kind==='pulse'?riverActions.thunder:riverActions.stomp)

export const riverReach=(buff,dark,kind)=>riverMove(buff,dark,kind).reach/1000
export const riverSlotTwo=(buff,kind)=>buff==='overlord'?kind==='slam':kind==='pulse'

// In the ordinary selection branch both dark bosses swap slot 2 for
// slot 1 below the threshold. This does not cancel a cast in progress.
export function canStartRiverMove(b,kind,t,distance){
  const slot=kind==='slam'?'slam':'special'
  if(!b[slot]||t+1e-8<Math.max(b[slot],b[slot+'Ready']))return false
  if(b.dark&&riverSlotTwo(b.buff,kind)&&b.hp<b.max*riverActions.behavior.darkSlotOneBelow)return false
  return distance<=riverReach(b.buff,b.dark,kind)+1e-8
}

export const riverCooldown=(buff,dark,kind)=>(kind==='counter'?riverActions.counter:riverMove(buff,dark,kind)).cooldown/1000

const counterMove=bonded=>bonded?riverActions.counter.bonded:riverActions.counter.normal

export function riverWindup(buff,dark,kind,bonded=false){
  const action=kind==='counter'?counterMove(bonded):riverMove(buff,dark,kind)
  return +impactTime(0,action.contact/1000).toFixed(2)+'s'
}

// Warnings and bot dodges share geometry. The Falcon remains a lane
// objective and never occupies a river boss slot.
export const dangerSources=g=>g.falcon?.impact&&g.falcon.hp&&g.time<g.falcon.impact.at+falconGust.shove/1000?
  [...g.bosses,g.falcon]:g.bosses

// A passive strike and a cast can overlap. Keep the real boss identity
// for unit order, target selection and sight checks.
const noZones=[]
export function dangerZones(g){
  let zones
  for(const b of dangerSources(g)){
    if(!b.hp)continue
    const {impact,retaliation}=b
    if(impact&&(!impact.hit||g.time<impact.at+.3))(zones??=[]).push([b,impact])
    if(retaliation&&(!retaliation.hit||g.time<retaliation.at+.3))(zones??=[]).push([b,retaliation])
  }
  if(zones?.length>1)zones.sort((a,b)=>a[1].at-b[1].at)
  return zones??noZones
}

// A deadline can fall between AI steps. The monster resolves the strike
// later in the same tick, so keep the area unsafe until then.
export const riverPending=(zone,u)=>!zone.hit&&!zone.seen?.has(u)

// Legacy replays clipped the sweep to the front of the boss.
export const halfSweep=zone=>zone.kind==='sweep'&&zone.scan==null
export function dangerGap(p,zone){
  const gap=dist(p,zone)-zone.radius
  if(!halfSweep(zone))return gap
  return Math.max(gap,(zone.x-p.x)*zone.face.x+(zone.y-p.y)*zone.face.y)
}

// Record only casts witnessed by the local team. A later visit to an
// occupied pit must not disclose a previous fight through its cooldowns.
function observeCast(g,b,zone,ready){
  const team=g.player.team
  if(!inSight(g,b,team)||!inSight(g,zone,team))return
  b.seenCooldowns??={}
  b.seenCooldowns[zone.kind]=ready
}

export function beginRiverAttack(g,b,enemy,kind){
  const t=g.time,storm=b===g.storm,overlord=b.buff==='overlord'
  const d=dist(b,enemy)
  if(d)b.face={x:(enemy.x-b.x)/d,y:(enemy.y-b.y)/d}
  const face={...b.face}
  finishMonsterSwing(b,t)
  b.spellAt=t
  b.monsterStrike=null
  const move=riverMove(b.buff,b.dark,kind)
  let x=b.x,y=b.y
  b.action=kind==='pulse'||kind==='slam'&&overlord?'Spell2':'Spell1'
  b.busy=advanceTime(t,move.lock/1000)
  b.next=b.busy
  const ready=advanceTime(t,move.cooldown/1000)
  if(kind==='slam')b.slamReady=ready
  else b.specialReady=ready
  if(!storm&&kind==='slam'){
    // Tyrant has no explicit forward offset. Keep the measured landing
    // point of its pelvis. Overlord's spawn track supplies its offset.
    const reach=overlord?move.forward/1000:1.67
    x+=reach*face.x;y+=reach*face.y
  }
  g.cue(b,b.buff+(storm&&kind==='pulse'?'-charge':'-slam'))
  const {contact,scan,span,limit,clip}=move
  const first=impactTime(t,contact/1000),scans=Math.ceil(span/scan)
  const zone=b.impact={kind,x,y,radius:move.radius/1000,face,first,at:first,index:0,hit:false,
    start:t,contact,scan,scans,count:limit,pure:move.pure,clip:clip/1000}
  // Sweep checks twice, but each hero or minion can be struck only once.
  if(scans>limit)zone.seen=new Set()
  observeCast(g,b,zone,ready)
}

export const riverPower=(b,z=b.impact)=>b.atk*(z.kind==='counter'?z.power:riverMove(b.buff,b.dark,z.kind).power)

export function onPitHit(g,b,u,dealt){
  const t=g.time
  if(b===g.storm){
    if(!(u.purifyUntil>t))u.wounded=advanceTime(t,riverActions.wound.duration/1000)
    return
  }
  if(dealt<b.hp)beginCounter(g,b,u)
}

export function beginCounter(g,b,u){
  const t=g.time
  if(b.counterReady>t||b.retaliation&&!b.retaliation.hit)return
  // R87 marks the attacker's feet. Neither moving nor a change of
  // aggro retargets it, and the boss keeps its current swing or cast.
  const bonded=u.primalUntil>t
  const {radius,contact,power}=counterMove(bonded)
  const at=impactTime(t,contact/1000)
  b.counterReady=advanceTime(t,riverActions.counter.cooldown/1000)
  b.retaliation={kind:'counter',bonded,x:u.x,y:u.y,radius:radius/1000,power,
    start:t,first:at,at,contact,index:0,count:1,hit:false}
  observeCast(g,b,b.retaliation,b.counterReady)
}

// Apply only after damage or shield contact. The triggering hit still
// uses the defender's previous armor and magic defense.
export function pitPenalty(v,b,zone,t){
  if(!b.dark||zone.kind==='counter'||!v.hero||v.purifyUntil>t)return
  const key=zone.kind==='slam'?'pitWeakness':'pitSunder'
  const penalty=zone.kind==='slam'?riverActions.weakness:riverActions.sunder
  v[key]=advanceTime(t,penalty.duration/1000)
  v[key+'Source']=b.buff
}

function strike(g,b,zone,v){
  const slam=zone.kind==='slam'
  const hp=v.hp
  const landed=g.monsterHit(b,v,riverPower(b,zone),riverMoves[zone.kind],zone.pure)
  const trial=g.practice?.pitTrial
  if(trial?.zone===zone&&v===g.player&&v.life===trial.life){
    if(landed)trial.hits++
    else trial.blocked++
    trial.loss+=Math.max(0,hp-v.hp)
  }
  if(!landed||!v.hp)return
  const t=g.time
  pitPenalty(v,b,zone,t)
  if(!slam||v.indomitable>t)return
  disable(g,b,v,t+controlDuration(v,t))
  markLaunch(v,t,1)
  if(b.buff==='overlord')travel(v,zone.face,1.5)
}

function finishTrial(g,zone){
  const trial=g.practice?.pitTrial
  if(trial?.zone!==zone)return
  delete g.practice.pitTrial
  if(g.player.life!==trial.life||!g.player.hp)return
  const {stage,pit,hits,blocked,loss}=trial
  const dodged=zone.count-hits-blocked
  const summary=[riverMoves[zone.kind],dodged+'/'+zone.count+' dodged']
  if(blocked)summary.push(blocked+' blocked')
  if(hits)summary.push(loss?'−'+Math.round(loss)+' HP':'Shield hit')
  const label=summary.join(' · ')
  g.practice.lastPit={stage,pit,hits,blocked,dodged,loss,label}
  g.notice(label)
}

export function advanceRiverAttack(g,b){
  if(b.retaliation)advanceZone(g,b,b.retaliation)
  if(b.impact)advanceZone(g,b,b.impact)
}

function advanceZone(g,b,zone){
  if(zone.hit)return
  // A slow frame can span several pulses. Base the clock on the cast
  // time and check current positions afresh for every scheduled hit.
  while(g.time>=zone.at){
    if(zone.kind==='counter')g.cue(zone,'reign')
    for(const v of g.units){
      if(!v.hp||v.team===b.team||!(v.hero||v.kind==='minion')||zone.seen?.has(v)||dangerGap(v,zone)>1e-8)continue
      zone.seen?.add(v)
      strike(g,b,zone,v)
    }
    zone.last=zone.at
    if(++zone.index===(zone.scans??zone.count)){
      zone.hit=true
      finishTrial(g,zone)
      return
    }
    zone.at=riverBeat(zone,zone.index)
  }
}
