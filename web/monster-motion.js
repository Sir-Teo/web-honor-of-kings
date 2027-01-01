import {riverActions} from './assets/river-actions.js'
import {campActions} from './assets/camp-actions.js'
import {lizardOrigin} from './assets/shot-origins.js'
import {fieldLift} from './attack-motion.js'
import {launchPhase} from './control.js'
import {phaseOf,riverEntrance} from './river-clock.js'
// Clip names follow the APK's controller and legacy Animation bindings.
const swings={
  azure:['Atk1','Atk2','Atk3'],crimson:['Atk1','Atk2','Atk3'],
  cheetah:['Atk1','Atk3'],cub:['Atk1','Atk3'],bear:['Atk1','Atk2'],
  overlord:['Atk1','Atk3'],tyrant:['Atk1','Atk2'],storm:['Atk1','Atk2']
}

// A cub shares the adult's two attack clips. Azure's Spell1 and Crimson's
// Atk3 hit together, but have different recovery times.
export function campAction(buff,swing=0){
  const table=campActions[buff==='cub'?'cheetah':buff]
  return table?.[swing%table.length]
}

// The enhanced Tyrant replaces its basic skill. Tempest has its own
// 1.5-second clip and link, with the same timing on both claws.
const riverBasic=u=>riverActions.basic[u.buff==='tyrant'&&u.dark?'darkTyrant':u.buff]?.[(u.swing??0)%2]
export const riverSwipe=u=>!!riverBasic(u)?.width
export const riverBasicPower=(b,power)=>power*riverBasic(b).power
export const riverCadence=buff=>riverActions.intervals[buff]/1000
const swingScale=u=>(u.next-u.attackAt)/riverCadence(u.buff)
export const riverSwingAge=(u,t)=>(t-u.attackAt)/swingScale(u)
export function monsterContact(u){
  const basic=riverBasic(u)
  if(basic)return u.attackAt+swingScale(u)*basic.hit/1000
  const row=campAction(u.buff,u.swing)
  return u.attackAt+(u.next-u.attackAt)*row.hit/row.duration
}

// The next attack is installed partway through the current action.
// Resolve that event lazily when another action replaces or cancels it.
// An early interruption leaves the previous grant on its original clock.
export function finishMonsterSwing(u,t){
  const link=u.swingLink
  if(!link)return
  if(t+1e-8>=link.at)u.monsterCombo=link
  u.swingLink=null
}

export function beginMonsterSwing(u,t){
  if(u.attackAt==null)u.swingLink=u.monsterCombo=null
  else finishMonsterSwing(u,t)
  u.swing=u.monsterCombo?.until>t+1e-8?u.monsterCombo.swing:0
  const row=campAction(u.buff,u.swing)
  if(row)u.interval=row.duration/1000
}

export function monsterStrike(u,v,damage){
  const strike={v,life:v.life,damage,at:monsterContact(u)}
  const basic=riverBasic(u)
  if(basic?.pure)strike.pure=true
  const row=basic??campAction(u.buff,u.swing)
  if(row){
    const scale=basic?swingScale(u)/1000:(u.next-u.attackAt)/row.duration
    u.busy=u.attackAt+scale*row.lock
    if(row.aim!=null)strike.aim=u.attackAt+scale*row.aim
    if(row.link!=null){
      const at=u.attackAt+scale*row.link
      u.swingLink={at,until:at+row.timeout/1000,swing:(u.swing+1)%swings[u.buff].length}
    }
  }
  return strike
}

export function monsterFacing(u,point){
  const x=point.x-u.x,y=point.y-u.y,d=Math.hypot(x,y)
  return d?{x:x/d,y:y/d}:u.homeFace
}

export function inSwipe(u,point,v=u.face){
  const row=riverBasic(u)??campAction(u.buff,u.swing)
  const x=point.x-u.x,y=point.y-u.y
  return Math.abs(x*v.x+y*v.y-row.forward/1000)<=row.depth/2000+1e-8&&
    Math.abs(y*v.x-x*v.y-(row.side??0)/1000)<=row.width/2000+1e-8
}

