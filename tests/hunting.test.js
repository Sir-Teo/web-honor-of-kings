import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,items,purchase,sell,quote,buildFor,recommend,rewardHunt} from '../web/equipment.js'
import {smiteDamage,smiteTarget,smiteThreshold,smitePreview} from '../web/common.js'
function setup(){
  const g=new Match(heroes.find(h=>h.id===167)),p=g.player,m=g.camps[0]
  g.wave=Infinity;g.bot=()=>{};g.defend=()=>{}
  Object.assign(p,m.spawn,{gold:10000})
  Object.assign(m,{hp:m.max,next:99})
  return {g,p,m}
}
test('Only Smite can buy one jungle branch, and upgrading credits the current item',()=>{
  const {p}=setup()
  p.common='flash'
  assert.equal(purchase(p,indexOf(1511)),false)
  assert.ok(!buildFor(p.hero,null,p.common).some(id=>items[indexOf(id)].jungle))
  p.common='smite';p.gold=300
  assert.equal(recommend(p,buildFor(p.hero)).i,indexOf(1511))
  purchase(p,indexOf(1511))
  assert.equal(p.gold,50)
  p.gold=1910
  assert.equal(quote(p,indexOf(1523)).cost,450)
  purchase(p,indexOf(1523))
  assert.equal(purchase(p,indexOf(1521)),false)
  assert.ok(purchase(p,indexOf(1533)))
  assert.equal(p.gold,0)
  assert.deepEqual(p.bag,[indexOf(1533)])
})
test('Hunter refreshes without delaying ticks, never re-applies itself, and has no knife damage against heroes',()=>{
  const {g,p,m}=setup()
  purchase(p,indexOf(1511))
  g.hurt(p,m,10)
  g.tick(.4);g.hurt(p,m,10);g.tick(.1)
  assert.equal(m.hp,m.max-90)
  for(let i=0;i<20;i++)g.tick(.1)
  assert.equal(m.hp,m.max-300)
  assert.equal(m.hunters,null)
  g.hurt(p,g.heroes[5],10)
  assert.ok(!g.heroes[5].hunters)
})
test('Jungle defenses and bonus income apply to camp kills, and assists stack only in range',()=>{
  const {g,p,m}=setup()
  const [a,b]=g.heroes.slice(1)
  for(const u of [p,a,b]){
    Object.assign(u,p.spawn,{common:'smite',gold:1000})
    purchase(u,indexOf(1523))
  }
  Object.assign(p,m.spawn);Object.assign(a,m.spawn)
  g.hurt(m,p,100)
  assert.equal(p.max-p.hp,75)
  g.hurt(p,m,1e5)
  // Two nearby heroes share 80% of the base. Only the killer receives
  // the 50% last hit reward and tier-two jungle equipment multiplier.
  assert.equal(p.gold,406)
  assert.equal(p.xp,187)
  assert.equal(a.gold,354)
  assert.equal(a.xp,144)
  assert.equal(b.gold,300)
  assert.equal(b.xp,0)
  assert.deepEqual([p.hunts,a.hunts,b.hunts],[1,1,0])
  assert.equal(p.atk,p.hero.atk+28)
})
test('Reward stacks cap, transfer to final gear, and are removed on sale',()=>{
  for(const branch of [1,2,3]){
    const {p}=setup()
    purchase(p,indexOf(1520+branch))
    for(let i=0;i<20;i++)rewardHunt(p)
    assert.equal(p.hunts,15)
    purchase(p,indexOf(1530+branch))
    assert.equal(p.hunts,15)
    for(let i=0;i<20;i++)rewardHunt(p)
    assert.equal(p.hunts,25)
    assert.equal(p.bonus.cdr,[0,15,10,12.5][branch])
    if(branch===1)assert.equal(p.magic,280)
    if(branch===2)assert.equal(p.max,p.hero.hp+1950)
    if(branch===3)assert.equal(p.atk,p.hero.atk+165)
    sell(p,0)
    assert.equal(p.hunts,0)
    assert.equal(p.max,p.hero.hp)
    assert.equal(p.atk,p.hero.atk)
    assert.equal(p.magic,0)
  }
})
test('Smite scales by level and a directed cast can pick the farther monster',()=>{
  const {g,p,m}=setup()
  for(const [level,damage] of [[1,1500],[6,1750],[10,1950],[15,2200]]){
    p.level=level
    assert.equal(smiteDamage(p),damage)
  }
  const b=g.bosses[0],aim={x:1,y:0,distance:6}
  Object.assign(b,{x:p.x+6,y:p.y,hp:b.max})
  assert.equal(smiteTarget(g,p),m)
  assert.equal(smiteTarget(g,p,aim),b)
  p.primalUntil=60
  assert.equal(smiteThreshold(p,b,0),880)
  assert.ok(g.useCommon(p,aim))
  assert.equal(b.hp,b.max-880)
  assert.equal(m.hp,m.max)
})

