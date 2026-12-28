import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {rotation} from '../web/bot-combat.js'
import {fluxEstimate,teamAid,incomingFire} from '../web/team-aid.js'
import {fluxCovers} from '../web/sun-bin.js'
import {purchase,indexOf} from '../web/equipment.js'

const pick=id=>heroes.find(h=>h.id===id)
function scene(){
  const g=new Match(pick(118))
  g.time=90
  g.wave=Infinity
  g.defend=()=>{}
  const u=Object.assign(g.player,{x:50,y:50,ranks:[1,1,1],common:'flash',gold:3000,nextShop:200})
  const h=Object.assign(g.heroes.find(h=>h.hero.id===169),{x:55,y:50,hp:4000,max:4000})
  const tower=Object.assign(g.defenses.find(d=>d.team===1&&d.kind==='tower'),{x:61,y:50,atk:800})
  function fire(amount=800,target=h){
    tower.next=tower.busy=0
    g.attack(tower,target)
    const shot=g.shots.at(-1)
    tower.focus=null
    shot.damage=amount
    return shot
  }
  function advance(){
    g.bot=()=>{}
    for(let i=0;i<63;i++)g.tick(1/30)
  }
  return {g,u,h,fire,advance}
}

test('Time Flux forecasts post-shield loss and the bot recovers it at the original rank',()=>{
  const {g,u,h,fire,advance}=scene()
  u.ranks[1]=3
  Object.assign(h,{shield:200,shieldUntil:91,wounded:91,imperil:93})
  fire()
  const plan=teamAid(g,u)
  assert.equal(plan.skill,'Time Flux')
  assert.equal(plan.target,h)
  assert.equal(plan.recovery,Math.round(600*.35*.65))
  assert.equal(h.shield,200)
  assert.equal(h.hp,4000)
  g.bot(u,1/30)
  assert.equal(h.flux.until,92)
  assert.equal(u.flux.until,92)
  u.ranks[1]++
  advance()
  assert.equal(Math.round(u.healing),plan.recovery)
  assert.equal(h.hp,3400+600*.35*.65)
})

test('passive shields refreshing before a shot reduce the preview and the actual recovery',()=>{
  for(const [id,loss] of [[152,350],[117,500]]){
    const {g,u,h,fire,advance}=scene()
    Object.assign(h,{hero:pick(id),bonus:{},shield:0,earth:90.1,combatUntil:90.1})
    fire()
    assert.equal(incomingFire(g,h).hpLoss,loss)
    assert.equal(h.shield,0)
    assert.equal(fluxEstimate(g,u,h),Math.round(loss/4))
    assert.ok(g.cast(u,1))
    advance()
    assert.equal(u.healing,loss/4)
  }
})

test('the forecast accounts for Bloodline at the projected HP and excludes lethal hits and full absorbs',()=>{
  const {g,u,h,fire}=scene()
  h.defenseItems=new Set([1334])
  fire()
  assert.equal(fluxEstimate(g,u,h),220)
  h.hp=800
  assert.equal(fluxEstimate(g,u,h),0)
  assert.equal(teamAid(g,u),undefined)
  Object.assign(h,{shield:800,shieldUntil:91})
  assert.equal(fluxEstimate(g,u,h),0)
  assert.equal(teamAid(g,u),undefined)
  h.shieldUntil=90.05
  assert.equal(incomingFire(g,h).hpLoss,800)
})

test('two smaller hits justify one area cast at the inclusive eight-unit boundary',()=>{
  const {g,u,h,fire}=scene()
  h.x=58
  fire(200)
  assert.equal(teamAid(g,u),undefined)
  const a=Object.assign(g.heroes[1],{x:56,y:50,hp:4000,max:4000})
  fire(220,a)
  assert.equal(teamAid(g,u)?.target,a)
  assert.ok(fluxCovers(u,h))
  h.x+=.001
  assert.equal(teamAid(g,u),undefined)
  assert.ok(g.cast(u,1))
  assert.ok(a.flux)
  assert.ok(!h.flux)
})

test('urgent Heal and Rescue take priority over a delayed rewind',()=>{
  const {g,u,h,fire}=scene()
  h.hp=1500
  fire()
  assert.equal(teamAid(g,u)?.skill,'Time Flux')
  u.common='heal'
  assert.equal(teamAid(g,u)?.skill,'Heal')
  assert.ok(purchase(u,indexOf(1724)))
  assert.equal(teamAid(g,u)?.skill,'Rescue')
})

