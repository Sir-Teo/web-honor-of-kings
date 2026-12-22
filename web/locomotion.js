import {movementScale} from './movement.js'
import {open,travel,castPoint} from './nav.js'
import {latestSignal} from './signals.js'
import {restTiming,spearRunRates} from './assets/hero-transitions.js'

// Only walking advances the stride. Teleports, knockbacks and dashes use
// their own movement paths and must not skip frames of the next run.
export function walkGround(u,v,distance){
  const x=u.x,y=u.y
  if(u.skyLanding){
    Object.assign(u,castPoint(u,v,distance))
    if(open(u.x,u.y))u.skyLanding={x:u.x,y:u.y}
  }else travel(u,v,distance)
  const moved=Math.hypot(u.x-x,u.y-y)
  const walking=u.hero||u.squad
  u.moving=!walking||moved>0
  if(walking&&moved){
    u.runDistance=(u.runDistance||0)+moved
    u.runYaw=Math.atan2(u.x-x,u.y-y)
  }
}

// Preserve the APK's authored cadence at base speed. Hovering rigs and
// airborne casts keep their continuous bob even under heavy slows.
export function groundRun(u,action,legacy){
  if(!u.hero||legacy||[110,118,184].includes(u.hero.id))return false
  return action==='Run'||action==='Run2'||action==='Run_rest'||(action==='Run01'&&u.hero.id===538)||action==='Run_Suit'||(action==='Spell1_Run'&&u.hero.id===166)
}
export function runSeconds(u,distance=u.runDistance,action='Run'){
  const rate=u.hero.id===538?spearRunRates[action]??1:1
  return (distance||0)*movementScale/u.hero.move*rate
}

// The controller checks InFight. Use the most recent attack or damage
// so a hit while running also switches to the combat stride.
export const spearAge=(u,t)=>t-Math.max(u.attackAt??-Infinity,u.lastFight??-Infinity)

// Garuda's folded-wing takeoff and braking clips play once. A new input
// may interrupt either, and combat always takes priority.
export function glideAction(m,action,t){
  if(action!=='Idle'&&action!=='Run')return action
  const start=action==='Run'
  const transition=start?'Idle_Run':'Run_Stop'
  if(m.last===transition){
    const clip=m.clips[transition]
    return (t-m.since)*clip.rate<clip.rows.length-1?transition:action
  }
  const switching=start?m.last==='Idle'||m.last==='Run_Stop':m.last==='Run'||m.last==='Run_Rest'||m.last==='Idle_Run'
  return switching?transition:action
}

// The extra flight and walking sequences start and finish at the first
// pose of Run. Rest clips share the opening pose of Idle.
const variations={
  105:{Run:['Run_rest']},
  110:{Run:['Run_Rest']},
  118:{Run:['Run_1','Run_2','Run_3']},
  123:{Idle:['Rest']},
  538:{Idle:['Idle_Rest','Idle_Rest01'],Run:['Atk_Rest','Atk_Rest01']},
  153:{Idle:['Rest']}
}
export const restClips=(id,action)=>variations[id]?.[action]||[]
const duration=c=>(c.rows.length-1)/c.rate

// Use the same clock as the base animation, including distance for Lian Po.
// Keep any fractional frame past a boundary when the browser skips a frame.
export function variedPose(model,id,action,clock){
  const names=restClips(id,action)
  if(!names.length||!names.every(k=>model.clips[k])){
    model.cycle=null
    return
  }
  const period=duration(model.clips[action])
  const normal=period*(id===110?restTiming['110-Run'].cycles:Math.ceil(4/period))
  if(model.cycle?.action!==action){
    const phase=action==='Run'&&id===105?clock%period:0
    const length=names.reduce((total,k)=>total+normal+duration(model.clips[k]),0)
    model.cycle={action,start:clock-phase,length}
  }
  let elapsed=(clock-model.cycle.start)%model.cycle.length
  for(const name of names){
    if(elapsed<normal){
      const pose={name:action,elapsed}
      // The selection camera can start pulling back before the first
      // weapon sweep. The actual animation still runs on the idle clock.
      if(model.anticipate){
        if(normal-elapsed<model.anticipate)pose.transition={name,elapsed:elapsed-normal}
        else if(elapsed<model.anticipate&&clock-model.cycle.start>=normal){
          const previous=names.at(names.indexOf(name)-1)
          pose.transition={name:previous,elapsed:duration(model.clips[previous])+elapsed}
        }
      }
      return pose
    }
    elapsed-=normal
    const length=duration(model.clips[name])
    if(elapsed<length){
      if(id===538){
        const f=Math.min(1,elapsed/.25,(length-elapsed)/.25)
        return {name,elapsed,weight:f*f*(3-2*f)}
      }
      return {name,elapsed}
    }
    elapsed-=length
  }
  return {name:action,elapsed:0}
}

