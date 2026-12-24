import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {disable} from '../web/rewards.js'
import {purifyHint,purifyBlast} from '../web/purify.js'
import {commonSummary} from '../web/skill-details.js'
import {tickRate} from '../web/match-clock.js'

function arena(bomb=true){
  const g=new Match(heroes.find(h=>h.id===118))
  const caster=g.player,u=g.heroes[5],ally=g.heroes[6]
  g.bot=g.defend=g.playerActions=()=>{}
  g.wave=Infinity
  Object.assign(caster,{x:43,y:50,ranks:[1,1,1]})
  Object.assign(u,{x:50,y:50,max:4000,hp:4000,common:'cleanse'})
  Object.assign(ally,{x:56,y:50,max:4000,hp:4000})
  function step(n=1){for(let i=0;i<n;i++)g.tick(1/tickRate)}
  if(bomb){
    assert.ok(g.cast(caster,0,{x:1,y:0}))
    for(let i=0;i<30&&!u.bomb;i++)step()
    assert.equal(u.bomb.owner,caster)
  }
  disable(g,caster,u,g.time+1.5)
  return {g,caster,u,ally,step}
}

test('Purify waits for a teammate to clear the rim and the fuse cannot detonate twice',()=>{
  const {g,u,ally,step}=arena()
  ally.x=u.x+u.bomb.radius
  const hp=u.hp
  step(10)
  assert.equal(u.hp,hp)
  assert.equal(ally.hp,4000)
  assert.ok(u.stun>g.time&&u.bomb)
  const {hpLoss,allies}=purifyBlast(g,u)
  assert.deepEqual(allies,[ally])
  assert.equal(purifyHint(g,u).detail,'Blast now · −575 HP · 1 ally')
  ally.x+=.01
  step()
  assert.equal(u.hp,hp-hpLoss)
  assert.ok(!u.bomb&&!u.stun&&!u.timeSlow&&u.purifyUntil>g.time)
  assert.equal(purifyHint(g,u),undefined)
  ally.x=u.x+1
  step(95)
  assert.equal(ally.hp,4000)
  assert.equal(u.hp,hp-hpLoss)
})

test('fatal early detonation is optional and spends the spell without buffing a dead player',()=>{
  const {g,u,step}=arena()
  u.hp=50
  step(10)
  assert.equal(u.hp,50)
  assert.equal(purifyHint(g,u).detail,'Blast now · Fatal')
  g.player=u
  assert.ok(g.useCommon(u))
  assert.equal(u.hp,0)
  assert.ok(!u.bomb&&!u.indomitable&&!u.purifyUntil&&!u.purifyAt)
  assert.ok(u.commonReady>g.time)
  assert.ok(!g.fx.some(f=>f.buffSpell==='cleanse'))
})

test('Purify keeps lethal protections in reserve, then recalculates with shields',()=>{
  const {g,u,step}=arena()
  u.hp=25
  u.defenseItems=new Set([1337])
  u.weapons=new Set([1127])
  assert.equal(purifyBlast(g,u).risk,'Destiny')
  step(8)
  assert.ok(u.bomb&&!u.curtainReady)
  u.weapons.clear()
  assert.equal(purifyBlast(g,u).risk,'Revive')
  step()
  assert.ok(u.bomb&&!u.sanctuary)
  Object.assign(u,{veil:300,shield:260,shieldUntil:g.time+1})
  assert.equal(purifyBlast(g,u).hpLoss,15)
  assert.equal(u.veil,300)
  assert.equal(u.shield,260)
  step()
  assert.equal(u.hp,10)
  assert.ok(!u.bomb&&u.purifyUntil>g.time)
})

test('only protection active right now matters and physical immunity cannot block magic',()=>{
  const {g,u,ally}=arena()
  ally.x=51
  ally.immune=g.time+5
  assert.deepEqual(purifyBlast(g,u).allies,[ally])
  for(const key of ['shroud','invulnerable','untargetableUntil']){
    ally[key]=g.time+.2
    assert.deepEqual(purifyBlast(g,u).allies,[])
    assert.ok(ally[key]>g.time)
    ally[key]=0
  }
  ally.invulnerable=g.time+.2
  u.hp=1
  u.invulnerable=g.time+.2
  assert.equal(purifyBlast(g,u).hpLoss,0)
  assert.ok(g.useCommon(u))
  assert.equal(u.hp,1)
  assert.equal(ally.hp,4000)
})

test('a concealed caster cannot leak combat modifiers through Purify',()=>{
  const {g,u,caster,step}=arena()
  caster.hiddenUntil=g.time+10
  assert.ok(g.concealed(caster,u.team))
  assert.equal(purifyHint(g,u).detail,'Blast now · Unknown damage')
  step(10)
  assert.ok(u.bomb)
  caster.hiddenUntil=0
  step()
  assert.ok(!u.bomb&&u.indomitable>g.time)
})

test('difficulty affects reaction during a windup and short locks expire without a cast',()=>{
  for(const [difficulty,ticks] of [['Easy',11],['Standard',6],['Hard',4]]){
    const {g,u,step}=arena(false)
    g.difficulty=difficulty
    u.shotReady=g.time+1
    step(ticks-1)
    assert.ok(u.stun>g.time)
    step()
    assert.ok(!u.stun&&u.indomitable>g.time)
  }
  const {u,g,step}=arena(false)
  u.stun=g.time+.4
  step(14)
  assert.ok(!u.purifyAt&&!u.indomitable)
})

test('a pending reaction cannot carry across lives',()=>{
  const {g,u,caster,step}=arena(false)
  step()
  assert.ok(u.purifyAt>g.time)
  g.hurt(caster,u,1e6,false,true)
  g.time=u.deadUntil
  g.respawn(u)
  disable(g,caster,u,g.time+1.5)
  step()
  assert.ok(u.stun>g.time&&u.purifyAt>g.time)
})

test('control break displays the longest lock and retires on cooldown or expiry',()=>{
  const {g,u}=arena(false)
  g.player=u
  u.launchedUntil=g.time+.25
  u.silence=g.time+2
  const hint=purifyHint(g,u)
  assert.equal(hint.label,'2.0s')
  assert.match(commonSummary(g,hint.detail),/Airborne · 2.0s to clear/)
  g.time+=1.75
  assert.equal(purifyHint(g,u).detail,'Silenced · 0.3s to clear')
  g.time+=.25
  assert.equal(purifyHint(g,u),undefined)
  u.slow=g.time+1
  assert.equal(purifyHint(g,u).detail,'Remove slow')
  u.commonReady=g.time+1
  assert.equal(purifyHint(g,u),undefined)
})
