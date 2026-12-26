import {battlefieldActions} from './assets/battlefield-actions.js'
import {actorFrames} from './assets/actor-frames.js'
import {matchSecond} from './match-clock.js'
import {movementScale} from './movement.js'
import {targetable} from './targeting.js'
import {waveStart,riverDistances,marchTarget} from './lane-routes.js'
import {waveReward} from './farming.js'

// HP and attack growth per minute, before 15:00, from 15:00 and from 20:00.
// Both early back ranks use ranged stats even though their APK rigs differ.
const melee=[[134,2],[230,5],[372,9]]
const ranged=[[110,3],[190,10],[306,18]]
const artillery=[[192,5],[332,16],[536,28]]
const enhanced=[[301,17],[518,46],[837,100]]

// Minute of reference, HP, attack, reach, growth. The two upgraded units
// keep estimated HP at their reference minute. A cannon replaces a ballista
// with six more minutes of attack growth.
const stats={
  warrior:[1,1607,60,2.2,melee],
  archer:[1,1322,90,6,ranged],
  wizard:[1,1322,90,6,ranged],
  ballista:[4,3756,210,7,artillery],
  cannon:[10,6315,240,7,artillery],
  super:[4,3160,631,2.6,enhanced],
  siege:[4,3760,396,7,enhanced]
}

export function waveStats(type,lane,time){
  const [start,base,power,range,rates]=stats[type]
  const minute=Math.floor(matchSecond(time)/30)/2
  const infantry=rates===melee||rates===ranged
  const early=infantry&&minute<4
  // Keep opening attack fixed until the first increase at 1:00.
  let hp=base,attack=power
  if(infantry&&lane===0)attack=type==='warrior'?80:120
  const first=infantry?Math.max(.5,minute):Math.max(start,minute)
  const spans=[Math.min(first,15)-start,Math.max(0,Math.min(first,20)-15),Math.max(0,first-20)]
  for(const [i,span] of spans.entries()){
    hp+=rates[i][0]*span
    attack+=rates[i][1]*(i===0&&infantry?span+.5:span)
  }
  if(early)hp*=lane===1?.88:1.1
  return {hp:Math.round(hp),attack:Math.round(attack),range,early}
}
export const waveTypes=Object.keys(stats)
// The ranged super rig is still needed when opening older recordings.
export const liveWaveSkins=[...waveTypes.filter(type=>type!=='siege').flatMap(type=>[type+0,type+1]),'vanguard','tempest']
export const firstWave=10,waveInterval=33,vanguardSpeed=5
const rampStart=600,rampEnd=1080

// One map unit per 100 movement points. Side waves travel 10% faster.
export function marchSpeed(lane,time){
  const progress=Math.max(0,Math.min(1,(time-rampStart)/(rampEnd-rampStart)))
  return (lane===1?350+100*progress:385+110*progress)/movementScale
}

// Predict the leader's arrival without consulting any units under fog.
// Split the journey at each change of acceleration, including waves
// that depart just before 10:00 or 18:00.
export function riverArrival(team,lane,start,vanguard=false){
  return marchArrival(lane,start,riverDistances[team][lane],vanguard)
}

export function marchArrival(lane,start,left,vanguard=false){
  if(vanguard)return start+left/vanguardSpeed
  for(const end of [rampStart,rampEnd]){
    if(start>=end)continue
    const a=marchSpeed(lane,start),b=marchSpeed(lane,end)
    const distance=(a+b)/2*(end-start)
    if(left<=distance){
      const finalSpeed=Math.sqrt(a*a+2*left*(b-a)/(end-start))
      return start+2*left/(a+finalSpeed)
    }
    left-=distance
    start=end
  }
  return start+left/marchSpeed(lane,start)
}

// Use distance for the feet and wheels. Both takes cover one cycle but
// have different frame counts, so sample them at the same fraction of a turn.
export function laneStride(u,clips,distance=u.runDistance){
  const seconds=(distance||0)/marchSpeed(1,0)
  const normal=clips.Run,fast=clips.Run2
  const period=(normal.rows.length-1)/normal.rate
  const phase=(seconds%period)/period
  const base=marchSpeed(u.lane,0)
  const weight=fast?Math.min(1,Math.max(0,(u.speed-base)/(marchSpeed(u.lane,rampEnd)-base))):0
  return {seconds,weight,fastSeconds:fast?phase*(fast.rows.length-1)/fast.rate:0}
}

