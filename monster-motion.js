import {campActions} from './assets/camp-actions.js'
import {actorFrames} from './assets/actor-frames.js'
import {lizardOrigin} from './assets/shot-origins.js'
import {fieldLift} from './attack-motion.js'
import {gustFrame} from './falcon.js'
import {launchPhase} from './control.js'
import {phaseOf,riverEntrance} from './river-clock.js'
// Clip names follow the APK's controller and legacy Animation bindings.
const swings={
  azure:['Atk1','Atk2','Atk3'],crimson:['Atk1','Atk2','Atk3'],
  cheetah:['Atk1','Atk3'],cub:['Atk1','Atk3'],bear:['Atk1','Atk2'],
  overlord:['Atk1','Atk3'],tyrant:['Atk1','Atk2'],storm:['Atk1','Atk2']
}

// A cub shares the adult's two attack clips. Azure's Spell1 and Crimson's
// Atk3 use the same slam timing and both rigs bind the motion as Atk3.
export function campAction(buff,swing=0){
  const table=campActions[buff==='azure'||buff==='crimson'?'golem':buff==='cub'?'cheetah':buff]
  return table?.[swing%table.length]
}

// Bosses use estimated extension frames. Camp actions carry their own
// event clocks. Keep pose, aim lock and hit together under attack slows.
const contact={overlord:[10,15],tyrant:[9,9],storm:[12,13]}
export function monsterContact(u){
  const row=campAction(u.buff,u.swing)
  const span=u.next-u.attackAt
  if(row)return u.attackAt+span*row.hit/row.duration
  const index=u.swing%contact[u.buff].length
  const action=swings[u.buff][index]
  return u.attackAt+span*contact[u.buff][index]/actorFrames[u.buff][action.toLowerCase()]
}

export function monsterStrike(u,v,damage){
  const strike={v,life:v.life,damage,at:monsterContact(u)}
  const row=campAction(u.buff,u.swing)
  if(row?.active){
    const scale=(u.next-u.attackAt)/row.duration
    strike.aim=u.attackAt+scale*row.aim
    strike.until=strike.at+scale*row.active
  }
  return strike
}

export function inSwipe(u,point){
  const row=campAction(u.buff,u.swing),v=u.face
  const x=point.x-u.x,y=point.y-u.y
  return Math.abs(x*v.x+y*v.y-row.forward/1000)<=row.depth/2000+1e-8&&
    Math.abs(x*v.y-y*v.x)<=row.width/2000+1e-8
}

// At point blank the launcher already overlaps the target. Otherwise
// consume the fraction of the release tick after the launch event.
export function campShot(u,v,damage,at,t){
  const row=campAction(u.buff,u.swing)
  if(!row?.speed)return
  const venom=u.buff==='lizard',{x,y}=u.face
  const forward=venom?lizardOrigin[2]:row.forward/1000
  const side=venom?lizardOrigin[3]:0
  const height=(venom?lizardOrigin[4]:row.height/1000)+fieldLift
  if(Math.hypot(v.x-u.x,v.y-u.y)<=forward+1e-8)return
  const px=u.x+x*forward+y*side,py=u.y+y*forward-x*side
  const dx=v.x-px,dy=v.y-py,d=Math.hypot(dx,dy)
  const speed=row.speed/1000,travel=Math.max(0,t-at)*speed
  if(travel>=d)return
  const f=travel/d
  return {u,v,life:v.life,venom,quill:!venom,release:at,expires:at+row.lifetime/1000,
    damage,speed,distance:d,travel,x:px+dx*f,y:py+dy*f,height:height+(1.25-height)*f}
}

export function monsterClips(u){
  if(u.buff==='sprite')return ['Rise','Rise_idle','Rise_Out','Dead']
  if(u.buff==='falcon')return ['Idle','Run','Born','Stun','Dead','Hit','Spell2']
  const actions=swings[u.buff]||['Atk1']
  return ['Idle','Born',u.buff==='tyrant'?'Leave':'Dead',...actions,
    ...(u.buff==='overlord'?['Leave']:[]),
    ...(['azure','crimson'].includes(u.buff)?['Float']:[]),
    ...(['cheetah','cub','lizard','hatchling','bear'].includes(u.buff)?['Hit']:[]),
    ...(u.boss?['Spell1','Spell2']:['Run','Stun'])]
}

const duration=clip=>(clip.rows.length-1)/clip.rate

