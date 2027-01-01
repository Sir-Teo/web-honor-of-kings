import {heroSkillStats} from './assets/hero-skill-stats.js'
import {devaraActions} from './assets/devara-actions.js'
import {runSeconds} from './locomotion.js'
import {restTiming,thunderRates} from './assets/hero-transitions.js'

const thunderAttackStats=heroSkillStats.attacks[537]
export function thunderRange(u,t){
  // Older replays recorded the circle radius but not the Wish timer.
  if(u.replaySteps&&!u.replaySteps.changes.thunderHit)return u.range
  if(!(u.thunderHit>t))return u.hero.range
  return (u.legacyUntil>t?thunderAttackStats.legacy:thunderAttackStats.enhanced).reach/1000
}

const {judgment}=devaraActions
export const judgmentReach=(judgment.forward+judgment.travel)/1000,judgmentRadius=judgment.radius/1000
export const judgmentRelease=judgment.spawn/1000,judgmentCast=judgment.contacts[0].blast/1000

export const dashDuration=devaraActions.dash.duration/1000
export const dashTravel=(length,age)=>Math.min(length,age*devaraActions.dash.speed/1000)

// Terrain can shorten Thunderblaze without shortening its action lock.
// Use the exported speed for both the live position and defense checks.
export function thunderPoint(start,end,length,age,out={}){
  const f=length?dashTravel(length,age)/length:1
  out.x=start.x+f*(end.x-start.x)
  out.y=start.y+f*(end.y-start.y)
  return out
}

// The alternate rig accelerates seven attacks. The eighth keeps its
// own unmodified rate. This affects playback, never attack frequency.
export const thunderDuration=(length,legacy,index)=>length/thunderRates[+legacy][index]

const enter=restTiming['537-Idle'],leave=restTiming['537-Idle_Rest']

export const echoRise=devaraActions.echo.rise/1000
export const echoRadius=devaraActions.echo.radius/1000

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
    const length=a==='Spell1'?dashDuration:a==='Spell2'?judgmentCast:echoRise
    if(a==='Spell2'&&age>=(cast.follow??length)){
      if(!m.follow)start('Spell2_1',cast.at+(cast.follow??length))
    }else if(a==='Spell3'&&legacy&&age>=echoRise){
      if(!m.follow)start('Spell3',cast.at+echoRise)
    }else if(age<length||a!=='Spell1'||legacy||cast.legacy){
      return {name:a,elapsed:duration(a)*Math.min(1,age/length),yaw:a==='Spell3'?undefined:cast.yaw}
    }else if(!m.follow||m.follow.moving!==moving){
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
