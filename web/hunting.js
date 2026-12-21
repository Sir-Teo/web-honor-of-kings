import {awardXP} from './experience.js'
import {rewardHunt} from './equipment.js'

import {campRadius,recipients,showFarmGold} from './farming.js'

// Camp tables include the solo last hit. Remove that bonus before
// sharing. Round per monster, after applying each recipient's own gear.
export function monsterPayout(share,gold,xp){
  const tier=share.hero.jungle?.tier
  return {
    gold:Math.round(gold/1.5*share.gold*(tier>=2?1.2:1)),
    xp:Math.round(xp*share.xp*(tier>=2?1.3:tier?1.2:1))
  }
}

export function monsterReward(g,u,v,gold,xp){
  let earned=0
  for(const share of recipients(g,u,v,false)){
    const {hero}=share
    const payout=monsterPayout(share,gold,xp)
    hero.gold+=payout.gold
    awardXP(g,hero,payout.xp)
    if(hero===g.player&&payout.gold)showFarmGold(g,u,v,payout.gold)
    if(hero===u)earned=payout.gold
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
  const scale=(u.hero.range>5?.5:1)*(v.hero?(tier===3?.25:.1):1)
  v.hunters.set(u,{tier,magic,scale,next,left:4,life:v.life})
}
export function huntTick(g,v){
  if(!v.hp||v.returning){v.hunters=null;return}
  for(const [u,h] of v.hunters){
    if(h.life!==v.life){v.hunters.delete(u);continue}
    while(h.left&&h.next<=g.time+1e-8){
      h.next+=.5;h.left--
      const base=(h.tier===3?90:70)*(1+(u.level-1)/14)
      const bonus=v.max*(h.tier===3?.006:h.tier===2?.0045:0)
      g.hurt(u,v,(base+bonus)*h.scale,h.magic,false,true,'Hunt')
      if(!v.hp)return
    }
    if(!h.left)v.hunters.delete(u)
  }
  if(!v.hunters.size)v.hunters=null
}