// Reuse the ordinary lane acquisition distance. Refresh on each basic attack.
export const laneRadius=8
export function provokeWave(g,attacker,victim){
  if(!victim.hero||attacker.team===victim.team)return
  for(const m of g.units){
    if(m.kind!=='minion'||m.team!==victim.team||!m.hp||m.flight)continue
    if(Math.hypot(m.x-attacker.x,m.y-attacker.y)>laneRadius)continue
    m.retaliation={attacker,life:attacker.life,until:g.time+2.5}
    m.focusedLife=attacker===g.player?attacker.life:null
  }
}

function laneTarget(g,m){
  if(m.retaliation){
    const {attacker,life,until}=m.retaliation
    if(g.time<until&&targetable(attacker,g.time,life)&&
      Math.hypot(m.x-attacker.x,m.y-attacker.y)<=laneRadius&&!g.concealed(attacker,m.team,null,m))return attacker
    m.retaliation=null
  }
  return g.target(m,laneRadius)
}

// Both sides choose attacks from the same positions. Keep a reusable
// list of destinations, including a snapshot of any moving opponent.
export function beginLaneMoves(g){
  const moves=g.laneMoves??={steps:[]}
  moves.count=0
}

export function finishLaneMoves(g,dt){
  const moves=g.laneMoves,n=moves.count
  moves.count=-1
  for(let i=0;i<n;i++){
    const goal=moves.steps[i],m=goal.m
    goal.m=null
    // A Vanguard can sweep a soldier after it chose its step.
    if(m.hp&&!(m.stun>g.time))g.walkTo(m,goal,dt,goal.pursue)
  }
}

// A lane unit either marches, pursues or attacks. Retaliation and the
// player's threat marker must follow the same decision even on cooldown.
export function moveMinion(g,m,dt){
  const target=laneTarget(g,m)
  m.focusedLife=target===g.player?target.life:null
  if(target&&Math.hypot(target.x-m.x,target.y-m.y)<=m.range)return g.attack(m,target)
  const goal=target||marchTarget(m),moves=g.laneMoves
  if(!moves||moves.count<0)return g.walkTo(m,goal,dt,!!target)
  const step=moves.steps[moves.count++]??={}
  step.m=m
  step.x=goal.x
  step.y=goal.y
  step.pursue=!!target
}

export function formation(g,team,lane,at=g.time){
  // The June 24 update removed the extra promotion on the last breach.
  // Every lane depends only on its own opposing high-ground tower.
  const high=g.defenses.find(d=>d.team!==team&&d.kind==='tower'&&d.tier===1&&d.lane===lane)
  if(high&&!high.hp)return ['super','warrior','wizard']
  const second=matchSecond(at)
  if(second>=600)return ['warrior','wizard','cannon']
  if(second>=240)return ['warrior','wizard','ballista']
  if(lane===1)return ['warrior','warrior','archer','wizard']
  return ['warrior','archer','wizard']
}

export function deployWave(g,team,lane){
  const squad={},types=formation(g,team,lane)
  const paired=types.length===4
  for(const [slot,type] of types.entries()){
    const rank=paired?Math.floor(slot/2):slot
    const file=paired?((slot+team)%2?1:-1):0
    const {hp,attack,range,early}=waveStats(type,lane,g.time)
    const m=g.add(team,'minion',waveStart(team,lane,rank,file),hp,attack,range)
    if(paired)m.marchFile=file
    m.earlyWave=early
    // Ballistas play the action at 1.2 attacks per second. Other
    // units use the action length as their unmodified attack period.
    if(type==='ballista')m.interval=1/1.2
    else if(actions[type])m.interval=actions[type].duration/1000
    m.baseDefense={armor:lane===1?360:180,resist:lane===0?60:0}
    Object.assign(m,{lane,squad,reward:waveReward(type,lane,g.time,paired),speed:marchSpeed(lane,g.time),skin:type+team,
      siege:type==='ballista'||type==='cannon'||type==='siege',
      super:type==='super'||type==='siege'})
  }
}

// Bone06 leaves the bow on frame 9 in the first clip and 7 in the second.
// Release frame / final frame, measured from weapon extension, recoil
// and arrow disappearance in each APK clip. Both teams share timings.
const releases={
  warrior:[15,15,14,10],super:[9,9],
  archer:[9,7],ballista:[6],cannon:[7],wizard:[12,11,11],
  siege:[8,8],vanguard:[11,45]
}
const {arrow,bolt,ballistaBolt,shell,fireball,warrior,wizard,archer,ballista,cannon,vanguard,tempest,tempestHeavy}=battlefieldActions
const missiles={archer:arrow,wizard:bolt,ballista:ballistaBolt,cannon:shell,vanguard:fireball}
const actions={warrior,wizard,archer,ballista,cannon,vanguard}
const laneType=skin=>skin==='tempest'?'vanguard':skin.replace(/[01]$/,'')

