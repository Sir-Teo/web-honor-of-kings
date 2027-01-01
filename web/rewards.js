import {iceArmorGrant,iceArmorDuration,iceArmorCooldown} from './contact-control.js'
import {fightContact,rewardNotice,keyGold as controlGold,perfectGold} from './teamfight.js'
import {awardXP,heroDefeatXP,highestLevel,levelReward,streak} from './experience.js'
import {defeatRules} from './assets/match-progression.js'
import {maxLevel} from './skill-order.js'
import {advanceTime} from './match-clock.js'

// Keep individual timestamps so a fresh hit doesn't renew old damage.
const windowSeconds=8
function prune(events,t){
  while(events.length&&events[0].at<t-windowSeconds)events.shift()
  return events
}

function add(map,hero,at,amount,kind){
  if(!map.has(hero))map.set(hero,[])
  const event={at,amount,kind}
  prune(map.get(hero),at).push(event)
  return event
}

export function support(g,u,a,amount,kind='heal'){
  if(amount>0&&u?.hero&&a.hero&&u!==a&&u.team===a.team)
    add(a.helpers,u,g.time,amount,kind)
}

export function contribute(g,u,v,amount,kind='damage'){
  if(!u.hero||!v.hero||u.team===v.team||amount<=0)return
  const event=add(v.attackers,u,g.time,amount,kind)
  // The last damaging hit wins same-tick ties, even after a control effect.
  if(kind==='damage'){
    v.lastAttacker=u
    fightContact(g,u,v,amount)
  }
  return event
}

// Each cast has its own hit callback or action object, even when two
// projectiles from the same hero are in flight at once.
const controlCasts=new WeakMap()
export {perfectGold}
function claimControl(g,u,cast,payout,victim){
  // A lethal first contact may resolve before the rest of an area cast.
  // Keep its payout until this tick ends. If the fifth target lands last,
  // upgrade the existing reward by the difference, even after a second kill.
  if(cast.paid&&cast.pending?.at!==g.time)return
  if(cast.pending?.at!==g.time)cast.pending={at:g.time,payout,victim}
  payout=cast.pending.payout
  if(cast.targets.size<3||cast.seconds<=2+1e-8||payout.control&&!cast.paid)return
  const perfect=cast.targets.size===5
  const gold=perfect?perfectGold:controlGold
  const extra=gold-(payout.control||0)
  if(!extra)return
  cast.paid=true
  payout.control=gold
  if(perfect)payout.controlTargets=5
  payout.gold+=extra
  u.gold+=extra
  if(u===g.player)rewardNotice(g,(perfect?'Perfect':'Key')+' crowd control',gold,cast.pending.victim,1.7)
}

// Only credit the additional time an enemy cannot use skills. Simultaneous
// knock-ups, stuns and silences must not earn the same duration twice.
export function disable(g,u,v,end,key='stun',action){
  if(!v.hp)return
  // Keep tick-aligned disables on the match clock. A tiny overshoot can
  // otherwise interrupt a queued channel on the very tick it starts.
  end=advanceTime(end,0)
  const barrier=key==='stun'&&end>g.time&&iceArmorGrant(v,g.time)
  if(barrier){
    v.iceBarrier=barrier
    v.iceUntil=advanceTime(g.time,iceArmorDuration)
    v.iceReady=advanceTime(g.time,iceArmorCooldown)
  }
  const before=Math.max(g.time,v.stun||0,v.silence||0)
  const event=contribute(g,u,v,100*(end-before),'control')
  if(event)fightContact(g,u,v,0,action||event)
  if(event&&action){
    let cast=controlCasts.get(action)
    if(!cast){
      cast={targets:new Set(),seconds:0}
      controlCasts.set(action,cast)
    }
    cast.targets.add(v.hero.id)
    cast.seconds+=end-before
    event.cast=cast
    if(cast.pending?.at===g.time)claimControl(g,u,cast,cast.pending.payout)
  }
  if(end>(v[key]||0)){
    v[key+'Start']=g.time
    v[key]=end
  }
}

export function bounty(v){
  return Math.floor(levelReward(v).gold*streak(v).gold/10000)
}

