import {xpNeeded} from '../web/skill-order.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {attributes,healthRegen,manaRegen} from '../web/progression.js'
import {regenerate} from '../web/regeneration.js'
import {nextRegeneration} from '../web/recovery.js'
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
  assert.deepEqual(attributes(heroes[0],15),{hp:8065,regen:106,atk:360,mana:0,manaRegen:0,move:385,speed:14,armor:423,resist:187})
  assert.deepEqual(attributes(heroes[1],15),{hp:6071,regen:77,atk:304,mana:1280,manaRegen:32.0006,move:360,speed:26,armor:360,resist:229})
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

test('all 21 hero curves pay the displayed recovery at every level, without giving MP to other resources',()=>{
  const finalHP={105:190,106:75,109:77,110:70,112:70,114:215,117:92,118:85,123:98,129:99,
    142:77,152:70,153:99,166:106,167:88,169:71,174:64,184:67,193:81,537:90,538:90}
  const perFive={0:0,560:14,580:14.5,600:15,620:15.5,640:16}
  for(const hero of heroes){
    const u=new Match(hero).player
    assert.equal(hero.mana===0,[105,123,166,537].includes(hero.id))
    for(let level=1;level<=15;level++){
      u.level=level
      refreshGear(u)
      u.hp=u.max-500
      u.mana=0
      const base=attributes(hero,level)
      const label=hero.name+' level '+level
      if(level===1)assert.equal(base.regen,hero.regen,label)
      if(level===15)assert.equal(base.regen,finalHP[hero.id],label)
      const expected=perFive[hero.mana]+(level-1)*Math.ceil(perFive[hero.mana]*10000/14)/10000
      assert.ok(Math.abs(base.manaRegen-expected)<1e-8,label)
      assert.equal(healthRegen(u),base.regen,label)
      assert.equal(regenerate(u,5,5,1),base.regen,label)
      assert.ok(Math.abs(u.mana-expected)<1e-8,label)
    }
  }
})

test('a level gained before a recovery tick changes its preview and grant without resetting the clock',()=>{
  const g=new Match(heroes[1]),u=g.player
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.time=4.9
  Object.assign(u,{x:50,y:50,hp:1500,imperil:6,xp:xpNeeded(1)})
  u.arcanaStats={regen:50}
  refreshGear(u)
  const first=nextRegeneration(g)
  assert.equal(Math.round(first.at*30),150)
  assert.ok(Math.abs(first.hp-97*.65)<1e-8)
  g.tick(1/30)
  assert.equal(u.level,2)
  const next=nextRegeneration(g),hp=u.hp
  assert.equal(Math.round(next.at*30),150)
  assert.ok(Math.abs(next.hp-99*.65)<1e-8)
  g.tick(1/30)
  assert.equal(u.hp,hp)
  g.tick(1/30)
  assert.equal(u.hp,hp+next.hp)
})

test('capacity alone adds no MP recovery while Arcane Boots, Holy Grail and Azure stack independently',()=>{
  const u=new Match(heroes[1]).player
  u.level=8
  u.gold=10000
  const base=16+7*1.1429
  for(const id of [1212,1424,1226]){
    assert.ok(purchase(u,indexOf(id)))
    const expected=base+(id===1212?0:10)+(id===1226?u.maxMana*.075:0)
    assert.ok(Math.abs(manaRegen(u)-expected)<1e-8)
    u.mana=0
    u.azure=6
    for(let i=1;i<=300;i++)regenerate(u,i/30,1/30,0)
    assert.ok(Math.abs(u.mana-(2*expected+6*.03*u.maxMana))<1e-8)
  }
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
      assert.ok(Math.abs((({112:.8,129:1.05,152:.8,169:.95})[hero.id]??1)/u.interval-1-(base.speed+(bonus.speed||0))/100)<1e-8)
      assert.ok(Math.abs(u.speed*100-base.move*(1+(bonus.swift||0)/100))<1e-8)
    }
  }
})
