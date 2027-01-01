import {xpNeeded} from '../web/skill-order.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {manaHint} from '../web/skill-mana.js'

const play=id=>new Match(heroes.find(h=>h.id===id))

test('failed casts leave mana, recall and cooldown untouched',()=>{
  const g=play(142),p=g.player
  p.recall=4;p.mana=39
  assert.equal(g.cast(p,0),false)
  assert.deepEqual([p.recall,p.mana,p.cd[0]],[4,39,0])
  p.mana=40
  assert.equal(g.cast(p,0),true)
  assert.equal(p.mana,0)
  const yu=play(174)
  yu.player.level=4;yu.player.points=3;yu.autoUpgrade(yu.player)
  assert.equal(yu.cast(yu.player,2),false)
  assert.equal(yu.player.mana,600)
})

test('Azure increases regeneration and the fountain refills mana',()=>{
  const g=play(142),p=g.player
  Object.assign(p,{mana:0,x:50,y:50})
  g.tick(.1)
  assert.equal(p.mana,.32)
  p.azure=30
  g.tick(.1)
  assert.ok(Math.abs(p.mana-.64)<1e-6)
  g.tick(.8)
  assert.ok(Math.abs(p.mana-22.4)<1e-6)
  Object.assign(p,p.spawn)
  g.tick(.1)
  assert.ok(p.mana>16)
  p.mana=p.maxMana
  g.tick(.1)
  assert.equal(p.mana,p.maxMana)
})

test('the exact frame that restores 40 MP clears the deficit and permits a cast',()=>{
  for(const shortage of [0,.00001]){
    const g=play(538),p=g.player
    g.wave=Infinity
    g.bot=g.defend=()=>{}
    p.ranks[0]=1
    Object.assign(p,{x:50,y:50,mana:25.5-shortage})
    for(let i=0;i<149;i++)g.tick(1/30)
    assert.equal(manaHint(p,0),'Need 1 more MP')
    assert.equal(g.cast(p,0),false)
    g.tick(1/30)
    assert.equal(manaHint(p,0),shortage?'Need 1 more MP':'')
    assert.equal(!!g.cast(p,0),!shortage)
    if(!shortage)assert.equal(p.mana,0)
    else assert.ok(Math.abs(p.mana-(40-shortage))<1e-9)
  }
})

test('mana grows with levels and refills on respawn',()=>{
  const g=play(167),p=g.player
  p.xp=100000
  for(let i=0;i<14;i++)g.tick(.01)
  assert.equal(p.maxMana,1120)
  p.mana=1
  g.hurt(g.heroes[5],p,p.hp)
  p.deadUntil=g.time
  g.tick(.01)
  assert.equal(p.mana,p.maxMana)
})

test('Lian Po builds spirit, reduces damage and recovers out of combat',()=>{
  const g=play(105),p=g.player,v=g.heroes[5]
  g.hurt(p,v,10)
  assert.ok(p.spirit>0)
  p.spirit=100;p.x=50;p.y=50
  g.hurt(v,p,500)
  assert.equal(p.hp,p.max-400)
  g.time=6;g.tick(.01)
  assert.equal(p.spirit,90)
  assert.equal(p.hp,p.max-330)
  assert.ok(g.cast(p,1))
  assert.equal(p.maxMana,0)
})

test('skill points gate casting and higher ranks shorten cooldowns',()=>{
  const g=play(142),p=g.player
  assert.equal(g.cast(p,1),false)
  assert.equal(g.upgrade(p,1),false)
  p.xp=160
  g.tick(.01)
  assert.equal(p.points,1)
  assert.equal(g.upgrade(p,0),false)
  assert.ok(g.upgrade(p,1))
  assert.equal(g.upgrade(p,1),false)
  assert.ok(g.cast(p,1))
  p.xp=xpNeeded(p.level)
  g.tick(.01)
  assert.equal(g.upgrade(p,2),false)
  assert.ok(g.upgrade(p,1))
  assert.equal(g.cooldown(p,1),9.6)
  assert.equal(p.cd[1],10.01)
})

test('automatic allocation spends fifteen points with ultimate at levels 4, 8 and 12',()=>{
  for(const hero of heroes){
    const g=play(hero.id),p=g.player
    for(let level=2;level<=15;level++){
      p.xp=xpNeeded(p.level)
      g.tick(.01)
      assert.equal(p.points,1)
      g.time=p.autoAt
      g.tick(.01)
      assert.equal(p.points,0)
      assert.equal(p.ranks[2],Math.floor(level/4))
    }
    assert.deepEqual(p.ranks,[6,6,3])
  }
})

test('player settings affect targeting and manual allocation only for the player',()=>{
  const g=new Match(heroes[0],{target:'weak',auto:false})
  const p=g.player,near=g.heroes[5],weak=g.heroes[6]
  Object.assign(p,{x:50,y:50,xp:160})
  Object.assign(near,{x:51,y:50,xp:160})
  Object.assign(weak,{x:56,y:50,hp:150})
  assert.equal(g.target(p,10),weak)
  g.settings.target='near'
  assert.equal(g.target(p,10),near)
  g.tick(.01);g.time=7;g.tick(.01)
  assert.equal(p.points,1)
  assert.equal(near.points,0)
})
