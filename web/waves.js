import {battlefieldActions} from './assets/battlefield-actions.js'
import {actorFrames} from './assets/actor-frames.js'
import {advanceTime,matchSecond} from './match-clock.js'
import {targetable} from './targeting.js'
import {waveStart,riverDistances,marchTarget} from './lane-routes.js'
import {statsAt} from './unit-growth.js'
import {tempestImmunity,laneFormation,laneUnit,rewardAt,ballistaWave,vanguardSpeed,openingSpeeds,breachSpeeds,shadowMarchSpeed} from './lane-data.js'
export {firstWave,waveInterval,vanguardSpeed} from './lane-data.js'

export function waveStats(type,lane,time){
  const unit=laneUnit(type,lane,time)
  return {...statsAt(unit,time),early:matchSecond(time)<ballistaWave&&(type==='warrior'||type==='wizard')}
}
// The original crossbows and ranged super rigs are still needed for replays.
export const waveTypes=['warrior','archer','wizard','ballista','cannon','super','siege']
export const liveWaveSkins=['warrior','wizard','ballista','cannon','super'].flatMap(type=>[type+0,type+1]).concat('vanguard','tempest')
const rampStart=600,rampEnd=1080

// Apply the same 10-to-18-minute ramp to each unit's deployment
// speed. The breached Mid templates use the faster side-lane pace.
export function marchSpeed(lane,time,base=openingSpeeds[lane]??openingSpeeds[2]){
  const progress=Math.max(0,Math.min(1,(time-rampStart)/(rampEnd-rampStart)))
  return base+progress*(base/3.5)
}

// Forecasts need a bound for either kind of wave, including late side lanes.
const fastestBase=Math.max(...openingSpeeds,...breachSpeeds)
export const maxMarchSpeed=Math.max(vanguardSpeed,shadowMarchSpeed,marchSpeed(0,rampEnd,fastestBase))

// Predict the leader's arrival without consulting any units under fog.
// Split the journey at each change of acceleration, including waves
// that depart just before 10:00 or 18:00.
export function riverArrival(team,lane,start,vanguard=false,breach=false){
  return marchArrival(lane,start,riverDistances[team][lane],vanguard,breach?breachSpeeds[lane]:undefined)
}

export function marchArrival(lane,start,left,vanguard=false,base){
  if(vanguard)return start+left/(base??vanguardSpeed)
  for(const end of [rampStart,rampEnd]){
    if(start>=end)continue
    const a=marchSpeed(lane,start,base),b=marchSpeed(lane,end,base)
    const distance=(a+b)/2*(end-start)
    if(left<=distance){
      const finalSpeed=Math.sqrt(a*a+2*left*(b-a)/(end-start))
      return start+2*left/(a+finalSpeed)
    }
    left-=distance
    start=end
  }
  return start+left/marchSpeed(lane,start,base)
}

