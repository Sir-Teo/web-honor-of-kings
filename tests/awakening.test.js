import test from 'node:test'
import {spinDanger} from '../web/spin-danger.js'
import {flashThreat} from '../web/flash-danger.js'
import {incomingHits,incomingFire,utilityThreats,rescueForecast} from '../web/team-aid.js'
import {moonThreat} from '../web/defensive-skills.js'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {awaken,awakeningStatus,stormTick,stormCapacity,boltRange} from '../web/awakening.js'
import {practiceAwakening} from '../web/practice.js'
import {statusList} from '../web/status-list.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

function arena(){
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  Object.assign(p,{x:50,y:50})
  g.time=1200+1/30
  awaken(p,g.time)
  return {g,p,e}
}

test('no idle lockout, hidden strikes or early pulses at the range boundary',()=>{
  const {g,p,e}=arena()
  Object.assign(e,{x:p.x+boltRange,y:p.y,hiddenUntil:g.time+20})
  const hp=e.hp
  assert.ok(g.concealed(e,p.team))
  stormTick(g,p)
  assert.equal(e.hp,hp)
  assert.equal(awakeningStatus(p,g.time).bolt,'Ready')
  e.hiddenUntil=0
  e.revealed=g.time+20
  e.x+=.001
  stormTick(g,p)
  assert.equal(e.hp,hp)
  e.x=p.x+boltRange
  g.time=1200+2/30
  stormTick(g,p)
  assert.equal(e.hp,hp-e.max*.02)
  assert.equal(awakeningStatus(p,g.time).bolt,'In 3.0s')
  const remaining=e.hp
  g.time=1203+1/30
  stormTick(g,p)
  assert.equal(e.hp,remaining)
  assert.equal(awakeningStatus(p,g.time).bolt,'In 0.1s')
  g.time=1203+2/30
  stormTick(g,p)
  assert.equal(e.hp,remaining-e.max*.02)
})

test('standard Storm respects teleport protection and strikes minions without a winter slow',()=>{
  const {g,p,e}=arena()
  Object.assign(e,{x:51,y:50,teleportGuards:1})
  const hp=e.hp,slow=e.slow
  const m=g.add(1,'minion',{x:52,y:50},1000,0,1)
  stormTick(g,p)
  assert.equal(e.hp,hp)
  assert.equal(e.slow,slow)
  assert.equal(m.hp,800)
  assert.ok(!(m.slow>g.time))
})

test('the shield countdown restarts on damage in either direction and refills at current growth',()=>{
  const {g,p,e}=arena()
  const initial=p.stormShield
  g.time=1225
  g.hurt(e,p,100,false,true)
  assert.equal(awakeningStatus(p,g.time).shield,(initial-100)+' HP · Refill in 5.0s')
  g.time=1229+1/30
  g.hurt(p,e,15)
  g.time=1234
  stormTick(g,p)
  assert.equal(p.stormShield,initial-100)
  assert.match(statusList(g).find(r=>r.key==='stormUntil').detail,/Refill in 0.1s/)
  g.time=1234+1/30
  stormTick(g,p)
  assert.equal(p.stormShield,Math.round(.215*p.max))
  assert.equal(p.refreshStorm,0)
  assert.equal(stormCapacity(p,3000),Math.round(.5*p.max))
})

test('a cooldown ending at the expiry cannot promise another strike or refill',()=>{
  const {g,p,e}=arena()
  const end=p.stormUntil
  Object.assign(e,{x:51,y:50})
  g.time=end-3
  g.hurt(e,p,200,false,true)
  stormTick(g,p)
  const hp=e.hp,status=awakeningStatus(p,g.time)
  assert.equal(status.bolt,'No more strikes')
  assert.match(status.shield,/No refill/)
  g.time=end
  stormTick(g,p)
  assert.equal(e.hp,hp)
  assert.equal(awakeningStatus(p,end),null)
  assert.deepEqual([p.stormShield,p.refreshStorm,p.stormBolt,p.stormUntil],[0,0,0,0])
})

test('one Tempest Vanguard cannot reset disruption by alternating towers',()=>{
  const {g}=arena()
  const dragon=Object.assign(g.add(0,'minion',{x:50,y:50},8000,100,8),{tempest:true})
  const [a,b]=g.defenses.filter(v=>v.team===1&&v.tier===3)
  g.landShot({u:dragon,v:a,damage:200,laneType:'tempestHeavy',release:g.time})
  const end=a.stun
  g.time+=2
  g.landShot({u:dragon,v:b,damage:200,laneType:'tempestHeavy',release:g.time})
  assert.ok(b.stun>end)
  g.time=end+1
  g.landShot({u:dragon,v:a,damage:200,laneType:'tempestHeavy',release:g.time})
  assert.equal(a.stun,end)
})

