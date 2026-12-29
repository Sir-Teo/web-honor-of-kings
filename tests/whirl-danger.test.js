import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {rideNimbus} from '../web/wukong.js'
import {spinFrames,spinPower} from '../web/spin-contacts.js'
import {spinDanger,evadeSpin} from '../web/spin-danger.js'
import {incomingHits,incomingFire,utilityThreats} from '../web/team-aid.js'
import {shroudThreat,windsThreat} from '../web/defensive-skills.js'
import {flashThreat,landingGuide} from '../web/flash-danger.js'
import {drillRange,startEnemyCast} from '../web/practice-cast.js'
import {changePracticeHero} from '../web/practice.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0}
function scene(d=3,id=167){
  const g=new Match(hero(id),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(166))
  const [h,u]=g.heroes
  Object.assign(h,{x:44+d,y:50,hp:9000,max:9000,revealed:20,nextShop:100,common:'flash',ranks:[1,1,1]})
  Object.assign(u,{x:44,y:50,revealed:20,nextShop:100,ranks:[1,1,1]})
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const warn=()=>spinDanger(g,h)
  const cast=()=>assert.ok(g.cast(u,1))
  return {g,u,h,step,warn,cast}
}

test('Whirling Strike warns on the exact repeat ticks through the last full scan',()=>{
  const {g,u,h,step,warn,cast}=scene(3.5)
  cast()
  assert.ok(h.taken>0)
  const ticks=[27,54,81,108,135]
  const [spin]=u.whirls,{seed}=g,jobs=g.queue.slice()
  const visit=spin.visits.get(h)
  assert.deepEqual(spinFrames(g,u).map(f=>f.at),ticks.map(n=>n/30))
  assert.equal(spin.visits.get(h),visit)
  assert.equal(visit.next,9)
  assert.equal(g.seed,seed)
  assert.deepEqual(g.queue,jobs)
  for(let i=0;i<147;i++){
    const remaining=ticks.filter(n=>n>i)
    const danger=warn(),hits=incomingHits(g,h)??[]
    assert.equal(danger?.count??0,remaining.length)
    assert.equal(danger?.first.at,remaining[0]?remaining[0]/30:undefined)
    assert.deepEqual(hits.map(hit=>hit.at),remaining.filter(n=>n<=i+27).map(n=>n/30))
    assert.ok(hits.every(hit=>hit.spell&&hit.slot===1&&hit.source===spin&&hit.power===spinPower(danger.first,h)))
    assert.equal(utilityThreats(g,h)?.recall,hits[0]?.at)
    const before=h.taken,damage=incomingFire(g,h).damage
    step()
    const hit=ticks.includes(i+1)
    assert.equal(h.taken>before,hit,'tick '+(i+1))
    if(hit)assert.ok(Math.abs(h.taken-before-damage)<1e-7)
  }
  assert.ok(!u.whirls)
  assert.equal(flashThreat(g,u),undefined)
})

test('entry, re-entry and a new life use the right defender’s next eligible scan',()=>{
  const {g,u,h,step,warn,cast}=scene(3.501)
  cast()
  step(4)
  assert.equal(warn(),undefined)
  assert.equal(h.taken,0)
  h.x=47.5
  assert.equal(warn().first.at,.2)
  step(2)
  assert.ok(h.taken>0)
  h.x+=.001
  assert.equal(warn(),undefined)
  assert.equal(flashThreat(g,u).at,1.1)
  step(4)
  h.x-=.001
  assert.equal(warn().first.at,1.1)
  h.life++
  assert.equal(warn().first.at,.4)
  step(2)
  assert.equal(u.whirls[0].visits.get(h).life,h.life)
  assert.equal(warn().first.at,1.3)
})

test('only a targetable defender spends a visit, even on the last scan',()=>{
  for(const key of ['untargetableUntil','invulnerable']){
    const {h,step,warn,cast}=scene()
    h[key]=4.9
    cast()
    assert.equal(warn().first.at,4.9)
    step(146)
    assert.equal(h.taken,0)
    assert.equal(warn().count,1)
    step()
    assert.ok(h.taken>0)
    assert.equal(warn(),undefined)
  }
})

test('Shroud spends the blocked visit and delays a second overlapping cast',()=>{
  const {g,u,h,step,warn,cast}=scene()
  cast()
  step(3)
  u.cd[1]=0
  cast()
  step(18)
  assert.equal(shroudThreat(g,h).at,.9)
  assert.ok(g.cast(h,0))
  const [a,b]=u.whirls
  assert.equal(warn().first.at,1.1)
  assert.equal(warn().first.spin,b)
  assert.deepEqual(incomingHits(g,h).map(f=>f.at),[.9,1.1])
  const before=h.taken
  step(9)
  assert.equal(h.taken,before)
  assert.equal(h.shroud,0)
  assert.equal(a.visits.get(h).next,18)
  assert.equal(b.visits.get(h).next,9)
  assert.equal(warn().first.at,1.1)
  step(3)
  assert.equal(b.visits.get(h).next,19)
  assert.equal(warn().first.at,1.8)
})

