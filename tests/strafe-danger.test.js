import {linearFlight} from './flight-fixture.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {incomingHits,incomingFire} from '../web/team-aid.js'
import {piercingDanger,flashPiercing} from '../web/piercing-danger.js'
import {flashLanding} from '../web/common.js'
import {evadeProjectile} from '../web/bot-combat.js'
import {windsThreat,shroudThreat} from '../web/defensive-skills.js'
import {rideNimbus} from '../web/wukong.js'
import {channelRisk} from '../web/recall-hud.js'
import {interruptBarrage} from '../web/luban.js'
const hero=id=>heroes.find(h=>h.id===id),east={x:1,y:0},dt=1/30
function scene(d=8,side=0,speed=0,id=167,v=east,leapLead=0){
  const g=new Match(hero(id),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(112))
  const [u,a]=g.heroes
  Object.assign(a,{x:50-v.x*d,y:50-v.y*d,revealed:30,barrage:true,baseSpeed:speed,nextShop:Infinity})
  Object.assign(u,{x:50,y:50,hp:8000,max:8000,common:'flash',nextShop:Infinity})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  const step=(n=1)=>{while(n-->0)g.tick(dt)}
  if(leapLead){
    u.ranks[2]=1
    assert.ok(g.cast(u,2,{...east,distance:4}))
    step(leapLead)
  }
  g.attack(a,u)
  u.x-=side*v.y;u.y+=side*v.x
  return {g,u,a,step,warning:()=>piercingDanger(g,u),flash:v=>flashPiercing(g,flashLanding(u,v))}
}

const ticks=warning=>warning()?.hits.map(hit=>Math.round(hit.at*30))??[]
const north={x:0,y:-1}

test('Strafe carries three scheduled rounds through release without double-counting the next hit',()=>{
  const {g,u,a,step,warning}=scene()
  const at=[6,20,33],seed=g.seed,shots=warning().hits.map(hit=>hit.f.p)
  assert.ok(!incomingHits(g,u))
  let expected=0
  assert.deepEqual(ticks(warning),at)
  assert.equal(g.seed,seed)
  assert.equal(g.strafes.length,0)
  assert.ok(shots.every(p=>!p.seen.size))
  // Neither turning nor a change in attack speed rewrites the active lane.
  a.face=north;a.baseSpeed=1
  const actual=[]
  for(let i=0;i<=36;i++){
    const pending=at.filter(n=>n>i)
    assert.deepEqual(ticks(warning),pending)
    const committed=at.filter((n,j)=>n>i&&g.strafes.includes(shots[j]))
    assert.deepEqual(incomingHits(g,u)?.map(hit=>Math.round(hit.at*30))??[],committed)
    if(committed[0]===i+1)expected+=incomingFire(g,u).damage
    if(pending.length)assert.equal(warning().hits[0].f.p,shots[actual.length])

    const before=u.taken
    step()
    if(u.taken>before)actual.push(i+1)
  }
  assert.deepEqual(actual,at)
  assert.ok(Math.abs(expected-u.taken)<1e-6)
})

test('a canceled channel drops only unreleased rounds, even when the gunner disappears',()=>{
  for(const release of [false,true]){
    const {g,u,a,step,warning}=scene()
    step(release?3:2)
    const first=warning().hits[0].f.p
    for(const d of g.defenses)if(d.team===u.team&&d.kind==='tower')d.hp=0
    a.revealed=0;a.hiddenUntil=10
    assert.ok(g.concealed(a,u.team))
    assert.deepEqual(ticks(warning),release?[6]:[])
    assert.ok(!incomingHits(g,u))
    interruptBarrage(g,a)
    a.revealed=30
    assert.deepEqual(ticks(warning),release?[6]:[])
    if(release)assert.equal(incomingHits(g,u)[0].source,first)
    step(40)
    assert.equal(u.taken>0,release)
  }
})