test('the practice reward is personal and does not move the player, reset the river or give gold',()=>{
  const g=new Match(heroes[0],{},null,heroes,null,'Standard',null,heroes[1]),p=g.player
  const state=()=>[g.time,p.x,p.y,p.gold,g.wave,g.practice.river,g.storm.deadUntil,g.storm.hp,
    g.objectives.length,g.vanguards.slice(),g.tempestWaves.slice()]
  const before=state()
  assert.equal(practiceAwakening(new Match(heroes[0])),false)
  p.stun=1
  assert.equal(practiceAwakening(g),false)
  p.stun=0
  assert.equal(practiceAwakening(g),true)
  assert.equal(p.stormUntil,90)
  assert.equal(g.heroes[1].stormUntil,undefined)
  assert.equal(practiceAwakening(g),false)
  assert.deepEqual(state(),before)
})

test('the recorded cooldown follows each strike through forward and backward field seeks',()=>{
  const {g,p,e}=arena()
  beginRecording(g)
  const ready=p.stormBolt
  Object.assign(e,{x:52,y:50})
  for(const t of [1201,1204,1207]){
    g.time=t
    stormTick(g,p)
    captureFrame(g)
  }
  const track=structuredClone(finishRecording(g)),{game,seek}=fieldPlayback(g,track.field)
  for(const [t,bolt] of [[1207,1210],[1206,1207],[1201,1204],[1200.9,ready],[1204,1207]]){
    seek(t,0)
    assert.equal(game.player.stormBolt,bolt)
    assert.equal(game.player.stormShield,p.stormShield)
  }
})

test('the Storm tile changes from ready to cooldown to spent on the discharge tick',()=>{
  const {g,p,e}=arena()
  Object.assign(e,{x:52,y:50})
  const label=()=>statusList(g).find(s=>s.key==='stormUntil')?.label
  assert.deepEqual(label(),['Storm 90s','Bolt ready'])
  stormTick(g,p)
  assert.deepEqual(label(),['Storm 90s','Bolt in 3.0s'])
  g.time=p.stormBolt
  assert.equal(label()[1],'Bolt ready')
  g.time=p.stormUntil-3
  stormTick(g,p)
  assert.deepEqual(label(),['Storm 3s','Bolt spent'])
  g.time=p.stormUntil
  assert.equal(label(),undefined)
})

test('the strike starts above each victim and replay seeks keep the live actor out of the effect',()=>{
  const {g,p,e}=arena()
  Object.assign(e,{x:52,y:50,revealed:1210})
  beginRecording(g)
  g.time=1201
  stormTick(g,p)
  captureFrame(g)
  const f=g.fx.find(f=>f.awakening)
  assert.equal(f.target,e)
  assert.deepEqual([f.p.x,f.p.y,f.height,f.duration],[52,50,.7,1])
  g.time=1201.2
  e.x=53
  captureFrame(g)
  g.time=1202
  captureFrame(g)
  const track=structuredClone(finishRecording(g)),{game,seek}=fieldPlayback(g,track.field)
  for(const [t,x] of [[1201.2,53],[1202,null],[1201,52],[1200.9,null],[1201.2,53]]){
    seek(t,0)
    const strike=game.fx.find(f=>f.awakening)
    if(x==null){assert.equal(strike,undefined);continue}
    assert.equal(strike.p.x,52)
    assert.notEqual(strike.target,e)
    assert.equal(strike.target.x,x)
    assert.equal(strike.targetLife,strike.target.life)
  }
})

function defensiveArena(before=false,id=109){
  const g=new Match(heroes.find(h=>h.id===id),{autoAttack:false})
  const h=g.player,u=g.heroes.find(v=>v.team!==h.team)
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(h,{x:50,y:50,hp:4000,max:4000,shield:0})
  Object.assign(u,{x:56,y:50,revealed:10})
  if(before)g.units.unshift(...g.units.splice(g.units.indexOf(u),1))
  awaken(u,0)
  u.stormBolt=.5
  return {g,h,u,step(n){while(n-->0)g.tick(1/30)}}
}

