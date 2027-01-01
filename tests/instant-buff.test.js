import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {attackTiming} from '../web/attack-timing.js'
import {requestSkill} from '../web/skill-buffer.js'
import {statusList} from '../web/status-list.js'

const dt=1/30
function scene(id){
  const g=new Match(heroes.find(h=>h.id===id),{autoAttack:false})
  const u=g.player,v=g.heroes[5]
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  g.sample=()=>false
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(v,{x:56,y:50,hp:20000,max:20000,revealed:10})
  const step=n=>{while(n-->0)g.tick(dt)}
  const press=()=>{
    Object.assign(g.input,{attack:true,attackMode:'basic',attackPressed:true,hover:v})
    step(1)
    Object.assign(g.input,{attack:false,attackMode:null})
  }
  return {g,u,v,press,step}
}

for(const [id,slot] of [[169,0],[174,1],[118,1]]){
  const name=heroes.find(h=>h.id===id).skills[slot][0]
  function boosted(g,u){
    if(id===169)assert.equal(g.shots.find(s=>s.u===u)?.volley,true)
    if(id===174){
      assert.equal(u.nextBolt,0)
      assert.equal(g.shots.filter(s=>s.dryad).length,1)
    }
    if(id===118)assert.ok(u.flux.until>g.time)
  }

  test(name+' allows a ready tap on the next combat tick',()=>{
    const {g,u,press,step}=scene(id)
    step(3)
    const mana=u.mana
    assert.ok(requestSkill(g,slot))
    assert.equal(u.mana,mana-u.hero.cost[slot])
    assert.ok(u.cd[slot]>g.time)
    press()
    assert.equal(u.attackAt,g.time)
    boosted(g,u)
  })

  test(name+' during windup retains the original projectile, pose and cooldown',()=>{
    for(const speed of [0,200]){
      const {g,u,v,step}=scene(id)
      u.bonus.speed=speed
      g.settings.autoAttack=true
      g.attack(u,v,null,'basic')
      const shot=g.shots[0],launch=shot.launch
      const {busy,action,next,swingMotion,face}=u,pin=g.input.autoTarget
      assert.ok(launch)
      assert.ok(pin)
      g.tick(launch.at/2)
      const timing=attackTiming(g)
      assert.ok(requestSkill(g,slot,{x:0,y:-1}))
      assert.equal(g.input.autoTarget,pin)
      assert.equal(g.shots.length,1)
      assert.equal(g.shots[0],shot)
      assert.equal(shot.launch,launch)
      assert.equal(u.swingMotion,swingMotion)
      assert.deepEqual([u.action,u.busy,u.next,u.face],[action,busy,next,face])
      assert.deepEqual(attackTiming(g),timing)
      g.tick(launch.at-g.time)
      assert.equal(shot.launch,null)
      assert.ok(!shot.volley&&!shot.dryad)
      if(id===174)assert.ok(u.nextBolt>g.time)
      step(Math.ceil((next-g.time)/dt-1e-8))
      assert.equal(u.attackAt,g.time)
      assert.ok(v.hp<v.max)
      boosted(g,u)
    }
  })

  test(name+' permits an automatic follow-up on the pinned enemy during preview, without acquiring a new one',()=>{
    const {g,u,v,step,press}=scene(id)
    g.settings.autoAttack=true
    press()
    const due=u.next
    assert.equal(g.input.autoTarget?.target,v)
    Object.assign(g.input,{shape:shape(u.hero,slot),preview:u.face,aiming:true})
    step(Math.ceil((due-g.time)/dt-1e-8))
    assert.equal(u.attackAt,g.time)
    assert.equal(u.lastStrike.target,v)
    const followUp=u.attackAt
    Object.assign(g.heroes[6],{x:55,y:50,revealed:10})
    v.x=80
    step(Math.ceil((u.next-g.time)/dt)+2)
    assert.equal(g.input.autoTarget,null)
    assert.equal(u.attackAt,followUp)
    Object.assign(g.input,{preview:null,aiming:false})
    step(1)
    assert.equal(u.lastStrike.target,g.heroes[6])
  })

  test(name+' preserves the target and timing of a reserved attack through the skill preview',()=>{
    const {g,u,v,step,press}=scene(id)
    press()
    const due=u.next
    while(attackTiming(g)?.phase!=='tap'&&g.time<due)step(1)
    press()
    const pending=g.input.bufferedAttack
    assert.ok(pending?.target===v)
    Object.assign(g.input,{shape:shape(u.hero,slot),preview:u.face,aiming:true})
    step(1)
    assert.equal(attackTiming(g)?.phase,'queued')
    assert.equal(g.input.bufferedAttack,pending)
    assert.ok(requestSkill(g,slot))
    Object.assign(g.input,{preview:null,aiming:false})
    assert.equal(g.input.bufferedAttack,pending)
    step(Math.ceil((due-g.time)/dt-1e-8))
    assert.equal(u.attackAt,g.time)
    assert.equal(u.lastStrike.target,v)
    assert.equal(g.input.bufferedAttack,null)
    boosted(g,u)
  })
}

test('Protecting Winds between the two hands keeps both bolts and arms the next attack',()=>{
  const {g,u,v,step}=scene(174)
  u.nextBolt=1
  g.attack(u,v)
  step(1)
  const bolt=g.shots.find(s=>s.dryad)
  assert.ok(bolt.launch)
  assert.ok(g.cast(u,1))
  const until=u.nextBolt
  assert.ok(statusList(g).find(s=>s.key==='nextBolt').detail.includes('tower'))
  step(17)
  assert.equal(bolt.launch,null)
  assert.equal(v.dryadStacks,1)
  assert.equal(u.nextBolt,until)
  step(15)
  g.attack(u,g.defenses.find(d=>d.team===1))
  assert.equal(u.nextBolt,until)
  step(33)
  g.attack(u,v)
  assert.equal(u.nextBolt,0)
  assert.ok(g.shots.some(s=>s.dryad&&s.v===v))
})

test('a buffered self buff after a skill launch cannot shorten that skill’s recovery',()=>{
  for(const [id,slot] of [[169,1],[174,0],[118,0]]){
    const {g,u,step,press}=scene(id)
    assert.ok(g.cast(u,slot,{x:1,y:0,distance:5}))
    const {busy,castMotion}=u
    if(id===174)step(6) // Oak Bolt enters the half-second reservation window.
    assert.ok(requestSkill(g,1-slot))
    assert.ok(g.input.bufferedSkill)
    for(let i=0;g.input.bufferedSkill&&i<16;i++)step(1)
    assert.ok(u.cd[1-slot]>g.time)
    assert.equal(u.busy,busy)
    assert.equal(u.castMotion,castMotion)
    if(id===118)assert.equal(g.time,8/30)
    else assert.ok(g.time<busy)
    if(g.time+dt<busy){
      press()
      assert.equal(u.attackAt,undefined)
    }
  }
})