test('Sun Bin holds Flux when farming and cannot recommend an unavailable cast',()=>{
  const {g,u,h,fire}=scene()
  const m=g.add(1,'minion',{x:53,y:50},500,10,1)
  assert.ok(!rotation(g,u,m,3).includes(1))
  assert.equal(teamAid(g,u),undefined)
  fire()
  for(const [key,value] of Object.entries({mana:0,ranks:[1,0,1],cd:[0,91,0],stun:91,silence:91,
    moonUntil:91,shotReady:91,recall:91,teleport:true,flux:{until:91}})){
    const before=u[key]
    u[key]=value
    assert.equal(teamAid(g,u),undefined,key)
    u[key]=before
  }
  g.portal.channel={u}
  assert.equal(teamAid(g,u),undefined)
  g.portal.channel=null
  assert.equal(teamAid(g,u)?.target,h)
})

test('escape speed requires recent visible hero pressure and never rewinds an earlier hit',()=>{
  const {g,u,h}=scene()
  const enemy=Object.assign(g.heroes[5],{x:57,y:50})
  g.hurt(enemy,h,1800,false,true)
  assert.equal(teamAid(g,u)?.incoming,false)
  assert.equal(fluxEstimate(g,u,h),0)
  const visible=g.concealed
  g.concealed=e=>e===enemy
  assert.equal(teamAid(g,u),undefined)
  g.concealed=visible
  g.time+=1
  assert.equal(teamAid(g,u),undefined)
})

test('an earlier shot delays Zhaojun’s shield refresh past the second impact',()=>{
  const {g,u,h,fire,advance}=scene()
  Object.assign(h,{hero:pick(152),bonus:{},shield:0,combatUntil:90.2})
  Object.assign(fire(100),{flyAt:90,x:h.x+1,y:h.y})
  fire()
  assert.equal(incomingFire(g,h).hpLoss,900)
  assert.equal(fluxEstimate(g,u,h),225)
  assert.ok(g.cast(u,1))
  advance()
  assert.equal(u.healing,225)
})

test('hidden ranged attacks, practice protection and replay cannot trigger an aid cue',()=>{
  const {g,u,h}=scene()
  const enemy=Object.assign(g.heroes[5],{x:57,y:50})
  g.shots.push({u:enemy,v:h,life:h.life,handX:0,speed:30,x:56,y:50,damage:900})
  assert.ok(fluxEstimate(g,u,h)>0)
  assert.equal(teamAid(g,u)?.target,h)
  const visible=g.concealed
  g.concealed=e=>e===enemy
  assert.equal(fluxEstimate(g,u,h),0)
  assert.equal(teamAid(g,u),undefined)
  g.concealed=visible
  g.practice={guard:new Set([h])}
  assert.equal(fluxEstimate(g,u,h),0)
  assert.equal(teamAid(g,u),undefined)
  g.practice=null
  g.replay=true
  assert.equal(teamAid(g,u),undefined)
})

test('Time Flux excludes Blood Fury payments and cannot rescue a lethal hit during conversion',()=>{
  const {g,u,h,fire}=scene()
  Object.assign(h,{hp:800,bloodUntil:90.1,furyShield:1500,
    bloodConversion:{start:86.1,hp:600,shield:1600,paid:.975,pulse:0}})
  const shot=fire(790)
  const forecast=incomingFire(g,h)
  assert.equal(forecast.health,0)
  assert.equal(forecast.hpLoss,785)
  assert.equal(fluxEstimate(g,u,h),0)
  shot.damage=400
  assert.equal(fluxEstimate(g,u,h),100)
})

test('a visible attack can apply Imperil before a new Time Flux pays, without modifying the target',()=>{
  for(const item of [11210,12211]){
    const {g,u,h}=scene()
    const enemy=Object.assign(g.heroes[5],{x:57,y:50,gold:5000})
    assert.ok(purchase(enemy,indexOf(item)))
    const shot={u:enemy,v:h,life:h.life,handX:0,speed:30,x:56,y:50,damage:900}
    g.shots.push(shot)
    const state=()=>[h.hp,h.imperil,h.imperilItem,h.flux]
    const before=state()
    const fire=incomingFire(g,h)
    const expected=Math.round(fire.hpLoss*.25*.65)
    assert.ok(expected>0)
    assert.equal(fluxEstimate(g,u,h,fire),expected)
    assert.equal(teamAid(g,u).recovery,expected)
    assert.deepEqual(state(),before)
    shot.secondary=true
    assert.equal(fluxEstimate(g,u,h),Math.round(incomingFire(g,h).hpLoss*.25))
    shot.secondary=false
    h.shield=2000
    h.shieldUntil=92
    assert.equal(fluxEstimate(g,u,h),0)
  }
})
