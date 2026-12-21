import {readFileSync} from 'node:fs'
import {splitElapsed,splitContact,splitSlash,doubleDuration} from '../web/double-motion.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {strikePath,shadowRank,shadowCooldown} from '../web/gao.js'
import {shadowSummary} from '../web/skill-details.js'
import {heroes} from '../web/heroes.js'

function scene(){
  const g=new Match(heroes.find(h=>h.id===153)),u=g.player,[a,b]=g.heroes.slice(5)
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[6,6,3]})
  Object.assign(a,{x:56,y:50})
  Object.assign(b,{x:58,y:50})
  const advance=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,u,a,b,advance}
}
const east={x:1,y:0}

test('Shadow follows Strike ranks while the current cast keeps its original cooldown',()=>{
  const {g,u}=scene(),casts=[]
  Object.assign(u,{ranks:[6,6,0],level:15,points:3})
  g.onCooldown=i=>casts.push(i)
  assert.equal(shadowRank(u),1)
  assert.ok(g.shadow(u))
  assert.equal(shadowSummary(g),'Rank 1 · 24s cooldown · 24s left')
  assert.equal(g.upgrade(u,3),false)
  for(let rank=2;rank<=4;rank++){
    assert.ok(g.upgrade(u,2))
    assert.equal(shadowRank(u),rank)
    assert.equal(shadowCooldown(u),26-2*rank)
    assert.equal(u.shadowReady,24)
    assert.equal(u.shadowDuration,24)
    assert.equal(g.shadow(u),false)
  }
  assert.equal(shadowSummary(g),'Rank 4 · 18s next cooldown · 24s left')
  assert.deepEqual(casts,[3])
  g.time=24
  assert.equal(shadowSummary(g),'Rank 4 · 18s cooldown · Ready')
  assert.ok(g.shadow(u))
  assert.equal(u.shadowReady,42)
  assert.deepEqual(casts,[3,3])
})

test('Sling pierces minions in order and detonates on missing health without self-triggering',()=>{
  const {g,u,a,b,advance}=scene()
  const minion={kind:'minion',team:a.team,hp:2000,max:2000,x:53,y:50}
  g.units.push(minion)
  const hits=[]
  g.hurt=(source,target,n)=>hits.push([target.x,n])
  u.bonus={attack:100,health:500}
  g.cast(u,1,east)
  advance(7)
  advance(2);assert.equal(hits.length,0)
  advance(6);assert.deepEqual(hits,[[53,490],[56,490]])
  assert.equal(g.daggers.length,0)
  assert.ok(!b.dagger)
  assert.equal(a.dagger.heal,750)
  assert.ok(a.daggerSlow>g.time)
  g.units.pop()
  a.hp=a.max-1000
  advance(91)
  assert.equal(a.dagger,null)
  assert.deepEqual(hits.at(-1),[56,420])
})
test('Split sends a single double to the lower HP hero',()=>{
  const {g,u,a,b,advance}=scene()
  a.x=52;b.x=54;a.hp=2500;b.hp=1800
  const hits=[]
  g.hurt=(source,target,n)=>hits.push([target.x,n])
  g.cast(u,0)
  assert.equal(u.double.x,55.5)
  assert.deepEqual(hits,[[52,800],[54,800]])
  advance(6)
  assert.deepEqual(hits[2],[54,800])
})
test('Strike reveals immediately, winds up and hits each crossed hero once',()=>{
  const {g,u,advance}=scene()
  g.shadow(u);assert.equal(u.shadowReady,18)
  advance(48);assert.ok(u.hiddenUntil)
  const hits=[]
  g.hurt=(source,target,n)=>hits.push([target.x,n])
  g.cast(u,2,east)
  assert.equal(u.hiddenUntil,0)
  assert.equal(g.cast(u,0),false)
  advance(4);assert.equal(u.x,50)
  advance(6);assert.ok(u.x>50&&u.x<59)
  advance(6);assert.ok(Math.abs(u.x-59)<.001)
  assert.deepEqual(hits,[[56,1500],[58,1500]])
})

test('Purify clears Sling slow, follow-up stun and pending detonation',()=>{
  const {g,u,a,advance}=scene()
  g.cast(u,1,east);advance(15)
  assert.ok(a.dagger&&a.daggerSlow>g.time)
  a.common='cleanse'
  g.useCommon(a)
  assert.equal(a.dagger,null)
  assert.equal(a.daggerSlow,0)
  const hp=a.hp
  advance(95)
  assert.ok(a.hp>=hp)
})

test('Strike stops at the previewed terrain edge and only damages targets along that path',()=>{
  const {g,u,a,b,advance}=scene()
  u.x=48
  a.x=55.75
  b.x=56.75
  const hits=[]
  g.hurt=(_,target)=>hits.push(target.x)
  const path=strikePath(u,east,9)
  assert.equal(path.left,7.875)
  g.cast(u,2,east)
  advance(14)
  assert.equal(u.x,55.875)
  assert.deepEqual(hits,[55.75])
  const trail=g.fx.find(f=>f.gao==='strike')
  assert.deepEqual(trail.p,{x:48,y:50})
  assert.deepEqual(trail.end,{x:u.x,y:u.y})
})

test('Strike corrects its preview direction when the map boundary clips one axis',()=>{
  const {g,u,advance}=scene()
  u.x=92
  const aim={x:.8,y:.6}
  const path=strikePath(u,aim,9)
  assert.ok(path.v.x<aim.x&&path.v.y>aim.y)
  g.cast(u,2,aim)
  advance(15)
  assert.ok(Math.abs(u.x-(92+path.v.x*path.left))<1e-6)
  assert.ok(Math.abs(u.y-(50+path.v.y*path.left))<1e-6)
})

test('Split damage, shadow contact and the brightest slash coincide',()=>{
  const clip=JSON.parse(readFileSync('web/assets/153-atk5.json'))
  const {g,u,a}=scene()
  a.x=53
  const hits=[]
  g.hurt=()=>hits.push(g.time)
  g.cast(u,0)
  g.tick(.15)
  assert.deepEqual(hits,[0])
  g.tick(.01)
  assert.deepEqual(hits,[0,splitContact])
  assert.ok(Math.abs(splitElapsed(clip,splitContact)*clip.rate-7)<1e-8)
  assert.equal(splitSlash(splitContact),1)
  assert.ok(splitSlash(.13)<1&&splitSlash(.2)<1)
  assert.equal(splitSlash(doubleDuration),0)
  assert.ok(Math.abs(splitElapsed(clip,doubleDuration)*clip.rate-(clip.rows.length-1))<1e-8)
  for(let i=0;i<50;i++)assert.ok(splitElapsed(clip,i/100)<splitElapsed(clip,(i+1)/100))
})
