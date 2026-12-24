import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,purchase} from '../web/equipment.js'
import {useActive} from '../web/active-items.js'
import {protectingWinds} from '../web/traits.js'
import {darkCurtain} from '../web/weapons.js'
import {protectionProgress} from '../web/health.js'
import {observeMovement,openRival} from '../web/bot-combat.js'
import {riverTarget} from '../web/river-team.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

function duel(hero,{skills=false,speed=0,distance,difficulty='Standard'}={}){
  const g=new Match(hero,{difficulty}),u=g.player,v=g.heroes[5]
  g.player=v
  g.time=80
  g.wave=Infinity
  Object.assign(u,{x:50,y:50,baseSpeed:speed,ranks:skills?[1,1,1]:[0,0,0],gold:0,
    level:4,nextShop:90,common:'flash'})
  Object.assign(v,{hero:heroes[0],x:50+(distance??Math.min(u.range-.2,5.5)),y:50,gold:3000})
  assert.ok(purchase(v,indexOf(1239)))
  const bot=g.bot.bind(g),hurt=g.hurt.bind(g),hits=[],attacks=[]
  g.bot=(actor,dt)=>{if(actor===u)bot(actor,dt)}
  g.hurt=(a,b,...args)=>{
    const dealt=hurt(a,b,...args)
    if(a===u&&b===v)hits.push({time:g.time,dealt})
    return dealt
  }
  function tick(n){
    for(let i=0;i<n;i++){
      g.tick(1/30)
      if(u.attackAt===g.time)attacks.push(g.time)
    }
  }
  return {g,u,v,tick,hits,attacks}
}

test('all heroes time actual basic contacts after Moonguard across ranges and attack rates',()=>{
  for(const h of heroes)for(const opts of [{},{distance:1,speed:125},{distance:h.range-.01,speed:200}]){
    const {g,v,tick,hits,attacks}=duel(h,opts)
    const label=h.name+' '+(opts.speed||0)
    assert.ok(useActive(g,v))
    tick(63)
    // The point-blank off-hand bolt can hit immediately.
    if(h.id===174&&opts.distance===1)assert.equal(attacks[0],v.moonUntil)
    else assert.ok(attacks[0]<v.moonUntil,label)
    assert.ok(hits[0]?.time>=v.moonUntil&&hits[0].dealt>0,label)
    assert.ok(hits[0].time-v.moonUntil<.35,label)
  }
})

test('delayed ground spells can punish the exit while other abilities wait',()=>{
  for(const h of heroes){
    const {g,v,u,tick,hits}=duel(h,{skills:true,difficulty:'Hard'})
    assert.ok(useActive(g,v))
    tick(44)
    assert.equal(hits.length,0,h.name)
    if(h.id===152)assert.ok(u.cd[1]>g.time)
    if(h.id===142)assert.ok(!(u.beam>g.time))
    tick(6)
    assert.ok(hits[0]?.dealt>0,h.name)
    if(h.id===152)assert.ok(v.frozen>g.time)
  }
})

test('Easy, missed activation and broken vision wait for vulnerability before winding up',()=>{
  for(const scenario of ['Easy','hidden','lost']){
    const {g,u,v,tick,attacks}=duel(heroes[0],{difficulty:scenario==='Easy'?'Easy':'Hard'})
    if(scenario==='hidden')u.x=10
    assert.ok(useActive(g,v))
    if(scenario==='lost'){
      assert.equal(v.moonSeenAt,80)
      u.x=10
      observeMovement(g,1/30)
    }
    u.x=50
    if(scenario!=='Easy'){
      assert.equal(v.moonSeenAt,null)
      assert.equal(protectionProgress(v,81,u.team),0)
      assert.ok(protectionProgress(v,81,v.team)>0)
    }
    tick(49)
    assert.ok(attacks[0]>=v.moonUntil,scenario)
  }
})

