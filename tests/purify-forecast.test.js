import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {commonSkills} from '../web/common.js'
import {controlStatus} from '../web/control.js'
import {startImpact} from '../web/defensive-actives.js'
import {advanceTime,tickRate} from '../web/match-clock.js'
import {purifyForecast} from '../web/purify-forecast.js'
import {beginPortal} from '../web/portal.js'

const hero=id=>heroes.find(h=>h.id===id)
const dt=1/tickRate
function arena(id=109,gap=7,defender=174){
  const g=new Match(hero(defender),{auto:false},null,heroes,null,'Standard',null,hero(id))
  const [u,e]=g.heroes
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  Object.assign(u,{x:50,y:50,common:'cleanse',revealed:30})
  Object.assign(e,{x:50-gap,y:50,revealed:30})
  const step=(n=1)=>{while(n-->0)g.tick(dt)}
  const cast=i=>assert.ok(g.cast(e,i,{x:1,y:0,distance:gap}))
  return {g,u,e,step,cast}
}

for(const [name,id,slot,gap,wait,kind] of [
  ['targeted charm',109,1,7,8,'stun'],
  ['direct arrow',169,2,7,9,'stun'],
  ['prison',152,1,7,9,'freeze'],
  ['Impact',118,'impact',3,1,'freeze'],
  ['whirlwind',106,1,7,8,'knock-up'],
  ['mech slam',114,0,2,1,'knock-up'],
  ['landing',123,2,7,21,'knock-up'],
  ['claw',114,1,2,1,'stun'],
  ['time field',118,2,7,8,'silence'],
  ['charge',166,'charge',5,1,'silence']
])test(name+' forecasts the live contact tick and a manual cast prevents only the control',()=>{
  for(const use of [false,true]){
    const {g,u,e,cast,step}=arena(id,gap)
    if(slot==='impact')startImpact(g,e,false)
    else if(slot==='charge'){e.charge=5;g.attack(e,u)}
    else{
      cast(slot)
      if(id===114&&!slot)g.attack(e,u)
    }
    step(wait)
    const before={...u},caster={...e},seed=g.seed
    const plan=purifyForecast(g)
    assert.equal(plan?.kind,kind)
    assert.deepEqual(purifyForecast(g),plan)
    assert.deepEqual({...u},before)
    assert.deepEqual({...e},caster)
    assert.equal(g.seed,seed)
    if(use){
      assert.ok(g.useCommon(u))
      assert.equal(u.indomitable,advanceTime(g.time,commonSkills.cleanse.duration))
      assert.equal(purifyForecast(g),undefined)
    }
    step(Math.round((plan.at-g.time)*tickRate)-1)
    assert.equal(controlStatus(u,g.time),undefined)
    assert.equal(u.hp,before.hp)
    step()
    assert.equal(g.time,plan.at)
    // The landing launches for no damage, before a separate sweep.
    if(id===123)assert.equal(u.hp,before.hp)
    else assert.ok(u.hp<before.hp)
    assert.equal(controlStatus(u,g.time)?.[0],use?undefined:kind.replace('-','_'))
  }
})

function charm(defender){
  const scene=arena(109,7,defender)
  scene.cast(1)
  scene.step(8)
  return scene
}

test('windup, hidden caster and unavailable Purify give no forecast',()=>{
  const {g,u,e,cast,step}=arena()
  cast(1)
  assert.equal(purifyForecast(g),undefined)
  step(8)
  const plan=purifyForecast(g)
  assert.ok(plan)
  e.revealed=0
  e.hiddenUntil=2
  assert.equal(purifyForecast(g),undefined)
  e.hiddenUntil=0
  assert.deepEqual(purifyForecast(g),plan)
  for(const [o,key,value] of [
    [u,'common','heal'],[u,'commonReady',1],[u,'moonUntil',2],[u,'stun',2],[u,'silence',2],
    [u,'hp',0],[u,'teleportGuards',1],[g,'replay',true],[g,'botPlayer',true],
    [g,'winner',0],[g.settings,'shotWarnings',false]
  ]){
    const old=o[key]
    o[key]=value
    assert.equal(purifyForecast(g),undefined,key)
    o[key]=old
  }
  g.practice.guard.add(u)
  assert.equal(purifyForecast(g),undefined)
})

