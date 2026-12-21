import {devaraActions} from './assets/devara-actions.js'
import {runSeconds} from './locomotion.js'
import {restTiming,thunderRates} from './assets/hero-transitions.js'

export const dashDuration=devaraActions.dash.duration/1000

// The alternate rig accelerates seven attacks. The eighth keeps its
// own unmodified rate. This affects playback, never attack frequency.
export const thunderDuration=(length,legacy,index)=>length/thunderRates[+legacy][index]

const enter=restTiming['537-Idle'],leave=restTiming['537-Idle_Rest']

// Both Spell2 clips start extended. Sample the hand at the simulated
// release time within the compressed cast, before the follow-through.
export const judgmentCast=.65,judgmentRelease=.12

export const thunderRecovery=['Idle_Run','Run_Idle','Rest','Spell1_Idle','Spell1_Run','Spell2_1','Spell2_1_Run']

// Keep one-shot recoveries on the model. They may be interrupted without
// extending the simulation's cast lock or altering the next command.
export function devaraPose(u,m,a,t,legacy,distance){
  const clips=legacy?m.legacyClips:m.clips
  const duration=name=>(clips[name].rows.length-1)/clips[name].rate
  const moving=u.moving,walk=runSeconds(u,distance)
  const cast=u.thunderCast
  const neutral=a==='Run'||a==='Idle'
  if(!neutral&&(!cast||a!==cast.action)){
    m.follow=null
    return
  }

  const start=(name,at=t,step=false)=>{
    m.follow={name,at,step,walk,legacy,moving}
  }
  if(cast&&u.action===cast.action&&cast!==m.seenCast){
    m.follow=null
    m.seenCast=cast
  }
  if(!neutral){
    const age=t-cast.at
    const length=a==='Spell1'?dashDuration:a==='Spell2'?judgmentCast:1.5
    if(age<length||a!=='Spell1'||legacy||cast.legacy){
      return {name:a,elapsed:duration(a)*Math.min(1,age/length),yaw:a==='Spell3'?undefined:cast.yaw}
    }
    if(!m.follow||m.follow.moving!==moving){
      start(moving?'Spell1_Run':'Spell1_Idle',m.follow?t:cast.at+length,moving)
    }
  }else if(m.follow&&(m.follow.legacy!==legacy||m.follow.moving!==moving)){
    m.follow=null
  }

  if(neutral&&!m.follow){
    if(legacy){
      if(!moving&&m.last==='Spell3'&&!m.activeForm)start('Spell3')
      else if(!moving&&m.last==='Spell2'&&m.activeForm)start('Spell2_1')
    }else if(!m.activeForm){
      if(m.last==='Spell1'&&cast?.action==='Spell1')start(moving?'Spell1_Run':'Spell1_Idle',cast.at+dashDuration,moving)
      else if(m.last==='Spell2')start(moving?'Spell2_1_Run':'Spell2_1',t,moving)
      else if(moving&&['Idle','Run_Idle','Rest','Spell1_Idle','Spell2_1'].includes(m.last))start('Idle_Run',t,true)
      else if(!moving&&['Run','Idle_Run','Spell1_Run','Spell2_1_Run'].includes(m.last))start('Run_Idle')
      else if(!moving&&m.last==='Idle'&&!u.recall){
        const at=m.since+duration('Idle')*enter.cycles
        if(t>=at)start('Rest',at)
      }
    }
  }
  if(!m.follow)return
  const {name,at,step}=m.follow
  const elapsed=step?walk-m.follow.walk:t-at
  if(name==='Rest'&&!u.recall){
    const exit=duration(name)*leave.cycles
    const back=elapsed-exit
    if(back>=leave.blend){
      m.follow=null
      return {name:'Idle',since:at+exit,elapsed:back}
    }
    const weight=Math.min(1,elapsed/enter.blend,1-back/leave.blend)
    return {name,elapsed,weight,base:'Idle',baseTime:back>=0?back:duration('Idle')*enter.cycles+elapsed}
  }
  if(elapsed>=duration(name)||name==='Rest'&&u.recall){
    m.follow=null
    return
  }
  return {name,elapsed,yaw:step?u.runYaw:undefined}
}