// Each contact window is shorter than its scan interval. Reflect the
// local X offset in inSwipe the same way as the monster rig.
export function resolveSwipe(g,u,damage,pure=false){
  for(const v of g.units){
    if(!v.hp||v.team===u.team||!(v.hero||v.kind==='minion')||v.untargetableUntil>g.time)continue
    if(inSwipe(u,v))g.monsterHit(u,v,damage,undefined,pure)
  }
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
  if(u.buff==='falcon')return ['Idle','Run','Born','Stun','Dead','Hit','Spell1','Spell2']
  const actions=swings[u.buff]||['Atk1']
  return ['Idle','Born',u.buff==='tyrant'?'Leave':'Dead',...actions,
    ...(u.buff==='overlord'?['Leave']:u.boss?['Run']:[]),
    ...(u.buff==='lizard'?['Look']:[]),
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
// Spell2 remains playable in older Falcon recordings.
const contactFrame={falcon:{Spell2:35},overlord:{Spell1:18,Spell2:30},tyrant:{Spell1:44,Spell2:33},storm:{Spell1:23,Spell2:21}}

const {look,burrow}=campActions.behavior
export const lookingAround=(u,t)=>u.action==='Look'&&t>=u.spellAt&&t+1e-8<u.spellAt+look/1000
export const burrowDuration=burrow.end/1000

// Only the rendered actor crosses the bank. Pathfinding, vision and the
// reset bar stay at the reachable marker. The second clip starts on arrival.
export function burrowPose(u,t){
  const ms=Math.max(0,(t-u.spellAt)*1000)
  const {spawn,den}=u
  const dive=Math.min(1,ms/burrow.dive)
  const rise=Math.max(0,Math.min(1,(ms-burrow.dive)/burrow.reset))
  const depth=Math.max(0,Math.min(1,(ms-burrow.sink)/(burrow.dive-burrow.sink)))-rise
  const f=dive-rise
  return {x:spawn.x+(den.x-spawn.x)*f,y:spawn.y+(den.y-spawn.y)*f,
    height:-1.25*depth,face:ms<burrow.turn?monsterFacing(spawn,den):u.homeFace}
}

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
  if(lookingAround(u,t))return ['Look',t-u.spellAt,true]
  if(u.action==='Burrow'){
    const age=t-u.spellAt-burrow.dive/1000
    if(age< -1e-8)return ['Run',t-u.spellAt,false]
    // The packaged rig has no Reset clip. Its Born tail settles into Idle.
    if(age+1e-8<burrow.reset/1000)return ['Born',duration(clips.Born)-burrow.reset/1000+age,true]
    return ['Idle',Math.max(0,age-burrow.reset/1000),false]
  }
  if(u.action==='Born'&&u.busy>t)return ['Born',Math.max(0,t-u.spawnedAt),true]
  if(u.buff==='falcon'&&u.action==='Spell1'&&u.impact){
    // Movement can interrupt the tail of the pose after its lock ends.
    const elapsed=t-u.spellAt,span=u.impact.clip
    if(elapsed<span&&(u.busy>t||!u.moving))return ['Spell1',duration(clips.Spell1)*elapsed/span,true]
  }
  if(u.busy>t&&u.action?.startsWith('Spell')){
    const clip=clips[u.action],hit=contactFrame[u.buff][u.action]/clip.rate
    const at=u.impact.first??u.impact.at
    if(u.impact.clip){
      const elapsed=t-u.spellAt,span=u.impact.clip
      if(elapsed>=span)return ['Idle',elapsed-span,false]
      const cue=at-u.spellAt
      return [u.action,elapsed<=cue?hit*elapsed/cue:
        hit+(duration(clip)-hit)*(elapsed-cue)/(span-cue),true]
    }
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
    const basic=riverBasic(u)
    if(basic){
      const age=riverSwingAge(u,t)
      const span=basic.clip/1000
      if(age>=span)return ['Idle',age-span,false]
      if(u.buff==='storm'){
        // Keep the claw's furthest reach aligned with the damage event.
        const clip=clips[name],hit=(u.swing%2?13:12)/clip.rate,at=basic.hit/1000
        return [name,age<=at?hit*age/at:hit+(duration(clip)-hit)*(age-at)/(span-at),true]
      }
      return [name,age*duration(clips[name])/span,true]
    }
    const row=campAction(u.buff,u.swing)
    const fraction=(t-u.attackAt)/(u.next-u.attackAt)
    const progress=row?.clip?Math.min(1,fraction*row.duration/row.clip):fraction
    return [name,progress*duration(clips[name]),true]
  }
  return ['Idle',t,false]
}
