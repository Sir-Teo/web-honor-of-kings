import test from 'node:test'
import assert from 'node:assert/strict'
import {arcana,bonuses,colors,count,pageFor,preset,presets,summary} from '../web/arcana.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {purchase,sell,indexOf} from '../web/equipment.js'

test('level five pages have 10 slots per color and all 30 stones have labeled bonuses',()=>{
  assert.equal(arcana.length,30)
  for(const [,stats] of arcana)assert.ok(summary(stats).every(([name,value])=>name&&value.startsWith('+')))
  for(const name of Object.keys(presets)){
    const page=preset(name)
    assert.deepEqual(colors.map((_,i)=>count(page,i)),[10,10,10])
  }
  assert.deepEqual(bonuses(preset('Physical')),{attack:29,physicalPierce:100,speed:10,swift:10})
  assert.deepEqual(bonuses(preset('Magic')),{magic:42,magicPierce:88,speed:16,swift:10})
})
test('invalid or overfull pages fall back to a full recommendation',()=>{
  for(const page of [null,[1],Array(30).fill(10),Array(30).fill(-1),Array(30).fill('1'),Array(30)]){
    assert.deepEqual(pageFor(heroes[0],{166:page}),preset('Physical'))
  }
})
test('pages are locked at spawn and persist through a purchase, sale and level up',()=>{
  const page=preset('Physical')
  page[8]=7;page[7]=3
  const g=new Match(heroes[0],{arcana:{166:page}}),p=g.player
  page[8]=0
  assert.equal(p.arcana[8],7)
  assert.equal(p.atk,222.6)
  assert.ok(g.heroes.every(h=>h.arcana.length===30))
  assert.ok(purchase(p,indexOf(1111)))
  assert.equal(p.atk,242.6)
  sell(p,0)
  assert.equal(p.atk,222.6)
  p.xp=140;g.tick(1/30)
  assert.equal(p.atk,236.6)
  assert.equal(p.bonus.physicalPierce,89.2)
})
test('flat pierce is distinct from percentage pierce and cannot make defense negative',()=>{
  const g=new Match(heroes[0],{arcana:{}}),p=g.player,e=g.heroes[5]
  e.bonus={armor:200,resist:0}
  const hp=e.hp
  g.hurt(p,e,700)
  assert.equal(hp-e.hp,600)
  e.bonus.armor=50
  g.hurt(p,e,700)
  assert.equal(hp-e.hp,1300)
})
