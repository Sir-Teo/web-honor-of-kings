import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {destination} from '../web/lu-bu.js'
import {open} from '../web/nav.js'
import {shape} from '../web/aim.js'

const east={x:1,y:0,distance:5}
function setup(){
  const g=new Match(heroes.find(h=>h.id===123)),p=g.player,e=g.heroes[5]
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(p,{x:45,y:50,ranks:[6,6,3],level:15,bonus:{health:1000,attack:100}})
  Object.assign(e,{x:50,y:50,hp:20000,max:20000})
  const tick=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,p,e,tick}
}

test('halberd sweep follows the forward half-circle and scales from bonus attack and health',()=>{
  const {g,p,e}=setup()
  for(const i of [0,1])assert.equal(shape(p.hero,i).kind,'sector')
  const behind=g.add(1,'minion',{x:44,y:50},3000,1,1)
  p.hp=1000
  g.cast(p,0,east)
  assert.equal(p.hp,1285)
  assert.equal(e.max-e.hp,1400)
  assert.equal(behind.hp,3000)
  assert.equal(p.enchant,8)
})

test('Souleater caps at three souls and cannot drain a replacement shield',()=>{
  const {g,p,e,tick}=setup()
  for(let i=0;i<4;i++)g.add(1,'minion',{x:46+i,y:50},3000,1,1)
  g.cast(p,1,east)
  assert.equal(e.max-e.hp,235)
  assert.equal(e.halberdRate,.3)
  assert.equal(p.shield,2310)
  assert.equal(g.cooldown(p,1),7)
  tick(31)
  assert.equal(p.shield,1732.5)
  p.shield=600;p.shieldUntil=8
  tick(32)
  assert.equal(p.shield,600)
})

test('Tremble, Mortals locks the destination and hits on frame 42 of Spell3_1',()=>{
  const {g,p,e,tick}=setup()
  assert.ok(g.cast(p,2,east))
  g.input.move={x:-1,y:0}
  tick(16)
  assert.equal(p.x,45)
  assert.equal(g.cast(p,0),false)
  assert.equal(g.toggleRecall(p),false)
  tick(14)
  assert.ok(p.x>45&&p.x<50&&p.indomitable>g.time)
  tick(11)
  assert.equal(e.hp,e.max)
  g.input.move={x:0,y:0}
  tick(1)
  assert.equal(p.x,50)
  assert.equal(e.max-e.hp,1540)
  assert.equal(e.launchedUntil,g.time+1)
  assert.equal(p.halberd,null)
  assert.equal(p.arena.defense,300)
  const before=p.hp
  g.hurt(e,p,300,true)
  assert.equal(before-p.hp,200)
  p.x=42
  g.hurt(e,p,300,true)
  assert.equal(before-p.hp,500)
  e.x=56
  tick(2)
  assert.equal(e.max-e.hp,1540+375)
  assert.equal(e.halberdRate,.6)
  tick(181)
  assert.equal(p.arena,null)
})

test('the landing point backs out of impassable terrain along the aim direction',()=>{
  const start={x:50,y:50}
  assert.ok(open(start.x,start.y))
  let blocked
  for(let x=43;x<=57;x++)for(let y=45;y<=55;y++)if(!open(x,y))blocked={x,y}
  assert.ok(blocked)
  const p=destination(start,blocked)
  assert.ok(open(p.x,p.y))
  assert.ok(Math.hypot(p.x-50,p.y-50)<=9)
})

test('enchanted attacks bypass physical immunity and heal only on a successful hit',()=>{
  const {g,p,e,tick}=setup()
  p.x=e.x-p.range
  p.hp=1000;p.enchant=8
  e.immune=8
  g.attack(p,e)
  tick(4)
  assert.equal(p.hp,1173)
  assert.equal(e.max-e.hp,p.atk)
  p.busy=p.next=0
  e.invulnerable=8
  g.attack(p,e)
  tick(4)
  assert.equal(p.hp,1173)
})
