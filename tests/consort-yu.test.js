import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {yuSpeed} from '../web/traits.js'

function setup(){
  const g=new Match(heroes.find(h=>h.id===174)),u=g.player,v=g.heroes[5]
  // Keep the dash corridor outside tower protection for base damage checks.
  g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3).hp=0
  g.wave=Infinity;g.bot=()=>{};g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(v,{x:58,y:50,hero:heroes[1],max:9000,hp:9000,shield:0})
  const advance=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,u,v,advance}
}
const aim={x:1,y:0,distance:8}
test('Oak Bolt travels in distance order and stops scaling down at 40%',()=>{
  const {g,u,v,advance}=setup()
  v.y=55
  const line=[16,12,8,6,4,2].map(d=>g.add(1,'minion',{x:50+d,y:50},2000,0,1)).reverse()
  g.cast(u,0,aim)
  advance(19)
  assert.ok(line.every(e=>e.hp===e.max))
  advance(4)
  assert.equal(line[0].hp,1260)
  assert.equal(line[1].hp,2000)
  advance(20)
  assert.deepEqual(line.map(e=>Math.round(e.max-e.hp)),[740,629,518,407,296,296])
  assert.equal(v.hp,v.max)
  assert.equal(g.oakBolts.length,0)
})
test('stunning a charging archer cancels release without refunding cooldown',()=>{
  const {g,u,v,advance}=setup()
  g.cast(u,0,aim)
  advance(14)
  u.stun=g.time+.3
  advance(50)
  assert.equal(v.hp,v.max)
  assert.equal(u.oak,null)
  assert.equal(u.cd[0],6.5)
})
test('attack speed tiers shorten the charge and add bolts with diminishing hits',()=>{
  for(const tier of [0,1,2,3,4,5]){
    const {g,u,v,advance}=setup()
    u.bonus={speed:tier*40}
    assert.ok(g.cast(u,2,aim))
    assert.equal(u.vault.bolts,tier+1)
    assert.equal(g.toggleRecall(u),false)
    assert.equal(g.cast(u,0),false)
    advance(5)
    assert.ok(u.x>50&&u.x<58)
    advance(5)
    assert.ok(v.stun>g.time&&v.vaultSlow>g.time)
    assert.ok(u.indomitable>g.time)
    advance(35)
    assert.deepEqual([u.x,u.y],[50,50])
    assert.equal(u.vault,null)
    assert.ok(u.vaultSpeed>g.time)
    assert.equal(v.max-v.hp,340+(tier?204:0)+68*Math.max(0,tier-1))
    assert.ok(g.cast(u,0,aim))
    // Base 10%, Winds 12.5% and the vault buff 20% cross the next threshold.
    assert.equal(u.oak.rate,1+.2*Math.min(5,tier+1))
  }
})
test('Vaulting Shot ignores minions, respects aim, and cannot hit another life',()=>{
  const {g,u,v,advance}=setup()
  g.add(1,'minion',{x:51,y:50},1000,0,1)
  const close=g.heroes[6]
  Object.assign(close,{x:52,y:50})
  assert.ok(g.cast(u,2,aim))
  assert.equal(u.vault.target,v)
  advance(11)
  v.life++
  advance(34)
  assert.equal(v.hp,v.max)
  assert.equal(u.x,50)
})
test('Protecting Winds plus equipment can cross a speed threshold',()=>{
  const {g,u}=setup()
  u.bonus={speed:15}
  assert.equal(yuSpeed(u,0),.375)
  assert.ok(g.cast(u,1))
  assert.equal(yuSpeed(u,0),.5)
  assert.ok(g.cast(u,2,aim))
  assert.equal(u.vault.bolts,2)
})