test('opposing Storm predicts true damage after shields and works through physical immunity and Shroud',()=>{
  for(const [hp,shield,label] of [[1000,0,'−80 HP'],[1000,75,'−5 HP'],[100,200,'Shielded'],[80,0,'Lethal']]){
    const {g,h,u,step}=defensiveArena()
    Object.assign(h,{hp,shield,shieldUntil:1,shroud:1,immune:1})
    const state=()=>[u.stormBolt,h.hp,h.slow,h.shield,h.shroud,h.immune,g.fx.length,g.seed]
    const initial=state()
    const danger=spinDanger(g,h)
    assert.equal(danger.impact,label)
    assert.equal(danger.first.at,.5)
    assert.equal(danger.first.radius,boltRange)
    assert.equal(incomingHits(g,h)[0].pure,true)
    const fire=incomingFire(g,h)
    assert.deepEqual(state(),initial)
    step(14)
    assert.equal(h.hp,hp)
    step(1)
    assert.equal(h.hp,fire.health)
    assert.equal(u.stormBolt,3.5)
    if(h.hp){
      assert.equal(h.shroud,1)
      assert.equal(h.slow,initial[2])
    }
  }
})

test('Flash, held movement and attack warnings use the same inclusive Storm range and scan order',()=>{
  for(const before of [true,false]){
    const {g,h,u,step}=defensiveArena(before)
    u.x=h.x+boltRange
    u.stormBolt=1/30
    assert.equal(flashThreat(g,{x:49,y:50}).label,'Clears Storm')
    assert.equal(flashThreat(g,{x:50,y:50}).label,'In Storm')
    assert.equal(!!spinDanger(g,h).exit,!before)
    g.input.move.x=-1
    assert.equal(!!spinDanger(g,h),before)
    assert.equal(!!incomingHits(g,h),before)
    step(1)
    assert.ok(h.x<50)
    assert.equal(h.hp,before?3920:4000)
  }
})

test('a ready pulse checks for earlier visible targets before warning about entering its range',()=>{
  for(const mode of ['solo','wave','untargetable','protected']){
    const {g,h,u,step}=defensiveArena()
    u.stormBolt=0
    u.x=h.x+boltRange+.65
    if(mode!=='solo'){
      const m=g.add(h.team,'minion',{x:u.x-2,y:50},2000,0,1)
      if(mode==='untargetable')m.untargetableUntil=1
      if(mode==='protected')m.invulnerable=1
    }
    g.input.move.x=1
    const expected=['solo','untargetable'].includes(mode)
    const danger=spinDanger(g,h)
    assert.equal(!!danger,expected,mode)
    assert.equal(!!incomingHits(g,h),expected,mode)
    if(danger){
      assert.ok(danger.entering)
      assert.ok(danger.first.at>1/30)
      assert.equal(danger.first.at,incomingHits(g,h)[0].at)
    }
    step(10)
    assert.equal(h.hp,expected?3920:4000,mode)
    if(danger)assert.equal(u.stormBolt,3+danger.first.at)
  }
})

test('Storm respects concealment on both sides, the final cooldown, immunity, guard and Teleport',()=>{
  for(const mode of ['hidden','stealth','guard','teleport','expire','invulnerable','untargetable','cooldown','dead']){
    const {g,h,u}=defensiveArena()
    if(mode==='hidden')Object.assign(u,{revealed:0,hiddenUntil:2})
    if(mode==='stealth')h.hiddenUntil=2
    if(mode==='guard')g.practice={guard:new Set([h])}
    if(mode==='teleport')h.teleportGuards=1
    if(mode==='expire')u.stormUntil=u.stormBolt
    if(mode==='invulnerable')h.invulnerable=1
    if(mode==='untargetable')h.untargetableUntil=1
    if(mode==='cooldown')u.stormBolt=2
    if(mode==='dead')u.hp=0
    assert.equal(spinDanger(g,h),undefined,mode)
    assert.equal(incomingHits(g,h),undefined,mode)
    assert.equal(flashThreat(g,{x:51,y:50}),undefined,mode)
    assert.equal(utilityThreats(g,h),undefined,mode)
  }
})

test('a shielded bolt interrupts Recall only before the actual return to the fountain',()=>{
  for(const before of [true,false]){
    const {g,h,step}=defensiveArena(before)
    Object.assign(h,{recall:.5,shield:500,shieldUntil:3})
    assert.equal(utilityThreats(g,h)?.recall,before?.5:undefined)
    assert.equal(utilityThreats(g,h)?.recovery,before?.5:undefined)
    step(15)
    assert.equal(h.shield,before?420:500)
    assert.equal(h.hp,h.max)
    assert.equal(h.x,before?50:h.spawn.x)
  }
})

test('a same-tick Storm shield refill protects only a hero whose turn has already run',()=>{
  for(const before of [true,false]){
    const {g,h,step}=defensiveArena(before)
    awaken(h,0)
    Object.assign(h,{stormBolt:9,stormShield:0,refreshStorm:.5})
    const danger=spinDanger(g,h)
    assert.equal(danger.impact,before?'−80 HP':'Shielded')
    const prediction=incomingFire(g,h)
    step(15)
    assert.equal(h.hp,prediction.health)
    assert.equal(h.stormShield,before?0:720)
    assert.equal(h.refreshStorm,5.5)
  }
})