test('Suppressive Fire hits physical protection once per round and never spends Shroud',()=>{
  const {g,u,step,warning}=scene()
  assert.equal(shroudThreat(g,u),undefined)
  u.shroud=2
  u.immune=20/30
  assert.deepEqual(ticks(warning),[20,33])
  step(6)
  assert.equal(u.taken,0)
  assert.equal(u.shroud,2)
  step(14)
  assert.ok(u.taken>0)
  assert.equal(u.shroud,2)
  const yu=scene(8,0,0,174)
  assert.ok(!windsThreat(yu.g,yu.u))
  yu.step(3)
  assert.equal(windsThreat(yu.g,yu.u).hit.at,6/30)
  assert.ok(yu.g.cast(yu.u,1))
  assert.ok(!yu.warning())
  yu.step(40)
  assert.equal(yu.u.taken,0)
})

test('an untargetable hero can enter the trailing edge on a later tick, while a blocked hit is spent',()=>{
  for(const key of ['untargetableUntil','invulnerable']){
    const {g,u,step,warning}=scene(4)
    u[key]=5/30
    step(3)
    const early=key==='untargetableUntil'
    assert.equal(ticks(warning)[0],early?5:18)
    assert.equal(incomingHits(g,u)?.[0].at,early?5/30:undefined)
    step()
    assert.equal(u.taken,0)
    step()
    assert.equal(u.taken>0,early)
    assert.equal(ticks(warning)[0],18)
  }
})

test('a partial exit saves the two later rounds and an early sidestep saves all three at the edge',()=>{
  for(const side of [0,.7]){
    const {g,u,step,warning}=scene(8,side)
    const {exit}=warning()
    assert.equal(exit.partial,!side)
    assert.ok(Math.abs(exit.y)>.9)
    u.stun=2
    assert.ok(!warning().exit)
    u.stun=0
    g.input.move=exit
    step(10)
    const first=u.taken
    assert.equal(first>0,!side)
    g.input.move={x:0,y:0}
    assert.ok(!warning())
    step(30)
    assert.equal(u.taken,first)
  }
})

test('Flash checks each remaining Strafe sweep at the destination, including after an earlier hit',()=>{
  for(const side of [0,4]){
    const {g,u,step,flash}=scene(8,side)
    step(6)
    const before=u.taken
    const result=flash(north)
    // Blinking into a missed round still catches its trailing edge.
    assert.deepEqual(result,{clear:!side,label:side?'In Strafe':'Clears Strafe',at:(side?7:20)/30})
    assert.ok(g.useCommon(u,north))
    if(!side)step(13)
    assert.equal(u.taken,before)
    step()
    assert.equal(u.taken>before,!!side)
  }
})

test('a bot reacts to the visible lane in time to clear later rounds, independent of HUD settings',()=>{
  const {g,u,step,warning,flash}=scene()
  g.settings.shotWarnings=false
  assert.ok(!warning()&&!flash(north))
  for(let n=0;n<36;n++){
    const moved=evadeProjectile(g,u,dt)
    if(n<5)assert.equal(moved,false)
    if(n===5)assert.equal(moved,true)
    step()
    if(n===6)assert.ok(u.taken>0)
  }
  assert.ok(Math.abs(u.y-50)>1)
  assert.ok(u.taken<300)
})

test('diagonal far corners of the APK box stay inside the broad phase at all speeds',()=>{
  for(const speed of [0,.37,1.2])for(let i=0;i<8;i++){
    const v={x:Math.cos(i*Math.PI/4),y:Math.sin(i*Math.PI/4)}
    const {g,u,warning,step}=scene(10,1,speed,167,v)
    g.scout(u,g.heroes[1],3,2)
    const expected=ticks(warning),actual=[]
    assert.equal(expected.length,3)
    for(let n=1;n<=40;n++){
      const before=u.taken
      step()
      if(u.taken>before)actual.push(n)
    }
    assert.deepEqual(actual,expected)
  }
})

