import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {purchase,indexOf} from '../web/equipment.js'
import {selectActive,useActive} from '../web/active-items.js'
import {dispelPlan} from '../web/dispel.js'
import {incomingHits,incomingFire,projectSequence,projectCast} from '../web/team-aid.js'
import {shieldTotal} from '../web/kits.js'

const hero=id=>heroes.find(h=>h.id===id)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
// Start within cast range, then retreat before release to test the
// original eight-unit flight and the final defensive input tick.
function launchCharm(g,u){
  const h=g.heroes[1]
  h.x=49.5
  assert.ok(g.cast(u,1))
  h.x=50
}

function scene(id=11311,level='Standard'){
  const g=new Match(hero(109),{auto:false},null,heroes,null,level,null,hero(169))
  const [u,h]=g.heroes
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:42,y:50,magic:1600,revealed:30})
  Object.assign(h,{x:50,y:50,gold:50000,nextShop:30,roamClock:1200})
  assert.ok(purchase(h,indexOf(id)))
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  return {g,u,h,step,plan:()=>dispelPlan(g,h)}
}

test('Dispel forecasts the actual savings before and after the first of five hearts lands',()=>{
  for(const id of [11311,1157])for(const frame of [15,21]){
    const losses=[]
    let cue
    for(const guard of [false,true]){
      const {g,u,h,step,plan}=scene(id)
      u.magic=680
      assert.ok(g.cast(u,2))
      step(frame)
      const hp=h.hp,seed=g.seed,stacks=h.stacksMagic
      cue=plan()
      assert.ok(cue)
      assert.deepEqual(cue,plan())
      assert.equal(g.seed,seed)
      assert.equal(h.stacksMagic,stacks)
      assert.equal(h.hp,hp)
      assert.ok(g.dajiShots.every(p=>p.struck.has(h)===(frame===21)))
      if(guard){
        assert.ok(useActive(g,h))
        assert.ok(!plan())
      }
      step(24)
      losses.push(hp-h.hp)
    }
    assert.equal(cue.saved,Math.round(losses[0]-losses[1]))
    assert.equal(cue.loss,Math.round(losses[1]))
  }
})

test('only Sky Dome offers to clear control and actually removes it on activation',()=>{
  for(const id of [11311,1157]){
    const {g,u,h,step,plan}=scene(id)
    launchCharm(g,u)
    step(12)
    Object.assign(h,{stun:1.5,silence:2,frozen:1.5})
    const cue=plan()
    if(id===1157)assert.deepEqual(cue,{clear:'Frozen',at:2})
    else assert.equal(cue.at,25/30)
    assert.ok(useActive(g,h))
    assert.equal(h.stun,id===1157?0:1.5)
    assert.equal(h.silence,id===1157?0:2)
    assert.ok(!plan())
    step(13)
    assert.ok(h.stun>g.time,'Dispel does not prevent a later Charm')
  }
})

test('a guard cue respects concealment, slot selection, cooldown and damage already covered',()=>{
  const {g,u,h,step,plan}=scene()
  launchCharm(g,u)
  step(10)
  assert.ok(plan())
  for(const [key,value] of Object.entries({skyReady:1,moonUntil:1,recall:.8,shroud:1,teleport:1,invulnerable:1})){
    const was=h[key]
    h[key]=value
    assert.ok(!plan(),key)
    h[key]=was
  }
  g.practice.guard.add(h)
  assert.ok(!plan())
  g.practice.guard.clear()
  Object.assign(u,{revealed:0,hiddenUntil:3})
  assert.ok(!plan())
  u.hiddenUntil=0
  Object.assign(h,{shield:1800,shieldUntil:2})
  assert.ok(!plan())
  h.shieldUntil=.8
  assert.ok(plan())
  g.settings.shotWarnings=false
  assert.ok(!plan())
  g.settings.shotWarnings=true
  g.replay=true
  assert.ok(!plan())
  g.replay=false
  assert.ok(purchase(h,indexOf(1239)))
  assert.ok(selectActive(h,1239))
  assert.ok(!plan())
  assert.ok(selectActive(h,11311))
  assert.ok(plan())
})

test('Dispel only advertises survivable damage and names the lethal protection it preserves',()=>{
  const {g,u,h,step,plan}=scene()
  launchCharm(g,u)
  step(12)
  h.hp=500
  assert.ok(!plan())
  h.hp=1000
  assert.equal(plan()?.prevent,'KO')
  assert.ok(purchase(h,indexOf(1337)))
  h.hp=900
  assert.equal(plan()?.prevent,'Revive')
  assert.ok(purchase(h,indexOf(1127)))
  h.hp=900
  assert.equal(plan()?.prevent,'Destiny')
  assert.ok(useActive(g,h))
  step(13)
  assert.ok(h.hp>1&&!h.revives&&!h.curtainReady)
})

