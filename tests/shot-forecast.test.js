import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {globalGuide} from '../web/global-aim.js'
import {shotCaption,shotArrival} from '../web/shot-forecast.js'
import {bloodFury} from '../web/defensive-actives.js'
import {tickRate} from '../web/match-clock.js'
import {sunRelease,sunSpeed} from '../web/hou-yi.js'
import {leadAim} from '../web/bot-combat.js'
import {travel} from '../web/nav.js'
import {sunBox,rocketBox} from '../web/projectiles.js'

const hero=id=>heroes.find(h=>h.id===id)
function setup(id,d=35,target=174,time=90){
  const g=new Match(hero(id)),u=g.player,v=g.heroes[5],i=id===112?1:2
  g.time=time
  g.wave=Infinity
  g.bot=g.defend=g.playerActions=()=>{}
  Object.assign(u,{x:15,y:50,level:4,ranks:[1,1,1]})
  Object.assign(v,{hero:hero(target),x:u.x+d,y:50,hp:2000,max:5000,revealed:200})
  Object.assign(g.input,{shape:shape(u.hero,i),preview:{x:1,y:0}})
  const hidden=new Set(g.heroes.slice(6))
  const preview=()=>globalGuide(g,hidden).hit.forecast
  function land(){
    const forecast=preview()
    const before=g.time,seed=g.seed,hp=v.hp
    assert.deepEqual(preview(),forecast)
    assert.equal(g.seed,seed)
    assert.equal(g.time,before)
    assert.equal(v.hp,hp)
    assert.ok(g.cast(u,i,g.input.preview))
    const shots=()=>id===112?g.rockets:g.sunArrows
    for(let n=0;n<200&&shots().length;n++)g.tick(1/tickRate)
    assert.equal(shots().length,0)
    assert.equal(g.time,forecast.at)
    assert.ok(Math.abs(v.hp-forecast.remaining)<1e-6,v.hp+' vs '+forecast.remaining)
    if(v.hp)assert.ok(Math.abs(Math.max(0,v.stun-g.time)-forecast.stun)<1e-6)
    return forecast
  }
  return {g,u,v,preview,land,hidden}
}

for(const id of [169,112]){
  test(id+' forecast lands on the same simulation tick at point blank and across the map',()=>{
    for(const distance of [2,8,24,42,64]){
      const {land,v}=setup(id,distance)
      const result=land()
      assert.ok(v.hp<2000)
      assert.match(shotCaption(result),/^Hit in .* HP/)
      assert.equal(!!result.stun,id===169)
    }
  })
  test(id+' defense and damage bonuses can expire during flight',()=>{
    for(const duration of [.25,5]){
      const {g,u,v,land}=setup(id)
      Object.assign(v,{guardUntil:g.time+duration,shield:700,shieldUntil:g.time+duration})
      u.rageUntil=g.time+duration
      const hit=land()
      if(duration===5)assert.ok(hit.remaining>1980)
      else assert.ok(hit.remaining<1500)
    }
  })
  test(id+' Shroud, Destiny and Sanctuary survive repeated inspection and resolve once',()=>{
    for(const protection of ['Shroud','Destiny','Revive']){
      const {g,v,preview,land}=setup(id)
      v.hp=20
      if(protection==='Shroud')v.shroud=g.time+4
      if(protection==='Destiny')v.weapons=new Set([1127])
      if(protection==='Revive')v.defenseItems=new Set([1337])
      assert.equal(preview().protection,protection)
      assert.ok(!preview().lethal&&!v.revives&&!v.curtainReady)
      assert.equal(land().protection,protection)
      if(protection==='Revive')assert.ok(v.sanctuary)
      if(protection==='Destiny')assert.equal(v.hp,1)
      if(protection==='Shroud')assert.equal(v.shroud,0)
    }
  })
  test(id+' does not show a forecast for an unseen opponent or a cancelled aim',()=>{
    const {g,v,hidden}=setup(id)
    const guide=()=>globalGuide(g,hidden)
    assert.ok(guide().hit.forecast)
    hidden.add(v)
    assert.equal(guide().hit,undefined)
    hidden.delete(v)
    g.input.cancel=true
    assert.equal(guide(),undefined)
  })
}