test('steering across Strafe counts future rounds but only released shots prompt Winds',()=>{
  const {g,u,step,warning,flash}=scene(8,1.2,0,174)
  step(3)
  assert.ok(!warning()&&!windsThreat(g,u))
  g.input.move=north
  const {hits,exit}=warning()
  assert.ok(hits[0].entering&&!exit)
  assert.deepEqual(ticks(warning),[6,20])
  assert.equal(incomingHits(g,u).length,1)
  assert.equal(windsThreat(g,u).hit.at,hits[0].at)
  assert.equal(flash({x:0,y:1}).label,'Clears Strafe')
  g.input.move={x:0,y:1}
  assert.ok(!warning()&&!incomingHits(g,u)&&!windsThreat(g,u))
  g.input.move=north
  const actual=[]
  for(let i=4;i<=36;i++){
    const before=u.taken
    step()
    if(u.taken>before)actual.push(i)
  }
  assert.deepEqual(actual,[6,20])
})

test('a flick is a single step even in a three-round lane',()=>{
  const {g,warning}=scene()
  g.input.flick=north
  assert.deepEqual(ticks(warning),[6,20,33])
  g.input.move=north
  assert.deepEqual(ticks(warning),[6])
  g.botPlayer=true
  assert.deepEqual(ticks(warning),[6,20,33])
})

function crossing(y=47,d=10,elapsed=.65,speed=0){
  const match=scene(d,0,speed)
  const {g,u,step}=match
  step(3)
  Object.assign(u,{y,recall:g.time+6})
  linearFlight(u,g.time+.65-elapsed)
  return match
}

test('a shielded Strafe interrupts Nimbus and the next rounds catch the grounded rider',()=>{
  const {g,u,warning,flash,step}=crossing()
  Object.assign(u,{shield:5000,shieldUntil:10,shroud:2})
  const snapshot=structuredClone(u.nimbus),round=g.strafes[0],distance=round.distance
  const {hits,exit}=warning()
  assert.ok(hits[0].entering&&!exit)
  assert.deepEqual(ticks(warning),[7,20,33])
  assert.equal(flash(north).label,'Clears Strafe')
  assert.deepEqual(incomingHits(g,u).map(h=>h.at),[7/30])
  assert.equal(channelRisk(g)?.recall,7/30)
  const expected=incomingFire(g,u).damage
  assert.ok(expected>0)
  assert.deepEqual(u.nimbus,snapshot)
  assert.equal(round.distance,distance)
  assert.equal(round.seen.size,0)
  step(3)
  assert.deepEqual(hits[0].route,{x:u.x,y:u.y})
  step()
  assert.ok(!u.nimbus&&!u.recall)
  assert.equal(u.hp,u.max)
  assert.equal(u.shroud,2)
  assert.ok(Math.abs(5000-u.shield-expected)<1e-6)
  assert.deepEqual(ticks(warning),[20,33])
  const actual=[]
  for(let n=8;n<=36;n++){
    const before=u.shield
    step()
    if(u.shield<before)actual.push(n)
  }
  assert.deepEqual(actual,[20,33])
})

test('an immune rider spends the round without landing and can fly clear of later shots',()=>{
  for(const key of ['immune','invulnerable']){
    const {g,u,warning,step}=crossing()
    u[key]=g.time+.2
    const round=g.strafes[0]
    assert.deepEqual(incomingHits(g,u)?.map(h=>h.at),key==='immune'?[7/30]:undefined)
    assert.equal(incomingFire(g,u).damage,0)
    assert.ok(!warning()&&!channelRisk(g)?.recall)
    step(4)
    assert.ok(round.seen.has(u)&&u.nimbus)
    step(30)
    assert.ok(u.nimbus)
    assert.equal(u.hp,u.max)
  }
})

