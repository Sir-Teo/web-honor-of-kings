import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {open} from '../web/nav.js'
import {rageAttack,outburstHeal,leapLanding} from '../web/dian-wei.js'

function arena(){
  const g=new Match(heroes.find(h=>h.id===129)),u=g.player,[a,b]=g.heroes.slice(5)
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[6,6,3]})
  Object.assign(a,{x:57,y:50})
  Object.assign(b,{x:58,y:50})
  const advance=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,u,a,b,advance}
}
test('A failed leap preserves control, mana and cooldown. Multiple cleanses cap Rage at six',()=>{
  const {g,u,a,b}=arena()
  a.x=b.x=60
  const mana=u.mana
  Object.assign(u,{stun:2,silence:2,brandSlow:3,daggerSlow:2,sunSlow:1})
  assert.equal(g.cast(u,2),false)
  assert.equal(u.mana,mana)
  assert.equal(u.cd[2],0)
  assert.equal(u.daggerSlow,2)
  assert.ok(g.cast(u,0))
  assert.equal(u.rage,6)
  assert.equal(rageAttack(u,g.time),90)
  assert.deepEqual([u.stun,u.silence,u.brandSlow,u.daggerSlow,u.sunSlow],[0,0,0,0,0])
})
test('Leap of Fury travels during the APK jump, granting Rage per hero at impact',()=>{
  const {g,u,a,b,advance}=arena()
  const hits=[]
  g.hurt=(_,e,n,magic,pure)=>hits.push([e.x,n,pure])
  g.cast(u,2)
  advance(3);assert.equal(u.x,50)
  advance(8);assert.ok(u.x>50&&u.x<56)
  assert.equal(hits.length,0)
  advance(4)
  assert.deepEqual(hits,[[57,640,true],[58,640,true]])
  assert.equal(u.rage,2)
  assert.equal(a.dianRate,.6)
  assert.equal(b.dianSlow,g.time+3)
  assert.equal(u.fury,g.time+5)
})
test('Dodging the landing denies the follow-up true damage buff',()=>{
  const {g,u,a,b,advance}=arena()
  g.cast(u,2)
  a.y=b.y=60
  advance(16)
  assert.ok(!u.fury&&!u.rage)
})
test('Outburst snapshots its hit bonus at the stomp and halves recovery on miss',()=>{
  for(const hit of [false,true]){
    const {g,u,a,advance}=arena()
    g.cast(u,1)
    advance(6)
    assert.ok(!u.outburst)
    if(hit)a.x=52
    advance(5)
    assert.equal(outburstHeal(u,100),hit?100:50)
    if(hit)assert.equal(a.dianRate,.5)
  }
})
test('Enhanced attack charges only beyond normal reach and cleaves once per target',()=>{
  for(const x of [52,55]){
    const {g,u,a,b,advance}=arena()
    a.x=x;b.x=x+1
    g.settings.target="near"
    const hits=[]
    g.hurt=(_,e,n)=>hits.push([e.x,n])
    g.cast(u,0);advance(21)
    assert.equal(g.attackTarget(),a)
    g.attack(u,a)
    assert.equal(u.action,'Spell4')
    advance(3);assert.equal(hits.length,0)
    advance(7)
    assert.equal(u.x,x===52?50:53.5)
    assert.deepEqual(hits,[[x,u.atk+440],[x+1,u.atk+440]])
  }
})
test('Dian Wei bots can cast through a stun without bypassing player controls',()=>{
  const {g,u,a}=arena()
  g.bot=Match.prototype.bot
  g.player=a
  a.x=52
  u.stun=2
  g.tick(1/30)
  assert.equal(u.stun,0)
  assert.equal(u.rage,2)
  assert.ok(u.cd[1]>g.time)
  assert.equal(u.cd[0],0)
})

test('Leap preview matches the committed point up close, at range and beside terrain',()=>{
  for(const [x,y,d] of [[50,50,.5],[50,50,7],[36,49,7]]){
    const {g,u,a,advance}=arena()
    Object.assign(u,{x,y})
    Object.assign(a,{x:x+d,y,revealed:10})
    const preview=leapLanding(u,a)
    assert.ok(open(preview.x,preview.y))
    if(x===36)assert.ok(preview.x<x+d-1.25)
    else assert.equal(preview.x,x+Math.max(0,d-1.25))
    assert.ok(g.cast(u,2,{x:1,y:0,distance:d}))
    assert.deepEqual(u.dianMotion.end,preview)
    a.y+=9
    advance(15)
    assert.deepEqual({x:u.x,y:u.y},preview)
  }
})
