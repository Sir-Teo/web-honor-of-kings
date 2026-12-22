import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

function scene(id){
  const g=new Match(heroes.find(h=>h.id===id)),u=g.player,e=g.heroes[5]
  g.wave=Infinity;g.bot=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(e,{x:53,y:50})
  const advance=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,u,e,advance}
}
test('Frigid Prison waits before freezing, amplifies damage and Purify breaks it',()=>{
  const {g,u,e,advance}=scene(152)
  g.cast(u,1)
  advance(35);assert.equal(e.stun,0)
  advance(1);assert.ok(e.stun>g.time+2)
  const hp=e.hp
  g.hurt(u,e,100,true);assert.equal(hp-e.hp,250)
  e.common='cleanse';g.useCommon(e)
  assert.equal(e.frozen,0)
  u.shield=0;g.cast(u,2)
  advance(6)
  assert.equal(u.shield,450)
})
test('Impaling Thrust enchants on hero contact and loses enchant on miss',()=>{
  const {g,u,e,advance}=scene(123)
  g.cast(u,0)
  advance(20)
  assert.equal(u.enchant,g.time+8)
  e.bonus={armor:600}
  const hp=e.hp
  g.hurt(u,e,100);assert.equal(hp-e.hp,100)
  g.cast(u,1);assert.equal(u.shield,350)
  g.time=5;g.cast(u,0,{x:-1,y:0});advance(20);assert.equal(u.enchant,0)
})
test('Luban fires three piercing rounds after a skill',()=>{
  const {g,u,e,advance}=scene(112)
  const m=g.add(1,'minion',{x:56,y:50},1000,0,0)
  g.cast(u,0,{x:-1,y:0})
  advance(21);g.attack(u,e);advance(33)
  assert.equal(m.hp,1000-3*(120+.5*u.atk))
  assert.ok(Math.abs(e.hp-(e.max-3*(70+e.max*.045)))<.001)
  assert.equal(u.barrage,false)
})
test('Robo Smash disables exposed towers, heals Liu Shan and respects tower order',()=>{
  const {g,u,advance}=scene(114)
  g.defend=()=>{}
  const towers=g.units.filter(v=>v.kind==='tower'&&v.team===1&&v.lane===1)
  for(const v of towers)Object.assign(v,{x:53,y:50})
  u.hp-=600
  g.cast(u,1,{x:1,y:0})
  advance(13)
  assert.equal(u.hp,u.max-600)
  advance(1)
  assert.equal(u.hp,u.max-320)
  for(const v of towers)assert.equal(v.stun,v.tier===3?g.time+1.2:0)
})
test('Wuyan hits harder in the center and cannot immediately petrify twice',()=>{
  const {g,u,e,advance}=scene(117)
  const m=g.add(1,'minion',{x:55.8,y:50},2000,0,0)
  g.sample=a=>a[0]
  g.cast(u,1);advance(22)
  assert.ok(m.hp<m.max)
  assert.ok(Math.abs(e.max-e.hp-1.5*(m.max-m.hp))<.01)
  const end=e.stun
  assert.ok(end>g.time)
  g.hurt(u,e,1);assert.equal(e.stun,end)
})
test('Shadow hides Gao from targeting until attack or sustained proximity',()=>{
  const {g,u,e,advance}=scene(153)
  assert.ok(g.shadow(u));assert.equal(g.shadow(u),false)
  assert.equal(g.target(e,4),u)
  advance(47);assert.equal(g.target(e,4),null)
  g.cast(u,1);assert.equal(g.target(e,4),u);advance(13)
  u.hp-=500
  g.cast(u,0);assert.equal(u.hp,u.max-500)
  advance(6);assert.equal(u.hp,u.max-150)
  assert.ok(e.stun>g.time)
  advance(95);assert.equal(e.dagger,null)
  g.time=25;g.shadow(u);advance(150)
  assert.equal(g.target(e,4),u)
})