// Cycle the two branches of 10010 deterministically for replay. Only the
// first branch chains into 10011. The long dragon attack belongs to Storm.
const warriorClips=[0,1,3]
function clipIndex(u,type){
  if(type==='warrior')return warriorClips[u.swing%warriorClips.length]
  if(type==='vanguard'&&u.skin!=='tempest')return 0
  return u.swing%releases[type].length
}
function actionFor(u,type,index){
  if(u.skin==='tempest')return index?tempestHeavy:tempest
  return actions[type]
}

export function beginLaneSwing(u,t){
  const type=laneType(u.skin),action=actions[type]
  // The five-second timeout starts on the link event. Only the elapsed
  // animation up to that event stretches with attack speed.
  const window=action?.link?(u.next-u.attackAt)*action.link/action.duration+action.timeout/1000:3
  u.swing=u.attackAt!=null&&t-u.attackAt<window?u.swing+1:0
  if(u.tempest)u.interval=actionFor(u,type,clipIndex(u,type)).duration/1000
}

function releasePose(u,type,index){
  const rig=type==='vanguard'?type:u.skin
  return releases[type][index]/actorFrames[rig]['atk'+(index+1)]
}
function releaseFraction(u,type,index){
  const action=actionFor(u,type,index)
  return action?action.release[index%action.release.length]/action.duration:releasePose(u,type,index)
}

// Fit each rig's weapon pose to the simulation event, preserving both
// endpoints. This also keeps the second bow's attached arrow in sync.
export function laneAttackFraction(u,t){
  const progress=(t-u.attackAt)/(u.next-u.attackAt),type=laneType(u.skin)
  if(!actions[type])return progress
  const index=clipIndex(u,type)
  const pose=releasePose(u,type,index),release=releaseFraction(u,type,index)
  return progress<=release?progress*pose/release:pose+(progress-release)*(1-pose)/(1-release)
}

export function windup(shot){
  const {u}=shot,type=laneType(u.skin)
  if(!releases[type])return
  const fraction=releaseFraction(u,type,clipIndex(u,type))
  const missile=missiles[type]
  if(missile){
    shot.speed=missile.speed/1000
    shot.hitRadius=missile.depth/2000
  }
  shot.laneType=type
  shot.release=u.attackAt+fraction*(u.next-u.attackAt)
  u.windup=shot
  u.interrupted=false
}

// Distance left after releasing from the weapon. Zero means the attack
// makes contact on the release frame.
export function laneFlight(type,distance){
  if(type==='warrior'||type==='super')return 0
  // For the measured homing shots use the front of the collider. The
  // weapon offset only affects the drawn bolt, never the time of impact.
  if(missiles[type])return Math.max(0,distance-missiles[type].depth/2000)
  return distance-Math.min(distance*.6,.8)
}

// Validate the draw until release. After this point a projectile or a
// committed melee contact can outlive its shooter.
export function releaseShot(g,shot){
  const {u,v,laneType:type}=shot
  if(u.windup!==shot)return
  const distance=Math.hypot(v.x-u.x,v.y-u.y)
  if(!u.hp||u.life!==shot.sourceLife||u.stun>g.time||!targetable(v,g.time,shot.life)||
      distance>u.range+.5||g.concealed(v,u.team,null,u)){
    u.windup=null;u.interrupted=true;shot.done=true
    return
  }
  if(distance)u.face={x:(v.x-u.x)/distance,y:(v.y-u.y)/distance}
  if(g.time+1e-8<shot.release)return
  u.windup=null
  const flight=laneFlight(type,distance)
  if(!flight){shot.x=v.x;shot.y=v.y;return}
  const muzzle=shot.hitRadius?0:distance-flight
  shot.x=u.x+u.face.x*muzzle
  shot.y=u.y+u.face.y*muzzle
  shot.flightDistance=flight
}
export function laneClips(skin){
  const type=laneType(skin)
  const names=['Idle','Run','Stun','Dead']
  if(type==='vanguard')names.push('Born')
  else{
    names.push('Hit')
    if(type!=='archer')names.push('Run2')
  }
  for(let i=1;i<=(releases[type]?.length||1);i++)names.push('Atk'+i)
  return names
}

export function laneAction(u,t,clips){
  if(!u.hp)return 'Dead'
  if(u.stun>t)return 'Stun'
  if(!u.interrupted&&u.attackAt!=null&&t<u.next&&(!u.moving||t<u.busy)){
    return 'Atk'+(1+clipIndex(u,laneType(u.skin)))
  }
  if(clips.Born&&t-u.spawnedAt<1.2&&u.attackAt==null)return 'Born'
  if(!u.moving)return 'Idle'
  return clips.Run2&&u.speed>marchSpeed(u.lane,0)?'Run2':'Run'
}
