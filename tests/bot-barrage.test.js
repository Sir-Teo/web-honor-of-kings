import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {alignBarrage,barrageTarget} from '../web/bot-combat.js'

const dt=1/30
function duel(x=1,y=0){
  const g=new Match(heroes.find(h=>h.id===110))
  const u=g.player,v=g.heroes[5]
  g.time=8
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],level:4})
  Object.assign(v,{x:50+x*6-y*2,y:50+y*6+x*2,observed:{life:v.life,since:7,at:g.time}})
  assert.ok(g.cast(u,2,{x,y,distance:6}))
  return {g,u,v}
}

test('Garuda shifts his firing position on either axis without turning the live volley',()=>{
  for(const [x,y] of [[1,0],[0,1],[-1,0],[0,-1]]){
    const {g,u,v}=duel(x,y)
    for(let i=0;i<6;i++){
      assert.ok(alignBarrage(g,u,v,dt))
      g.time+=dt
      v.observed.at=g.time
    }
    assert.ok(x*(u.y-50)-y*(u.x-50)>.6)
    assert.equal(Math.abs((u.x-50)*x+(u.y-50)*y),0)
    assert.equal(u.volley.direction.x,x)
    assert.equal(u.volley.direction.y,y)
    Object.assign(v,{x:u.x+x*6,y:u.y+y*6})
    const before={x:u.x,y:u.y}
    assert.ok(alignBarrage(g,u,v,dt))
    assert.ok((u.x-before.x)*x+(u.y-before.y)*y<0)
  }
})

test('Garuda respects vision, reaction delay and defensive zones while tracking a sidestep',()=>{
  const {g,u,v}=duel()
  v.observed.since=g.time
  assert.equal(alignBarrage(g,u,v,dt),false)
  g.time+=.2
  v.observed.at=g.time
  v.hiddenUntil=g.time+2
  assert.equal(alignBarrage(g,u,v,dt),false)
  v.hiddenUntil=0
  v.x=47
  assert.equal(alignBarrage(g,u,v,dt),false)
  v.x=56
  const tower=g.defenses.find(d=>d.team===1&&d.kind==='tower')
  Object.assign(tower,{x:50,y:50+tower.range+.4})
  assert.equal(alignBarrage(g,u,v,dt),false)
  tower.hp=0
  assert.ok(alignBarrage(g,u,v,dt))
  assert.ok(u.y>50)
})

test('an aligned barrage holds its range and never tracks through fog or behind the caster',()=>{
  const {g,u,v}=duel()
  Object.assign(v,{x:70,y:50,revealed:g.time+1})
  assert.equal(barrageTarget(g,u),v)
  assert.ok(alignBarrage(g,u,v,dt))
  assert.deepEqual([u.x,u.y],[50,50])
  v.revealed=0
  v.hiddenUntil=g.time+1
  assert.equal(barrageTarget(g,u),undefined)
  v.hiddenUntil=0
  v.x=46
  assert.equal(barrageTarget(g,u),undefined)
  v.x=57
  v.y=58
  assert.equal(barrageTarget(g,u),undefined)
})

test('a newly revealed barrage target cannot pull the caster off a tracked rival',()=>{
  const {g,u,v}=duel()
  const rival=g.heroes[6],act=g.bot.bind(g)
  g.player=g.heroes[1]
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  const tick=n=>{while(n-->0)g.tick(dt)}
  Object.assign(v,{x:68,y:50,revealed:12})
  Object.assign(rival,{x:70,y:51,revealed:12})
  tick(6)
  assert.ok(barrageTarget(g,u)===v)
  v.revealed=0
  v.hiddenUntil=12
  tick(1)
  assert.ok(barrageTarget(g,u)===rival)
  v.revealed=12
  assert.ok(barrageTarget(g,u)===rival)
  act(u,dt)
  assert.ok(u.x===50&&u.y>50)
  tick(5)
  assert.ok(barrageTarget(g,u)===rival)
  tick(1)
  assert.ok(barrageTarget(g,u)===v)
  v.observed.at-=.2
  assert.ok(barrageTarget(g,u)===rival)
  assert.equal(alignBarrage(g,u,v,dt),false)
  v.observed.at=g.time
  v.life++
  assert.ok(barrageTarget(g,u)===rival)
})

test('the bot brings a sidestepping rival back into real arrow paths while backing off',()=>{
  const {g,u,v}=duel()
  Object.assign(v,{y:53,hp:10000,max:10000})
  g.wave=Infinity
  g.defend=()=>{}
  u.cd=[16,16,16]
  const bot=g.bot.bind(g)
  g.bot=()=>{}
  g.playerActions=dt=>bot(u,dt)
  const tick=n=>{for(let i=0;i<n;i++)g.tick(dt)}
  tick(12)
  assert.equal(v.hp,10000)
  assert.ok(u.y>51)
  tick(24)
  assert.ok(u.y>52&&u.x<49)
  assert.equal(u.volley.direction.y,0)
  assert.ok(v.hp<10000)
})
