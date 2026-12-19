import {launchPhase} from './control.js'
// Clip names follow the APK's controller and legacy Animation bindings.
const swings={
  azure:['Atk1','Atk2','Atk3'],crimson:['Atk1','Atk2','Atk3'],
  cheetah:['Atk1','Atk3'],cub:['Atk1','Atk3'],
  overlord:['Atk1','Atk3'],tyrant:['Atk1','Atk2'],storm:['Atk1','Atk2']
}

// Estimated contact frames from forward extension in the exported clips.
// Scale with the same attack interval as playback, including attack slows.
const contact={
  overlord:[10/46,15/56],tyrant:[9/51,9/51],storm:[12/47,13/47],
  azure:[9/46,9/46,16/71],crimson:[9/46,9/46,16/71],
  cheetah:[9/46,9/46],cub:[9/46,9/46],lizard:[9/46],hatchling:[9/46],
  spiketail:[11/46],boar:[8/37],piglet:[8/37],firebeak:[9/37]
}
export function monsterContact(u){
  const frames=contact[u.buff]
  return u.attackAt+(u.next-u.attackAt)*frames[u.swing%frames.length]
}

export function monsterClips(u){
  if(u.buff==='sprite')return ['Rise','Rise_idle','Rise_Out','Dead']
  if(u.buff==='falcon')return ['Idle','Run','Born','Stun','Dead','Hit']
  const actions=swings[u.buff]||['Atk1']
  return ['Idle','Born',u.buff==='tyrant'?'Leave':'Dead',...actions,
    ...(['azure','crimson'].includes(u.buff)?['Float']:[]),
    ...(['cheetah','cub','lizard','hatchling'].includes(u.buff)?['Hit']:[]),
    ...(u.boss?['Spell1']:['Run','Stun']),...(u.buff==='storm'?['Spell2']:[])]
}

const duration=clip=>(clip.rows.length-1)/clip.rate

// Play arrivals at the spawn point, even if the previous kill was away
// from camp. Tempest Dragon chooses its pit only when it actually spawns.
export function arriving(u,t,clips){
  if(u.hp||u.buff==='storm'||!Number.isFinite(u.deadUntil))return false
  const left=u.deadUntil-t
  if(clips.Rise)return u.deadUntil<600&&left>0&&t>=u.deadUntil-duration(clips.Rise)
  if(!clips.Born)return false
  if(u.boss&&u.deadUntil>=(u.dark?1200:600))return false
  return left>0&&left<=duration(clips.Born)
}

export function departing(u,t,clips){
  return u.departedAt!=null&&t>=u.departedAt&&t<=u.departedAt+duration(clips.Rise_Out)
}

// Keep a full second of warning. Play the anticipation and recovery
// separately so the downward stroke reaches the ground at impact.
const slamFrame={overlord:{Spell1:18},tyrant:{Spell1:44},storm:{Spell1:23,Spell2:21}}

export function monsterPose(u,t,clips,born){
  // These three clips share the same root and meet at the same hover pose.
  // Finishing the entrance never grants early vision or targetability.
  if(clips.Rise){
    if(born)return ['Rise',Math.max(0,duration(clips.Rise)-(u.deadUntil-t)),true]
    if(u.hp)return ['Rise_idle',Math.max(0,t-u.deadUntil),false]
    if(departing(u,t,clips))return ['Rise_Out',t-u.departedAt,true]
    if(!u.defeat)return null
  }
  if(born){
    const left=u.deadUntil-t
    // Tyrant's Born root stays below the pit until its final two frames.
    // Reverse the actual dive for the last two seconds of the entrance.
    if(clips.Leave&&left<=duration(clips.Leave))return ['Leave',left,true]
    return ['Born',Math.max(0,duration(clips.Born)-left),true]
  }
  if(!u.hp){
    const name=clips.Leave?'Leave':'Dead',age=t-u.defeat.at
    return age>duration(clips[name])+.35?null:[name,age,true]
  }
  if(u.stun>t&&clips.Stun){
    if(u.launchedUntil>t&&clips.Float)return ['Float',launchPhase(u,t)*duration(clips.Float),true]
    return ['Stun',t-(u.stunStart??0),false]
  }
  if(u.action==='Born'&&u.busy>t)return ['Born',Math.max(0,t-u.spawnedAt),true]
  if(u.busy>t&&u.action?.startsWith('Spell')){
    const clip=clips[u.action],hit=slamFrame[u.buff][u.action]/clip.rate
    const at=u.impact.at
    const age=t<=at?hit*(t-u.spellAt)/(at-u.spellAt):
      hit+(duration(clip)-hit)*(t-at)/(u.busy-at)
    return [u.action,age,true]
  }
  if(u.moving)return ['Run',t,false]
  if(u.attackAt!=null&&u.action?.startsWith('Atk')&&t<u.next){
    const sequence=swings[u.buff]
    const name=sequence?sequence[u.swing%sequence.length]:u.action
    return [name,(t-u.attackAt)*duration(clips[name])/(u.next-u.attackAt),true]
  }
  return ['Idle',t,false]
}