test('Early jungle minion rewards require a last hit and the damage penalty ends at ten minutes',()=>{
  const {g,p}=setup(),ally=g.heroes[1]
  purchase(p,indexOf(1523))
  const minion=()=>g.add(1,'minion',p,500,0,1)
  const gold=p.gold
  g.hurt(ally,minion(),1e4)
  assert.equal(p.gold,gold)
  assert.equal(p.xp,0)
  g.hurt(p,minion(),1e4)
  assert.equal(p.gold,gold+31)
  assert.equal(p.xp,33)
  g.time=240
  g.hurt(ally,minion(),1e4)
  assert.equal(p.gold,gold+31+38)
  const m=minion()
  g.hurt(p,m,100)
  assert.equal(m.hp,425)
  g.time=600
  g.hurt(p,m,100)
  assert.equal(m.hp,325)
})
test('Upgraded Hunter scales with maximum health and ranged attackers deal half damage',()=>{
  for(const ranged of [true,false]){
    const {g,p,m}=setup()
    if(ranged)p.hero=heroes.find(h=>h.id===169)
    purchase(p,indexOf(1523))
    m.hp=1700
    g.hurt(p,m,100)
    g.tick(.5)
    const damage=(70+.0045*m.max)*(ranged?.5:1)
    assert.equal(m.hp,1600-damage)
    m.returning=true
    g.tick(.5)
    assert.equal(m.hunters,null)
  }
})

test('Hunting Knife upgrades Smite, keeps monster tap priority and allows a directed speed steal',()=>{
  const {g,p,m}=setup(),enemy=g.heroes[5]
  Object.assign(enemy,{x:p.x+3,y:p.y,revealed:60,boots:1422})
  const aim={x:1,y:0,distance:3}
  assert.equal(smiteTarget(g,p,aim),m)
  assert.ok(purchase(p,indexOf(1511)))
  assert.equal(smitePreview(g,p).damage,1600)
  assert.equal(smiteTarget(g,p),m)
  assert.equal(smitePreview(g,p,aim).damage,200)
  const hp=enemy.hp
  assert.ok(g.useCommon(p,aim))
  assert.equal(enemy.hp,hp-200)
  assert.equal(enemy.smiteSlow,1.5)
  assert.equal(p.smiteSpeed,2)
  assert.ok(!enemy.stun)
  assert.equal(m.hp,m.max)
  enemy.common='cleanse'
  assert.ok(g.useCommon(enemy))
  assert.equal(enemy.smiteSlow,0)
  assert.ok(sell(p,0))
  assert.equal(p.commonReady,30)
  g.time=30
  assert.equal(smitePreview(g,p,aim).damage,1500)
})

test('an explicit Smite Aura target must stay visible, vulnerable and in range without fallback',()=>{
  const {g,p,m}=setup(),enemy=g.heroes[5],aim={smiteUnit:enemy}
  purchase(p,indexOf(1523))
  p.level=15
  Object.assign(enemy,{x:p.x+6,y:p.y,hp:400,shield:11})
  assert.equal(smitePreview(g,p).damage,3000)
  assert.equal(smitePreview(g,p,aim).lethal,false)
  enemy.shield=10
  assert.equal(smitePreview(g,p,aim).lethal,true)
  for(const state of [{x:p.x+8},{x:p.x+6,invulnerable:1},{invulnerable:0,hiddenUntil:1}]){
    Object.assign(enemy,state)
    assert.equal(smitePreview(g,p,aim),null)
    assert.equal(g.useCommon(p,aim),false)
    assert.equal(p.commonReady,0)
    assert.equal(m.hp,m.max)
  }
})
