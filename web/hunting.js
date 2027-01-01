import {awardXP,catchUpPercent,withCatchUp} from './experience.js'
import {roundReward} from './economy.js'
import {rewardHunt} from './equipment.js'

import {soloGoldScale,campRadius,campAlly,recipients,rewardShares,showFarmGold} from './farming.js'

// Quotes include solo gold and base XP. Undo the gold bonus before
// sharing. Round per monster after applying each recipient's own gear.
function monsterPayout(share,gold,xp){
  const tier=share.hero.jungle?.tier
  return {
    gold:roundReward(gold/soloGoldScale*share.gold*(tier>=2?1.2:1)),
    xp:roundReward(xp*share.xp*(tier>=2?1.3:tier?1.2:1))
  }
}

export function soloRewards(g,rewards){
  const [share]=rewardShares(g,g.player,[g.player],false)
  const bonus=catchUpPercent(g,g.player)
  let gold=0,xp=0
  for(const base of rewards){
    const earned=monsterPayout(share,base.gold,base.xp)
    gold+=earned.gold
    xp+=withCatchUp(earned.xp,bonus)
  }
  return {gold,xp:Math.round(xp*10)/10}
}

// Quote the player's actual split if the visible ally finishes now.
// Floor/round exactly as on death, then add the independent team grant.
export function allyClear(g,m,{gold,xp,teamGold=0}){
  const ally=campAlly(g,m)
  if(!ally||g.concealed(m,g.player.team))return
  const share=recipients(g,ally,m,false).find(s=>s.hero===g.player)
  const pay=share?monsterPayout(share,gold,xp):{gold:0,xp:0}
  return {name:ally.hero.name,gold:pay.gold+teamGold,
    xp:Math.round(withCatchUp(pay.xp,catchUpPercent(g,g.player))*10)/10}
}

export function monsterReward(g,u,v,gold,xp,teamGold=0){
  if(teamGold)for(const h of g.heroes)if(h.team===u.team)h.gold+=teamGold
  let earned=0
  for(const share of recipients(g,u,v,false)){
    const {hero}=share
    const payout=monsterPayout(share,gold,xp)
    hero.gold+=payout.gold
    awardXP(g,hero,payout.xp)
    const total=payout.gold+teamGold
    if(hero===g.player&&total)showFarmGold(g,u,v,total)
    if(hero===u)earned=total
  }
  return earned
}

export function shareHunt(g,killer,monster){
  for(const h of g.heroes){
    if(h.team!==killer.team||!h.jungle?.limit)continue
    if(h===killer||h.hp&&Math.hypot(h.x-monster.x,h.y-monster.y)<=campRadius)rewardHunt(h)
  }
}

// Refresh the duration without delaying the next pulse on rapid attacks.
// Each side's jungler can independently contest the same monster.
export function startHunt(g,u,v){
  const {tier,magic}=u.jungle
  if(!v.buff&&!(v.hero&&tier>1))return
  v.hunters??=new Map()
  const next=v.hunters.get(u)?.next??g.time+.5
  const scale=(u.hero.ranged?.5:1)*(v.hero?(tier===3?.25:.1):1)
  v.hunters.set(u,{tier,magic,scale,next,left:4,life:v.life})
}

export function huntPower(u,v,h){
  const base=(h.tier===3?90:70)*(1+(u.level-1)/14)
  const bonus=v.max*(h.tier===3?.006:h.tier===2?.0045:0)
  return (base+bonus)*h.scale
}

export function huntTick(g,v){
  if(!v.hp||v.returning){v.hunters=null;return}
  for(const [u,h] of v.hunters){
    if(h.life!==v.life){v.hunters.delete(u);continue}
    while(h.left&&h.next<=g.time+1e-8){
      h.next+=.5;h.left--
      g.hurt(u,v,huntPower(u,v,h),h.magic,false,true,'Hunt')
      if(!v.hp)return
    }
    if(!h.left)v.hunters.delete(u)
  }
  if(!v.hunters.size)v.hunters=null
}
