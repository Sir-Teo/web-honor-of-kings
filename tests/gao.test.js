import {readFileSync} from 'node:fs'
import {splitElapsed,splitContact,splitSlash,doubleDuration} from '../web/double-motion.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {requestSkill} from '../web/skill-buffer.js'
import {strikeRoute,strikePath,shadowRank,shadowCooldown} from '../web/gao.js'
import {shadowSummary,skillSummary} from '../web/skill-details.js'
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
  advance(5);assert.equal(hits.length,0)
  advance(1);assert.deepEqual(hits,[[53,490]])
  advance(5);assert.deepEqual(hits,[[53,490],[56,490]])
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
  a.x=52;b.x=53.5;a.hp=2500;b.hp=1800
  const hits=[]
  g.hurt=(source,target,n)=>hits.push([target.x,n])
  g.cast(u,0)
  advance(5);assert.deepEqual(hits,[])
  advance(1);assert.deepEqual(hits,[[52,800],[53.5,800]])
  assert.ok(!u.double)
  advance(2);assert.equal(u.double.x,55)
  advance(5);assert.deepEqual(hits[2],[53.5,800])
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
  advance(1);assert.equal(u.x,50)
  advance(11);assert.equal(u.x,48.75)
  advance(1);assert.deepEqual(hits,[])
  advance(2);assert.ok(u.x>50&&u.x<55)
  advance(2);assert.equal(u.x,55)
  advance(5)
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
  u.x=52
  a.x=55.75
  b.x=59.25
  const hits=[]
  g.hurt=(_,target)=>hits.push(target.x)
  const path=strikePath(u,east,5)
  assert.equal(path.left,3.875)
  g.cast(u,2,east)
  advance(17)
  assert.equal(u.x,55.875)
  assert.deepEqual(hits,[55.75])
  const trail=g.fx.find(f=>f.gao==='strike')
  assert.deepEqual(trail.p,{x:50.75,y:50})
  assert.deepEqual(trail.end,{x:u.x,y:u.y})
})

test('Strike corrects its preview direction when the map boundary clips one axis',()=>{
  const {g,u,advance}=scene()
  u.x=96
  const aim={x:.8,y:.6}
  const path=strikePath(u,aim,5)
  assert.ok(path.v.x<aim.x&&path.v.y>aim.y)
  g.cast(u,2,aim)
  advance(17)
  assert.ok(Math.abs(u.x-(96+path.v.x*path.left))<1e-6)
  assert.ok(Math.abs(u.y-(50+path.v.y*path.left))<1e-6)
})

test('Split damage, shadow contact and the brightest slash coincide',()=>{
  const clip=JSON.parse(readFileSync('web/assets/153-atk5.json'))
  const {g,u,a}=scene()
  a.x=53
  const hits=[]
  g.hurt=()=>hits.push(g.time)
  g.cast(u,0)
  g.tick(.185)
  assert.deepEqual(hits,[])
  g.tick(.001)
  assert.deepEqual(hits,[.186])
  g.tick(.064)
  assert.equal(u.double.start,.25)
  g.tick(splitContact)
  assert.deepEqual(hits,[.186,.25+splitContact])
  assert.ok(Math.abs(splitElapsed(clip,splitContact)*clip.rate-7)<1e-8)
  assert.equal(splitSlash(splitContact),1)
  assert.ok(splitSlash(.13)<1&&splitSlash(.2)<1)
  assert.equal(splitSlash(doubleDuration),0)
  assert.ok(Math.abs(splitElapsed(clip,doubleDuration)*clip.rate-(clip.rows.length-1))<1e-8)
  for(let i=0;i<50;i++)assert.ok(splitElapsed(clip,i/100)<splitElapsed(clip,(i+1)/100))
})

