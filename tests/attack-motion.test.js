import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {attackClock,attackFraction,recoverSwing,swingPose} from '../web/attack-motion.js'
import {readFileSync} from 'node:fs'

function scene(hero){
  const g=new Match(hero),u=g.player,v=g.heroes[5]
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:50,y:50})
  Object.assign(v,{x:52,y:50})
  return {g,u,v}
}

test('each ordinary attack faces the victim through contact before turning into an APK run',()=>{
  for(const hero of heroes){
    const {g,u,v}=scene(hero)
    g.attack(u,v)
    assert.ok(u.swingMotion,hero.name)
    const {contact}=u.swingMotion
    assert.ok(contact>0&&contact<u.busy,hero.name)
    if(hero.id===538){
      // Her own Atk_Run tracks take over after the shared contact tick.
      assert.equal(u.swingMotion.yaw,u.yingAim)
      assert.equal(u.swingMotion.contact,g.shots[0].meleeAt)
      continue
    }
    const {busy,next}=u
    g.input.move={x:0,y:-1}
    g.tick(contact-.001)
    const pose=()=>swingPose(u,u.action,g.time,false)
    assert.equal(pose().yaw,Math.PI/2,hero.name)
    assert.equal(u.y,50,hero.name)
    assert.equal(u.moving,false,hero.name)
    g.tick(.002)
    assert.ok(Math.abs(u.y-(50-.001*g.walkSpeed(u)))<1e-7,hero.name)
    assert.equal(pose().weight,0,hero.name)
    g.tick(.08)
    assert.ok(Math.abs(pose().weight-.5)<1e-6)
    assert.ok(Math.abs(pose().yaw-Math.PI*.75)<1e-6,hero.name)
    g.tick(.09)
    assert.equal(pose().weight,1)
    assert.equal(pose().base,'Run')
    const clip=JSON.parse(readFileSync('web/assets/'+hero.id+'-run.json'))
    assert.ok(clip.rows.length>1&&pose().elapsed>0)
    g.input.move={x:0,y:0}
    g.tick(.01)
    assert.equal(pose().base,'Idle')
    assert.equal(pose().weight,1)
    assert.equal(u.busy,busy)
    assert.equal(u.next,next)
    g.tick((u.swingMotion.poseEnd??busy)-g.time+.01)
    assert.equal(u.swingMotion,null)
  }
})

test('Consort Yu finishes both releases before recovering and stun ends the pose',()=>{
  const {g,u,v}=scene(heroes.find(h=>h.id===174))
  u.nextBolt=1
  g.attack(u,v)
  assert.equal(g.shots.length,2)
  assert.equal(u.swingMotion.contact,g.shots.find(s=>s.dryad).launch.at)
  u.stun=.3
  recoverSwing(u,.01)
  assert.equal(u.swingMotion,null)
})

test('losing sight between Yu’s hands cannot replay the first release or show the second',()=>{
  const {g,u,v}=scene(heroes.find(h=>h.id===174))
  u.nextBolt=1
  v.x=56
  g.attack(u,v)
  const m=u.swingMotion
  const dt=1/30
  assert.equal(m.fired,g.time)
  assert.equal(attackClock(u,g.time,g.time+dt),m.first)
  assert.equal(m.first,u.attackAt)
  assert.equal(m.contact,.132)
  g.tick(dt)
  assert.equal(attackClock(u,g.time),g.time)
  const released=g.shots.find(s=>!s.launch)
  assert.ok(released)
  v.hiddenUntil=1
  g.tick(dt)
  assert.deepEqual(g.shots,[released])
  assert.equal(m.released,m.first)
  assert.equal(attackClock(u,g.time),g.time)
})

test('armored Kaizer uses his transformed run and turns across the shortest arc',()=>{
  const {g,u,v}=scene(heroes.find(h=>h.id===193))
  u.armorUntil=5
  v.x=50.01;v.y=48
  g.attack(u,v)
  const t=u.swingMotion.contact
  u.runYaw=-3.1;u.moving=true
  recoverSwing(u,t)
  const pose=swingPose(u,u.action+'_Suit',t+.08)
  assert.equal(pose.base,'Run_Suit')
  assert.ok(Math.abs(pose.yaw-Math.PI)<.03)
  assert.equal(swingPose(u,'Spell2',t+.08),undefined)
})

test('a contact on the simulation boundary does not wait for another frame at ten minutes',()=>{
  for(const hero of heroes){
    const {g,u,v}=scene(hero)
    g.time=600
    g.sample=()=>false
    g.attack(u,v)
    const m=u.swingMotion
    g.tick(m.contact-g.time-.0001)
    assert.equal(m.fired??m.landed,undefined,hero.name)
    // Simulate accumulated clock rounding without granting extra flight.
    g.tick(m.contact-g.time-1e-12)
    assert.equal(m.fired??m.landed,g.time,hero.name)
    assert.equal(attackClock(u,g.time),m.contact,hero.name)
    for(const s of g.shots.filter(s=>s.u===u)){
      assert.equal(s.launch,null,hero.name)
      assert.equal(s.travel,0,hero.name)
    }
  }
})

test('Devara connects partway through the sixth 30 Hz step and walks for its remaining fraction',()=>{
  const {g,u,v}=scene(heroes.find(hero=>hero.id===537))
  g.time=600
  u.baseSpeed=0;u.bonus.speed=10
  g.attack(u,v)
  g.input.move={x:0,y:-1}
  for(let i=0;i<5;i++)g.tick(1/30)
  assert.equal(v.hp,v.max)
  assert.equal(u.y,50)
  const release=600+.2/1.1
  assert.equal(u.swingMotion.contact,release)
  g.tick(1/30)
  assert.ok(v.hp<v.max)
  assert.equal(u.swingMotion.fired,g.time)
  assert.ok(Math.abs(u.y-(50-g.walkSpeed(u)*(g.time-release)))<1e-8)
})

test('Hou Yi resumes walking at the action release with frame six held through the firing tick',()=>{
  for(const triple of [false,true]){
    const {g,u,v}=scene(heroes.find(h=>h.id===169))
    v.x=56
    if(triple)Object.assign(u,{chastise:3,chastiseUntil:2,multi:3})
    const release=.2/(triple?1.16:1.1)
    g.attack(u,v)
    g.input.move={x:0,y:-1}
    for(let i=0;i<5;i++)g.tick(1/30)
    assert.equal(u.y,50)
    assert.ok(g.shots[0].launch)
    const frame=()=>34*attackFraction(u,attackClock(u,g.time))
    assert.ok(frame()<6)
    g.tick(1/30)
    assert.equal(g.shots[0].launch,null)
    assert.ok(Math.abs(u.y-(50-g.walkSpeed(u)*(g.time-release)))<1e-8)
    assert.ok(Math.abs(frame()-6)<1e-8)
    g.tick(1/30)
    assert.ok(frame()>6)
    assert.ok(Math.abs(attackFraction(u,u.swingMotion.poseEnd??u.busy)-1)<1e-8)
  }
})
