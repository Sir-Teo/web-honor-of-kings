import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {restore} from '../web/kits.js'
import {bounty,contribute,killGold,projectedKillXP} from '../web/rewards.js'
import {purchase,indexOf} from '../web/equipment.js'
import {activateRoam} from '../web/roaming.js'

function setup(){
  const g=new Match(heroes.find(h=>h.id===184))
  const [p,a,b,c,d,v,w]=g.heroes
  for(const h of g.heroes)Object.assign(h,{x:50,y:50})
  const hit=(u,v,n=1e6)=>g.hurt(u,v,n,false,true)
  return {g,p,a,b,c,d,v,w,hit}
}

test('Only combatants receive kill gold, including a healer once even after several heals',()=>{
  const {g,p,a,b,v,hit}=setup()
  a.hp-=300
  restore(g,a,100,p)
  restore(g,a,100,p)
  hit(a,v)
  assert.equal(p.assists,1)
  assert.equal(p.gold,412)
  assert.equal(a.gold,593)
  assert.equal(b.gold,300)
  assert.deepEqual(g.combatLog[0].assists,[p.hero])
  assert.deepEqual(g.combatLog[0].payouts,[
    {id:a.hero.id,gold:293,bonus:68,support:false,xp:34},
    {id:p.hero.id,gold:112,bonus:0,support:true,xp:24}
  ])
})

test('one to five credited heroes split defeat XP, including a distant or fallen assistant',()=>{
  for(let count=1;count<=5;count++){
    const {g,p,v,hit}=setup()
    for(const h of g.heroes.slice(1,count)){
      hit(h,v,10)
      Object.assign(h,{x:1,y:1,hp:0})
    }
    const shares=[[58],[34,24],[26,16,16],[22,12,12,12],[19,10,10,10,10]][count-1]
    assert.equal(projectedKillXP(v,p,g.time),shares[0])
    hit(p,v)
    assert.deepEqual(g.combatLog[0].payouts.map(r=>r.xp),shares)
    assert.deepEqual(g.heroes.map(h=>h.xp),shares.concat(Array(10-count).fill(0)))
  }
})

test('future assist expiry does not mutate a live tower finish or renew expired credit',()=>{
  const {g,p,a,b,c,v,w,hit}=setup()
  a.hp-=100
  restore(g,a,100,b)
  hit(a,v,5)
  hit(a,w,5)
  g.time=8
  hit(p,v,5)
  assert.equal(projectedKillXP(v,p,8.01),58)
  assert.equal(projectedKillXP(v,p,8),26)
  hit(g.defenses.find(d=>!d.team),v)
  assert.deepEqual([p.xp,a.xp,b.xp,c.xp],[26,16,16,0])
  g.time=8.01
  hit(p,w)
  assert.deepEqual([p.xp,a.xp,b.xp,c.xp],[84,16,16,0])
})

test('kill and assist XP apply individual catch-up after splitting the pre-defeat pool',()=>{
  const {g,p,a,b,v,hit}=setup()
  v.level=3
  a.level=2
  hit(a,v,10)
  hit(p,v)
  assert.deepEqual([p.xp,a.xp,b.xp],[109.2,61.6,0])
  assert.deepEqual(g.combatLog[0].payouts.map(r=>r.xp),[109.2,61.6])
})

test('Overheals, passive regeneration, expired support and indirect support earn no credit',()=>{
  const {g,p,a,b,c,d,v,hit}=setup()
  restore(g,a,100,p)
  a.hp-=300
  restore(g,a,100,b,false)
  restore(g,a,100,c)
  g.time=9
  restore(g,a,100,d)
  d.hp-=100
  restore(g,d,100,b)
  hit(a,v)
  assert.deepEqual(g.combatLog[0].assists,[d.hero])
})

test('Active Rescue earns credit for actual absorption, not an unused shield',()=>{
  const {g,p,a,b,v,w,hit}=setup()
  p.gold=10000
  assert.ok(purchase(p,indexOf(1724)))
  assert.ok(activateRoam(g,p))
  hit(a,v)
  assert.equal(p.assists,0)
  hit(w,b,100)
  assert.equal(b.hp,b.max)
  hit(b,w)
  assert.equal(p.assists,1)
  assert.equal(g.combatLog.at(-1).payouts[1].support,true)
})

test('Recent direct damage and control share one assist pool without duplicating helper credit',()=>{
  const {g,p,a,b,c,v,hit}=setup()
  g.firstBlood=true
  hit(p,v,Math.floor(v.hp*.8))
  a.hp-=10
  restore(g,a,10,p)
  hit(b,v,5)
  contribute(g,c,v,75,'control')
  hit(a,v)
  const rewards=g.combatLog[0].payouts
  assert.equal(rewards.length,4)
  assert.equal(rewards.reduce((s,r)=>s+r.gold,0),270)
  assert.equal(rewards.find(r=>r.id===p.hero.id).bonus,45)
  assert.equal(p.assists,1)
  assert.equal(a.assists,0)
})

test('A same-tick tower finish honors the last damage, not a later stun',()=>{
  const {g,p,a,b,v,hit}=setup()
  hit(p,v,50);hit(a,v,40);hit(p,v,30)
  contribute(g,b,v,50,'control')
  hit(g.defenses.find(d=>!d.team),v)
  assert.equal(g.combatLog[0].killer,p.hero)
  assert.equal(p.kills,1)
  assert.equal(a.assists,1)
  assert.equal(b.assists,1)
})

test('A control-only execution cannot claim first blood or distribute bounty gold',()=>{
  const {g,p,v,hit}=setup()
  contribute(g,p,v,50,'control')
  hit(g.camps[0],v)
  assert.equal(p.gold,300)
  assert.equal(g.firstBlood,false)
  assert.equal(g.combatLog[0].payouts,undefined)
})