test('simultaneous Storm strikes share protection and prompt a lethal save once',()=>{
  for(const mode of ['lethal','Destiny','Revive']){
    const {g,h,u,step}=defensiveArena()
    const other=g.heroes.find(e=>e.team===u.team&&e!==u)
    Object.assign(other,{x:47,y:50,revealed:10})
    awaken(other,0)
    other.stormBolt=.5
    Object.assign(h,{hp:55,shield:100,shieldUntil:1,activeItem:1239,magicItems:new Set([1239])})
    if(mode==='Destiny')h.weapons=new Set([1127])
    if(mode==='Revive')h.defenseItems=new Set([1337])
    const warning=spinDanger(g,h)
    assert.equal(warning.count,2)
    assert.equal(warning.impact,mode==='lethal'?'Lethal':mode)
    const moon=moonThreat(g,h)
    assert.equal(moon.hit.storm,true)
    assert.equal(moon.outcome,mode==='lethal'?'KO':mode)
    assert.equal(rescueForecast(g,h,500).absorbed,160)
    assert.equal(h.shield,100)
    assert.ok(!h.curtainReady&&!h.reviveReady)
    step(15)
    assert.equal(h.hp,mode==='Destiny'?1:0)
    assert.equal(!!h.sanctuary,mode==='Revive')
  }
})

test('a Storm exit clears all visible fields, including a second one covering the shortest way out',()=>{
  for(const mode of ['crossfire','trapped','hidden']){
    const {g,h,u,step}=defensiveArena()
    u.x=57
    const other=g.heroes.find(e=>e.team===u.team&&e!==u)
    Object.assign(other,{x:mode==='crossfire'?43:45,y:mode==='crossfire'?45.3:50,revealed:10})
    awaken(other,0)
    other.stormBolt=.5
    if(mode==='hidden')Object.assign(other,{revealed:0,hiddenUntil:2})
    const {strikes,exit}=spinDanger(g,h)
    assert.equal(strikes.length,mode==='trapped'?2:1)
    if(mode==='trapped'){
      assert.equal(exit,undefined)
      assert.equal(flashThreat(g,{x:47,y:50}).label,'In Storm')
    }else{
      assert.ok(exit,mode)
      if(mode==='hidden')assert.ok(exit.x<-.99)
      else{
        assert.ok(exit.y>0)
        Object.assign(g.input.move,exit)
        step(15)
        assert.equal(h.hp,h.max)
      }
    }
  }
})

test('Shadow fade and proximity reveal on the strike tick follow Gao’s turn',()=>{
  for(const before of [true,false])for(const reveal of [true,false]){
    const {g,h,u,step}=defensiveArena(before,153)
    u.x=54
    u.stormBolt=10
    assert.ok(g.shadow(h))
    step(reveal?120:30)
    assert.equal(!!h.detected,reveal)
    u.stormBolt=reveal?4.5:1.5
    const exposed=before!==reveal
    // An unspent bolt checks again one tick after the reveal.
    const strike=exposed?u.stormBolt:reveal?136/30:undefined
    assert.equal(spinDanger(g,h)?.first.at,strike)
    assert.equal(incomingHits(g,h)?.[0].at,strike)
    step(15)
    assert.equal(h.hp,exposed?3920:4000)
    step(1)
    assert.equal(h.hp,strike?3920:4000)
  }
})

test('Storm forecasts and resolves a partial Shadow meter on the same turn after re-entry',()=>{
  for(const before of [false,true]){
    const {g,h,u,step}=defensiveArena(before,153)
    u.stormBolt=10
    assert.ok(g.shadow(h))
    step(45+59)
    u.x=58
    step(1+9+39)
    u.x=56
    step(1)
    assert.equal(g.time,154/30)
    assert.ok(Math.abs(h.shadowSpent-1.5)<1e-8)
    step(30)
    u.stormBolt=199/30
    const strike=(before?200:199)/30
    assert.equal(spinDanger(g,h)?.first.at,strike)
    assert.equal(incomingHits(g,h)?.[0].at,strike)
    step(14)
    assert.equal(h.hp,4000)
    step(1)
    assert.equal(h.hp,before?4000:3920)
    step(1)
    assert.equal(h.hp,3920)
  }
})

test('Awakening grows at half-minute boundaries from 20 to 30 minutes and caps at half HP',()=>{
  for(const [t,capacity] of [[1199,2000],[1200,2000],[1230-1/30,2000],[1230,2150],
    [1800-1/30,4850],[1800,5000],[2100,5000]])assert.equal(stormCapacity({max:10000},t),capacity)
})