test('an unseen arrow, then a visible arrow intercepted by an ally, give no cue',()=>{
  const {g,u,e,cast,step}=arena(169,32)
  cast(2)
  step(34)
  assert.equal(g.concealed(e,u.team),false)
  assert.equal(purifyForecast(g),undefined)
  g.scout(u,g.sunArrows[0],3,1)
  assert.equal(purifyForecast(g)?.kind,'stun')
  const ally=Object.assign(g.makeHero(hero(166),u.team,1),{x:48,y:50})
  g.units.push(ally)
  g.heroes.push(ally)
  assert.equal(purifyForecast(g),undefined)
  step(30)
  assert.ok(ally.stun>g.time)
  assert.ok(!u.stun&&u.hp<u.max)
})

test('Recall must finish strictly before an incoming arrow to avoid the stun',()=>{
  for(const tied of [false,true]){
    const {g,u,cast,step}=arena(169)
    cast(2)
    step(9)
    const plan=purifyForecast(g)
    u.recall=advanceTime(plan.at,tied?0:-dt)
    assert.deepEqual(purifyForecast(g),tied?plan:undefined)
    step(9)
    assert.equal(u.stun>g.time,tied)
  }
})

test('a freeze on the final portal tick still lands, one tick later the hero has left',()=>{
  for(const tied of [true,false]){
    const {g,u,e,step,cast}=arena(152)
    g.time=90
    const {x,y}=g.sprite.spawn
    Object.assign(u,{x:x+2,y:y+2,revealed:100})
    Object.assign(e,{x:u.x-7,y:u.y,revealed:100})
    Object.assign(g.portal,{open:true,owner:u})
    g.sprite.deadUntil=150
    const tower=g.defenses.find(d=>d.team===u.team&&d.lane===1&&d.tier===2)
    assert.ok(beginPortal(g,u,tower))
    step(tied?54:55)
    cast(1)
    step(9)
    assert.deepEqual(purifyForecast(g),tied?{at:93,kind:'freeze'}:undefined)
    step(27)
    assert.equal(u.frozen>g.time,tied)
    assert.equal(u.teleportedAt===93,!tied)
  }
})

test('a released charm loses its lock on the first untargetable tick, even if protection ends before impact',()=>{
  for(const ticks of [1,2,14,15]){
    const {g,u,step}=charm()
    const plan=purifyForecast(g),hp=u.hp
    const lands=ticks===1
    u.untargetableUntil=advanceTime(g.time,ticks*dt)
    assert.deepEqual(purifyForecast(g),lands?plan:undefined)
    step()
    assert.equal(g.dajiShots.length,lands?1:0)
    step(Math.round((plan.at-g.time)*tickRate))
    assert.equal(u.hp<hp,lands)
    assert.equal(u.stun>g.time,lands)
  }
})

test('immunity expires on the contact tick, and a shield alone does not stop control',()=>{
  const {g,u,step}=charm()
  const plan=purifyForecast(g)
  for(const key of ['indomitable','invulnerable']){
    u[key]=plan.at+dt
    assert.equal(purifyForecast(g),undefined,key)
    u[key]=plan.at
    assert.deepEqual(purifyForecast(g),plan,key)
    u[key]=0
  }
  Object.assign(u,{hp:100,shield:500,shieldUntil:5})
  assert.deepEqual(purifyForecast(g),plan)
  step(Math.round((plan.at-g.time)*tickRate))
  assert.equal(u.hp,100)
  assert.ok(u.stun>g.time)
})

test('an earlier tower hit can break beam immunity before a charm, preserving other protection',()=>{
  for(const mode of ['break','purify','prior','tied']){
    const {g,u,e,cast,step}=arena(109,7,142)
    if(mode==='prior')u.indomitable=1
    assert.ok(g.cast(u,2,{x:1,y:0}))
    g.hurt(e,u,400,false,true)
    cast(1)
    step(8)
    const tower=g.defenses.find(d=>d.team&&d.tier===3)
    // At equal times the charm resolves before the tower bolt.
    Object.assign(tower,{x:u.x-(mode==='tied'?2.5:1),y:u.y})
    g.attack(tower,u)
    const before={...u}
    const plan=purifyForecast(g)
    assert.deepEqual(plan,mode==='break'||mode==='purify'?{at:22/tickRate,kind:'stun'}:undefined)
    assert.deepEqual({...u},before)
    if(mode==='purify')assert.ok(g.useCommon(u))
    step(14)
    assert.equal(u.shield,0)
    assert.equal(u.stun>g.time,mode==='break')
    assert.equal(u.beam>g.time,mode!=='break')
  }
})