test('Victim level sets the ordinary reward and First Blood adds 75 exactly once',()=>{
  for(const [level,normal] of [[1,150],[3,150],[4,175],[7,175],[8,200],[15,200]]){
    const {g,p,v,w,hit}=setup()
    v.level=w.level=level
    p.level=15
    assert.equal(killGold(g,v),normal+75)
    hit(p,v)
    assert.equal(killGold(g,w),normal)
    hit(p,w)
    assert.deepEqual(g.combatLog.map(e=>e.payouts[0].gold),[normal+75,normal])
    assert.equal(p.gold,300+normal*2+75)
  }
})

test('Repeated defeats reach the floor, a kill clears the penalty and a shutdown drops a capped streak to three',()=>{
  const {g,p,v,hit}=setup()
  g.firstBlood=true
  p.level=v.level=8
  for(const gold of [200,180,170,140,100,60,40,20,20]){
    v.hp=v.max
    hit(p,v)
    assert.equal(g.combatLog.at(-1).payouts[0].gold,gold)
  }
  assert.equal(bounty(p),460)
  v.hp=v.max
  hit(v,p)
  assert.equal(v.gold,760)
  assert.equal(bounty(p),300)
  assert.equal(bounty(v),200)
})

test('Assists remove two penalty steps each and cannot create a positive bounty',()=>{
  const {p,a,v,w,hit}=setup()
  p.bountyStep=-3
  p.level=4
  assert.equal(bounty(p),122)
  hit(p,v,10)
  hit(a,v)
  assert.equal(p.bountyStep,-1)
  assert.equal(bounty(p),157)
  hit(p,w,10)
  hit(a,w)
  assert.equal(p.bountyStep,0)
  assert.equal(bounty(p),175)
})

test('gold and XP use the same pre-defeat streak, including at both ends of the table',()=>{
  const gold=[20,40,60,100,140,170,180,200,220,260,300,340,380,420,460]
  const xp=[19,38,57,95,133,161,190,190,190,209,228,247,285,323,380]
  for(let step=-7;step<=7;step++){
    const {g,p,a,v,hit}=setup()
    g.firstBlood=true
    p.level=a.level=v.level=8
    v.bountyStep=step
    assert.equal(killGold(g,v),gold[step+7])
    hit(p,v)
    assert.equal(p.gold-300,gold[step+7])
    assert.equal(p.xp,Math.round(xp[step+7]*1.2))
    assert.equal(a.xp,0)
    assert.equal(a.gold,300)
    assert.equal(v.bountyStep,step>0?Math.max(0,step-4):Math.max(-7,step-1))
  }
})

test('Uncredited tower execution preserves streak and First Blood availability',()=>{
  const {g,v,hit}=setup()
  v.bountyStep=-2
  hit(g.defenses.find(d=>!d.team),v)
  assert.equal(v.bountyStep,-2)
  assert.equal(g.firstBlood,false)
})

test('Old damage cannot win a contribution bonus after a fresh tap',()=>{
  const {g,p,a,v,hit}=setup()
  hit(p,v,v.hp-200)
  g.time=9
  hit(p,v,10)
  hit(a,v)
  assert.equal(g.combatLog[0].payouts[0].bonus,68)
})

test('History restores payout amounts and support attribution, accepts older records and rejects forged rows',async()=>{
  const {snapshot,restoreReport}=await import('../web/history.js')
  const {g,p,a,v,hit}=setup()
  a.hp-=100
  restore(g,a,100,p)
  hit(a,v)
  g.winner=0
  const saved=JSON.parse(JSON.stringify(snapshot(g)))
  const event=saved.combatLog[0]
  assert.deepEqual(restoreReport(saved).combatLog[0].payouts,g.combatLog[0].payouts)
  for(const invalid of [-1,12.34,9999,'<svg>',null]){
    event.payouts[1].xp=invalid
    assert.throws(()=>restoreReport(saved))
  }
  for(const row of event.payouts)delete row.xp
  const legacy=restoreReport(saved)
  assert.deepEqual(legacy.combatLog[0].payouts,event.payouts)
  event.payouts[1].id=v.hero.id
  assert.throws(()=>restoreReport(saved))
  event.payouts[1].id=p.hero.id
  event.payouts[0].gold='<svg>'
  assert.throws(()=>restoreReport(saved))
  delete event.payouts
  assert.equal(restoreReport(saved).combatLog[0].payouts,undefined)
  assert.deepEqual(restoreReport(saved).combatLog[0].assists,[p.hero])
})

test('The Stun common skill earns an assist without damage, excluding immune or already disabled heroes',()=>{
  const {g,p,a,v,w,hit}=setup()
  const immune=g.heroes[7]
  immune.indomitable=2
  w.silence=3
  p.common='stun'
  assert.equal(g.useCommon(p),true)
  assert.equal(p.damage,0)
  assert.equal(v.stun,.75)
  assert.equal(w.stun,.75)
  assert.equal(immune.stun,0)
  for(const target of [v,w,immune])hit(a,target)
  assert.equal(p.assists,1)
  assert.deepEqual(g.combatLog.map(e=>e.assists.length),[1,0,0])
})

test('Contribution bonus counts health lost to the victim but excludes control suffered',()=>{
  for(const damage of [false,true]){
    const {g,p,a,v,hit}=setup()
    v.hp=1000
    if(damage)hit(v,p,200)
    else contribute(g,v,p,200,'control')
    hit(p,v,450)
    hit(a,v)
    const bonus=g.combatLog[0].payouts.find(row=>row.bonus)
    assert.equal(bonus.id,(damage?p:a).hero.id)
  }
})
