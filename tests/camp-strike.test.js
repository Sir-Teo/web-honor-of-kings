import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {sampleLizard} from '../tools/shot-origins.mjs'
import {lizardOrigin} from '../web/assets/shot-origins.js'
import {fieldLift} from '../web/attack-motion.js'
import {slowed} from '../web/traits.js'
import {vanguardBoosted} from '../web/arthur.js'
import {statusList} from '../web/status-list.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

function setup(buff='lizard',distance=5,id=166){
  const g=new Match(heroes.find(h=>h.id===id)),u=g.player
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.time=30
  const m=g.camps.find(c=>c.buff===buff)
  g.golem(m,0)
  Object.assign(u,{x:m.x+distance,y:m.y})
  m.aggro=u
  g.golem(m,0)
  function release(){
    g.time=m.monsterStrike.at
    g.golem(m,0)
    return g.shots.find(s=>s.venom||s.quill)
  }
  const badge=()=>statusList(g).find(b=>b.key==='campSlow')
  return {g,u,m,release,badge}
}

test('the APK jaw releases on frame 9 and venom slows only on impact',()=>{
  assert.deepEqual(sampleLizard(),lizardOrigin)
  const {g,u,m,release,badge}=setup()
  assert.equal(m.range,5)
  assert.equal(g.walkSpeed(m),2)
  const hp=u.hp,speed=g.walkSpeed(u)
  const shot=release()
  assert.ok(Math.abs(shot.release-30-9/45*m.interval)<1e-8)
  const [,,forward,side,height]=lizardOrigin
  assert.equal(shot.x,m.x+forward)
  assert.equal(shot.y,m.y-side)
  assert.equal(shot.height,height+fieldLift)
  assert.equal(shot.speed,15)
  for(let i=0;i<5;i++)g.tick(1/30)
  assert.equal(u.hp,hp)
  assert.equal(badge(),undefined)
  assert.ok(shot.height>height+fieldLift)
  g.tick(1/30)
  assert.ok(u.hp<hp)
  assert.ok(Math.abs(g.walkSpeed(u)-speed*.95)<1e-7)
  assert.equal(badge().name,'Lizard')
  assert.ok(vanguardBoosted(u,g.time))
  assert.equal(g.fx.find(f=>f.kind==='contact').contact,'lizard')
})

test('jaw contact, aborted windups and invalid flight targets',()=>{
  const near=setup('lizard',1.9)
  assert.equal(near.release(),undefined)
  assert.equal(near.u.campStacks,1)
  const far=setup('lizard',5.1)
  assert.ok(!far.m.monsterStrike)
  const abort=setup()
  abort.m.stun=32
  assert.equal(abort.release(),undefined)
  assert.equal(abort.badge(),undefined)
  for(const mode of ['life','invulnerable']){
    const {g,u,release,badge}=setup()
    release()
    if(mode==='life')u.life++
    else u.invulnerable=33
    for(let i=0;i<7;i++)g.tick(1/30)
    assert.equal(badge(),undefined)
    assert.ok(!g.fx.some(f=>f.kind==='contact'))
  }
})

test('only the large boar slows, even against a shield, with three refreshed stacks',()=>{
  for(const buff of ['piglet','boar']){
    const {g,u,m,release,badge}=setup(buff,.5)
    Object.assign(u,{shield:2000,shieldUntil:40})
    const speed=g.walkSpeed(u)
    release()
    assert.ok(u.shield<2000)
    assert.equal(g.fx.find(f=>f.kind==='contact').contact,buff)
    if(buff==='piglet'){
      assert.equal(badge(),undefined)
      continue
    }
    for(let i=1;i<=4;i++){
      const n=Math.min(i,3)
      assert.equal(u.campStacks,n)
      assert.equal(badge().name,'Tusked Boar')
      assert.ok(badge().label.includes(n*5+'%'))
      assert.ok(Math.abs(g.walkSpeed(u)-speed*(1-.05*n))<1e-7)
      assert.equal(badge().end,g.time+2)
      g.time+=1.35
      if(i<4)g.monsterHit(m,u,50)
    }
    g.time=u.campSlow
    assert.equal(badge(),undefined)
    assert.equal(g.walkSpeed(u),speed)
    g.monsterHit(m,u,50)
    assert.equal(u.campStacks,1)
  }
})