test('bots reserve Sky Dome for sustained control and keep Purify ready',()=>{
  for(const [level,ticks] of [['Easy',11],['Standard',6],['Hard',4]]){
    const {g,h,step}=scene(1157,level)
    Object.assign(h,{common:'cleanse',stun:2})
    step(15)
    assert.ok(!h.skyReady&&h.stun)
    g.practice.ai=true
    g.settings.shotWarnings=false
    step(ticks-1)
    assert.ok(!h.skyReady&&h.stun)
    step()
    assert.ok(h.skyReady&&!h.stun&&!h.purifyAt&&!h.commonReady)
  }
  const {g,h,step}=scene(1157)
  h.stun=.4
  g.practice.ai=true
  step(15)
  assert.ok(!h.skyReady)
})

test('Pure Sky waits for a committed hit even at low HP and can intercept a tower shot above half HP',()=>{
  const {g,h,step,plan}=scene()
  g.practice.ai=true
  h.hp=300
  h.heroCombat=10
  h.stun=1
  step(15)
  assert.ok(!h.skyReady)
  g.time=20
  h.hp=h.max*.6
  const tower=g.defenses.find(d=>!d.team&&d.kind==='tower')
  Object.assign(tower,{x:44,y:50,atk:h.hp*1.1})
  g.attack(tower,h)
  const hit=plan()
  assert.equal(hit.hit.u,tower)
  assert.equal(hit.prevent,'KO')
  assert.ok(!h.skyReady)
  while(g.time<hit.at)step()
  assert.ok(h.skyReady&&h.hp)
  assert.ok(h.skyUntil-3>=hit.at-.2-1e-8)
})

test('Blood Fury pays for a growing shield once per tick and keeps the HP cost separate from damage',()=>{
  for(const id of [1328,1350]){
    const {g,u,h,step}=scene(id)
    u.magic=620
    assert.ok(useActive(g,h))
    assert.ok(g.cast(u,2))
    step(15)
    const start=h.hp,shield=h.furyShield,state={...h.bloodConversion}
    const events=projectSequence(g,h,incomingHits(g,h)),fire=incomingFire(g,h)
    assert.equal(events.length,5)
    assert.deepEqual(h.bloodConversion,state)
    assert.equal(h.furyShield,shield)
    near(fire.hpLoss,events.reduce((n,e)=>n+e.hpLoss,0))
    for(const event of events){
      while(g.time<event.hit.at)step()
      near(h.hp,event.hp)
    }
    near(fire.health,h.hp)
    near(fire.remaining,h.hp+shieldTotal(h,g.time))
    assert.ok(start-h.hp>fire.hpLoss&&fire.hpLoss>0)
  }
})

test('the last Blood Fury payment cannot kill, and its shield expires before contacts on that tick',()=>{
  for(const low of [false,true]){
    const {g,h,u,step}=scene()
    assert.ok(purchase(h,indexOf(1328)))
    assert.ok(selectActive(h,1328))
    step()
    assert.ok(useActive(g,h))
    step(118)
    if(low)h.hp=2
    const hits=[120,120,121].map(n=>({u,at:n/30,power:100,pure:true}))
    const preview=projectCast(g,h,hits)
    step()
    for(let i=0;i<2;i++)g.hurt(u,h,100,false,true)
    step()
    if(low)assert.equal(h.hp,1)
    assert.equal(h.furyShield,0)
    assert.equal(h.bloodConversion,null)
    g.hurt(u,h,100,false,true)
    near(preview.health,h.hp)
    near(preview.hpLoss,low?1:100)
  }
})

test('the low HP threshold still ignores chip damage and enchanted true damage',()=>{
  const {g,h,u,plan}=scene()
  Object.assign(u,{hero:hero(123),x:48,atk:500,revealed:30})
  h.revealed=30
  g.attack(u,h)
  assert.ok(!plan())
  h.hp=.45*h.max
  assert.ok(!plan())
  h.hp--
  assert.ok(plan().saved>=.02*h.max)
  u.enchant=3
  assert.ok(incomingHits(g,h)[0].pure)
  assert.ok(!plan())
  u.enchant=0
  g.shots[0].damage=100
  assert.ok(!plan())
})
