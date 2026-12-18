import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match,dist} from '../web/game.js'
import {open} from '../web/nav.js'

test('Flash moves along aim to open ground, cancels recall and respects cooldown',()=>{
  const cues=[]
  const g=new Match(heroes[0],{},k=>cues.push(k)),p=g.player
  const start={...p}
  p.recall=4
  assert.equal(g.useCommon(p,{x:3,y:-3}),true)
  assert.ok(p.x>start.x&&p.y<start.y&&dist(start,p)<=5.001&&open(p.x,p.y))
  assert.equal(p.recall,0)
  assert.equal(g.useCommon(p),false)
  assert.equal(p.commonReady,120)
  assert.deepEqual(cues,['flash'])
})
test('Smite ignores heroes, prefers monsters, and costs nothing without targets',()=>{
  const g=new Match(heroes[4]),p=g.player,c=g.camps[0]
  Object.assign(g.heroes[5],{x:p.x,y:p.y})
  assert.equal(g.useCommon(p),false)
  assert.equal(p.commonReady,0)
  const m=g.add(1,'minion',p,500,10,3)
  Object.assign(c,{x:p.x+3,y:p.y,hp:c.max})
  assert.ok(g.useCommon(p))
  assert.equal(c.hp,c.max-1500)
  assert.equal(c.stun,1)
  assert.equal(m.hp,500)
  g.time=30
  c.returning=true
  assert.ok(g.useCommon(p))
  assert.equal(m.hp,0)
})
test('Heal restores health and grants movement to nearby living allies only',()=>{
  const g=new Match(heroes[3]),[p,a,b,c,,enemy]=g.heroes
  for(const v of [p,a,b,c,enemy])Object.assign(v,{x:p.x,y:p.y,hp:v.max/2})
  b.hp=0;c.x+=15
  assert.ok(g.useCommon(p))
  for(const v of [p,a]){
    assert.equal(v.hp,v.max*.65)
    assert.equal(v.healSpeed,2)
  }
  assert.equal(b.hp,0)
  for(const v of [c,enemy])assert.equal(v.hp,v.max/2)
})
test('Purify can break stun and silence, including during recall, but cannot revive',()=>{
  const g=new Match(heroes[0]),p=g.player
  Object.assign(p,{stun:1,silence:1,slow:1,chill:1,burn:{},mark:{},recall:3})
  assert.equal(g.useCommon(p),false)
  p.common='cleanse'
  assert.ok(g.useCommon(p))
  assert.equal(p.indomitable,1.5)
  assert.ok(!p.stun&&!p.silence&&!p.slow&&!p.chill&&!p.burn&&!p.mark&&!p.recall)
  g.time=121;p.hp=0
  assert.equal(g.useCommon(p),false)
})
