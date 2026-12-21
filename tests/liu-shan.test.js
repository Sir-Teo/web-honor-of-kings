import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {clawStart,clawContact,mechSpeed,repairAmount,mechTargets,slamDuration,spinPulseDuration} from '../web/liu-shan.js'

const skills=JSON.parse(readFileSync(new URL('../web/assets/liu-shan.json',import.meta.url)))

function scene(){
  const g=new Match(heroes.find(h=>h.id===114)),u=g.player,e=g.heroes[5]
  g.wave=Infinity;g.defend=g.bot=()=>{}
  Object.assign(u,{x:50,y:50,level:15,ranks:[6,6,3],bonus:{attack:100,health:250},atk:380})
  Object.assign(e,{x:53,y:50,hp:14000,max:14000})
  const frames=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,u,e,frames}
}

test('Overcharge speed falls over three seconds and the slam impacts on the 20th frame',()=>{
  const {g,u,e,frames}=scene()
  assert.equal(g.cooldown(u,0),7)
  g.cast(u,0)
  assert.equal(u.shield,1340)
  assert.equal(mechSpeed(u,0),1)
  assert.equal(mechSpeed(u,1.5),.5)
  assert.equal(mechSpeed(u,3),0)
  frames(30)
  g.attack(u,e)
  assert.equal(u.action,'Spell1_atk')
  assert.equal(u.slam,0)
  frames(19)
  assert.equal(e.hp,e.max)
  frames(1)
  assert.ok(Math.abs(e.max-e.hp-(600+1.22*u.atk))<.001)
  assert.equal(e.launchedUntil,g.time+1)
  assert.equal(e.stun,e.launchedUntil)
  assert.equal(u.mechJump,null)
  const impact=g.fx.find(f=>f.mech&&f.kind==='hammer')
  assert.equal(impact.duration,slamDuration)
  const {rate,layers}=skills.ground
  assert.equal(rate,60)
  assert.equal((layers.cracks.frames.length-1)/rate,impact.duration)
  assert.equal(layers.cracks.frames.at(-1)[5],1)
  assert.ok(layers.cracks.frames[10][5]<layers.cracks.frames[0][5])
  assert.equal(layers.dome.frames.at(-1)[4],0)
})

test('Robo Smash is a forward cone, checks positions on impact and respects spell blocks',()=>{
  const {g,u,e,frames}=scene()
  const side=g.add(1,'minion',{x:51,y:54},2000,10,2)
  const inside=g.add(1,'minion',{x:53,y:53},2000,10,2)
  const rear=g.add(1,'minion',{x:49,y:50},2000,10,2)
  e.shroud=1
  g.cast(u,1,{x:1,y:0})
  frames(14)
  assert.equal(e.shroud,0)
  assert.equal(e.stun,0)
  assert.equal(inside.max-inside.hp,1180)
  assert.equal(inside.stun,g.time+1)
  assert.equal(rear.hp,rear.max)
  assert.equal(side.hp,side.max)
})

test('Robo Smash selects units inside either edge of the 120 degree preview',()=>{
  const {g,u,e}=scene()
  for(const side of [-1,1])for(const [angle,radius,hit] of [[59,4.99,true],[61,4,false],[0,5.01,false]]){
    const a=side*angle*Math.PI/180
    e.x=u.x+Math.cos(a)*radius
    e.y=u.y+Math.sin(a)*radius
    assert.equal(mechTargets(g,u,1,{x:1,y:0}).includes(e),hit)
  }
})

test('spin hits six times and slows once per second while Overcharge remains usable',()=>{
  const {g,u,e,frames}=scene()
  g.cast(u,2)
  frames(15)
  assert.equal(e.max-e.hp,870)
  assert.ok(!e.mechSlow)
  assert.ok(g.cast(u,0))
  frames(15)
  assert.equal(e.mechRate,.3)
  assert.equal(e.mechSlow,g.time+.5)
  assert.equal(u.mechSpin.count,2)
  frames(16)
  assert.ok(e.mechSlow<g.time)
  frames(44)
  assert.equal(u.mechSpin,null)
  assert.equal(e.max-e.hp,6*870)
  assert.ok(e.mechSlow>g.time)
  e.common='cleanse'
  assert.ok(g.useCommon(e))
  assert.equal(e.mechSlow,0)
})