test('Winds suppresses physical hits while an unexpired Holy Mark deals separate magic damage',()=>{
  for(const until of [0,.9,2]){
    const {g,u,h,step,warn,cast}=scene(3,174)
    cast()
    h.holyMark={owner:u,until}
    const marked=until>.9
    const threat=windsThreat(g,h)
    assert.ok(threat.saved>0)
    assert.equal(threat.loss>0,marked)
    assert.ok(g.cast(h,1))
    assert.equal(warn().first.at,marked?.9:2.7)
    assert.deepEqual(landingGuide(g,h).labels,[marked?'Whirl mark · 0.9s':'In Whirl · 2.7s'])
    const before=h.taken,expected=incomingFire(g,h).damage
    step(27)
    assert.equal(h.taken>before,marked)
    assert.ok(Math.abs(h.taken-before-expected)<1e-7)
    assert.equal(u.whirls[0].visits.get(h).next,18)
  }
})

test('a charged dash or Excalibur carries the shields along its path unless interrupted',()=>{
  for(const slot of [0,2])for(const stopped of [false,true]){
    const {g,u,h,step,warn,cast}=scene(6)
    cast()
    step()
    assert.equal(warn(),undefined)
    assert.ok(g.cast(u,slot,east))
    if(!slot){
      step(3)
      g.attack(u,h)
      assert.ok(u.chargeDash)
    }
    const frame=warn().first
    assert.equal(frame.at,.3)
    const hit=incomingHits(g,h).find(f=>f.source===frame.spin)
    assert.equal(hit.attackPoint.x,frame.center.x)
    assert.ok(frame.center.x>47&&frame.center.x<48)
    if(stopped){
      u.stun=1
      assert.equal(warn(),undefined)
    }
    step(slot?8:5)
    assert.equal(h.taken>0,!stopped)
    assert.equal(u.x,stopped?44:frame.center.x)
  }
})

test('Flash warns about a fresh entry and clears the current repeat when leaving',()=>{
  for(const enter of [true,false]){
    const {g,h,step,warn,cast}=scene(enter?6:3)
    cast()
    const before=h.taken
    const point={x:h.x+(enter?-4:4),y:50}
    assert.deepEqual(landingGuide(g,point).labels,[enter?'In Whirl · 0.10s':'Clears Whirl'])
    assert.ok(g.useCommon(h,enter?{x:-1,y:0}:east))
    assert.equal(warn()?.first.at,enter?.1:undefined)
    step(27)
    assert.equal(h.taken>before,enter)
  }
})

test('Recall must beat the first hit and hidden or retired casters give no cues',()=>{
  const {g,u,h,step,cast,warn}=scene()
  cast()
  h.recall=.89
  assert.ok(!warn()&&!incomingHits(g,h)&&!flashThreat(g,{x:60,y:50}))
  h.recall=.9
  assert.equal(warn().first.at,.9)
  step(27)
  assert.ok(!h.recall)
  for(const [obj,key,value] of [[u,'hp',0],[u,'retired',true],[u,'life',u.life+1],
    [g,'concealed',()=>true],[g,'winner',1],[g,'replay',true],[h,'teleportGuards',1],[g.settings,'shotWarnings',false]]){
    const saved=obj[key]
    obj[key]=value
    assert.equal(warn(),undefined,key)
    assert.equal(flashThreat(g,h),undefined,key)
    if(obj===u||key==='concealed')assert.equal(incomingHits(g,h),undefined,key)
    obj[key]=saved
  }
  g.practice.guard.add(h)
  assert.ok(!warn()&&!flashThreat(g,h))
  g.practice.guard.clear()
  assert.ok(warn()&&flashThreat(g,h))
  const before=h.taken
  assert.ok(changePracticeHero(g,hero(193),'heal',1))
  assert.ok(!warn()&&!incomingHits(g,h))
  step(30)
  assert.equal(h.taken,before)
})

test('a ranged bot reacts to repeated hits and leaves the shield radius',()=>{
  const {g,h,step,cast,warn}=scene(3,174)
  cast()
  const before=h.taken
  assert.ok(warn().exit)
  h.stun=.2
  assert.ok(!warn().exit)
  h.stun=0
  for(let i=0;i<5;i++){
    assert.equal(evadeSpin(g,h,1/30),false)
    step()
  }
  assert.ok(evadeSpin(g,h,1/30))
  for(let i=0;i<25;i++){
    step()
    evadeSpin(g,h,1/30)
  }
  assert.ok(h.x>47.5)
  assert.equal(h.taken,before)
})

