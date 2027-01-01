import {capeTick} from '../web/blazing-cape.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {purchase,sell,indexOf,refreshGear} from '../web/equipment.js'
import {lastHitDamage} from '../web/strikes.js'
import {restore} from '../web/kits.js'
import {clearSlows} from '../web/traits.js'
import {defenseTick} from '../web/defense-items.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
function duel(...ids){
  const g=new Match(heroes.find(h=>h.id===169)),p=g.player,e=g.heroes[5]
  g.bot=g.defend=()=>{};g.wave=Infinity
  Object.assign(p,{x:50,y:50,gold:50000})
  Object.assign(e,{x:52,y:50,max:20000,hp:20000,hero:heroes[0]})
  for(const id of ids)assert.ok(purchase(p,indexOf(id)))
  return {g,p,e}
}

test('Blazing Cape burns once a second, doubles against minions and cuts healing without stacking',()=>{
  const {g,p,e}=duel(1331,1331)
  const minion=g.add(1,'minion',{x:51,y:50},5000,0,0)
  g.time=.9
  capeTick(g,p,.9)
  assert.equal(e.hp,e.max)
  g.time=1
  capeTick(g,p,.1)
  near(e.max-e.hp,.015*p.max)
  near(5000-minion.hp,.03*p.max)
  near(restore(g,e,100),65)
  e.wounded=3
  near(restore(g,e,20),2)
  g.time=4
  near(restore(g,e,5),5)
})

test('Platemail increases max HP once, recovers faster outside combat and removes its bonus on sale',()=>{
  const {g,p,e}=duel(1332)
  assert.equal(p.max,Math.round((p.hero.hp+1800)*1.04))
  g.hurt(e,p,1000,false,true)
  const hp=p.hp
  g.time=1;defenseTick(g,p,1)
  near(p.hp-hp,.005*p.max)
  g.time=4;defenseTick(g,p,1)
  near(p.hp-hp,.015*p.max)
  sell(p,0)
  assert.equal(p.max,p.hero.hp)
  assert.ok(p.hp<=p.max)
})

test('Cold Steel slows each attacker separately and cleansing does not reset the item cooldown',()=>{
  const {g,p,e}=duel(1333)
  g.hurt(e,p,1)
  g.hurt(g.heroes[6],p,1)
  assert.equal(g.heroes[6].coldUntil,2.5)
  const x=e.x
  g.walk(e,{x:1,y:0},.1)
  near(e.x-x,e.speed*.0925)
  g.attack(e,p)
  near(e.next,1/.95) // +10% growth minus 20 points leaves a protected −5%
  clearSlows(e)
  g.time=2
  g.hurt(e,p,1)
  assert.equal(e.coldUntil,0)
  g.time=3
  g.hurt(e,p,1)
  assert.equal(e.coldUntil,5.5)
})

test('Bloodline uses missing HP before each heal including wounded healing',()=>{
  const {g,p}=duel(1334)
  p.hp=.5*p.max
  near(restore(g,p,100),125)
  p.wounded=1
  near(restore(g,p,100),12)
})

test('Mist Veil converts defense and absorbs only magic, without a free refresh on repurchase',()=>{
  const {g,p,e}=duel(1335)
  assert.equal(p.bonus.armor,45)
  g.hurt(e,p,300,true)
  near(p.hp,p.max)
  near(p.veil,277)
  g.hurt(e,p,645)
  near(p.max-p.hp,600)
  g.hurt(e,p,100,false,true)
  near(p.veil,277)
  refreshGear(p)
  assert.equal(p.bonus.armor,45)
  sell(p,0)
  assert.equal(p.veil,0)
  purchase(p,indexOf(1335))
  g.tick(.05)
  assert.equal(p.veil,0)
  g.time=15
  defenseTick(g,p,.1)
  near(p.veil,477)
})

test('Frost Shock triggers on a single large HP loss, respects shields and cannot chain continuously',()=>{
  const {g,p,e}=duel(1336)
  p.shield=p.max;p.shieldUntil=5
  g.hurt(e,p,p.max*.2,false,true)
  assert.ok(!p.shockReady)
  p.shield=0
  g.hurt(e,p,p.hp*.12,false,true)
  for(let i=0;i<3;i++)g.tick(1/30)
  assert.equal(e.hp,e.max)
  g.tick(1/30)
  near(e.max-e.hp,130)
  assert.equal(e.shockUntil,64/30)
  g.hurt(e,p,p.hp*.12,false,true)
  g.tick(.01)
  near(e.max-e.hp,130)
  const bursts=g.fx.filter(f=>f.frostItem==='shock')
  assert.equal(bursts.length,1)
  assert.equal(bursts[0].r,3)
  assert.deepEqual(bursts[0].p,{x:e.x,y:e.y})
})

test('Fearless gains two stacks per hero hit and increases outgoing damage and speed for three seconds',()=>{
  const {g,p,e}=duel(1338)
  const minion=g.add(1,'minion',{x:51,y:50},5000,0,0)
  const base=lastHitDamage(g,minion)
  for(let i=0;i<6;i++)g.hurt(e,p,10)
  near(lastHitDamage(g,minion),base*1.1)
  assert.equal(p.fearless,10)
  const x=p.x
  g.walk(p,{x:1,y:0},.1)
  near(p.x-x,p.speed*.11)
  near(g.hurt(p,e,100),110)
  g.time=3
  near(g.hurt(p,e,100),100)
})

test('Longnight Guardian tracks a rolling damage window and heals over three seconds',()=>{
  const {g,p,e}=duel(1347)
  const hit=()=>g.hurt(e,p,p.max*.16,false,true)
  hit()
  g.time=3.1;hit()
  assert.ok(!p.guardHeal)
  g.time=4;hit()
  assert.equal(p.guardReady,11)
  const before=p.hp
  for(let i=0;i<7;i++){g.time+=.5;defenseTick(g,p,.5)}
  near(p.hp-before,320+.08*p.max)
  assert.equal(p.guardHeal,null)
  hit();hit()
  assert.ok(!p.guardHeal)
})
