import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {rotation} from '../web/bot-combat.js'
import {shape} from '../web/aim.js'
import {healAim} from '../web/heal-aim.js'
import {requestSkill,skillDelay} from '../web/skill-buffer.js'
import {advanceTime,tickRate} from '../web/match-clock.js'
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

test('queued Time Flux starts after impacts on the tick a throw or stun ends',()=>{
  for(const lock of [0,2,'stun'])for(const delta of [-1,0,1]){
    const {g,u,h,fire}=scene()
    g.bot=()=>{}
    const step=n=>{while(n-->0)g.tick(1/tickRate)}
    fire()
    const wait=lock==='stun'?6:8
    const travel=Math.round((incomingFire(g,h).last-g.time)*tickRate)
    step(travel-wait-delta)
    if(lock==='stun')u.stun=advanceTime(g.time,wait/tickRate)
    else assert.ok(g.cast(u,lock,{x:0,y:1}))
    assert.equal(skillDelay(g,1).ticks,wait)
    const preview=healAim(g,shape(u.hero,1)).targets.find(row=>row.target===h)
    assert.ok(requestSkill(g,1))
    step(wait-1)
    assert.ok(!h.flux)
    step(1)
    assert.equal(h.flux.damage,0)
    step(2*tickRate)
    assert.equal(u.healing,delta===1?200:0)
    assert.equal(preview.amount,u.healing,lock+' offset '+delta)
  }
})

test('Time Flux spends shields on earlier hits and checks healing penalties at the queued payout',()=>{
  const {g,u,h,fire}=scene()
  g.bot=()=>{}
  Object.assign(h,{shield:400,shieldUntil:91,wounded:92.1})
  Object.assign(fire(),{x:h.x+1,y:h.y,flyAt:g.time})
  fire(600)
  assert.ok(g.cast(u,0,{x:0,y:1}))
  const preview=healAim(g,shape(u.hero,1)).targets.find(row=>row.target===h)
  assert.equal(h.shield,400)
  assert.ok(requestSkill(g,1))
  for(let n=0;n<70;n++)g.tick(1/tickRate)
  assert.equal(u.healing,150)
  assert.equal(preview.amount,u.healing)
})

test('Time Flux spends post-shield loss only up to missing HP after regen, paying first on a tie',()=>{
  for(const [start,shield,amount] of [[93,760,10],[93.5,760,0],[93.5,750,9],[93.5,0,200]]){
    const {g,u,h,fire,advance}=scene()
    g.time=start
    Object.assign(h,{shield,shieldUntil:start+1})
    fire()
    const preview=healAim(g,shape(u.hero,1)).targets.find(row=>row.target===h)
    assert.ok(g.cast(u,1))
    advance()
    assert.equal(u.healing,amount)
    assert.equal(preview.amount,u.healing)
  }
})

test('an older Hymn pulse on the Time Flux payout tick gets the first share of missing HP',()=>{
  const {g,u,h,fire,advance}=scene()
  Object.assign(h,{shield:600,shieldUntil:91})
  const c=Object.assign(g.makeHero(pick(184),0,2),{x:54,y:50,ranks:[1,1,1]})
  g.heroes.push(c)
  g.units.push(c)
  assert.ok(g.cast(c,0))
  fire()
  const preview=healAim(g,shape(u.hero,1)).targets.find(row=>row.target===h)
  assert.ok(g.cast(u,1))
  advance()
  // Three 60 HP pulses fill 180 of the 200 damage that pierced the shield.
  assert.equal(u.healing,20)
  assert.equal(preview.amount,u.healing)
})

