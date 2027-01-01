import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {shieldTotal} from '../web/kits.js'
import {controlDuration} from '../web/boots.js'
import {disable} from '../web/rewards.js'
import {selectActive,useActive} from '../web/active-items.js'
import {autoBuy,indexOf,items,purchase,quote,sell} from '../web/equipment.js'
import {open,travel} from '../web/nav.js'
import {weaponDamage,weaponRoll,weaponHit} from '../web/weapons.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
function setup(id,hero=109){
  const g=new Match(heroes.find(h=>h.id===hero))
  // Keep the dash corridor outside tower protection for base damage checks.
  g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3).hp=0
  const p=g.player,[a,b]=g.heroes.slice(5)
  g.bot=g.defend=()=>{};g.wave=Infinity
  Object.assign(p,{x:50,y:50,gold:50000,roamClock:1200})
  for(const v of [a,b])Object.assign(v,{hero:p.hero,x:v===a?52:53,y:50,hp:20000,max:20000,shield:0,bonus:{},exposed:100})
  assert.ok(purchase(p,indexOf(id)))
  return {g,p,a,b}
}

// At these match times, adding 75 as a float lands just past tick 15365.
test('active items accept a press on the tick the timer clears',()=>{
  for(const id of [1239,11311,1141,1328,1341,1327,1161]){
    const {g,p}=setup(id)
    g.time=13115/30
    assert.ok(useActive(g,p))
    g.time=15364/30
    assert.equal(useActive(g,p),false)
    g.time=15365/30
    assert.ok(useActive(g,p),'item '+id)
  }
})

test('Moonguard releases Recall and Recovery after exactly 45 ticks',()=>{
  const {g,p}=setup(1239)
  g.time=15320/30
  assert.ok(useActive(g,p))
  g.time=15364/30
  assert.equal(g.canRecover(p),false)
  assert.equal(g.canRecall(p),false)
  g.time=15365/30
  assert.ok(g.canRecover(p))
  assert.ok(g.toggleRecall(p))
})

test('Pearl upgrades credit both parts and keep the original ability cooldown',()=>{
  for(const [base,upgrade,price] of [[11311,1157,340],[1141,1156,420],[1328,1350,370],[1341,1351,360]]){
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
    assert.equal(items[i].category,[1328,1341].includes(base)?'Defense':'Physical')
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
  // Two 7.5% bonuses plus 40% active give 596.75 before attenuation.
  near(p.x-x,.05*5.70875)
  weaponHit(g,p,a,weaponRoll(p,0))
  near(b.max-b.hp,0)
})

test('fighters, marksmen and roaming tanks complete their build before upgrading at twenty minutes',()=>{
  for(const [id,base,upgrade] of [[117,11311,1157],[123,11311,1157],[537,1141,1156],[169,1141,1156],[105,1341,1351],[114,1328,1350],[129,11311,1157],[193,11311,1157]]){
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

test('Blood Fury converts a snapshot of HP at the same rate across frame sizes',()=>{
  for(const frames of [1,10,60]){
    const {g,p,a}=setup(1328)
    const hp=p.hp=p.max*.8
    assert.ok(useActive(g,p))
    for(let i=0;i<frames;i++)g.tick(1/frames)
    near(p.hp,hp*.925)
    near(shieldTotal(p,g.time),p.max*.1)
    g.hurt(a,p,120,false,true)
    g.tick(1)
    near(shieldTotal(p,g.time),p.max*.2-120)
    near(p.hp,hp*.85)
    g.tick(2.01)
    near(p.hp,hp*.7)
    assert.equal(shieldTotal(p,g.time),0)
    assert.equal(p.bloodConversion,null)
  }
})
test('Phantom hits immediately and four more times, caps monster damage and cannot pay lethal HP',()=>{
  const {g,p,b}=setup(1350)
  p.max=8000;p.hp=4000
  const hits=[]
  b.buff='azure'
  g.hurt=(u,v,n,magic,pure,secondary,cause)=>{
    if(cause==='Blood Fury')hits.push([v===b?'monster':'hero',n])
  }
  assert.ok(useActive(g,p))
  assert.deepEqual(hits,[['hero',320],['monster',200]])
  p.hp=20
  g.tick(2)
  near(p.hp,1)
  near(shieldTotal(p,g.time),2000)
  g.tick(2.1)
  near(p.hp,1)
  assert.equal(hits.filter(([k,n])=>k==='hero'&&n===320).length,5)
  assert.equal(hits.filter(([k,n])=>k==='monster'&&n===200).length,5)
})
test('Apoplexy damage uses max HP and the low-health bonus only once per swing',()=>{
  for(const [id,factor] of [[1328,1.25],[1350,1.375]]){
    const {g,p,a}=setup(id)
    near(weaponDamage(p,a,0).physical,.015*p.max)
    p.hp=p.max*.49
    const roll=weaponRoll(p,0)
    weaponHit(g,p,a,roll);weaponHit(g,p,a,roll)
    near(a.max-a.hp,.015*p.max*factor)
  }
})
test('Ice Armor only triggers on hard control and does not replace hero shields',()=>{
  const {g,p,a}=setup(1341)
  near(controlDuration(p,0),.9)
  disable(g,a,p,1,'silence')
  assert.equal(shieldTotal(p,0),0)
  disable(g,a,p,1)
  const ice=p.max*.1
  p.shield=100
  near(shieldTotal(p,0),ice+100)
  g.hurt(a,p,50,false,true)
  disable(g,a,p,2)
  near(shieldTotal(p,0),ice+50)
  near(shieldTotal(p,5),100)
  g.time=15
  disable(g,a,p,16)
  near(shieldTotal(p,15),ice+100)
})
test('Impact follows the caster and rechecks range and immunity at detonation',()=>{
  const {g,p,a,b}=setup(1341)
  b.x=55
  assert.ok(useActive(g,p))
  near(a.impactRate,.3)
  assert.ok(!b.impactSlow)
  p.x=54;a.x=49
  g.tick(.5)
  assert.equal(p.impactField.warning.p.x,54)
  assert.ok(!b.impactSlow)
  near(a.impactSlow,.75)
  g.tick(.25)
  assert.ok(!a.frozen)
  near(b.frozen,1.5)
  near(b.stun,1.5)
  near(b.max-b.hp,100)
  assert.equal(p.impactField,null)
})
test('Winter expands Impact while control-immune enemies still take damage',()=>{
  const {g,p,a,b}=setup(1351)
  a.x=55.9;b.indomitable=3
  assert.ok(useActive(g,p))
  near(a.impactRate,.9)
  g.tick(.75)
  near(a.frozen,1.5)
  assert.ok(!b.frozen)
  near(b.max-b.hp,100)
})
