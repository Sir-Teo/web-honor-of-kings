import {movementScale} from './movement.js'
import {targetable} from './targeting.js'
import {waveStart,riverDistances} from './lane-routes.js'
import {waveReward} from './farming.js'

// Each entry contains base HP, attack and attack range in map units.
const stats={
  warrior:[760,60,2.2],
  archer:[530,90,6],
  wizard:[530,90,6],
  ballista:[1300,110,7],
  cannon:[1800,140,7],
  super:[2400,170,2.6],
  siege:[3000,300,7]
}
export const waveTypes=Object.keys(stats)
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
  let left=riverDistances[team][lane]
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
const laneRadius=8
export function provokeWave(g,attacker,victim){
  if(!victim.hero||attacker.team===victim.team)return
  for(const m of g.units){
    if(m.kind!=='minion'||m.team!==victim.team||!m.hp||m.flight)continue
    if(Math.hypot(m.x-attacker.x,m.y-attacker.y)>laneRadius)continue
    m.retaliation={attacker,life:attacker.life,until:g.time+2.5}
    m.focusedLife=attacker===g.player?attacker.life:null
  }
}

export function laneTarget(g,m){
  if(m.retaliation){
    const {attacker,life,until}=m.retaliation
    if(g.time<until&&targetable(attacker,g.time,life)&&
      Math.hypot(m.x-attacker.x,m.y-attacker.y)<=laneRadius&&!g.concealed(attacker,m.team))return attacker
    m.retaliation=null
  }
  return g.target(m,laneRadius)
}

export function formation(g,team,lane,at=g.time){
  const high=g.defenses.filter(d=>d.team!==team&&d.kind==='tower'&&d.tier===1&&d.hp)
  if(!high.length)return ['super','siege','cannon']
  if(!high.some(d=>d.lane===lane))return ['super','warrior','wizard']
  if(at>=600)return ['warrior','wizard','cannon']
  if(at>=240)return ['warrior','wizard','ballista']
  return ['warrior','archer','wizard']
}

export function deployWave(g,team,lane){
  const growth=Math.floor(g.time/30)
  const squad={}
  for(const [slot,type] of formation(g,team,lane).entries()){
    const [hp,damage,range]=stats[type]
    const clash=lane===0
    const attack=clash&&type==='warrior'?80:clash&&(type==='archer'||type==='wizard')?120:damage
    const m=g.add(team,'minion',waveStart(team,lane,slot),hp+growth*95,attack+growth*12,range)
    m.baseDefense={armor:lane===1?360:180,resist:clash?60:0}
    Object.assign(m,{lane,squad,reward:waveReward(type,lane,g.time),speed:marchSpeed(lane,g.time),skin:type+team,
      siege:type==='ballista'||type==='cannon'||type==='siege',
      super:type==='super'||type==='siege'})
  }
}

// Bone06 leaves the bow on frame 9 in the first clip and 7 in the second.
// Release frame / final frame, measured from weapon extension, recoil
// and arrow disappearance in each APK clip. Both teams share timings.
const releases={
  warrior:[15/31,15/31,14/31,10/31],super:[9/41,9/41],
  archer:[9/25,7/25],ballista:[6/31],cannon:[7/31],wizard:[12/41,11/41,11/41],
  siege:[8/41,8/41],vanguard:[11/37,45/61]
}
const laneType=skin=>skin==='tempest'?'vanguard':skin.replace(/[01]$/,'')

export function windup(shot){
  const {u}=shot,type=laneType(u.skin),frames=releases[type]
  if(!frames)return
  const fraction=frames[u.swing%frames.length]
  shot.laneType=type
  shot.release=u.attackAt+fraction*(u.next-u.attackAt)
  u.windup=shot
  u.interrupted=false
}

// Return only the portion of the tick after the weapon released.
// A projectile that has left its source can outlive its shooter.
export function releaseShot(g,shot,dt){
  const {u,v,laneType:type}=shot
  if(u.windup!==shot)return dt
  const distance=Math.hypot(v.x-u.x,v.y-u.y)
  if(!u.hp||u.life!==shot.sourceLife||u.stun>g.time||!v.hp||v.life!==shot.life||
      distance>u.range+.5||g.concealed(v,u.team)){
    u.windup=null;u.interrupted=true;shot.done=true
    return 0
  }
  if(distance)u.face={x:(v.x-u.x)/distance,y:(v.y-u.y)/distance}
  if(g.time+1e-8<shot.release)return 0
  u.windup=null
  const melee=type==='warrior'||type==='super'
  if(melee){shot.x=v.x;shot.y=v.y;return 0}
  const muzzle=Math.min(distance*.6,type==='archer'?1.2:.8)
  shot.x=u.x+u.face.x*muzzle
  shot.y=u.y+u.face.y*muzzle
  shot.flightDistance=distance-muzzle
  return Math.max(0,Math.min(dt,g.time-shot.release))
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
    const count=clips.Atk4?4:clips.Atk3?3:clips.Atk2?2:1
    return 'Atk'+(1+u.swing%count)
  }
  if(clips.Born&&t-u.spawnedAt<1.2&&u.attackAt==null)return 'Born'
  if(!u.moving)return 'Idle'
  return clips.Run2&&u.speed>marchSpeed(u.lane,0)?'Run2':'Run'
}
