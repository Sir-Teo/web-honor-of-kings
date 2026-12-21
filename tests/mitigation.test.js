import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {defense,flatPierce,percentPierce} from '../web/mitigation.js'

function duel(){
  const g=new Match(heroes.find(h=>h.id===123))
  const u=g.player,v=g.heroes[5]
  Object.assign(v,{hp:20000,max:20000,baseDefense:{armor:600,resist:600},shield:0})
  return {g,u,v}
}

test('Lu Bu applies his passive to his own attacks and skills, leaving gear effects physical or magical',()=>{
  const {g,u,v}=duel()
  const hit=(magic,secondary)=>g.hurt(u,v,990,magic,false,secondary,secondary?'Weapon damage':'Basic attack')
  assert.equal(hit(false,false),600)
  assert.equal(hit(true,false),495)
  for(const enchanted of [false,true]){
    u.enchant=enchanted?5:0
    assert.equal(hit(false,true),495)
    assert.equal(hit(true,true),495)
  }
  assert.equal(hit(false,false),990)
  assert.equal(g.hurt(u,v,500,false,false,false,u.hero.skills[1][0]),500)
  assert.equal(g.hurt(u,v,500,true,false,true,'Spark'),250)
  assert.equal(g.hurt(u,v,500,false,true,true,'Countersiege'),500)
  v.immune=10
  assert.equal(hit(false,true),undefined)
  assert.equal(hit(false,false),990)
})

test('Guardian, Tune, the halberd ring and Captivate share defense totals with received damage',()=>{
  const {g,u,v}=duel()
  Object.assign(v,{x:0,y:0,arena:{center:{x:5.3,y:0},until:3,defense:150},
    auraDefense:36,ward:215,wardEnd:1,bonus:{armor:40,resist:25},
    stacksMagic:3,resistPerStack:72,captivated:2})
  assert.equal(defense(v,0,false),1041)
  assert.equal(defense(v,0,true),810)
  assert.equal(g.hurt(u,v,1410,true),600)
  assert.equal(g.hurt(u,v,1641,false,false,true),600)
  assert.equal(defense(v,1,true),595)
  assert.equal(defense(v,2,true),811)
  v.x=-.01
  assert.equal(defense(v,2,true),661)
  v.x=0
  assert.equal(defense(v,3,false),676)
})

test('Purge stacks and equipment affect the appropriate resistance before percentage penetration',()=>{
  const {g,u,v}=duel()
  Object.assign(u,{level:15,purgeUntil:1,purgeStacks:2,bonus:{physicalPierce:100,magicPierce:20,penetration:45,pierce:30}})
  assert.equal(flatPierce(u,0,true),100)
  assert.equal(flatPierce(u,1,true),20)
  assert.equal(percentPierce(u,0,true),45)
  assert.equal(percentPierce(u,0,false),35)
  assert.equal(percentPierce(u,0,false,true),30)
  assert.equal(g.hurt(u,v,875,true),600)
  assert.equal(g.hurt(u,v,925),600)
  assert.equal(g.hurt(u,v,950,false,false,true),600)
})