test('stun applies Ice Armor before damage and Tough shortens the predicted control',()=>{
  const {v,land,preview}=setup(169)
  Object.assign(v,{iceArmor:true,boots:1422})
  assert.equal(preview().remaining,1700)
  assert.ok(!v.iceBarrier&&!v.iceReady)
  const hit=land()
  assert.ok(Math.abs(hit.stun-3.5*.9*.75)<1e-8)
})

test('a physical block still allows the stun or missing-health magic hit through',()=>{
  for(const id of [112,169]){
    const {g,v,land}=setup(id)
    v.immune=g.time+5
    const hit=land()
    if(id===169)assert.ok(hit.stun&&hit.remaining===2000)
    else assert.equal(hit.remaining,1850)
  }
})

test('the cannon prices the magic portion against Mist Veil using missing HP before contact',()=>{
  const {g,v,preview,land}=setup(112)
  Object.assign(v,{defenseItems:new Set([1335]),veil:110,veilReady:g.time+10})
  assert.equal(preview().remaining,1510)
  assert.equal(v.veil,110)
  land()
  assert.equal(v.veil,0)
})

test('Arthur can survive a distant arrow thanks to Holy Vanguard before contact',()=>{
  const {g,v,land}=setup(169,41,166)
  Object.assign(v,{hp:730,vanguardAt:g.time+1.5})
  const hit=land()
  assert.equal(hit.remaining,30)
  assert.ok(!hit.lethal)
})

test('the five-second heal counts only when the projectile arrives after its tick',()=>{
  const distance=sunBox.front+sunSpeed*(1-sunRelease)
  for(const extra of [0,.1]){
    const {v,preview}=setup(169,distance+extra,174,94)
    v.hp=799
    assert.equal(preview().lethal,!extra)
    if(extra)assert.equal(preview().remaining,v.hero.regen-1)
  }
})

test('close cannon checks Shroud and control immunity on release before predicting recoil',()=>{
  const {g,v,land,preview}=setup(112,2)
  v.indomitable=v.shroud=g.time+.1
  assert.ok(preview().delay>.2)
  assert.equal(v.x,17)
  land()
  assert.ok(v.x>17)
})

test('a visible recall must finish strictly before contact to escape',()=>{
  const {g,v,preview,land}=setup(169)
  const at=preview().at
  v.recall=at-1/tickRate
  assert.match(shotCaption(preview()),/Recall before impact/)
  assert.ok(!preview().lethal&&!preview().stun)
  v.recall=at
  assert.ok(land().stun)
  assert.ok(!v.recall&&v.hp<v.max&&g.time===at)
})

test('a cross-map lead converges on the contact tick of a moving target',()=>{
  for(const id of [169,112]){
    const {g,u,v}=setup(id)
    const bearing={x:Math.SQRT1_2,y:-Math.SQRT1_2}
    const speed=4
    v.observed={life:v.life,at:g.time,speed,dx:bearing.x,dy:bearing.y,x:v.x,y:v.y}
    const aim=leadAim(g,u,v,id===169?2:1,35,30)
    const front=id===169?sunBox.front:rocketBox.front
    const duration=shotArrival(g.time,id===112,aim.distance-front)-g.time
    const point={x:v.x,y:v.y}
    travel(point,bearing,duration*speed)
    assert.ok(Math.hypot(u.x+aim.x*aim.distance-point.x,u.y+aim.y*aim.distance-point.y)<=speed/tickRate+1e-8)
  }
})

test('Blood Fury and passive healing advance before distant cannon and arrow hits',()=>{
  for(const id of [112,169])for(const phantom of [false,true]){
    const {g,v,land,preview}=setup(id,35,174,94)
    bloodFury(g,v,phantom)
    const state={...v.bloodConversion}
    assert.ok(preview().at>95)
    assert.deepEqual(v.bloodConversion,state)
    assert.equal(v.furyShield,0)
    land()
  }
})

test('Mana Shield clears the arrow stun and can absorb the magic part of Shark Cannon',()=>{
  for(const id of [112,169]){
    const {v,land,preview}=setup(id)
    Object.assign(v,{hp:1800,magicItems:new Set([1227]),bonus:{}})
    const hit=preview()
    assert.equal(hit.stun,0)
    assert.equal(hit.remaining,id===112?1350:1000)
    assert.ok(!v.manaShieldReady)
    land()
    assert.ok(v.manaShield>0)
  }
})
