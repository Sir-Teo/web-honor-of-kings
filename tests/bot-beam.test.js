import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {beamGap,beamReach,beamWidth} from '../web/beam.js'
import {beamAim,evadeBeam} from '../web/bot-beam.js'
import {reactionTime} from '../web/difficulty.js'

function duel(){
  const hero=id=>heroes.find(h=>h.id===id)
  const g=new Match(hero(106),{arcana:{}},null,heroes,null,'Standard',null,hero(142)),u=g.player,a=g.heroes.find(h=>h.team)
  g.bot=g.defend=g.playerActions=()=>{}
  g.wave=Infinity
  Object.assign(a,{x:50,y:50,level:4,ranks:[1,1,1],points:0})
  Object.assign(u,{x:58,y:50})
  assert.ok(g.cast(a,2,{x:1,y:0}))
  return {g,u,a}
}

test('beam steering responds to visible movement after the difficulty delay, including a sudden reversal',()=>{
  for(const mode of ['Easy','Standard','Hard']){
    const {g,u,a}=duel()
    g.difficulty=mode
    u.y+=3
    const frames=Math.ceil(30*reactionTime(g,a))
    g.tick(1/30)
    u.y-=6
    for(let i=1;i<frames;i++)g.tick(1/30)
    assert.equal(a.face.y,0)
    g.tick(1/30)
    assert.ok(a.face.y>0)
    g.tick(1/30)
    assert.ok(Math.abs(a.face.y)<1e-8)
    g.tick(1/30)
    assert.ok(a.face.y<0)
  }
})

test('the cast stays on its intended line and forgets sightings across fog, death and recast',()=>{
  const {g,u,a}=duel()
  const bystander={...u,x:50,y:52}
  g.heroes.push(bystander)
  g.concealed=()=>false
  const acquire=()=>{
    assert.equal(beamAim(g,a),undefined)
    g.time+=.4
    assert.equal(beamAim(g,a).x,8)
  }
  acquire()
  g.concealed=()=>true
  assert.equal(beamAim(g,a),undefined)
  g.concealed=()=>false
  acquire()
  u.life++
  acquire()
  a.beamStart=g.time
  acquire()
  u.invulnerable=10
  assert.equal(beamAim(g,a),undefined)
  g.time+=.4
  assert.equal(beamAim(g,a).y,2)
})

function observe(g,u,frames=6){
  const dt=1/30
  for(let i=0;i<frames;i++){
    g.time+=dt
    if(evadeBeam(g,u,dt))return true
  }
  return false
}

test('a wounded bot sees the beam before using Flash across it and spending the real cooldown',()=>{
  const {g,u,a}=duel()
  Object.assign(u,{common:'flash',commonReady:0,hp:u.max*.3})
  assert.equal(observe(g,u,13),false)
  assert.equal(u.commonReady,0)
  assert.ok(observe(g,u,1))
  assert.ok(u.commonReady>g.time+110)
  assert.ok(u.retreat)
  assert.ok(beamGap(a,u,beamReach,beamWidth)>.4)
  assert.ok(Math.abs(u.y-50)>2)
})

test('walking escapes the side, the far end, and the origin of a stationary beam',()=>{
  for(const [x,y,edge] of [[55,51,'side'],[61.9,50,'tip'],[50.5,50,'back']]){
    const {g,u,a}=duel()
    g.defenses=[] // Isolate the shortest exit from tower avoidance.
    Object.assign(u,{x,y,commonReady:10})
    g.concealed=()=>false
    for(let i=0;i<26;i++)observe(g,u,1)
    assert.ok(beamGap(a,u,beamReach,beamWidth)>0,edge)
    if(edge==='tip')assert.ok(u.x>62.25)
    if(edge==='back')assert.ok(u.x<50)
    if(edge==='side')assert.ok(u.y>51)
    assert.equal(u.commonReady,10)
  }
})

test('beam evasion respects fog, immunity, cancellation, unsafe landings and the final pulse',()=>{
  for(const mode of ['fog','immune','stop','tower','late','outside']){
    const {g,u,a}=duel()
    Object.assign(u,{common:'flash',commonReady:0,hp:u.max*.3})
    if(mode==='fog')g.concealed=()=>true
    if(mode==='immune')u.invulnerable=4
    if(mode==='stop'){g.time=.6;assert.ok(g.cast(a,2))}
    if(mode==='tower')g.defenses.push({team:a.team,x:u.x,y:u.y,hp:1,range:6})
    if(mode==='late')g.time=2.95
    if(mode==='outside')u.y=53
    assert.equal(observe(g,u,17),false,mode)
    assert.equal(u.commonReady,0,mode)
    assert.equal(u.x,58)
  }
})

test('the default beam box starts a quarter unit behind the caster and ends 12.25 units ahead',()=>{
  const {g,u,a}=duel()
  for(const [x,y,hit] of [[49.75,50,true],[49.74,50,false],[62.25,51,true],[62.26,50,false],[53,51.01,false]]){
    const v=g.add(u.team,'minion',{x,y},2000,0,0)
    v.expectHit=hit
  }
  for(let i=0;i<8;i++)g.tick(1/30)
  const group=g.units.filter(v=>v.expectHit!=null)
  assert.equal(group.length,5)
  assert.ok(group.every(v=>v.hp===2000))
  g.tick(1/30)
  for(const v of group){
    assert.equal(v.hp<2000,v.expectHit)
    assert.equal(beamGap(a,v,beamReach,beamWidth)<=0,v.expectHit)
  }
})
