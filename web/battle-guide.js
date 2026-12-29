import {utilityThreats} from './team-aid.js'
import {recallDuration} from './recall.js'
import {recoveryDuration} from './recovery.js'
import {dist} from './kits.js'
import {insideFountain} from './fountain.js'
import {covered,defenseWarning,coverLostAtLock} from './structures.js'
import {autoSkills} from './skill-order.js'
import {matchKeys} from './match-keys.js'

// Select one applicable lesson from the current, player-visible state.
// Never queue a line about a purchase, a skill or a target for later.
export function lesson(g,desktop,offer,available=()=>true,laneWalk=false){
  const p=g.player,t=g.time,keys=matchKeys(g.settings)
  const hint=(id,text,target,urgent=false)=>({id,text,target,urgent})
  if(!p.hp)return !p.sanctuary&&available('respawn')?hint('respawn','',null):undefined
  if(p.recall||p.teleport||p.moonUntil>t)return
  const danger=g.defenses.some(d=>d.kind==='tower'&&defenseWarning(d,p,t)==='locked')
  if(danger)return available('danger')?hint('danger','Leave tower range now',null,true):undefined
  const home=insideFountain(p,p.team)
  const low=p.hp<p.max*.35&&!home
  const fighting=p.lastFight>t-3
  if(low&&fighting){
    if(available('retreat')&&g.defenses.some(d=>d.team===p.team&&d.kind==='tower'&&d.hp))
      return hint('retreat','Fall back to an allied tower',null,true)
    return
  }
  if(t<8&&!g.input.order&&available('move')&&!p.moving&&dist(p,p.spawn)<1)
    return hint('move',desktop?keys.move+' · Move your hero':'Drag the left stick to move',desktop?'#keys':'#stick')
  if(!home&&p.hp<p.max*.75&&!fighting&&!(p.dewUntil>t||p.sharedDewUntil>t||p.recoverUntil>t)){
    if(available('dew')&&g.dew.some(d=>d.tower.hp&&d.tower.team===p.team&&d.ready<=t&&dist(d,p)<7))
      return hint('dew','Walk over Healing Dew to heal')
    if(low&&available('recall')&&p.recoveryReady>t&&g.canRecall(p)&&!utilityThreats(g,p,t+recallDuration)?.recall)
      return hint('recall',desktop?keys.recall+' · Recall to base':'Tap Recall to return to base','#recall')
    if(available('recover')&&g.canRecover(p)&&!utilityThreats(g,p,t+recoveryDuration)?.recovery)
      return hint('recover',desktop?keys.recovery+' · Restore health':'Tap Recovery to heal','#recovery')
  }
  if(low)return
  if(p.points){
    const i=g.suggestedSkill(p),id=i===2?'ultimate':'learn'
    if(available(id)&&g.canUpgrade(p,i)&&(!autoSkills(g.settings,p.hero.id)||p.autoAt>t+1)){
      const label=i===2?'Upgrade ultimate':'Upgrade skill '+(i+1)
      return hint(id,(desktop?(i+1)+' · ':'Tap + · ')+label,'.upgrade.s'+i)
    }
  }
  for(const d of g.defenses){
    if(!d.hp||d.team===p.team||dist(d,p)>d.range+3||g.locked(d))continue
    const cover=covered(g,d)
    if(!cover||d.focus?.kind==='minion'&&coverLostAtLock(g,d)){
      if(d.kind==='tower'&&available('wait')&&!(d.stun>t))
        return hint('wait',cover?'Wait for fresh minions':'Let your minions go first')
      continue
    }
    const base=d.kind==='base',id=base?'crystal':'siege'
    if(!available(id)||d.focus?.kind!=='minion'||!d.focus.hp||dist(d,d.focus)>d.range)continue
    const label=base?'Destroy the crystal':'Attack the tower'
    if(g.settings.advanced)return hint(id,desktop?keys.tower+' · '+label:label,'#attackTower')
    if(desktop)return hint(id,'Right-click the '+(base?'crystal':'tower'))
    return hint(id,label,'#attack')
  }
  if(available('minions')&&g.units.some(m=>m.kind==='minion'&&m.team!==p.team&&m.hp&&dist(m,p)<p.range+2&&g.canFocus(m))){
    if(g.settings.advanced)return hint('minions',desktop?keys.minion+' · Attack enemy minions':'Tap Last hit to attack minions','#lastHit')
    return hint('minions',desktop?'Space · Attack enemy minions':'Tap Attack to clear minions','#attack')
  }
  if(fighting)return
  if(available('buy')&&offer&&!g.settings.autoBuy&&!p.bag.length)
    return hint('buy',desktop?'V · Buy suggested gear':'Tap a suggested item to buy','#quick')
  if(t<30&&!g.input.order){
    const {role,lane}=p.hero
    const id=role==='Mage'&&lane==='Mid Lane'?'mid':role==='Marksman'&&lane==='Farm Lane'?'farm':
      role==='Fighter'&&lane==='Clash Lane'?'clash':null
    if(id&&available(id)){
      if(laneWalk)return hint(id,(desktop?'End · Walk to ':'Tap Walk to reach ')+lane,desktop?'#mini':'#openingWalk')
      return hint(id,'Follow the map to '+lane,'#mini')
    }
  }
  if(t>15&&t<55&&available('map'))return hint('map','Drag the minimap to look around','#mini')
  if(t>45&&available('towers')&&g.locked(g.bases[1-p.team]))
    return hint('towers','Clear one lane to reach the crystal','#mini')
}

export function battleGuide(g,radio){
  const seen=new Set()
  let current,end=0,ready=0
  function clear(){
    if(current)radio.guide(null)
    current=null
  }
  return function update(desktop,offer,blocked,laneWalk){
    if(!g.settings.battleGuide||g.practice||blocked||g.winner!==null){
      clear()
      return
    }
    const t=g.time
    if(current&&t>=end)clear()
    // Keep a lesson while it still applies. Tower lock and low health
    // can interrupt guidance even during the usual pause between tips.
    const available=id=>id===current?.id||
      !seen.has(id)&&(!current||id==='retreat'||id==='danger'||id==='respawn')
    const next=lesson(g,desktop,offer,available,laneWalk)
    if(current&&current.id===next?.id){
      current=next
      return current
    }
    if(current)clear()
    if(!next||!next.urgent&&t<ready||!radio.guide(next.id,next.urgent))return
    current=next
    seen.add(next.id)
    end=t+(next.urgent?5.3:5.7)
    ready=end+2.3
    return current
  }
}
