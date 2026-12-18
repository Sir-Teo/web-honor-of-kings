import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {restore} from '../web/kits.js'
import {bounty,contribute} from '../web/rewards.js'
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
  assert.equal(p.gold,450)
  assert.equal(a.gold,690)
  assert.equal(b.gold,300)
  assert.deepEqual(g.combatLog[0].assists,[p.hero])
  assert.deepEqual(g.combatLog[0].payouts,[
    {id:a.hero.id,gold:390,bonus:90,support:false},
    {id:p.hero.id,gold:150,bonus:0,support:true}
  ])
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
  assert.equal(rewards.reduce((s,r)=>s+r.gold,0),360)
  assert.equal(rewards.find(r=>r.id===p.hero.id).bonus,60)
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

test('Bounties cap on both streaks, reset on reversal and leave first blood separate',()=>{
  const {g,p,v,a,hit}=setup()
  assert.equal(bounty(p),200)
  hit(p,v)
  assert.equal(p.gold,600)
  assert.equal(bounty(p),250)
  for(let i=0;i<9;i++){
    v.hp=v.max
    hit(p,v)
  }
  assert.equal(bounty(p),600)
  assert.equal(bounty(v),20)
  v.hp=v.max
  hit(v,p)
  assert.equal(v.gold,900)
  assert.equal(bounty(p),200)
  assert.equal(bounty(v),200)
  hit(a,v)
  assert.equal(a.gold,500)
})

test('Old damage cannot win a contribution bonus after a fresh tap',()=>{
  const {g,p,a,v,hit}=setup()
  hit(p,v,v.hp-200)
  g.time=9
  hit(p,v,10)
  hit(a,v)
  assert.equal(g.combatLog[0].payouts[0].bonus,90)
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