// Use distance for the feet and wheels. Both takes cover one cycle but
// have different frame counts, so sample them at the same fraction of a turn.
export function laneStride(u,clips,distance=u.runDistance){
  const seconds=(distance||0)/marchSpeed(1,0)
  const normal=clips.Run,fast=clips.Run2
  const period=(normal.rows.length-1)/normal.rate
  const phase=(seconds%period)/period
  const base=marchSpeed(u.lane,0,u.marchBase)
  const weight=fast?Math.min(1,Math.max(0,(u.speed-base)/(marchSpeed(u.lane,rampEnd,base)-base))):0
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
  // Heavy attacks stay planted through recovery even when their
  // target dies at release. Forecasts use the same movement gate.
  if((m.tempest&&m.indomitable>g.time||m.super&&!m.siege&&!m.interrupted)&&m.busy>g.time)return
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

function waveRows(g,team,lane,at){
  const high=g.defenses.find(d=>d.team!==team&&d.kind==='tower'&&d.tier===1&&d.lane===lane)
  return laneFormation(lane,at,high&&!high.hp)
}

export function formation(g,team,lane,at=g.time){
  return waveRows(g,team,lane,at).map(row=>row.type)
}

function spawn(g,team,lane,row,rank){
  const {hp,attack,range,armor,resist,rate}=statsAt(row,g.time)
  const m=g.add(team,'minion',waveStart(team,lane,rank),hp,attack,range)
  m.baseDefense={armor,resist}
  m.reward=rewardAt(row,g.time)
  // Ballistas play their animation at 1.2 attacks per second.
  const interval=row.type==='ballista'?1/1.2:actions[row.type].duration/1000
  return Object.assign(m,{lane,interval:interval/rate})
}

export function deployWave(g,team,lane){
  if(g.vanguards[team]){
    const tempest=g.tempestWaves[team],skin=tempest?'tempest':'vanguard'
    const dragon=spawn(g,team,lane,laneUnit(skin,lane,g.time),0)
    Object.assign(dragon,{spawnedAt:g.time,speed:vanguardSpeed,skin,vanguard:true,siege:true,tempest})
    return
  }
  const squad={},rows=waveRows(g,team,lane,g.time)
  for(const [slot,row] of rows.entries()){
    const m=spawn(g,team,lane,row,slot),type=row.type
    Object.assign(m,{squad,earlyWave:matchSecond(g.time)<ballistaWave&&type!=='super',
      marchBase:row.speed/1000,speed:marchSpeed(lane,g.time,row.speed/1000),skin:type+team,siege:type==='ballista'||type==='cannon',super:type==='super'})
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
export const fireballHeight=fireball.height/1000
const missiles={archer:arrow,wizard:bolt,ballista:ballistaBolt,cannon:shell,vanguard:fireball}
const actions={warrior,wizard,archer,ballista,cannon,vanguard,super:battlefieldActions.super}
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
  if(type==='super'){
    // A super minion earns its follow-up only after contact.
    u.swing=u.superFollow>t+1e-8?1:0
  }else{
    // Only the animation leading up to the link scales with attack speed.
    const window=action?.link?(u.next-u.attackAt)*action.link/action.duration+action.timeout/1000:3
    u.swing=u.attackAt!=null&&t-u.attackAt+1e-8<window?u.swing+1:0
  }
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
  const index=clipIndex(u,type)
  const fraction=releaseFraction(u,type,index)
  const heavy=actionFor(u,type,index)===tempestHeavy
  if(type==='super')u.busy=u.next
  if(heavy){
    // Control immunity lasts beyond the animation's movement lock.
    u.busy=u.next
    shot.immuneUntil=advanceTime(u.attackAt,tempestImmunity)
    u.indomitable=Math.max(u.indomitable||0,shot.immuneUntil)
  }
  const missile=!heavy&&missiles[type]
  if(missile){
    shot.speed=missile.speed/1000
    shot.hitRadius=missile.depth/2000
  }
  shot.laneType=heavy?'tempestHeavy':type
  shot.release=u.attackAt+fraction*(u.next-u.attackAt)
  if(missile?.duration)shot.expires=advanceTime(shot.release,missile.duration/1000)
  u.windup=shot
  u.interrupted=false
}

// Distance left after releasing from the weapon. Zero means the attack
// makes contact on the release frame.
export function laneFlight(type,distance){
  if(type==='warrior'||type==='super'||type==='tempestHeavy')return 0
  // For the measured homing shots use the front of the collider. The
  // forward launch offset also shortens the distance for cannon shells.
  if(missiles[type])return Math.max(0,distance-missiles[type].depth/2000-(missiles[type].forward||0)/1000)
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
    if(type==='tempestHeavy'&&u.indomitable===shot.immuneUntil)u.indomitable=0
    if(type==='super'||type==='tempestHeavy')u.busy=0
    u.windup=null;u.interrupted=true;shot.done=true
    return
  }
  if(distance)u.face={x:(v.x-u.x)/distance,y:(v.y-u.y)/distance}
  if(g.time+1e-8<shot.release)return
  u.windup=null
  if(type==='super')u.superFollow=u.swing?0:shot.release+battlefieldActions.super.timeout/1000
  const flight=laneFlight(type,distance)
  if(!flight){shot.x=v.x;shot.y=v.y;return}
  const muzzle=missiles[type]?(missiles[type].forward||0)/1000:distance-flight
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
  return clips.Run2&&u.speed>marchSpeed(u.lane,0,u.marchBase)?'Run2':'Run'
}