// The first display window is anchored to match time. Later ones count
// backwards from the pack's next spawn, including for the smaller members.
function campStart(u){
  return u.deadUntil===30?u.campArrival.start:u.deadUntil-u.campArrival.duration
}

export function campEntering(u,t){
  return !u.hp&&Number.isFinite(u.deadUntil)&&t<u.deadUntil&&t>=campStart(u)
}

// Play arrivals at the spawn point, even if the previous kill was away
// from camp. The dragon chooses its pit at the start of its entrance.
export function arriving(u,t,clips){
  if(u.hp||!Number.isFinite(u.deadUntil))return false
  const left=u.deadUntil-t
  if(clips.Rise)return u.deadUntil<600&&left>0&&t>=u.deadUntil-duration(clips.Rise)
  if(!clips.Born)return false
  if(u.boss)return riverEntrance(u,t)
  if(u.campArrival)return campEntering(u,t)
  return left>0&&left<=duration(clips.Born)
}

export function departing(u,t,clips){
  const exit=clips.Rise_Out||clips.Leave
  return u.departedAt!=null&&!!exit&&t+1e-8>=u.departedAt&&t<=u.departedAt+duration(exit)
}

// The Overlord spreads its arms on Spell1, then drives both fists into
// the ground on Spell2. Tyrant's second clip sustains a roar for 75 frames.
const contactFrame={falcon:{Spell2:gustFrame},overlord:{Spell1:18,Spell2:30},tyrant:{Spell1:44,Spell2:33},storm:{Spell1:23,Spell2:21}}

export function monsterPose(u,t,clips,born){
  // These three clips share the same root and meet at the same hover pose.
  // Finishing the entrance never grants early vision or targetability.
  if(clips.Rise){
    if(born)return ['Rise',Math.max(0,t-(u.deadUntil-duration(clips.Rise))),true]
    if(u.hp)return ['Rise_idle',Math.max(0,t-u.deadUntil),false]
    if(departing(u,t,clips))return ['Rise_Out',t-u.departedAt,true]
    if(!u.defeat)return null
  }
  if(born){
    const left=u.deadUntil-t
    // Tyrant's Born root stays below the pit until its final two frames.
    // Reverse the actual dive for the last two seconds of the entrance.
    if(u.buff==='tyrant'&&left<=duration(clips.Leave))return ['Leave',left,true]
    if(u.boss)return ['Born',duration(clips.Born)*Math.max(0,1-left/phaseOf(u).entrance),true]
    if(u.campArrival){
      const start=campStart(u)
      return ['Born',duration(clips.Born)*(t-start)/(u.deadUntil-start),true]
    }
    return ['Born',Math.max(0,duration(clips.Born)-left),true]
  }
  if(!u.hp){
    if(departing(u,t,clips))return ['Leave',Math.max(0,t-u.departedAt),true]
    if(!u.defeat)return null
    const name=clips.Dead?'Dead':'Leave',age=t-u.defeat.at
    return age>duration(clips[name])+.35?null:[name,age,true]
  }
  if(u.stun>t&&clips.Stun){
    if(u.launchedUntil>t&&clips.Float)return ['Float',launchPhase(u,t)*duration(clips.Float),true]
    return ['Stun',t-(u.stunStart??0),false]
  }
  if(u.action==='Born'&&u.busy>t)return ['Born',Math.max(0,t-u.spawnedAt),true]
  if(u.busy>t&&u.action?.startsWith('Spell')){
    const clip=clips[u.action],hit=contactFrame[u.buff][u.action]/clip.rate
    const at=u.impact.first??u.impact.at
    if(u.impact.kind==='pulse'&&t>at){
      const end=at+3,last=108/clip.rate
      return [u.action,t<end?hit+(last-hit)*(t-at)/3:
        last+(duration(clip)-last)*(t-end)/(u.busy-end),true]
    }
    const age=t<=at?hit*(t-u.spellAt)/(at-u.spellAt):
      hit+(duration(clip)-hit)*(t-at)/(u.busy-at)
    return [u.action,age,true]
  }
  if(u.moving)return ['Run',t,false]
  if(u.attackAt!=null&&u.action?.startsWith('Atk')&&t<u.next){
    const sequence=swings[u.buff]
    const name=sequence?sequence[u.swing%sequence.length]:u.action
    const row=campAction(u.buff,u.swing)
    const fraction=(t-u.attackAt)/(u.next-u.attackAt)
    const progress=row?.clip?Math.min(1,fraction*row.duration/row.clip):fraction
    return [name,progress*duration(clips[name]),true]
  }
  return ['Idle',t,false]
}