test('Robo Smash keeps both sweeps through contact and lets the wind finish after the hit',()=>{
  const {g,u,frames}=scene()
  const {rate,layers}=skills.claw
  g.cast(u,1,{x:1,y:0})
  frames(13)
  assert.ok(u.claw)
  frames(1)
  const hit=g.fx.find(f=>f.mech&&f.kind==='sector')
  assert.ok(Math.abs(hit.start-clawContact)<1e-6)
  const elapsed=clawContact-clawStart
  const contact=Math.round(elapsed*rate)
  for(const layer of Object.values(layers)){
    assert.ok(layer.frames[contact][7]>0)
    assert.equal(layer.frames.at(-1)[7],0)
  }
  assert.equal(contact+Math.round(hit.duration*rate),layers.wind.frames.length-1)
})

test('each spinning hit starts one full APK pulse, including the sixth at the end of the cast',()=>{
  const {g,u,frames}=scene()
  const {rotor:{pulse}}=skills
  assert.equal(spinPulseDuration,(pulse.frames.length-1)/pulse.rate)
  assert.ok(pulse.glow.delay+pulse.glow.life<spinPulseDuration)
  const rings=()=>g.fx.filter(f=>f.kind==='ring'&&f.mech)
  g.cast(u,2)
  for(let i=1;i<=6;i++){
    frames(14)
    assert.equal(rings().length,0)
    frames(1)
    assert.equal(rings().length,1)
    assert.ok(Math.abs(rings()[0].start-i*.5)<1e-6)
    assert.equal(rings()[0].duration,spinPulseDuration)
  }
  assert.equal(u.mechSpin,null)
  frames(14)
  assert.equal(rings().length,0)
})

test('structure repairs scale with level and lethal damage still recovers parts',()=>{
  const {g,u,frames}=scene()
  const tower=g.defenses.find(v=>v.team&&v.tier===3)
  Object.assign(tower,{x:53,y:50,hp:1})
  u.hp-=900
  g.cast(u,1,{x:1,y:0})
  frames(14)
  assert.equal(tower.hp,0)
  assert.equal(repairAmount(u),672)
  assert.equal(u.hp,u.max-228)
})

test('death clears pending mech attacks, movement bonuses and spin',()=>{
  const {g,u,e,frames}=scene()
  g.cast(u,2);g.cast(u,0);g.cast(u,1)
  g.hurt(e,u,1e6)
  frames(90)
  assert.equal(e.hp,e.max)
  assert.ok(!u.overcharge&&!u.slam&&!u.claw&&!u.mechSpin)
})

test('mech aiming excludes protected towers and rechecks the cone at contact',()=>{
  const {g,u,e,frames}=scene(),face={x:1,y:0}
  const outer=g.defenses.find(v=>v.team&&v.tier===3)
  const inner=g.defenses.find(v=>v.team&&v.lane===outer.lane&&v.tier===2)
  Object.assign(outer,{x:54,y:50})
  Object.assign(inner,{x:55,y:50})
  e.shroud=1
  assert.deepEqual(new Set(mechTargets(g,u,1,face)),new Set([outer,e]))
  assert.equal(e.shroud,1)
  g.cast(u,1,face)
  e.x=47
  frames(14)
  assert.equal(e.shroud,1)
  assert.ok(outer.stun>g.time)
  assert.equal(inner.hp,inner.max)
  assert.ok(mechTargets(g,u,2).includes(e))
  e.immune=g.time+1
  assert.ok(!mechTargets(g,u,2).includes(e))
})