test('Vaulting Shot turns with a moving target through impact and releases a lost target',()=>{
  const {g,u,v,advance}=setup()
  u.indomitable=.45
  assert.ok(g.cast(u,2,aim))
  v.y+=4
  advance(4)
  const yaw=Math.atan2(8,4)
  assert.ok(Math.abs(u.castMotion.yaw-yaw)<1e-6)
  assert.ok(Math.abs(Math.atan2(u.face.x,u.face.y)-yaw)<1e-6)
  v.life++
  advance(1)
  assert.deepEqual([u.x,u.y],[50,50])
  assert.equal(u.indomitable,.45)
  assert.equal(u.vault,null)
  assert.ok(u.busy<=g.time&&u.cd[2]>g.time)
  assert.ok(!u.vaultSpeed)
})

test('an actual six-slot build reaches the six-bolt threshold and selling removes Storm Strike',async()=>{
  const {purchase,indexOf,sell}=await import('../web/equipment.js')
  const {g,u,v,advance}=setup()
  u.gold=20000;u.ranks[1]=6
  for(const id of [1136,1136,1136,1136,1425,1112])assert.ok(purchase(u,indexOf(id)))
  g.sample=()=>false
  u.critCharge=20
  g.attack(u,v)
  assert.ok(!u.stormStrike)
  advance(14)
  assert.ok(u.stormStrike>g.time)
  g.cast(u,1)
  assert.ok(yuSpeed(u,g.time)>=2)
  g.cast(u,2,aim)
  assert.equal(u.vault.bolts,6)
  for(let i=0;i<4;i++)sell(u,0)
  assert.equal(u.stormStrike,0)
})

test('Oak Bolt preview follows the travel path without mutating the targets',async()=>{
  const {oakTargets}=await import('../web/consort-yu.js')
  const {g,u,v}=setup()
  const near=g.add(1,'minion',{x:54,y:51},2000,0,1)
  g.add(1,'minion',{x:54,y:52},2000,0,1)
  g.add(1,'minion',{x:69,y:50},2000,0,1)
  g.add(1,'tower',{x:52,y:50},2000,0,1)
  v.shroud=1
  assert.deepEqual(oakTargets(g,u,aim),[near,v])
  assert.equal(v.shroud,1)
  assert.deepEqual(oakTargets(g,u,aim,u,4,8,new Set([near])),[v])
})

test('vault bolt travels only after its release instant and credits Vaulting Shot',()=>{
  const {g,u,v,advance}=setup()
  v.x=61
  const hurt=g.hurt.bind(g),causes=[]
  g.hurt=(...args)=>{
    if(args[0]===u)causes.push(args[6])
    return hurt(...args)
  }
  g.cast(u,2,aim)
  advance(17)
  assert.ok(!g.shots.some(s=>s.yuBolt))
  advance(1)
  const bolt=g.shots.find(s=>s.yuBolt)
  assert.equal(bolt.release,.594)
  assert.ok(Math.abs(bolt.x-(61-11*(.594-.4)/.4+34*(.6-.594)))<1e-6)
  advance(5)
  assert.deepEqual(causes,[u.hero.skills[2][0]])
  assert.ok(g.fx.some(f=>f.kind==='yuHit'))
})

test('Vaulting Shot locks in each APK volley at takeoff and releases simultaneous bolts together',()=>{
  const volleys=[
    [594],[594,726],[594,660,726],[594,594,660,726],
    [528,594,594,660,726],[528,594,594,594,726,726]
  ]
  for(const [tier,times] of volleys.entries()){
    const {g,u,v,advance}=setup()
    u.bonus.speed=tier*40
    assert.ok(g.cast(u,2,aim))
    const cast=u.vault
    u.bonus.speed=0
    for(let tick=1;tick<=24;tick++){
      advance(1)
      const ms=tick*1000/30
      assert.equal(cast.fired,times.filter(t=>t<=ms).length)
      assert.equal(!!cast.impact,ms>=300)
      if(ms<50||ms===800)assert.equal(u.x,50)
      if(ms>=264&&ms<=400)assert.equal(u.x,v.x)
      assert.equal(!!u.vault,ms<800)
    }
    assert.equal(u.vaultSpeed,4.8)
  }
})
