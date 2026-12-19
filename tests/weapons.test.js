import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {purchase,sell,indexOf,items,refreshGear} from '../web/equipment.js'
import {weaponTick,weaponDamage,weapons,armSword} from '../web/weapons.js'
import {strike,lastHitDamage} from '../web/strikes.js'
import {restore} from '../web/kits.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
function duel(id,...gear){
  const g=new Match(heroes.find(h=>h.id===id)),p=g.player,e=g.heroes[5]
  g.bot=g.defend=()=>{};g.wave=Infinity
  Object.assign(p,{x:50,y:50,gold:50000,ranks:[1,1,1]})
  Object.assign(e,{x:52,y:50,hp:20000,max:20000,hero:heroes[0],shield:0,bonus:{},invulnerable:0})
  for(const i of gear)assert.ok(purchase(p,indexOf(i)))
  return {g,p,e}
}

test('advanced weapons retain the physical shop category and disjoint catalogue slots',()=>{
  assert.equal(new Set(items.map(i=>i.id)).size,items.length)
  for(const [id] of weapons)assert.equal(items[indexOf(id)].category,'Physical')
})

test('Eternity Blade scales from critical rate once, including Wukong’s passive',()=>{
  const {g,p,e}=duel(166,1133)
  p.critCharge=80
  near(strike(g,p,e,100).power,230)
  purchase(p,indexOf(1133));purchase(p,indexOf(1133))
  near(strike(g,p,e,100).power,250)
  refreshGear(p)
  assert.equal(p.bonus.critDamage,50)
  const w=duel(167,1133)
  w.p.critCharge=60
  near(strike(w.g,w.p,w.e,100).power,190)
})

test('Axe and Daybreaker apply flat pierce before percent, with ranged and melee values',()=>{
  for(const id of [166,169]){
    const {g,p,e}=duel(id,1137,1155)
    e.bonus.armor=390
    const rate=id===166?.15:.3
    near(g.hurt(p,e,600),360000/(600+300*(1-rate)))
    assert.equal(weaponDamage(p,e,0).physical,id===166?25:50)
    p.level=15;refreshGear(p)
    assert.equal(p.bonus.physicalPierce,180)
  }
})

test('Demonsbane converts attack before Mist Veil and Siege Breaker checks current HP',()=>{
  const {g,p,e}=duel(166,1125,1335,1138)
  const bonus=Math.min(250,Math.floor(p.atk/2))
  near(p.bonus.resist,450+bonus)
  near(p.bonus.armor,Math.round((450+bonus)*.15))
  e.hp=e.max/2
  near(g.hurt(p,e,100),100)
  near(g.hurt(p,e,100),130)
  near(g.hurt(p,e,100,true),130)
  near(g.hurt(p,e,100,false,true),100)
})

test('Doomsday uses bonus HP and Master Sword cannot empower an arrow already flying',()=>{
  const {g,p,e}=duel(169,1126,1134)
  e.bonus.health=1000
  const base=p.atk
  g.attack(p,e)
  armSword(p,0)
  g.tick(.4)
  near(e.max-e.hp,base+150)
  assert.ok(p.master)
  g.time=1
  g.attack(p,e)
  g.tick(.4)
  near(e.max-e.hp,2*base+300+.8*base)
  assert.equal(p.master,null)
  armSword(p,2)
  assert.equal(p.master,null)
})

test('Spark hits once per volley, chains on the third and never chains twice into one target',()=>{
  const {g,p,e}=duel(169,1135)
  const other=g.add(1,'minion',{x:53,y:50},5000,0,0)
  p.multi=10;p.chastiseUntil=10;p.chastise=3
  for(let i=0;i<3;i++){
    const hp=e.hp,second=other.hp
    g.attack(p,e)
    const [main,side]=g.shots
    g.tick(.4)
    near(hp-e.hp,main.damage+40+(i===2?160:0))
    near(second-other.hp,side.damage+(i===2?160:0))
    assert.equal(p.sparks,(i+1)%3)
    g.time=p.next
  }
})

test('multi-hit hero attacks count as one basic attack for Spark',()=>{
  for(const id of [538,114,110,112,537,152]){
    const {g,p,e}=duel(id,1135)
    if(id===538){p.willUntil=4;p.stacks=1}
    if(id===114)p.slam=4
    if(id===112)p.barrage=true
    if(id===152)p.hits=2
    g.attack(p,e)
    for(let i=0;i<35;i++)g.tick(1/30)
    assert.equal(p.sparks,1,p.hero.name)
  }
})

test('last-hit preview includes charged weapons without consuming the charge',()=>{
  const {g,p}=duel(166,1135,1126,1134)
  const v=g.add(1,'minion',{x:52,y:50},5000,0,0)
  p.sparks=2
  armSword(p,0)
  const predicted=lastHitDamage(g,v)
  near(predicted,p.atk*1.8+80+40+160)
  assert.equal(p.sparks,2)
  assert.ok(p.master)
  g.attack(p,v);g.tick(.2)
  near(v.max-v.hp,predicted)
})

test('Destiny prevents lethal damage before Sanctuary, and selling cannot refresh its cooldown',()=>{
  const {g,p,e}=duel(169,1127,1337)
  weaponTick(g,p,250)
  g.hurt(e,p,1e6,false,true)
  assert.equal(p.hp,1)
  assert.equal(p.curtainUntil,1.25)
  assert.equal(p.curtainReady,120)
  assert.ok(!p.sanctuary)
  g.hurt(e,p,1e6,false,true)
  assert.equal(p.hp,1)
  sell(p,0);purchase(p,indexOf(1127))
  assert.equal(p.curtainAge,0)
  g.time=1.26
  g.hurt(e,p,1e6,false,true)
  assert.ok(p.sanctuary)
})

test('Mortal Punisher reduces healing and restores health over five seconds below 30%',()=>{
  const {g,p,e}=duel(166,11210)
  g.hurt(p,e,200)
  near(restore(g,e,100),65)
  g.hurt(e,p,p.max*.75,false,true)
  const start=p.hp
  for(let i=0;i<6;i++){g.time++;weaponTick(g,p,1)}
  near(p.hp-start,375)
  assert.equal(p.punisherReady,20)
  assert.equal(p.punisherHeal,null)
  near(restore(g,e,100),100)
})