test('a vulnerable nearby rival draws the attack and a protected rival cannot distract river help',()=>{
  const {g,u,v,tick,hits}=duel(heroes[1],{distance:1})
  const b={x:50,y:52,hp:10000,max:10000}
  assert.ok(useActive(g,v))
  assert.equal(riverTarget(g,u,{objective:b}),b)
  const enemy=g.heroes[6]
  Object.assign(enemy,{x:50,y:51.5,untargetableUntil:81})
  assert.equal(openRival(g,u),undefined)
  enemy.untargetableUntil=0
  assert.equal(openRival(g,u),enemy)
  assert.equal(riverTarget(g,u,{objective:b}),enemy)
  const hp=enemy.hp
  tick(20)
  assert.ok(enemy.hp<hp)
  assert.equal(hits.length,0)
})

test('mobile Dark Curtain protects until the tag drops without a predicted shot',()=>{
  const {g,v,tick,attacks}=duel(heroes[0])
  darkCurtain(v,g.time)
  tick(35)
  assert.ok(attacks[0]>=v.curtainUntil)
})

test('protection strips keep their own clocks through overlapping effects and reverse seeks',()=>{
  const g=new Match(heroes[0]),u=g.heroes[5]
  Object.assign(g.player,{x:50,y:50})
  Object.assign(u,{x:52,y:50,gold:3000,curtainAge:125})
  assert.ok(purchase(u,indexOf(1239)))
  beginRecording(g)
  const at=t=>{g.time=t;captureFrame(g)}
  at(1)
  assert.ok(useActive(g,u))
  at(1.1)
  at(1.75)
  at(3)
  darkCurtain(u,3)
  const half=(3+u.curtainUntil)/2
  at(3.1)
  protectingWinds(g,u)
  at(half)
  at(4.6)
  at(6)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const [time,want] of [[6,0],[4.6,.25],[half,.5],[3,0],[1.75,.5],[.5,0],[half,.5]]){
    seek(time,0)
    const value=protectionProgress(game.heroes[5],time,game.player.team)
    assert.ok(Math.abs(value-want)<1e-6,time+' got '+value)
  }
})

function autoDuel(id,settings={}){
  const g=new Match(heroes.find(h=>h.id===id),{autoAttack:true,...settings})
  const u=g.player,[v,other]=g.heroes.slice(5)
  g.time=80
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50})
  Object.assign(v,{x:52,y:50,hp:2000,max:5000})
  protectingWinds(g,v)
  const tick=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,u,v,other,tick}
}

test('idle attacks and bots hold ordinary physical swings and resume when Winds ends',()=>{
  for(const h of heroes){
    if(h.id===110)continue
    const idle=autoDuel(h.id),bot=duel(h)
    protectingWinds(bot.g,bot.v)
    for(const {u,tick,v} of [idle,bot]){
      tick(59)
      assert.equal(u.attackAt,undefined,h.name)
      tick(3)
      assert.ok(u.attackAt>=v.immune,h.name)
    }
  }
})

test('feathers, icicles, enhanced thunder and enchanted slashes hit through Winds',()=>{
  for(const [id,boost] of [[110,{}],[152,{hits:2}],[537,{thunderHit:85}],[123,{enchant:85}]]){
    const {g,u,v,tick}=autoDuel(id)
    Object.assign(u,boost)
    const hp=v.hp
    for(let i=0;i<5;i++)assert.equal(g.attackMoveScan().target,v)
    for(const key in boost)assert.equal(u[key],boost[key])
    tick(20)
    assert.ok(v.hp<hp,u.hero.name)
    if(id!==110)assert.equal(g.attackTarget(u.range,true),id===123?v:null)
    v.invulnerable=83
    assert.equal(g.attackTarget(u.range,true),null)
    assert.equal(g.attackMoveScan().target,null)
  }
})

