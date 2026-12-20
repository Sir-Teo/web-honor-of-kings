// Keep individual timestamps so a fresh hit doesn't renew old damage.
const windowSeconds=8
function prune(events,t){
  while(events.length&&events[0].at<t-windowSeconds)events.shift()
  return events
}

function add(map,hero,at,amount,kind){
  if(!map.has(hero))map.set(hero,[])
  prune(map.get(hero),at).push({at,amount,kind})
}

export function support(g,u,a,amount,kind='heal'){
  if(amount>0&&u?.hero&&a.hero&&u!==a&&u.team===a.team)
    add(a.helpers,u,g.time,amount,kind)
}

export function contribute(g,u,v,amount,kind='damage'){
  if(!u.hero||!v.hero||u.team===v.team||amount<=0)return
  add(v.attackers,u,g.time,amount,kind)
  // The last damaging hit wins same-tick ties, even after a control effect.
  if(kind==='damage')v.lastAttacker=u
}

// Only credit the additional time an enemy cannot use skills. Simultaneous
// knock-ups, stuns and silences must not earn the same duration twice.
export function disable(g,u,v,end,key='stun'){
  if(!v.hp)return
  if(v.iceArmor&&key==='stun'&&end>g.time&&!(v.iceReady>g.time)){
    v.iceBarrier=.1*v.max
    v.iceUntil=g.time+5
    v.iceReady=g.time+15
  }
  const before=Math.max(g.time,v.stun||0,v.silence||0)
  contribute(g,u,v,100*(end-before),'control')
  if(end>(v[key]||0)){
    v[key+'Start']=g.time
    v[key]=end
  }
}

export function bounty(v){
  const step=v.bountyStep||0
  return Math.min(600,Math.max(20,200+step*(step>0?50:25)))
}

export function awardDefeat(g,v,source){
  const scores=new Map(),assisted=new Set()
  const credit=(h,n)=>scores.set(h,(scores.get(h)||0)+n)
  const sum=events=>events.reduce((total,e)=>total+e.amount,0)
  for(const [h,events] of v.attackers){
    if(!prune(events,g.time).length)continue
    credit(h,sum(events))
    const taken=h.attackers.get(v)
    if(taken)credit(h,sum(prune(taken,g.time).filter(e=>e.kind==='damage')))
  }
  const last=v.lastAttacker
  const recentHit=v.attackers.get(last)?.some(e=>e.kind==='damage')
  const killer=source.hero?source:recentHit?last:null
  v.attackers.clear()
  v.helpers.clear()
  v.lastAttacker=null
  if(!killer)return {killer:null,contributors:[]}

  // Only support given to a direct participant counts. No recursive assists.
  if(!scores.has(killer))credit(killer,0)
  for(const h of [...scores.keys()]){
    for(const [helper,events] of h.helpers){
      if(!prune(events,g.time).length)continue
      credit(helper,sum(events))
      assisted.add(helper)
    }
  }
  const contributors=[...scores.keys()]
  const assistants=contributors.filter(h=>h!==killer)
  const base=g.firstBlood?bounty(v):300
  const pool=Math.floor(base/2)
  const total=[...scores.values()].reduce((a,b)=>a+b,0)
  const payouts=[killer,...assistants].map((h,index)=>{
    const bonus=assistants.length&&scores.get(h)>total/2?Math.round(base*.3):0
    // Assign integer remainders once, in participation order.
    const share=index?Math.floor(pool/assistants.length)+Number(index<=pool%assistants.length):base
    const gold=share+bonus
    h.gold+=gold
    if(index)h.assists++
    else h.kills++
    if(h===g.player){
      g.effect('gold',h,h,'#ffdf79',index?1.3:1.7,1,'+'+gold+'g').curve=index?'assist':'kill'
      // The bank has separate normal and bonus hero rewards. Use the
      // local payout, including First Blood, even for a tower finish.
      const bonusKill=base>200||bonus>0
      g.cue(h,index?'gold':bonusKill?'kill-bonus':'kill')
    }
    return {id:h.hero.id,gold,bonus,support:assisted.has(h)}
  })
  v.bountyStep=Math.max(-8,Math.min(0,(v.bountyStep||0)-1))
  killer.bountyStep=Math.min(8,Math.max(0,(killer.bountyStep||0)+1))
  return {killer,contributors,payouts}
}
