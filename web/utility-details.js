import {castLockHint} from './control.js'
import {recoveryCooldown} from './game.js'
import {impactTime,secondsLeft,tenthsLeft} from './match-clock.js'
import {recallAction,recallDuration} from './recall.js'
import {utilityThreats} from './team-aid.js'
import {healingForecast,pulseEstimate,recoveryDuration,recoveryEstimate} from './recovery.js'

function threat(g,end,action){
  if(g.settings.shotWarnings!==false&&!g.player.nimbus)return utilityThreats(g,g.player,end)?.[action]
}

function warning(g,end){
  const at=threat(g,end,'recall')
  return at?' · Hit in '+tenthsLeft(at,g.time)+'s':''
}

function recoveryDetails(g){
  const p=g.player,t=g.time
  const left=secondsLeft(p.recoveryReady,t)
  const base='Restore '+(p.maxMana?'HP and MP':'HP')+' over '+recoveryDuration+'s. A hit stops the remaining pulses, even through a shield.'
  const tip=(state,description=base)=>({name:'Recovery',summary:recoveryCooldown+'s cooldown · '+state,description})
  const cooldown=left+'s left'
  const row=left&&p.recoverUntil>t&&healingForecast(p,t,g)?.rows.find(r=>r.key==='recoverUntil')
  if(left&&!row)return tip(cooldown)
  if(!left){
    if(!g.canRecover(p))return tip(castLockHint(p,t)||'Unavailable')
    if(p.hp>=p.max&&p.mana>=p.maxMana)return tip(p.maxMana?'HP and MP full':'HP full')
  }
  const at=threat(g,left?p.recoverUntil:t+recoveryDuration,'recovery')
  if(at){
    const before=recoveryEstimate(g,at)
    if(!row||before?.left!==row.left){
      const gain=before?pulseEstimate(before)+' expected before impact.':'No pulse before impact.'
      return tip((left?cooldown:'At risk')+' · Hit in '+tenthsLeft(at,t)+'s',gain+' A hit stops Recovery even through a shield.')
    }
  }
  if(row)return tip(cooldown+' · Remaining '+pulseEstimate(row),
    'Next pulse in '+tenthsLeft(impactTime(t,row.next-t),t)+'s. A hit stops Recovery even through a shield.')
  return tip('Est. '+pulseEstimate(recoveryEstimate(g)))
}

export function utilityDetails(g,slot){
  if(slot==='recovery')return recoveryDetails(g)
  const p=g.player,t=g.time
  const summary=p.recall>t?recallAction(p,t)+' · '+tenthsLeft(p.recall,t)+'s'+warning(g,p.recall):
    recallDuration+'s channel'+(g.canRecall(p)?warning(g,t+recallDuration):' · '+(castLockHint(p,t)||'Unavailable'))
  const description=p.hero.id===167?'Use Recall again to ride Nimbus Cloud home. Moving, getting hit or pressing again interrupts flight.':
    'Stand still to return to base. Moving, fighting, getting hit or using Recall again cancels the channel.'
  return {name:'Recall',summary,description}
}