// Both spear flourishes cover two strides. Match the feet to the current
// run cycle even if a slow or a speed boost changes midway through the pose.
function spearRun(u,m,t,distance){
  const age=spearAge(u,t),combat=age<3
  const base=combat?'Run01':'Run',name=combat?'Atk_Rest01':'Atk_Rest'
  const clip=m.clips[name]
  if(!clip||!combat&&age<4){
    m.cycle=null
    return
  }
  const clock=runSeconds(u,distance,base),stride=duration(m.clips[base])
  if(m.cycle?.action!==base){
    const wait=combat?1:Math.ceil(4/stride)
    m.cycle={action:base,start:clock-clock%stride+wait*stride,period:(wait+2)*stride}
  }
  const offset=clock-m.cycle.start
  if(offset<0)return
  const phase=(offset%m.cycle.period)/(2*stride)
  if(phase>=1)return
  const f=Math.min(1,phase*6,(1-phase)*6)
  return {name,base,baseTime:clock%stride,elapsed:phase*(clip.rows.length-1)/clip.rate,
    weight:f*f*(3-2*f),yaw:u.runYaw}
}

export function travelPose(u,m,action,t,reduced,distance){
  const id=u.hero?.id
  if(!variations[id]&&id!==129)return
  if(id===538){
    if(action==='Run'&&!reduced&&!u.recall)return spearRun(u,m,t,distance)
    const finishing=m.last===u.action&&(u.action==='Spell1'||u.action==='Spell2_2')
    if(action!=='Idle'||finishing||spearAge(u,t)<4||m.last==='Idle01_Up'){m.cycle=null;return}
  }
  if(reduced||u.recall||u.lastFight>t-3||action!=='Run'&&action!=='Idle'){
    m.cycle=null
  }else{
    const pose=variedPose(m,id,action,groundRun(u,action)?runSeconds(u,distance):t)
    if(pose)return pose
  }
  if(action==='Run'&&!u.recall&&((id===153&&u.fadeSpeed>t)||(id===129&&u.rush>t)))
    return {name:'Run2'}
}

// Visual only. Never queue a late gesture after a cast, recall or camera pan.
export const greeting=id=>id===117?'SayHi':id===538?'Hi':null
export const hasFollowMe=id=>!!greeting(id)
export function canGesture(g){
  const {player:u,time:t}=g
  return !!u.hp&&!u.moving&&!u.recall&&!(u.stun>t||u.moonUntil>t||u.teleport||g.portal.channel?.u===u)
}
export function signalPose(g,model,action,reduced){
  const {player,time}=g,call=g.replay?g.replayGesture:latestSignal(g)
  if(!call)return
  const name=call.type==='gather'?'FollowMe':call.type==='coming'?greeting(player.hero.id):null
  if(!name)return
  const age=time-call.at
  if(age<0||age>2)return
  const clip=model.clips[name]
  const stopped=reduced||action!=='Idle'||!canGesture(g)
  if(!g.replay){
    if(model.signalAt!==call.at){
      model.signalAt=call.at
      model.following=!!clip&&age<.15
    }
    if(stopped)model.following=false
    if(!model.following)return
  }
  if(stopped||!clip)return
  const left=duration(clip)-age
  if(left<=0)return
  return {name,elapsed:age,baseTime:time,weight:Math.min(1,age/.1,left/.14)}
}

// Blend only ordinary travel. Authored takeoffs, attacks, stance changes
// and crowd control take over immediately, even midway through a stride.
const strides=new Set(['Idle','Run','Run2','Run_Suit','Idle_Suit','Spell1_idle','Spell1_run'])
export function strideWeight(model,action,clip,t,enabled){
  if(!enabled||!strides.has(action)){
    model.stride=null
    return 1
  }
  const state=model.stride
  const dt=state?t-state.time:Infinity
  const suit=action.endsWith('_Suit')
  if(!state||dt<0||dt>.2||state.suit!==suit){
    model.stride={action,suit,time:t,yaw:model.rotation.y}
    return 1
  }

  // Follow the short arc across the ±π seam. Movement and attack targeting
  // use the original heading from the simulation throughout the turn.
  const delta=model.rotation.y-state.yaw
  const angle=Math.atan2(Math.sin(delta),Math.cos(delta))
  const limit=dt*Math.PI/.12
  if(Math.abs(angle)>limit)model.rotation.y=state.yaw+Math.sign(angle)*limit
  state.yaw=model.rotation.y

  if(action!==state.action){
    state.action=action
    state.start=state.time
    state.duration=action.startsWith('Idle')||action==='Spell1_idle'?.14:.1
    // Save the currently displayed pose, including a partially blended
    // stride if the player reversed input. Reuse storage on later steps.
    const cache=model.strideTracks??=new Map()
    if(!cache.has(clip))cache.set(clip,clip.tracks.map(([key,prop])=>{
      const target=model.bones[key][prop]
      return [target,target.clone()]
    }))
    state.from=cache.get(clip)
    for(const [target,value] of state.from)value.copy(target)
  }
  state.time=t
  if(!state.from)return 1
  const f=(t-state.start)/state.duration
  if(f>=1){state.from=null;return 1}
  // animate() mixes onto the current transforms. Restore the same source
  // before each sample so repeat draws never accelerate the transition.
  for(const [target,value] of state.from)target.copy(value)
  return f*f*(3-2*f)
}