export function killGold(g,v){
  const {gold,first}=levelReward(v)
  return g.firstBlood?bounty(v):gold+first
}

// An incoming counterattack can depend on a level gained from the
// preceding hit. Reading participants at that future time must never
// expire a live damage, control or support entry.
function participation(v,source,at){
  const recent=e=>e.at>=at-windowSeconds
  const scores=new Map(),assisted=new Set(),controls=new Map()
  const credit=(h,n)=>scores.set(h,(scores.get(h)||0)+n)
  const sum=events=>events.reduce((total,e)=>total+e.amount,0)
  for(const [h,history] of v.attackers){
    const events=history.filter(recent)
    if(!events.length)continue
    credit(h,sum(events))
    for(const event of events)if(event.cast&&!event.cast.paid){
      if(!controls.has(h))controls.set(h,new Set())
      controls.get(h).add(event.cast)
    }
    const taken=h.attackers.get(v)
    if(taken)credit(h,sum(taken.filter(e=>recent(e)&&e.kind==='damage')))
  }
  const last=v.lastAttacker
  const recentHit=v.attackers.get(last)?.some(e=>recent(e)&&e.kind==='damage')
  const killer=source.hero?source:recentHit?last:null
  if(!killer)return {killer:null}

  // Only support given to a direct participant counts. No recursive assists.
  if(!scores.has(killer))credit(killer,0)
  for(const h of [...scores.keys()]){
    for(const [helper,history] of h.helpers){
      const events=history.filter(recent)
      if(!events.length)continue
      credit(helper,sum(events))
      assisted.add(helper)
    }
  }
  return {killer,scores,assisted,controls}
}

// Interpret target 5 as the credited group (killer plus assists).
// Like minions, combine the equal share and finisher rate before rounding.
function defeatShare(pool,count,finisher){
  return Math.round(pool/count+(finisher?pool*defeatRules.killerXP/10000:0))
}

export function projectedKillXP(v,source,at){
  const {scores}=participation(v,source,at)
  return defeatShare(heroDefeatXP(v),scores.size,true)
}

export function awardDefeat(g,v,source){
  const {killer,scores,assisted,controls}=participation(v,source,g.time)
  v.attackers.clear()
  v.helpers.clear()
  v.lastAttacker=null
  if(!killer)return {killer:null,contributors:[]}
  const contributors=[...scores.keys()]
  const assistants=contributors.filter(h=>h!==killer)
  const base=killGold(g,v)
  const pool=Math.floor(base*defeatRules.assistGold/10000)
  const xpPool=heroDefeatXP(v),leader=highestLevel(g)
  const total=[...scores.values()].reduce((a,b)=>a+b,0)
  const payouts=[killer,...assistants].map((h,index)=>{
    const bonus=assistants.length&&scores.get(h)>total/2?Math.round(base*defeatRules.contributionGold/10000):0
    // Assign integer remainders once, in participation order.
    const share=index?Math.floor(pool/assistants.length)+Number(index<=pool%assistants.length):base
    const gold=share+bonus
    h.gold+=gold
    const earned=awardXP(g,h,defeatShare(xpPool,contributors.length,!index),leader)
    const payout={id:h.hero.id,gold,bonus,support:assisted.has(h),xp:h.level===maxLevel?0:earned}
    if(controls.has(h))for(const cast of controls.get(h))claimControl(g,h,cast,payout,v.hero)
    if(index){
      h.assists++
      h.bountyStep=streak(h).assist
    }else h.kills++
    if(h===g.player){
      g.effect('gold',h,h,'#ffdf79',index?1.3:1.7,1,'+'+gold+'g').curve=index?'assist':'kill'
      // The bank has separate normal and bonus hero rewards. Use the
      // local payout, including First Blood, even for a tower finish.
      const bonusKill=base>levelReward(v).gold||bonus>0
      g.cue(h,index?'gold':bonusKill?'kill-bonus':'kill')
    }
    return payout
  })
  v.bountyStep=streak(v).death
  killer.bountyStep=streak(killer).kill
  return {killer,contributors,payouts}
}