test('Nimbus clears a formerly occupied lane while Flash still checks its destination',()=>{
  const {g,u,warning,step}=crossing(50)
  assert.ok(!warning()&&!incomingHits(g,u)&&!channelRisk(g)?.recall)
  assert.equal(flashPiercing(g,{x:49,y:50}).label,'In Strafe')
  step(36)
  assert.ok(u.nimbus)
  assert.equal(u.hp,u.max)
})

test('unreleased rounds can cross a flight but never prompt an early recall warning',()=>{
  for(const [speed,y,at] of [[0,45,[17,30]],[37,48,[13,23]],[120,48,[15]]]){
    for(const cancel of [true,false]){
      const {g,u,a,warning,step}=crossing(y,4,.4,speed)
      assert.deepEqual(ticks(warning),at)
      assert.ok(!incomingHits(g,u)&&!channelRisk(g)?.recall)
      if(cancel)interruptBarrage(g,a)
      const actual=[]
      for(let n=4;n<=36;n++){
        const before=u.hp
        step()
        if(u.hp<before)actual.push(n)
      }
      assert.deepEqual(actual,cancel?[]:at)
      assert.equal(!!u.nimbus,cancel)
    }
  }
})

test('the sweep on the first tick after a fractional Nimbus deadline precedes landing',()=>{
  for(const d of [4,5]){
    const {g,u,step,warning}=scene(d)
    step(3)
    u.recall=g.time+.025
    assert.ok(rideNimbus(u,g.time))
    const hit=d===4
    assert.deepEqual(ticks(warning),hit?[4,18,31]:[])
    assert.equal(channelRisk(g)?.recall,hit?4/30:undefined)
    step()
    assert.equal(u.hp<u.max,hit)
    assert.equal(u.x===u.spawn.x,!hit)
    assert.ok(!u.nimbus)
  }
})

function strafeDash(side,follow=false,start=3){
  const s=scene(8,side,0,193)
  const {u,g,step}=s
  step(start)
  u.ranks[1]=1
  const dir={x:0,y:side?-1:1}
  if(follow){
    u.empowered=g.time+4
    g.attack(u,null,dir)
  }else assert.ok(g.cast(u,1,dir))
  assert.ok(u.tempestDash)
  return s
}

test('each Strafe sweep sees Blade Tempest before the walk, including its trailing edge',()=>{
  for(const follow of [false,true])for(const side of [0,1.5,4]){
    const {g,u,step,warning,flash}=strafeDash(side,follow)
    // A cast has a 100 ms windup. The follow-up moves immediately.
    // Crossing from 1.5 enters the back edge at tick 7 or the front at 6.
    const expected=side===4?[20,33]:side?[follow?6:7]:follow?[]:[6]
    const [shot]=g.strafes
    const state=()=>[g.seed,g.time,u.hp,u.shield,u.x,u.y,u.tempestDash.end,shot.distance,shot.seen.size]
    u.shield=4000
    u.shieldUntil=2
    const before=state()
    assert.deepEqual(ticks(warning),expected)
    const hit=warning()?.hits[0],fire=incomingFire(g,u)
    if(hit){
      assert.equal(hit.entering,!!side)
      assert.ok(hit.route&&!warning().exit)
    }
    const first=expected.filter(i=>i<=7)
    assert.deepEqual(incomingHits(g,u)?.map(h=>Math.round(h.at*30))??[],first)
    assert.equal(fire.damage>0,!!first.length)
    const out=flash({x:0,y:1})
    assert.equal(out?.label,expected.length?'Clears Strafe':undefined)
    assert.equal(out?.at,expected.length?expected[0]/30:undefined)
    if(side===4)assert.equal(flash(north).label,'In Strafe')
    assert.deepEqual(state(),before)
    const actual=[]
    for(let i=4;i<=36;i++){
      const shield=u.shield
      step()
      if(u.shield<shield)actual.push(i)
      if(i===7)assert.ok(Math.abs(4000-u.shield-fire.damage)<1e-6)
    }
    assert.deepEqual(actual,expected)
    assert.equal(u.hp,u.max)
  }
})

