import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {selectActive,useActive} from '../web/active-items.js'
import {autoBuy,indexOf,items,purchase,quote,sell} from '../web/equipment.js'
import {open,travel} from '../web/nav.js'
import {weaponDamage,weaponRoll,weaponHit} from '../web/weapons.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
function setup(id,hero=109){
  const g=new Match(heroes.find(h=>h.id===hero))
  const p=g.player,[a,b]=g.heroes.slice(5)
  g.bot=g.defend=()=>{};g.wave=Infinity
  Object.assign(p,{x:50,y:50,gold:50000,roamClock:1200})
  for(const v of [a,b])Object.assign(v,{hero:p.hero,x:v===a?52:53,y:50,hp:20000,max:20000,shield:0,bonus:{},exposed:100})
  assert.ok(purchase(p,indexOf(id)))
  return {g,p,a,b}
}

test('Pearl upgrades credit both parts and keep the original ability cooldown',()=>{
  for(const [base,upgrade,price] of [[11311,1157,340],[1141,1156,420]]){
    const {g,p}=setup(base)
    const i=indexOf(upgrade)
    assert.ok(useActive(g,p))
    p.roamClock=0
    assert.equal(quote(p,i).locked,true)
    p.roamClock=1200
    assert.ok(purchase(p,indexOf(1349)))
    p.roamClock=0
    assert.equal(quote(p,i).cost,price)
    assert.ok(purchase(p,i))
    assert.deepEqual(p.bag,[i])
    assert.equal(p.activeItem,upgrade)
    assert.equal(items[i].category,'Physical')
    assert.ok(!useActive(g,p))
    g.time=75
    assert.ok(useActive(g,p))
  }
})

test('shop bindings preserve independent cooldowns and fall back on sale',()=>{
  const {g,p}=setup(1239)
  purchase(p,indexOf(11311))
  assert.equal(p.activeItem,1239)
  assert.ok(!selectActive(p,1141))
  assert.ok(selectActive(p,11311))
  assert.ok(useActive(g,p))
  assert.equal(p.skyReady,75)
  sell(p,1)
  assert.equal(p.activeItem,1239)
  assert.ok(useActive(g,p))
  sell(p,0)
  assert.ok(!useActive(g,p))
})

test('Maim only reduces the first skill target’s damage and Dispel excludes true damage',()=>{
  const {g,p,a,b}=setup(11311)
  const hit=v=>g.hurt(p,v,10,false,false,false,p.hero.skills[0][0])
  hit(a);hit(b)
  assert.equal(a.maimSlow,3)
  assert.ok(!b.maimSlow)
  p.bonus={};p.baseDefense=null
  g.hurt(a,p,100)
  near(p.max-p.hp,80)
  assert.ok(useActive(g,p))
  g.hurt(a,p,100)
  g.hurt(b,p,100)
  g.hurt(a,p,100,false,true)
  near(p.max-p.hp,80+56+70+100)
  g.time=3
  g.hurt(a,p,100)
  near(p.max-p.hp,406)
  g.time=8
  hit(b)
  assert.equal(b.maimSlow,11)
})

test('Sky Dome cleanses control, refreshes on a kill and exits blocked terrain safely',()=>{
  const {g,p,a}=setup(1157)
  Object.assign(p,{stun:5,silence:6,slow:7,petrifiedUntil:5})
  const east={x:1,y:0}
  for(let n=0;n<1300&&open(p.x+.04,p.y);n++)travel(p,east,.04)
  const start=p.x
  assert.ok(useActive(g,p))
  assert.deepEqual([p.stun,p.silence,p.slow,p.petrifiedUntil],[0,0,0,0])
  g.time=2
  g.hurt(p,a,30000,false,true)
  near(p.skyUntil,5)
  g.walk(p,east,.005)
  assert.ok(p.x>start&&!open(p.x,p.y))
  g.time=5
  g.tick(.01)
  assert.ok(open(p.x,p.y))
  assert.ok(!p.skyLanding)
})

test('Daybreak extends ranged targeting and Sunpool strikes only one nearby enemy',()=>{
  const {g,p,a,b}=setup(1156)
  a.x=p.x+p.range+1
  b.x=a.x+1
  g.input.attack=true
  g.playerActions(.01)
  assert.ok(!g.input.focus)
  assert.ok(useActive(g,p))
  g.playerActions(.01)
  assert.ok(g.input.focus===a)
  const roll=p.weaponRoll
  weaponHit(g,p,a,roll);weaponHit(g,p,a,roll)
  near(a.max-a.hp,50)
  near(b.max-b.hp,.3*p.atk)
  g.time=5
  g.playerActions(.01)
  assert.ok(!g.input.focus)
})

test('melee Sunpool grants speed and Precision without extra hits or duplicate Precision',()=>{
  const {g,p,a,b}=setup(1156,166)
  purchase(p,indexOf(1141))
  assert.equal(weaponDamage(p,a,0).physical,25)
  assert.ok(useActive(g,p))
  const x=p.x
  g.walk(p,{x:1,y:0},.05)
  near(p.x-x,.05*p.speed*1.4)
  weaponHit(g,p,a,weaponRoll(p,0))
  near(b.max-b.hp,0)
})

test('fighters and marksmen complete their build before upgrading at twenty minutes',()=>{
  for(const [id,base,upgrade] of [[166,11311,1157],[169,1141,1156]]){
    const p=new Match(heroes.find(h=>h.id===id)).player
    p.gold=50000
    for(let n=0;n<20;n++)autoBuy(p)
    assert.equal(p.activeItem,base)
    assert.equal(p.bag.length,6)
    p.roamClock=1200
    autoBuy(p)
    assert.equal(p.activeItem,upgrade)
    assert.equal(p.bag.length,6)
  }
})