test('Split catches late arrivals once, chooses a shadow target and closes both windows',()=>{
  const {g,u,a,b}=scene(),hits=[]
  g.hurt=(_,target)=>hits.push(target)
  g.cast(u,0)
  g.tick(.25)
  assert.ok(!hits.length&&!u.double)
  a.x=53.5
  g.tick(.05)
  assert.deepEqual(hits,[a])
  assert.equal(u.double.start,.3)
  g.tick(.08)
  assert.equal(hits.length,1)
  b.x=52
  g.tick(.01)
  assert.equal(hits.length,1)
  g.tick(.07)
  assert.deepEqual(hits,[a,a])
})

test('Sling uses the corners of the moving box and stops on the first hero at full reach',()=>{
  const {g,u,a,b,advance}=scene(),hits=[]
  g.hurt=(_,target)=>hits.push(target.x)
  Object.assign(a,{x:59.5,y:51.5})
  Object.assign(b,{x:59.501,y:50})
  g.cast(u,1,east)
  advance(16)
  assert.deepEqual(hits,[])
  advance(1)
  assert.deepEqual(hits,[59.5])
  assert.ok(a.dagger&&!b.dagger&&!g.daggers.length)
})

test('Sling includes both far corners on a diagonal without widening the strip',()=>{
  const k=Math.SQRT1_2
  for(const side of [-1.5001,-1.5,1.5,1.5001]){
    const {g,u,a,b,advance}=scene()
    b.hp=0
    Object.assign(a,{x:u.x+(9.5-side)*k,y:u.y+(9.5+side)*k})
    assert.ok(g.cast(u,1,{x:k,y:k}))
    advance(16)
    assert.ok(!a.dagger)
    advance(1)
    assert.equal(!!a.dagger,Math.abs(side)===1.5)
  }
})

test('Strike follows the preview through retreat and landing, then catches late entries until 700 ms',()=>{
  const {g,u,a,b}=scene(),hits=[]
  const route=strikeRoute(u,east)
  assert.equal(route.sweep.left,6.25)
  assert.deepEqual(route.end,{x:55,y:50})
  Object.assign(a,{x:58.25,y:52.5})
  Object.assign(b,{x:58.26,y:50})
  g.hurt=(_,target)=>hits.push(target.x)
  g.cast(u,2,east)
  assert.equal(u.busy,.8)
  assert.equal(requestSkill(g,0),false)
  g.tick(.225)
  assert.equal(u.x,49.375)
  g.tick(.225)
  assert.equal(u.x,route.sweep.origin.x)
  assert.deepEqual(hits,[])
  g.tick(.09)
  assert.deepEqual(hits,[58.25])
  b.x=57
  g.tick(.15)
  assert.deepEqual(hits,[58.25,57])
  g.add(a.team,'minion',{x:56,y:50},1000,0,0)
  g.tick(.01)
  assert.deepEqual(hits,[58.25,57])
})

test('skill menus identify each delay and distinguish Split’s two hits',()=>{
  const {g}=scene()
  assert.match(skillSummary(g,0),/800 per hit · 186 ms to hit · Shadow selects at 250 ms/)
  assert.match(skillSummary(g,1),/400 damage · 100 ms to throw · 9\.5 reach · Stops at first hero/)
  assert.match(skillSummary(g,2),/1500 damage · 450 ms to dash · 250 ms active · Once per enemy/)
})

test('Shadow enters stealth after 45 ticks even when the cast starts between seconds',()=>{
  const {g,u,advance}=scene()
  g.time=14/30
  assert.ok(g.shadow(u))
  advance(44)
  assert.ok(!u.hiddenUntil)
  advance(1)
  assert.equal(g.time,59/30)
  assert.equal(u.fade,0)
  assert.equal(u.hiddenUntil,(59+900)/30)
})

test('continuous proximity reveals Shadow on the 90th tick',()=>{
  const {g,u,a,advance}=scene()
  g.settings.autoAttack=false
  g.time=3/30
  a.x=52
  assert.ok(g.shadow(u))
  advance(45)
  assert.equal(u.detected,48/30)
  advance(89)
  assert.ok(u.hiddenUntil>g.time)
  advance(1)
  assert.equal(g.time,138/30)
  assert.equal(u.hiddenUntil,0)
})