test('a stacked slow grants Dian Wei one break, and resistance and Purify affect reapplication',()=>{
  const {g,m,u,release}=setup('boar',2,129)
  u.boots=1422
  release()
  g.monsterHit(m,u,50)
  assert.equal(u.campSlow,g.time+1.5)
  assert.ok(g.cast(u,1))
  assert.equal(u.rage,1)
  assert.equal(slowed(u,g.time),false)
  u.common='cleanse'
  g.time+=2
  g.monsterHit(m,u,50)
  assert.equal(u.campStacks,1)
  assert.ok(g.useCommon(u))
  g.monsterHit(m,u,50)
  assert.equal(slowed(u,g.time),false)
  g.time+=1.5
  g.monsterHit(m,u,50)
  assert.ok(slowed(u,g.time))
})

test('3D playback preserves venom flight and the distinct contact on a backward seek',()=>{
  const {g,release}=setup()
  beginRecording(g)
  const s=release()
  captureFrame(g)
  for(let i=0;i<15;i++){
    g.tick(1/30)
    captureFrame(g)
  }
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  seek(s.release+.25,0)
  assert.ok(game.fx.some(f=>f.contact==='lizard'))
  assert.ok(!game.shots.some(b=>b.venom))
  seek(s.release+.05,0)
  assert.ok(game.shots.some(b=>b.venom&&b.height>0))
  assert.ok(!game.fx.some(f=>f.contact==='lizard'))
})

test('both boars release quills at 460 ms, with separate origins and impact times',()=>{
  for(const [buff,forward,height,ticks] of [['boar',2,1,4],['piglet',.6,0,7]]){
    const {g,m,u,release,badge}=setup(buff,4)
    const hp=u.hp
    assert.equal(m.next,31.6)
    g.time=30.459
    g.golem(m,0)
    assert.ok(!g.shots.length&&m.monsterStrike)
    beginRecording(g)
    const shot=release()
    assert.equal(shot.release,30.46)
    assert.equal(shot.speed,15)
    assert.equal(shot.x,m.x+forward)
    assert.equal(shot.height,height+fieldLift)
    assert.equal(shot.quill,true)
    captureFrame(g)
    for(let i=0;i<ticks;i++){
      assert.equal(u.hp,hp)
      assert.equal(badge(),undefined)
      g.tick(1/30)
      captureFrame(g)
    }
    assert.ok(u.hp<hp)
    assert.equal(!!badge(),buff==='boar')
    assert.ok(!g.shots.includes(shot))
    const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
    seek(g.time,0)
    assert.ok(game.fx.some(f=>f.contact===buff))
    seek(shot.release+.04,0)
    const replay=game.shots.find(s=>s.quill&&s.u.buff===buff)
    const initial=height+fieldLift
    assert.ok(Math.abs(replay.height-(initial+(1.25-initial)*.04*15/(4-forward)))<1e-4)
    assert.ok(!game.fx.some(f=>f.contact===buff))
  }
})

test('leaving boar range during the windup cancels the shot, released quills follow a moving hero',()=>{
  for(const early of [true,false]){
    const {g,u,release}=setup('boar',3)
    if(early)u.y+=4
    const shot=release()
    if(early){assert.equal(shot,undefined);continue}
    const hp=u.hp
    u.y+=4
    g.tick(1/30)
    assert.ok(shot.y>shot.u.y&&u.hp===hp)
    for(let i=0;i<8;i++)g.tick(1/30)
    assert.ok(u.hp<hp&&u.campStacks===1)
  }
})

test('jungle swipes lock their bearing, check the full active period and only hit once',()=>{
  for(const late of [false,true]){
    const {g,m,u,release}=setup('cheetah',2)
    const hp=u.hp
    g.time=30.156
    g.golem(m,0)
    u.y=m.y+1.51
    release()
    assert.equal(u.hp,hp)
    u.y=m.y+1.5
    u.x=m.x+3.5
    g.time=late?30.556:30.555
    g.golem(m,0)
    assert.equal(u.hp<hp,!late)
    const after=u.hp
    g.golem(m,0)
    assert.equal(u.hp,after)
    assert.equal(m.monsterStrike,null)
  }
})
