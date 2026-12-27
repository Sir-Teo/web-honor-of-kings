import {castLockHint} from './control.js'
import {recoveryCooldown} from './game.js'
import {secondsLeft,tenthsLeft} from './match-clock.js'
import {recallAction,recallDuration} from './recall.js'
import {utilityThreats} from './team-aid.js'
import {healingForecast,pulseEstimate,recoveryDuration,recoveryEstimate} from './recovery.js'

function warning(g,end,recovery=false){
  if(g.settings.shotWarnings===false||g.player.nimbus)return ''
  const at=utilityThreats(g,g.player,end)?.[recovery?'recovery':'recall']
  return at?' · Hit in '+tenthsLeft(at,g.time)+'s':''
}

function recoveryState(g){
  const p=g.player,t=g.time
  const left=secondsLeft(p.recoveryReady,t)
  if(left){
    const row=p.recoverUntil>t&&healingForecast(p,t,g)?.rows.find(r=>r.key==='recoverUntil')
    const danger=row&&warning(g,p.recoverUntil,true)
    return left+'s left'+(danger||(row?' · Remaining '+pulseEstimate(row):''))
  }
  if(!g.canRecover(p))return castLockHint(p,t)||'Unavailable'
  if(p.hp>=p.max&&p.mana>=p.maxMana)return p.maxMana?'HP and MP full':'HP full'
  const danger=warning(g,t+recoveryDuration,true)
  if(danger)return 'At risk'+danger
  return 'Est. '+pulseEstimate(recoveryEstimate(g))
}

export function utilityDetails(g,slot){
  const p=g.player,t=g.time
  if(slot==='recovery'){
    const summary=recoveryCooldown+'s cooldown · '+recoveryState(g)
    const description='Restore '+(p.maxMana?'HP and MP':'HP')+' over '+recoveryDuration+'s. A hit stops the remaining pulses, even through a shield.'
    return {name:'Recovery',summary,description}
  }
  const summary=p.recall>t?recallAction(p,t)+' · '+tenthsLeft(p.recall,t)+'s'+warning(g,p.recall):
    recallDuration+'s channel'+(g.canRecall(p)?warning(g,t+recallDuration):' · '+(castLockHint(p,t)||'Unavailable'))
  const description=p.hero.id===167?'Use Recall again to ride Nimbus Cloud home. Moving, getting hit or pressing again interrupts flight.':
    'Stand still to return to base. Moving, fighting, getting hit or using Recall again cancels the channel.'
  return {name:'Recall',summary,description}
}