test('queued Time Flux checks the inclusive radius during Tempest, even with Lead off',()=>{
  for(const [y,dir,stun,covered] of [
    [54.5,-1,false,true],[49.51,1,false,false],[49,1,false,true],
    [54.5,-1,true,false],[49.51,1,true,true]
  ]){
    const {g,u}=scene()
    g.bot=()=>{}
    g.settings.leadAim=false
    Object.assign(u,{x:51,y:44})
    const a=Object.assign(g.makeHero(pick(193),0,2),{x:51,y,ranks:[1,1,1]})
    g.heroes.push(a)
    g.units.push(a)
    assert.ok(g.cast(a,1,{x:0,y:dir}))
    if(stun)a.stun=g.time+.25
    assert.ok(g.cast(u,0,{x:1,y:0}))
    const preview=healAim(g,shape(u.hero,1)).targets.some(row=>row.target===a)
    assert.equal(a.y,y)
    assert.ok(requestSkill(g,1))
    for(let i=0;i<8;i++)g.tick(1/tickRate)
    assert.equal(a.y,stun?y:y+dir*2.5)
    assert.equal(!!a.flux,covered)
    assert.equal(preview,covered)
  }
})

test('Lead tracks allies walking into and out of queued Time Flux without a Cai Yan in the team',()=>{
  for(const offset of [1,1.42])for(const dir of [1,-1]){
    const {g,u,h}=scene()
    const step=n=>{while(n-->0)g.tick(1/tickRate)}
    g.settings.leadAim=true
    g.bot=(a,dt)=>{if(a===h)g.walk(h,{x:0,y:dir},dt)}
    Object.assign(u,{x:51,y:44})
    Object.assign(h,{x:51,y:52-dir*offset})
    step(4)
    assert.ok(g.cast(u,0,{x:1,y:0}))
    const guide=()=>healAim(g,shape(u.hero,1)).targets.some(row=>row.target===h)
    const preview=guide()
    g.settings.leadAim=false
    assert.equal(guide(),dir===1)
    g.settings.leadAim=true
    assert.ok(requestSkill(g,1))
    step(8)
    // At 1.42 the last walking step crosses the boundary after the cast.
    assert.equal(!!h.flux,offset===1?dir===-1:dir===1)
    assert.equal(preview,!!h.flux)
  }
})

test('the queued circle follows the caster up to the tick before activation',()=>{
  for(const dir of [-1,1]){
    const {g,u,h}=scene()
    g.bot=()=>{}
    g.settings.leadAim=false
    u.silence=90.2
    g.input.move.x=dir
    h.x=58+dir*.16
    const {origin,targets,when}=healAim(g,shape(u.hero,1))
    assert.equal(when,'2.2s')
    assert.equal(u.x,50)
    assert.ok(requestSkill(g,1))
    for(let i=0;i<5;i++)g.tick(1/tickRate)
    assert.ok(Math.abs(origin.x-u.x)<1e-8)
    g.tick(1/tickRate)
    assert.ok(u.flux)
    assert.equal(!!h.flux,dir===1)
    assert.equal(targets.some(row=>row.target===h),!!h.flux)
  }
})

test('a queued Flux cannot cover a fallen ally or survive the caster falling first',()=>{
  for(const self of [true,false]){
    const {g,u,h,fire}=scene()
    g.bot=()=>{}
    const victim=self?u:h
    victim.hp=100
    u.silence=90.2
    Object.assign(fire(800,victim),{x:victim.x+1,y:victim.y,flyAt:g.time})
    const plan=healAim(g,shape(u.hero,1))
    if(self)assert.equal(plan,undefined)
    else assert.ok(!plan.targets.some(row=>row.target===h))
    assert.ok(requestSkill(g,1))
    for(let i=0;i<8;i++)g.tick(1/tickRate)
    assert.equal(victim.hp,0)
    assert.equal(!!u.flux,!self)
    assert.ok(!h.flux)
  }
})

test('recasting Flux replaces the previous grant before it can fill the missing HP',()=>{
  const {g,u,h,fire,advance}=scene()
  g.bot=()=>{}
  assert.ok(g.cast(u,1))
  const old=h.flux
  old.damage=3200
  g.tick(1/tickRate)
  u.cd[1]=0
  fire()
  const row=healAim(g,shape(u.hero,1)).targets.find(row=>row.target===h)
  assert.equal(row.amount,200)
  assert.equal(h.flux,old)
  assert.equal(old.damage,3200)
  assert.ok(g.cast(u,1))
  advance()
  assert.equal(u.healing,row.amount)
})
