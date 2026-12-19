import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {purchase,indexOf,quote,sell,refreshGear,recommend} from '../web/equipment.js'
import {windSpeed} from '../web/boots.js'
import {weaponRoll,weaponHit} from '../web/weapons.js'

function setup(id,hero=142){
  const g=new Match(heroes.find(h=>h.id===hero)),p=g.player,e=g.heroes[5]
  g.bot=g.defend=()=>{};g.wave=Infinity
  Object.assign(p,{x:50,y:50,gold:50000})
  Object.assign(e,{x:51,y:50})
  assert.ok(purchase(p,indexOf(id)))
  return {g,p,e}
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)

test('free switches require five minutes, preserve gold and never hijack quick buy',()=>{
  const {p}=setup(1426)
  for(let n=0;n<5;n++)assert.ok(purchase(p,1))
  p.gold=0;p.swapReady=900;p.roamClock=299
  const i=indexOf(1423)
  assert.equal(quote(p,i).swapWait,1)
  assert.equal(purchase(p,i),false)
  p.roamClock++
  assert.equal(recommend(p,[1423]),null)
  assert.ok(purchase(p,i))
  assert.equal(p.bag[0],i)
  assert.deepEqual([p.gold,p.bag.length,p.swapReady,p.bootReady,p.boots],[0,6,900,600,1423])
  assert.equal(purchase(p,indexOf(1426)),false)
})
test('Sanctuary mitigates physical damage and leaves true damage intact',()=>{
  const {g,p,e}=setup(1421)
  p.baseDefense=null;p.bonus={}
  g.hurt(e,p,100)
  near(p.max-p.hp,94)
  g.hurt(e,p,100,false,true)
  near(p.max-p.hp,194)
})
test('Resistance shortens the common stun and its slow',()=>{
  const {g,p,e}=setup(1422)
  e.common='stun'
  assert.ok(g.useCommon(e))
  near(p.stun,.75*.75)
  near(p.slow,.75)
})
test('Tranquility snapshots the level-scaled spell cooldown at cast',()=>{
  const {g,p}=setup(1423)
  p.common='sprint';p.level=15
  assert.ok(g.useCommon(p))
  assert.ok(sell(p,0))
  near(p.commonReady,72)
  near(p.commonDuration,72)
})
test('Arcane pierce scales with levels and mana regeneration stops on sale',()=>{
  const {g,p}=setup(1424)
  p.mana=0;g.tick(.1)
  near(p.mana,p.maxMana*.0005+.2)
  near(p.bonus.magicPierce,60)
  p.level=15;refreshGear(p)
  near(p.bonus.magicPierce,120)
  sell(p,0)
  assert.ok(!p.bonus.magicPierce)
  p.mana=0;g.tick(.1)
  near(p.mana,p.maxMana*.0005)
})
test('Dexterity recovers once per attack across multiple hits',()=>{
  for(const [hero,amount] of [[166,20],[174,30]]){
    const {g,p,e}=setup(1425,hero)
    p.hp-=200
    const roll=weaponRoll(p,g.time)
    weaponHit(g,p,e,roll);weaponHit(g,p,e,roll)
    near(p.max-p.hp,200-amount)
  }
})
test('Divine Wind resumes five seconds after the last hit',()=>{
  const {g,p,e}=setup(1426)
  near(windSpeed(p,0),35)
  g.hurt(p,e,50)
  near(windSpeed(p,4.99),0)
  p.level=15
  near(windSpeed(p,5),70)
})
