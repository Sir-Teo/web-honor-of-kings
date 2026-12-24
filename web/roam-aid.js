import {dist} from './kits.js'
import {canUseRoam,linkTarget,mirrorRange,roamAllies} from './roaming.js'
import {shadowThreat,warningReach} from './shadow-warning.js'
import {insideFountain} from './fountain.js'
import {startLink} from './starburst.js'
import {teamHealing,healingForecast} from './recovery.js'
import {activeCall,liveCall} from './signals.js'
import {defenseOrder} from './base-defense.js'
import {riverOrder} from './river-team.js'
import {targetable} from './targeting.js'

function suggest(u,target,reason){
  return {skill:u.roam.skill.name,item:u.roam.id,target,reason}
}

// Use only the warning band available above an allied HP bar. Even at
// its far edge, the whole warning circle must fit in the reveal radius.
function radiance(g,u,allies){
  const t=g.time
  let warned,level=0
  for(const h of allies){
    const band=shadowThreat(g,h)
    if(band>level&&dist(u,h)+warningReach[band]<=mirrorRange){
      level=band
      warned=h
    }
  }
  if(warned)return suggest(u,warned,'Shadow nearby')
  // A recent attacker slipping into brush leaves a snapshot at the
  // last visible step. Never test the range of the hidden unit itself.
  for(const h of allies){
    const e=h.lastAttacker,last=e?.lostSight
    if(!last||last.life!==e.life||t-last.at>.9||t-last.at<.1||last.at-last.since<.2||
      dist(u,last)>mirrorRange-3||dist(h,last)>8||!e.hp||!g.concealed(e,u.team))continue
    if(h.attackers.get(e)?.some(hit=>hit.kind==='damage'&&hit.at>t-1.5))
      return suggest(u,h,'Lost sight of attacker')
  }
  let count=0,pressured
  for(const e of g.heroes){
    if(e.team===u.team||g.concealed(e,u.team)||!targetable(e,t)||e.invulnerable>t||dist(u,e)>mirrorRange)continue
    count++
    for(const h of allies){
      if(!(h.heroCombat>t-1.5)||dist(h,e)>Math.max(6,e.range+1))continue
      if(!pressured||h.hp/h.max<pressured.hp/pressured.max)pressured=h
    }
  }
  if(pressured&&(count>=2||pressured.hp<pressured.max*.6||pressured.retreat))
    return suggest(u,pressured,count>=2?'Enemies grouped':'Enemy in pursuit')
}

function starspring(g,u,allies){
  const h=linkTarget(u,allies)
  // The item always chooses the lowest percentage. Skipping a recalling
  // hero here would promise a different link from the actual cast.
  if(!h||h.recall||h.teleport||g.portal.channel?.u===h||insideFountain(h,h.team))return
  const spare=(u.stars??2)>1
  const low=a=>a.hp<a.max*(spare?.75:.55)
  const dry=a=>spare&&a.mana<a.maxMana*.2
  if(!low(h)&&!low(u)&&!dry(h)&&!dry(u))return
  const plan=teamHealing(g,u.team,null,{u,link:startLink(u,h,g.time)})
  for(const a of [h,u]){
    const after=plan?.get(a),row=after?.rows.find(r=>r.key==='starburst')
    if(!row||!(low(a)||dry(a)))continue
    const before=healingForecast(a,g.time,g)
    // A charge that only displaces a queued song or Dew adds no HP.
    // A nearly broken link is still useful for a critically wounded hero.
    const urgent=a.hp<a.max*.35
    const who=a===u?'Your':'Ally'
    if(low(a)&&after.hp-(before?.hp??0)>=a.max*(urgent?.025:.08))
      return suggest(u,h,who+' HP low')
    if(dry(a)&&after.mana-(before?.mana??0)>=a.maxMana*.12)
      return suggest(u,h,who+' mana low')
  }
}

function howl(g,u,allies){
  const t=g.time
  let fleeing
  for(const h of allies){
    if(h.recall||h.teleport||h.stun>t+1||!(h.heroCombat>t-2)||!h.retreat&&h.hp>=h.max*.55)continue
    if(!g.heroes.some(e=>e.team!==u.team&&!g.concealed(e,u.team)&&targetable(e,t)&&
      dist(e,h)<=Math.max(7,e.range+2)))continue
    if(!fleeing||h.hp/h.max<fleeing.hp/fleeing.max)fleeing=h
  }
  if(fleeing)return suggest(u,fleeing,'Escape pursuit')
  // Let the speed ramp up on the approach, before either runner fights.
  const order=h=>h===g.player&&!g.botPlayer&&liveCall(g)&&!g.call.holdWave?g.call:
    defenseOrder(g,h)||riverOrder(g,h)||activeCall(g,h)
  const call=order(u)
  if(!call||u.retreat||dist(u,call)<12||call.type==='caution'||call.type==='retreat')return
  const runner=allies.find(h=>h!==u&&!h.recall&&!h.retreat&&order(h)===call&&dist(h,call)>=10)
  if(runner)return suggest(u,runner,'Rotate together')
}

export function roamAid(g,u){
  const name=u.roam?.skill?.name
  if(!name||name==='Rescue'||g.replay||u.recall||!canUseRoam(g,u)||insideFountain(u,u.team))return
  const allies=roamAllies(g,u)
  if(name==='Mirror Domain')return radiance(g,u,allies)
  if(name==='Starburst')return starspring(g,u,allies)
  if(name==='Rally')return howl(g,u,allies)
}
