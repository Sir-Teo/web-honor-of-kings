import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {purchase,sell,indexOf,items,refreshGear} from '../web/equipment.js'
import {magicItems,purgePierce,augurTick} from '../web/magic-items.js'
import {clearSlows} from '../web/traits.js'
import {restore} from '../web/kits.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
function duel(...gear){
  const g=new Match(heroes.find(h=>h.name==='Daji')),p=g.player,[e,b]=g.heroes.slice(5)
  g.bot=g.defend=()=>{};g.wave=Infinity
  Object.assign(p,{x:50,y:50,gold:50000})
  for(const v of [e,b])Object.assign(v,{x:v===e?52:53,y:50,hp:20000,max:20000,hero:p.hero,shield:0,bonus:{},invulnerable:0})
  for(const i of gear)assert.ok(purchase(p,indexOf(i)))
  const skill=(v=e)=>g.hurt(p,v,100,true,false,false,p.hero.skills[0][0])
  return {g,p,e,b,skill}
}

test('magic gear stays outside Roam and all recipes have creditable components',()=>{
  for(const [id] of magicItems){
    const item=items[indexOf(id)]
    assert.equal(item.category,'Magic')
    assert.equal(item.roam,null)
    assert.ok(item.recipe.reduce((sum,key)=>sum+items[indexOf(key)].price,0)<item.price)
  }
})
test('Echo splashes from the skill target only once during its cooldown',()=>{
  const {g,p,e,b,skill}=duel(1233)
  g.hurt(p,e,100)
  assert.equal(p.echoReady,undefined)
  skill();skill()
  g.tick(.02)
  near(e.hp,19700-140-.28*p.magic)
  near(b.hp,20000-140-.28*p.magic)
  assert.equal(p.echoReady,5)
})
test('Torment burns two targets independently without duplicating a burn on repeated hits',()=>{
  const {g,e,b,skill}=duel(1235)
  skill();skill();skill(b)
  for(let i=0;i<4;i++){
    g.time=i;g.tick(.02)
    near(e.hp,19800*.97**(i+1))
    near(b.hp,19900*.97**(i+1))
  }
})
test('Torment caps each monster tick and cannot follow a respawn',()=>{
  const {g,b,skill}=duel(1235)
  const e=g.units.find(v=>v.buff&&!v.boss)
  e.max=e.hp=20000
  Object.assign(g.player,e.spawn)
  skill(e);skill(b)
  b.life++
  g.tick(.02)
  near(e.hp,19700)
  near(b.hp,19900)
})
test('Frozen Breath stacks twice, can be cleansed and shares its bonus across targets',()=>{
  const {g,p,e,b,skill}=duel(1234)
  g.hurt(p,e,100);skill();skill();skill(b)
  near(e.freezeRate,.1)
  near(b.freezeRate,.05)
  clearSlows(e)
  assert.equal(e.freezeSlow,0)
  g.tick(.02)
  near(e.hp,19700-75-.15*p.magic)
  near(b.hp,19900)
})
test('Venomous Staff cuts recovery for 2.5 seconds',()=>{
  const {g,e,skill}=duel(12211)
  skill()
  near(restore(g,e,100),65)
  g.time=2.5
  near(restore(g,e,100),35)
})
test('Purge pierces on subsequent hits, caps at six and clears on sale',()=>{
  const {g,p,e,skill}=duel(1727)
  e.bonus.resist=120
  near(skill(),100*600/720)
  near(skill(),100*600/700)
  for(let i=0;i<8;i++)skill()
  near(purgePierce(p,0),120)
  near(purgePierce(p,4),0)
  sell(p,0)
  near(purgePierce(p,0),0)
})
test('Breakthrough and Augury include bonus health and amplified power after leveling',()=>{
  const {p}=duel(1244,1237,1232)
  p.level=15;refreshGear(p)
  near(p.magic,(130+140+210+40+36)*1.3)
  near(p.bonus.magicPierce,114)
  near(p.bonus.resist,Math.round(100+.1*p.magic))
  near(p.bonus.armor,p.bonus.resist)
})
test('Augur restores both resources on level up and repeats at level 15',()=>{
  const {g,p}=duel(1237)
  p.level=15;refreshGear(p)
  p.hp=p.max/2;p.mana=0
  augurTick(g,p,3,true)
  near(p.hp,p.max*.7)
  near(p.mana,p.maxMana*.2)
  g.time=45
  augurTick(g,p,3)
  near(p.hp,p.max*.9)
  near(p.mana,p.maxMana*.4)
})
test('Tomes convert lifesteal and power once and leave true damage intact',()=>{
  const {g,p,e}=duel(1240,1238)
  near(p.haste,.78)
  near(p.enlightenment,.025)
  near(g.hurt(p,e,100),102.5)
  near(g.hurt(e,p,100),97.5)
  near(g.hurt(e,p,100,false,true),100)
})

test('Holy Grail restores more health at full mana and Void Staff pierces 45%',()=>{
  const {g,p,e,skill}=duel(1226,1231)
  p.hp=p.max/2;p.mana=0
  g.tick(.02)
  near(p.mana,p.maxMana*.02*.02)
  const before=p.hp
  p.mana=p.maxMana
  g.tick(.02)
  near(p.hp-before,before-p.max/2+p.max*.005*.02)
  e.bonus.resist=600
  near(skill(),100/1.55)
})
