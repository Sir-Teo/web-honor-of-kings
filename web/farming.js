import {creditGold,floorReward,roundReward} from './economy.js'
import {awardXP} from './experience.js'
import {matchSecond} from './match-clock.js'
import {dist} from './kits.js'
import {dropGold,roamShare} from './roaming.js'

import {farmRules} from './assets/match-progression.js'
import {laneUnit,rewardAt} from './lane-data.js'

// A reward is fixed on deployment, including the opening lane bonus.
export function waveReward(type,lane,time,breach=false){
  return rewardAt(laneUnit(type,lane,time,breach),time)
}

// Value of the whole formation before sharing, gear or catch-up.
// Round each last hit separately, as the live reward path does.
export function soloWave(types,lane,time){
  let gold=0,xp=0
  for(const type of types){
    const reward=waveReward(type,lane,time,types.includes('super'))
    gold+=floorReward(reward.gold*soloGoldScale)
    xp+=roundReward(reward.xp*soloXPScale)
  }
  return {gold,xp}
}

// The lane and camp pairs use the same collection radius and bonuses.
export const laneShareRadius=farmRules.radius/1000
export const campRadius=laneShareRadius
const fractions=farmRules.gold.map(rate=>rate/10000)
const lastGold=farmRules.lastGold/10000,lastXP=farmRules.lastXP/10000
export const soloGoldScale=1+lastGold
const soloXPScale=1+lastXP
export const jungleShareEnd=240,jungleDamageEnd=600
const earlyJungle=(u,t)=>u.jungle?.tier<3&&matchSecond(t)<jungleShareEnd

// A last hit still pays at any distance. Only warn about the share
// another ally's kill would give if the player stepped closer.
export function outsideLaneShare(g,m){
  const h=g.player
  if(!h.hp||!m.hp||m.team===h.team||m.kind!=='minion'||m.flight||g.replay||
     g.settings.lastHitHints===false||earlyJungle(h,g.time))return false
  const distance=dist(h,m)
  return distance>laneShareRadius&&distance<=16
}

// Taking aggro with a return shot doesn't end a teammate's attempt.
// Bridge the gap between attacks without extending it on the player's
// own hits. Discard sightings across either unit's respawn.
const allyHits=new WeakMap()
export function rememberCampHit(g,h,m){
  if(h===g.player||h.team!==g.player.team||m.boss)return
  allyHits.set(m,{ally:h,life:h.life,campLife:m.life,until:g.time+1.5})
}

export function campAlly(g,m){
  const p=g.player,a=m.aggro
  if(!m.buff||m.boss||m.returning||!m.hp||!a?.hp||a.team!==p.team||g.replay)return
  if(a!==p)return a
  const recent=allyHits.get(m)
  if(recent&&recent.until>g.time&&recent.campLife===m.life&&recent.ally.hp&&
    recent.ally.life===recent.life&&recent.ally!==p&&recent.ally.team===p.team)return recent.ally
}

// The team grant from the Falcon is unconditional. Its personal payout,
// like an ordinary camp, is lost if an ally finishes beyond this radius.
export function outsideCampShare(g,m){
  const p=g.player
  if(!p.hp||g.settings.lastHitHints===false||m.stun>g.time||!campAlly(g,m))return false
  const d=dist(p,m)
  return d>campRadius&&d<=16&&!g.concealed(m,p.team)
}

// Ordinary earners use headcount rates for gold but divide XP equally.
// Both last-hit bonuses use the original reward before sharing.
export function recipients(g,killer,target,lane){
  const eligible=g.heroes.filter(h=>h.team===killer.team&&
    (h===killer||h.hp&&dist(h,target)<=(lane?laneShareRadius:campRadius)))
  return rewardShares(g,killer,eligible,lane)
}

// The camp map can price a solo clear without consulting hidden units.
export function rewardShares(g,killer,eligible,lane){
  const regular=eligible.filter(h=>!h.roam&&!(lane&&earlyJungle(h,g.time)))
  const count=regular.length
  const transfer=killer.hero&&count&&!regular.includes(killer)
  return eligible.map(hero=>{
    const last=hero===killer
    if(lane&&earlyJungle(hero,g.time)){
      // Roam gear pays separately. A regular laner gets the last-hit
      // bonus instead of also paying the jungler for a solo finish.
      const solo=last&&!count
      return {hero,gold:solo?soloGoldScale/2:0,xp:solo?soloXPScale/2:0}
    }
    if(hero.roam){
      const rate=roamShare(g.time)
      const extra=last&&!transfer
      return {hero,gold:rate*(!lane||extra?soloGoldScale:1),xp:rate*(extra?soloXPScale:1)}
    }
    // Divide a support's last hit among the ordinary earners.
    const bonus=transfer?1/count:last?1:0
    return {hero,gold:fractions[count-1]+lastGold*bonus,xp:1/count+lastXP*bonus}
  })
}

export function showFarmGold(g,killer,target,earned){
  const last=g.player===killer
  const curve=g.player.roam?(last?'roamLastHit':'roamGold'):(last?'gold':'sharedGold')
  const duration=curve==='sharedGold'?102/60:curve==='roamLastHit'?62/60:72/60
  const fx=g.effect('gold',target,target,'#ffdf79',duration,1,'+'+earned+'g')
  fx.curve=curve
  if(killer.vanguard)fx.fly=true
  return fx
}

// A remote Vanguard clear pays gold only, even to allies awaiting respawn.
function shareVanguard(g,killer,m,total){
  const team=g.heroes.filter(h=>h.team===killer.team)
  for(const h of team){
    const before=Math.floor(h.gold)
    creditGold(h,total/team.length)
    if(h===g.player)showFarmGold(g,killer,m,Math.floor(h.gold)-before)
  }
}

const minionReward=(g,m)=>m.reward||waveReward(m.vanguard?'vanguard':'warrior',m.lane,g.time)

// Price the lethal contact at current positions. The early jungle
// split can end between two projectiles in the same burst.
export function lastHitGold(g,m,time=g.time){
  const scene={time,heroes:g.heroes}
  const killer=g.livePlayer??g.player
  const share=recipients(scene,killer,m,true).find(s=>s.hero===killer)
  return floorReward(minionReward(scene,m).gold*share.gold)
}

export function rewardMinion(g,killer,m){
  const reward=minionReward(g,m)
  if(killer.flight)return shareVanguard(g,killer,m,reward.gold*soloGoldScale)
  const shares=recipients(g,killer,m,true)
  // An ordinary Overlord Vanguard does not earn a hero last-hit bonus.
  // Nearby heroes retain the usual lane split, including roaming gear.
  if(!shares.length&&killer.vanguard&&!killer.tempest)return shareVanguard(g,killer,m,reward.gold)
  if(!shares.some(s=>!s.hero.roam&&s.gold))dropGold(g,killer,m,reward.gold)
  for(const {hero,gold,xp} of shares){
    if(!gold)continue
    const earned=floorReward(reward.gold*gold)
    if(m.lane===1&&hero.hero?.lane==='Mid Lane')hero.midFarmAt=g.time
    hero.gold+=earned
    awardXP(g,hero,roundReward(reward.xp*xp))
    if(hero!==g.player)continue
    g.cue(hero,'gold')
    // Only a lane last hit releases the extra 3D coins.
    showFarmGold(g,killer,m,earned).lastHit=hero===killer
  }
}
