import {xpNeeded} from '../web/skill-order.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {attributes} from '../web/progression.js'
import {Match} from '../web/game.js'
import {refreshGear,indexOf,purchase,sell} from '../web/equipment.js'

test('the 21 hero curves start at the listed values and grow without per-level rounding drift',()=>{
  for(const h of heroes){
    const base=attributes(h,1)
    assert.deepEqual([base.hp,base.atk,base.mana,base.move,base.armor,base.resist],[h.hp,h.atk,h.mana,h.move,150,75])
    for(let level=2;level<=15;level++){
      const prev=attributes(h,level-1),next=attributes(h,level)
      for(const stat of ['hp','atk','speed','armor','resist'])assert.ok(next[stat]>prev[stat],h.name+' '+stat)
    }
  }
  assert.deepEqual(attributes(heroes[0],15),{hp:8065,atk:360,mana:0,move:385,speed:14,armor:423,resist:187})
  assert.deepEqual(attributes(heroes[1],15),{hp:6071,atk:304,mana:1280,move:360,speed:26,armor:360,resist:229})
})

test('level-ups retain missing health and Arcana, gear swaps preserve growth, and dead heroes stay dead',()=>{
  const g=new Match(heroes[0],{arcana:{}}),u=g.player
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50,gold:9000})
  assert.ok(purchase(u,indexOf(1311)))
  u.hp-=500
  for(let level=2;level<=15;level++){
    u.xp=xpNeeded(u.level)
    g.tick(1/30)
    const stats=attributes(u.hero,level)
    assert.equal(u.max,stats.hp+1187+300)
    assert.equal(u.max-u.hp,500)
    assert.equal(u.atk,stats.atk)
    assert.deepEqual(u.baseDefense,{armor:stats.armor,resist:stats.resist})
  }
  sell(u,0)
  assert.equal(u.max,9252)
  u.hp=0
  refreshGear(u)
  assert.equal(u.hp,0)
})

test('Wuyan and Liu Shan exclude base health from shield scaling',()=>{
  for(const id of [117,114]){
    const g=new Match(heroes.find(h=>h.id===id)),u=g.player
    u.level=15
    assert.ok(purchase(u,indexOf(1311)))
    if(id===117)g.tick(1/30)
    else g.cast(u,0)
    assert.equal(u.shield,id===117?624:698)
  }
})

test('all 21 prepared heroes reach level 15 with matching base and Arcana totals',()=>{
  for(const hero of heroes){
    const g=new Match(hero,{arcana:{}}),u=g.player
    g.wave=Infinity;g.bot=g.defend=()=>{}
    for(let n=2;n<=15;n++){
      u.xp=xpNeeded(u.level)
      g.tick(1/30)
      const base=attributes(hero,n),bonus=u.arcanaStats
      assert.equal(u.level,n,hero.name)
      assert.equal(u.max,base.hp+Math.round(bonus.health||0))
      assert.equal(u.maxMana,base.mana)
      assert.equal(u.atk,base.atk+(bonus.attack||0))
      assert.equal(u.magic,bonus.magic||0)
      assert.equal(u.baseDefense.armor,base.armor)
      assert.equal(u.baseDefense.resist,base.resist)
      assert.ok(Math.abs((hero.id===169?.95:hero.id===152?.8:1)/u.interval-1-(base.speed+(bonus.speed||0))/100)<1e-8)
      assert.ok(Math.abs(u.speed*100-base.move*(1+(bonus.swift||0)/100))<1e-8)
    }
  }
})