test('Practice reports the Whirl boundary and the cast keeps its rank while attack changes',()=>{
  const {g,u,h,step,warn}=scene(3.51)
  assert.deepEqual(drillRange(g,1),{action:'Whirl',reach:3.5,closer:.1})
  h.x=47.5
  assert.equal(drillRange(g,1).closer,0)
  assert.ok(startEnemyCast(g,1))
  step(29)
  assert.equal(h.taken,0)
  step()
  assert.ok(h.taken>0)
  const {at,power}=warn().first
  assert.equal(at,1.9)
  u.ranks[1]++
  assert.equal(warn().first.power,power)
  u.atk+=10
  assert.equal(warn().first.power,power+8)
  const before=h.taken,expected=incomingFire(g,h).damage
  step(27)
  assert.ok(Math.abs(h.taken-before-expected)<1e-7)
})

test('a charged swing can add or refresh Holy Mark before the next Whirl, unless Winds stops it',()=>{
  for(const until of [0,.5,2])for(const guard of [false,true]){
    const {g,u,h,step,cast}=scene(3,174)
    cast()
    step()
    assert.ok(g.cast(u,0,east))
    step(3)
    g.attack(u,h)
    if(until)h.holyMark={owner:u,until}
    const before=h.taken,mark=h.holyMark
    const hint=windsThreat(g,h)
    assert.ok(hint.saved>0)
    if(guard)assert.ok(g.cast(h,1))
    const expected=incomingFire(g,h).damage
    assert.equal(h.holyMark,mark)
    step(23)
    assert.equal(!!(h.holyMark?.until>5),!guard)
    assert.ok(Math.abs(h.taken-before-expected)<1e-7)
    if(guard)assert.equal(hint.loss,Math.round(h.taken-before))
  }
})

test('Whirl checks the moving defender at each scan and spends only real visits',()=>{
  for(const [id,move,side,ticks] of [
    [167,'walk',2,[]],[167,'walk',5.5,[18,45]],[193,'sprint',5.5,[12,39]],
    [193,'dash',2,[]],[193,'dash',3.75,[6,33,60,87,114,141]],
    [193,'follow',5.5,[6,33,60,87,114,141]],[537,'dash',5.5,[3,30,57,84,111,138]],
    [123,'leap',5.5,[45,72,99,126]],[167,'ride',5.5,[24,51,78,105,132]]
  ]){
    const {g,h,u,step,cast,warn}=scene(2,id)
    u.x=h.x=51
    h.y+=side
    cast()
    const dir={x:0,y:side>3?-1:1,distance:4}
    if(move==='walk'||move==='sprint'){
      if(move==='sprint')h.sprintUntil=5
      g.input.move=dir
    }else if(move==='ride'){
      h.spawn={x:51,y:22}
      h.recall=6
      assert.ok(rideNimbus(h,g.time))
    }else if(move==='follow'){
      h.empowered=4
      g.attack(h,null,dir)
    }else assert.ok(g.cast(h,id===193?1:id===123?2:0,dir))
    const [spin]=u.whirls,visit=spin.visits.get(h)
    const state=()=>[h.hp,h.shield,h.recall,h.x,h.y,h.nimbus?.safe.y,g.queue.length,g.seed,spin.next]
    const before=state(),danger=warn(),fire=incomingFire(g,h)
    const contacts=incomingHits(g,h)?.filter(hit=>hit.source===spin)??[]
    assert.deepEqual(contacts.map(hit=>hit.at),ticks.filter(n=>n<=27).map(n=>n/30),move)
    assert.deepEqual(danger?.frames.map(f=>f.at)??[],ticks.map(n=>n/30),move)
    if(danger)assert.ok(danger.entering&&!danger.exit)
    assert.deepEqual(state(),before)
    assert.equal(spin.visits.get(h),visit)
    const taken=h.taken,actual=[]
    for(let i=1,previous=visit;i<=147;i++){
      step()
      if(i===27)assert.ok(Math.abs(h.taken-taken-fire.hpLoss)<1e-6,move)
      const current=spin.visits.get(h)
      if(current!==previous)actual.push(i)
      previous=current
    }
    assert.deepEqual(actual,ticks,move)
  }
})

test('a moving Whirl entry prompts Shroud, but a fixed Flash landing avoids it',()=>{
  const {g,h,cast,warn,step}=scene(3.75)
  cast()
  g.input.move={x:-1,y:0}
  assert.equal(shroudThreat(g,h).at,.1)
  assert.equal(warn().first.at,.1)
  assert.deepEqual(landingGuide(g,{x:h.x+4,y:h.y}).labels,['Clears Whirl'])
  g.input.move=east
  assert.ok(!shroudThreat(g,h)&&!warn())
  g.input.move={x:-1,y:0}
  assert.ok(g.useCommon(h,east))
  step(3)
  assert.equal(h.taken,0)
})