test('automatic targeting filters blocked hits under each priority and leaves manual targeting alone',()=>{
  for(const target of ['weak','absolute','near',undefined]){
    const {g,u,v,other,tick}=autoDuel(166,{target})
    Object.assign(other,{x:50,y:52.5,hp:3000,max:4000})
    assert.equal(g.attackTarget(),v)
    assert.equal(g.attackMoveScan().target,other)
    assert.equal(g.attackTarget(u.range,true),other)
    assert.ok(g.lockHero(v))
    assert.equal(g.attackTarget(u.range,true),null)
    assert.equal(g.attackMoveScan().target,other)
    assert.equal(g.lockedHero(),v)
    assert.equal(g.attackTarget(),v)
    tick(59)
    assert.equal(u.attackAt,undefined)
    tick(1)
    assert.equal(u.lastStrike.target,v)
    assert.equal(g.attackMoveScan().target,v)
  }
})

test('a manual press bypasses immunity preference and the unlocked follow-up keeps its pin',()=>{
  const {g,u,v,other,tick}=autoDuel(166,{target:'near'})
  Object.assign(other,{x:50,y:51})
  Object.assign(g.input,{attackPressed:true,attack:true,attackMode:'basic',hover:v})
  tick(1)
  const first=u.attackAt
  assert.equal(u.lastStrike.target,v)
  Object.assign(g.input,{attack:false,attackMode:null,hover:null})
  tick(58)
  assert.equal(u.attackAt,first)
  assert.equal(g.input.autoTarget.target,v)
  tick(1)
  assert.equal(u.attackAt,v.immune)
  assert.equal(u.lastStrike.target,v)
})

test('bots spend magic and true damage during Winds and reserve physical skills',()=>{
  for(const h of heroes){
    const {g,u,v,attacks,hits,tick}=duel(h,{skills:true})
    protectingWinds(g,v)
    tick(59)
    if([166,142,169,106,109,152,129,184,118,193,110,537].includes(h.id)){
      assert.ok(hits.some(h=>h.dealt>0),h.name)
    }
    if([105,538,174,167,112,114,117,153].includes(h.id)){
      assert.ok(u.cd.every(t=>t<=g.time),h.name)
      assert.equal(attacks.length,0,h.name)
    }
    if(h.id===169)assert.ok(u.cd[1]>g.time&&u.cd[2]<=g.time)
  }
})

test('a river helper only changes targets when able to fight through Winds',()=>{
  const {g,v,u}=duel(heroes[1],{skills:true})
  const b={x:51,y:51,hp:10000,max:10000}
  protectingWinds(g,v)
  assert.equal(riverTarget(g,u,{objective:b}),v)
  u.mana=0
  assert.equal(riverTarget(g,u,{objective:b}),b)
  u.mana=500
  u.cd=[85,85,85]
  assert.equal(riverTarget(g,u,{objective:b}),b)
  u.cd[0]=0
  assert.equal(riverTarget(g,u,{objective:b}),v)
})

test('Winds can outlast Moonguard without baiting a physical attack or a grenade',()=>{
  for(const h of heroes.filter(h=>[112,117,169].includes(h.id))){
    const {g,v,u,tick,hits,attacks}=duel(h,{skills:true})
    protectingWinds(g,v)
    assert.ok(useActive(g,v))
    tick(59)
    assert.equal(attacks.length,0,h.name)
    if(h.id===169)assert.ok(hits[0].dealt>0&&hits[0].time>=v.moonUntil)
    else{
      assert.equal(hits.length,0,h.name)
      assert.ok(u.cd.every(t=>t<=g.time),h.name)
    }
  }
})

test('a waiting marksman backs up within reach and switches to an exposed enemy',()=>{
  const {g,u,v,tick,attacks}=duel(heroes.find(h=>h.id===169),{distance:2})
  protectingWinds(g,v)
  tick(15)
  const d=Math.hypot(u.x-v.x,u.y-v.y)
  assert.ok(d>3&&d<=u.range)
  assert.equal(attacks.length,0)
  const other=Object.assign(g.heroes[6],{x:v.x+.5,y:v.y})
  const hp=other.hp
  tick(24)
  assert.ok(other.hp<hp)
})
