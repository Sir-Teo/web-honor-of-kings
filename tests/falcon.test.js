import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {gustFrame} from '../web/falcon.js'
import {monsterPose} from '../web/monster-motion.js'
import {dangerSources} from '../web/river-attacks.js'
import {open} from '../web/nav.js'

function scene(){
  const g=new Match(heroes.find(h=>h.id===166))
  g.defend=g.bot=()=>{}
  g.wave=Infinity
  g.time=29.9
  g.tick(.1)
  const f=g.falcon,p=g.player,e=g.heroes[5]
  Object.assign(p,{x:f.x-2,y:f.y})
  g.hurt(p,f,50)
  return {g,f,p,e}
}

function advance(g,until,hz=30){
  while(g.time<until-1e-8)g.tick(Math.min(until-g.time,1/hz))
}

test('the gust lands on the 5v5 wing sweep, then repeats on the same clock through further hits',()=>{
  const Spell2=JSON.parse(readFileSync('web/assets/falcon-spell2.json'))
  assert.deepEqual([Spell2.rows.length,Spell2.rate],[54,30])
  for(const hz of [20,30,60]){
    const {g,f,p}=scene()
    advance(g,32.5,hz)
    assert.ok(!f.impact)
    g.hurt(p,f,50)
    advance(g,33.5,hz)
    assert.ok(dangerSources(g).includes(f))
    assert.equal(f.impact.hit,false)
    assert.equal(f.impact.at,34)
    const [name,age,once]=monsterPose(f,34,{Spell2},false)
    assert.deepEqual([name,Math.round(age*Spell2.rate),once],['Spell2',gustFrame,true])
    Object.assign(p,{x:f.x-1,y:f.y})
    const x=p.x,hp=p.hp
    advance(g,34,hz)
    assert.equal(f.impact.hit,true)
    assert.ok(p.stun>34)
    advance(g,34.1,hz)
    assert.ok(p.x<x&&p.x>x-3)
    advance(g,34.5,hz)
    assert.ok(Math.abs(x-p.x-3)<1e-6)
    assert.equal(p.hp,hp)
    assert.ok(!dangerSources(g).includes(f))
    advance(g,37.5,hz)
    assert.equal(f.impact.at,38)
  }
})

test('gust checks both teams and lane units at contact, respecting escapes and immunity',()=>{
  const {g,f,p,e}=scene()
  advance(g,33.9)
  Object.assign(p,{x:f.x-f.impact.radius-.1,y:f.y})
  Object.assign(e,{x:f.x-1,y:f.y})
  const m=g.add(0,'minion',{x:f.x-2,y:f.y},1000,0,1)
  const safe=g.heroes.slice(1,5)
  for(const [i,key] of ['indomitable','untargetableUntil','invulnerable','moonUntil'].entries())
    Object.assign(safe[i],{x:f.x-1,y:f.y,[key]:35})
  const x=p.x
  advance(g,34.4)
  assert.equal(p.x,x)
  assert.ok(e.x<f.x-1&&m.x<f.x-2)
  assert.ok(open(e.x,e.y)&&open(m.x,m.y))
  for(const v of safe)assert.equal(v.x,f.x-1)
})

test('a stun or lethal hit cancels the warning before contact, but killing the bird after contact does not stop the push',()=>{
  for(const mode of ['stun','defeat','late']){
    const {g,f,p}=scene()
    advance(g,33.8)
    const x=p.x=f.x-1
    if(mode==='late')advance(g,34.05)
    if(mode==='stun')f.stun=35
    else g.hurt(p,f,5000)
    advance(g,34.4)
    assert.equal(f.impact,null)
    if(mode==='late')assert.ok(p.x<x)
    else assert.equal(p.x,x)
  }
})