test('the first Strafe hit slows a held turn after either Tempest dash',()=>{
  for(const [side,follow,start,expected] of [
    [1.75,true,3,[6,20,33]],[1.3,false,3,[7]],[1.3,true,0,[20,33]]
  ]){
    const {g,u,step,warning}=strafeDash(side,follow,start)
    g.input.move.y=1
    const actual=[]
    for(let i=start+1;i<=36;i++){
      assert.deepEqual(ticks(warning),expected.filter(t=>t>=i))
      const hp=u.hp
      step()
      if(u.hp<hp)actual.push(i)
    }
    assert.deepEqual(actual,expected)
  }
})

test('Strafe skips Lu Bu in flight and can catch him on the exact landing tick',()=>{
  for(const lead of [10,11]){
    const {g,u,step,warning}=scene(4,0,0,123,east,lead)
    // First round hits before lift. The second passes over his old
    // position. Only the later third sweep still covers the landing.
    const catches=lead===11
    assert.deepEqual(ticks(warning),catches?[15,45]:[14])
    step(4)
    assert.ok(u.hp<u.max)
    const hp=u.hp
    step(40-lead)
    assert.equal(u.hp,hp)
    assert.deepEqual(ticks(warning),catches?[45]:[])
    assert.equal(incomingHits(g,u)?.[0].at,catches?1.5:undefined)
    step()
    assert.equal(u.hp<hp,catches)
    assert.equal(warning(),undefined)
  }
})

test('Strafe advances the current dash before each sweep and only forecasts damage from launched rounds',()=>{
  for(const [id,side,expected] of [
    [537,0,[]],[537,3.4,[7,20,33]],[166,0,[6]],[167,3.4,[20,33]]
  ]){
    const {g,u,step,warning,flash}=scene(8,side,0,id)
    step(3)
    u.ranks=[1,1,1]
    const dir=side?north:{x:0,y:1}
    if(id===537)assert.ok(g.cast(u,0,dir))
    else{
      const target=g.add(1,'minion',{x:u.x,y:u.y+dir.y*4},5000,1,1)
      if(id===166)u.charge=g.time+4
      else u.empowered=g.time+4
      g.attack(u,target)
      assert.ok(u.chargeDash||u.staffDash)
    }
    const state=()=>[g.seed,g.time,u.hp,u.shield,u.x,u.y,g.strafes[0].distance]
    const before=state()
    assert.deepEqual(ticks(warning),expected)
    if(side)assert.equal(flash(north).label,'In Strafe')
    const first=expected.filter(n=>n<=7)
    assert.deepEqual(incomingHits(g,u)?.map(h=>Math.round(h.at*30))??[],first)
    const fire=incomingFire(g,u)
    assert.deepEqual(state(),before)
    const actual=[],start=u.taken-u.shield
    for(let n=4;n<=36;n++){
      const taken=u.taken-u.shield
      step()
      if(u.taken-u.shield>taken)actual.push(n)
      if(n===7)assert.ok(Math.abs(fire.damage-(u.taken-u.shield-start))<1e-6)
    }
    assert.deepEqual(actual,expected)
  }
})

test('a staff hit can slow Sprint into the third Strafe round after landing',()=>{
  for(const immune of [false,true]){
    const {g,u,step,warning}=scene(8,4.5)
    step(3)
    u.sprintUntil=g.time+3
    u.empowered=g.time+4
    const target=g.add(1,'minion',{x:u.x,y:u.y-3.1},5000,1,1)
    if(immune)target.immune=2
    g.attack(u,target)
    assert.ok(u.staffDash)
    g.input.move.y=-1
    const expected=immune?[]:[33]
    for(let n=4;n<=33;n++){
      assert.deepEqual(ticks(warning),expected)
      assert.equal(u.taken,0)
      step()
    }
    assert.equal(u.taken>0,!immune)
  }
})