test('a beam-breaking hit applies silence after damage but attempts a stun before damage',()=>{
  for(const [id,tick] of [[166,9],[118,20],[109,22]])for(const use of [false,true]){
    const {g,u,e,cast,step}=arena(id,id===166?5:7,142)
    assert.ok(g.cast(u,2,{x:1,y:0}))
    g.hurt(e,u,750,false,true)
    if(id===166){e.charge=5;g.attack(e,u);step()}
    else{cast(id===118?2:1);step(8)}
    assert.deepEqual(purifyForecast(g),id===109?undefined:{at:tick/tickRate,kind:'silence'})
    if(use)assert.ok(g.useCommon(u))
    step(tick-Math.round(g.time*tickRate))
    assert.equal(u.shield,0)
    assert.equal(controlStatus(u,g.time)?.[0],!use&&id!==109?'silence':undefined)
  }
})

test('Shroud consumes a charm and physical immunity blocks a charging strike',()=>{
  const {g,u,step}=charm(167)
  assert.ok(purifyForecast(g))
  assert.ok(g.cast(u,0))
  assert.equal(purifyForecast(g),undefined)
  step(14)
  assert.ok(!u.shroud&&u.hp===u.max&&!u.stun)
  const other=arena(166,5)
  other.e.charge=5
  other.g.attack(other.e,other.u)
  assert.equal(purifyForecast(other.g).kind,'silence')
  other.u.immune=1
  assert.equal(purifyForecast(other.g),undefined)
  other.step(9)
  assert.ok(!other.u.silence&&other.u.hp===other.u.max)
})

test('an attached bomb takes precedence over a preventable silence',()=>{
  const {g,u,cast,step}=arena(118)
  cast(0)
  for(let i=0;i<30&&!u.bomb;i++)step()
  const bomb=u.bomb
  assert.ok(bomb)
  cast(2)
  step(8)
  assert.equal(purifyForecast(g),undefined)
  assert.equal(u.bomb,bomb)
  assert.ok(!u.commonReady)
  step(12)
  assert.ok(u.silence>g.time&&u.bomb===bomb)
})

test('a lethal hit or losing the Ice Armor trigger must not suggest spending Purify',()=>{
  for(const iceArmor of [false,true])for(const use of [false,true]){
    const {g,u,step}=charm()
    Object.assign(u,{hp:100,iceArmor})
    assert.equal(purifyForecast(g),undefined)
    assert.ok(!u.iceReady&&!u.iceBarrier)
    if(use)assert.ok(g.useCommon(u))
    step(14)
    assert.equal(u.hp,iceArmor&&!use?100:0)
  }
})

test('Mana Shield clears a stun on impact but a silence applied after damage still lands',()=>{
  for(const silence of [false,true]){
    const {g,u,cast,step}=arena(silence?118:109)
    cast(silence?2:1)
    step(8)
    Object.assign(u,{hp:u.max*.3+20,magicItems:new Set([1227])})
    assert.equal(purifyForecast(g)?.kind,silence?'silence':undefined)
    assert.ok(!u.manaShield&&!u.manaShieldReady)
    step(silence?12:14)
    assert.ok(u.manaShield>0)
    assert.equal(controlStatus(u,g.time)?.[0],silence?'silence':undefined)
  }
})

test('a second hit can clear control on the same tick or make the volley lethal',()=>{
  for(const [gap,mana,expected] of [[2.5,true,false],[2.6,true,true],[4,false,false]]){
    const {g,u,step}=charm()
    if(mana)Object.assign(u,{hp:u.max*.3+350,magicItems:new Set([1227])})
    else u.hp=600
    const d=g.defenses.find(d=>d.team&&d.tier===3)
    Object.assign(d,{x:u.x-gap,y:u.y})
    g.attack(d,u)
    assert.equal(!!purifyForecast(g),expected)
    step(14)
    assert.equal(u.stun>g.time,gap!==2.5)
    step(4)
    assert.equal(!!u.hp,mana)
  }
})
