import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {items,purchase,indexOf} from '../web/equipment.js'
import {keyEquipment} from '../web/key-equipment.js'
import {defenseTick} from '../web/defense-items.js'
import {restore} from '../web/kits.js'

const hero=id=>heroes.find(h=>h.id===id)
function game(id){
  const g=new Match(hero(id))
  g.time=20
  const p=g.player,e=g.heroes[5]
  Object.assign(p,{gold:20000,x:50,y:50})
  Object.assign(e,{hero:hero(184),x:52,y:50,hp:2000,max:5000,shield:0,invulnerable:0})
  return {g,p,e}
}
test('the suggested anti-healing item works through each combat path',()=>{
  for(const [id,gear] of [[166,11210],[169,11210],[105,1331],[109,12211],[537,12211]]){
    const {g,p,e}=game(id)
    const pick=keyEquipment(g)[0]
    assert.equal(pick.hero,e.hero)
    assert.equal(items[pick.i].id,gear)
    assert.ok(purchase(p,pick.i))
    if(gear===1331)defenseTick(g,p,1)
    else g.hurt(p,e,150,gear===12211,false,false,p.hero.skills[0][0])
    assert.equal(restore(g,e,100),65)
    g.time+=2.5
    assert.equal(restore(g,e,100),100)
  }
})
test('new damage and public gear change the named threats without reading positions or hidden buffs',()=>{
  const {g,p}=game(169),u=g.heroes[7],v=g.heroes[8]
  const find=id=>keyEquipment(g).find(row=>row.i===indexOf(id))
  u.gold=5000
  assert.ok(purchase(u,indexOf(1333)))
  assert.equal(find(1155).hero,u.hero)
  assert.match(find(1155).reason,/300 armor/)
  assert.match(find(1126).reason,/1,200 HP/)
  v.damageTo[p.hero.id]=[1500,1311,9000]
  assert.equal(find(1125).hero,v.hero)
  assert.match(find(1125).reason,/1,311 magic damage/)
  assert.match(find(1333).reason,/1,500 physical damage/)
  const before=keyEquipment(g)
  Object.assign(v,{x:98,y:4,ward:3000,hiddenUntil:Infinity,bonus:{resist:300,armor:1000}})
  assert.deepEqual(keyEquipment(g),before)
  assert.equal(p.gold,20000)
  assert.deepEqual(p.bag,[])
  assert.deepEqual(new Set(before.map(row=>row.i)).size,before.length)
  g.practice=true
  assert.deepEqual(keyEquipment(g),[])
})
