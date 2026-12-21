import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {purchase,indexOf} from '../web/equipment.js'
import {lastHitDamage} from '../web/strikes.js'

function setup(h){
  const g=new Match(h,{arcana:{}}),u=g.player
  g.bot=g.defend=()=>{}
  g.sample=values=>values.at(-1)
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],points:0})
  const v=g.add(1,'minion',{x:52,y:50},4000,1,1)
  return {g,u,v}
}

function verify(h,buffs={},baseDefense){
  const {g,u,v}=setup(h)
  Object.assign(u,buffs)
  if(baseDefense)v.baseDefense=baseDefense
  const before=JSON.stringify([u,v])
  const prediction=lastHitDamage(g,v)
  assert.ok(prediction>0,h.name)
  assert.equal(lastHitDamage(g,v),prediction)
  assert.equal(JSON.stringify([u,v]),before)
  g.attack(u,v)
  for(let i=0;i<35;i++)g.tick(1/30)
  const actual=v.max-v.hp
  assert.ok(Math.abs(actual-prediction)<.001,h.name+' '+JSON.stringify(buffs)+' expected '+actual+' got '+prediction)
}

for(const h of heroes)test(h.name+' last-hit preview matches one attack and consumes nothing',()=>verify(h))

const empowered={
  174:{nextBolt:5},166:{charge:5},105:{ramHits:2},193:{empowered:5,armorUntil:5},
  169:{multi:5,chastise:3,chastiseUntil:5},129:{empowered:5,rage:3,rageEnd:5},
  167:{empowered:5,critCharge:98},152:{hits:2},114:{slam:5},117:{hammer:5},
  537:{thunderHit:5},112:{barrage:true},538:{stacks:3,willUntil:5}
}
for(const [id,buffs] of Object.entries(empowered)){
  const h=heroes.find(h=>h.id===+id)
  test(h.name+' enhanced last hit matches its full attack',()=>verify(h,buffs))
}

test('last-hit threshold reacts to jungle penalty, damage buffs, pure damage and immunity',()=>{
  const {g,u,v}=setup(heroes.find(h=>h.id===123))
  u.jungle={tier:1}
  assert.equal(lastHitDamage(g,v),u.atk*.75)
  u.enchant=5
  assert.equal(lastHitDamage(g,v),u.atk)
  g.time=600
  u.rageUntil=601
  assert.equal(lastHitDamage(g,v),u.atk*1.1)
  v.invulnerable=601
  assert.equal(lastHitDamage(g,v),0)
  v.invulnerable=0;v.team=u.team
  assert.equal(lastHitDamage(g,v),0)
})

test('all 21 heroes and their enhanced hits preview armored and magic-resistant minions correctly',()=>{
  for(const h of heroes){
    for(const defense of [{armor:360,resist:0},{armor:180,resist:60}]){
      verify(h,{},defense)
      if(empowered[h.id])verify(h,empowered[h.id],defense)
    }
  }
})

test('physical and magical item hits use separate defenses, true damage bypasses both',()=>{
  const arthur=heroes.find(h=>h.id===166)
  verify(arthur,{weapons:new Set([1155,1135])},{armor:360,resist:60})
  const {g,u,v}=setup(heroes.find(h=>h.id===123))
  v.baseDefense={armor:360,resist:60}
  u.enchant=5
  assert.equal(lastHitDamage(g,v),u.atk)
})

test('Frozen Breath previews magic resistance, cooldown and the stronger physical Frostbite exactly once',()=>{
  const defense={armor:360,resist:60}
  for(const hero of heroes){
    const gear={magicItems:new Set([1234]),magic:180}
    verify(hero,gear,defense)
    if(empowered[hero.id])verify(hero,{...gear,...empowered[hero.id]},defense)
  }
  const hero=heroes.find(h=>h.id===142)
  verify(hero,{magicItems:new Set([1234]),frostbiteReady:3},defense)
  verify(hero,{magicItems:new Set([1234]),weapons:new Set([1128])},defense)
  verify(heroes.find(h=>h.id===112),{barrage:true,weapons:new Set([1128]),defenseItems:new Set([1534])},defense)
})

test('Devara’s enhanced ranged strike skips weapon effects, Frostbite and Devastating Blow',()=>{
  const {g,u,v}=setup(heroes.find(h=>h.id===537))
  Object.assign(u,{thunderHit:5,magicItems:new Set([1234]),defenseItems:new Set([1534]),weapons:new Set([1155])})
  v.x=u.x+6
  const predicted=lastHitDamage(g,v)
  u.weapons.clear()
  assert.equal(lastHitDamage(g,v),predicted)
  u.weapons.add(1155)
  g.attack(u,v)
  for(let i=0;i<24;i++)g.tick(1/30)
  assert.ok(Math.abs(v.max-v.hp-predicted)<1e-6)
  assert.ok(!u.frostbiteReady&&!u.blowReady)
})

test('equipment and consecutive hits use the remaining HP at each contact without spending stacks in the preview',()=>{
  const gear=[[1234],[1138],[1128],[1135],[1534],[1234,1128],
    [1138,1135,1126],[1159,1135],[1138,1234],[1233,1234]]
  for(const h of heroes){
    const attacks=[{}]
    if(empowered[h.id])attacks.push(empowered[h.id])
    if(h.id===538)attacks.push({stacks:1,willUntil:5},{stacks:2,willUntil:5})
    for(const buffs of attacks)for(const items of gear){
      const {g,u,v}=setup(h)
      u.gold=20000
      for(const id of items)assert.ok(purchase(u,indexOf(id)))
      Object.assign(u,buffs,{sparks:2})
      Object.assign(v,{hp:620,max:1200,baseDefense:{armor:180,resist:60}})
      const before=JSON.stringify([u,v])
      const damage=lastHitDamage(g,v)
      assert.equal(JSON.stringify([u,v]),before)
      g.attack(u,v)
      for(let n=0;n<32;n++)g.tick(1/30)
      const expected=Math.max(0,620-damage)
      assert.ok(Math.abs(v.hp-expected)<1e-6,h.name+' '+items+' expected '+expected+' got '+v.hp)
    }
  }
})
