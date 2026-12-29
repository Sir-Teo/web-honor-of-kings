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
  const g=new Match(hero(id),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(193))
  const [h,u]=g.heroes
  Object.assign(h,{x:44+d,y:50,hp:9000,max:9000,revealed:20,nextShop:100,common:'flash',ranks:[1,1,1]})
  Object.assign(u,{x:44,y:50,revealed:20,nextShop:100,ranks:[1,1,1]})
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const warn=()=>spinDanger(g,h)
  const cast=()=>assert.ok(g.cast(u,2))
  return {g,u,h,step,warn,cast}
}

test('Invincible Warrior projects the blast and every burn through the final armor tick',()=>{
  const {g,u,h,step,warn,cast}=scene()
  cast()
  const {seed}=g,source=u.warrior,jobs=g.queue.slice()
  const ticks=Array.from({length:17},(_,i)=>30+i*15)
  assert.deepEqual(spinFrames(g,u).map(f=>f.at),ticks.map(n=>n/30))
  assert.equal(g.seed,seed)
  assert.deepEqual(g.queue,jobs)
  for(let i=0;i<=270;i++){
    const remaining=ticks.filter(n=>n>i)
    const danger=warn(),hits=incomingHits(g,h)??[]
    assert.equal(danger?.count??0,remaining.length)
    assert.equal(danger?.first.at,remaining.length?remaining[0]/30:undefined)
    assert.deepEqual(hits.map(hit=>hit.at),remaining.filter(n=>n<=i+27).map(n=>n/30))
    assert.ok(hits.every(hit=>hit.magic&&!hit.spell&&hit.slot===2&&hit.source===source))
    assert.equal(utilityThreats(g,h)?.recall,hits[0]?.at)
    const before=h.taken,damage=incomingFire(g,h).damage
    step()
    assert.equal(h.taken>before,ticks.includes(i+1),'impact at tick '+(i+1))
    if(hits.length===1&&ticks.includes(i+1))assert.ok(Math.abs(h.taken-before-damage)<1e-7)
  }
  assert.ok(!u.warrior&&!u.armorHealth)
  assert.equal(flashThreat(g,u),undefined)
})

test('the warning and Flash follow both boundaries, including a landing inside only the blast',()=>{
  const {g,u,h,step,warn,cast}=scene(5)
  cast()
  const [blast,burn]=spinFrames(g,u)
  assert.equal(blast.radius,5)
  assert.equal(burn.radius,3)
  assert.equal(warn().first.blast,true)
  h.x+=.001
  assert.equal(warn(),undefined)
  assert.deepEqual(landingGuide(g,{x:49,y:50}).labels,['In blast · 1.0s'])
  h.x=46.5
  assert.deepEqual(landingGuide(g,{x:49.001,y:50}).labels,['Clears blast'])
  assert.ok(warn().exit.d>2.5)
  step(29)
  assert.equal(warn().exit,undefined)
  assert.equal(flashThreat(g,u).at,1)
  step()
  assert.equal(warn().first.radius,3)
  assert.deepEqual(landingGuide(g,{x:47,y:50}).labels,['In burn · 0.5s'])
  assert.deepEqual(landingGuide(g,{x:47.001,y:50}).labels,['Clears burn'])
  u.x-=1
  assert.equal(warn(),undefined)
  assert.equal(incomingHits(g,h),undefined)
  step(15)
  assert.ok(h.taken>0)
})

test('direct magic damage bypasses Shroud and physical immunity without consuming either',()=>{
  for(const id of [167,174]){
    const {g,h,cast,step,warn}=scene(2,id)
    cast()
    step(23)
    assert.equal(shroudThreat(g,h),undefined)
    assert.equal(windsThreat(g,h),undefined)
    assert.ok(g.cast(h,id===167?0:1))
    const shield=id===167?'shroud':'immune'
    assert.ok(h[shield]>1)
    const end=h[shield],before=h.taken
    assert.equal(warn().first.at,1)
    assert.equal(flashThreat(g,h).at,1)
    assert.deepEqual(incomingHits(g,h).map(f=>f.at),[1,1.5])
    const expected=incomingFire(g,h).damage
    step(7)
    assert.equal(h[shield],end)
    assert.ok(h.taken>before)
    step(15)
    assert.ok(Math.abs(h.taken-before-expected)<1e-7)
  }
})

test('a protected blast can leave a burn, and Recall must finish before the first damaging tick',()=>{
  const {g,h,u,cast,step,warn}=scene()
  cast()
  step(20)
  for(const key of ['invulnerable','untargetableUntil']){
    h[key]=1.5
    assert.equal(warn().first.at,1.5)
    assert.equal(incomingHits(g,h)[0].at,1.5)
    assert.equal(flashThreat(g,u).label,'In burn')
    h.recall=1.49
    assert.equal(warn(),undefined)
    assert.equal(incomingHits(g,h),undefined)
    assert.equal(flashThreat(g,{x:60,y:50}),undefined)
    h.recall=1.5
    assert.equal(flashThreat(g,{x:60,y:50}).label,'Clears burn')
    assert.equal(warn().first.at,1.5)
    h.recall=h[key]=0
  }
  h.recall=1
  assert.equal(utilityThreats(g,h).recall,1)
  step(10)
  assert.ok(h.taken>0&&!h.recall)
})

test('a dash can carry the blast into reach but a stopped dash leaves the armor on its own clock',()=>{
  for(const stopped of [false,true]){
    const {g,h,u,step,cast,warn}=scene(8)
    cast()
    step(14)
    assert.equal(warn(),undefined)
    assert.ok(g.cast(u,1,east))
    const frame=warn().first
    assert.ok(frame.center.x>47&&frame.center.x<48)
    assert.equal(frame.at,1)
    assert.equal(incomingHits(g,h)[0].attackPoint.x,frame.center.x)
    if(stopped){
      u.stun=2
      assert.equal(warn(),undefined)
      assert.equal(incomingHits(g,h),undefined)
      assert.equal(flashThreat(g,{x:49,y:50}).label,'In blast')
    }
    step(16)
    assert.equal(u.x,stopped?44:frame.center.x)
    assert.equal(h.taken>0,!stopped)
    assert.equal(u.armorUntil,9)
  }
})

test('the armor schedule changes on Practice recast and never follows a replaced opponent',()=>{
  const {g,h,u,step,warn,cast}=scene()
  cast()
  step(33)
  const first=u.warrior,before=h.taken
  u.cd[2]=0
  cast()
  const next=u.warrior
  assert.notEqual(first,next)
  assert.equal(warn().first.at,2.1)
  step(29)
  assert.equal(h.taken,before)
  assert.deepEqual(incomingHits(g,h).map(hit=>hit.source),[next,next])
  step()
  assert.ok(h.taken>before)
  const taken=h.taken
  assert.ok(changePracticeHero(g,hero(166),'heal',1))
  assert.ok(!warn()&&!incomingHits(g,h))
  step(40)
  assert.equal(h.taken,taken)
})

test('visibility, the caster’s life and the warning setting gate danger without changing combat',()=>{
  const {g,h,u,cast,step,warn}=scene()
  cast()
  step(5)
  for(const [obj,key,v] of [[u,'hp',0],[u,'retired',true],[u,'life',u.life+1],[u,'summoning',0],
    [g,'concealed',()=>true],[g,'winner',1],[g,'replay',true],[h,'hp',0],[h,'teleportGuards',1],[g.settings,'shotWarnings',false]]){
    const before=obj[key]
    obj[key]=v
    assert.equal(warn(),undefined,key)
    assert.equal(flashThreat(g,h),undefined,key)
    if(obj===u||key==='concealed')assert.equal(incomingHits(g,h),undefined,key)
    obj[key]=before
  }
  g.practice.guard.add(h)
  assert.ok(!warn()&&!flashThreat(g,h))
  g.practice.guard.clear()
  assert.ok(warn()&&flashThreat(g,h))
  step(25)
  assert.ok(h.taken>0)
})

test('a ranged bot reacts to visible armor after its own delay and takes a walkable exit',()=>{
  const {g,h,u,step,cast,warn}=scene(4,174)
  cast()
  g.defenses=[]
  assert.ok(warn().exit)
  h.stun=.2
  assert.ok(!warn().exit)
  h.stun=0
  g.defenses.push({x:u.x,y:u.y,hp:1,team:u.team,range:7})
  assert.ok(!warn().exit)
  g.defenses=[]
  for(let i=0;i<5;i++){
    assert.equal(evadeSpin(g,h,1/30),false)
    step()
  }
  assert.ok(evadeSpin(g,h,1/30))
  for(let i=0;i<25;i++){
    step()
    evadeSpin(g,h,1/30)
  }
  assert.ok(h.x>49)
  assert.equal(h.taken,0)
})

test('Practice measures the visible blast from cast, then waits a full second to transform',()=>{
  const {g,u,h,step,warn}=scene(5.01)
  assert.deepEqual(drillRange(g,2),{action:'Armor blast',reach:5,closer:.1})
  h.x=49
  assert.equal(drillRange(g,2).closer,0)
  assert.ok(startEnemyCast(g,2))
  step(29)
  assert.ok(!warn())
  step()
  assert.equal(warn().first.at,2)
  assert.equal(warn().first.u,u)
  step(29)
  assert.equal(h.taken,0)
  step()
  assert.ok(h.taken>0&&!warn())
})

test('armor attack updates until the transformation, then all burns use that same bonus',()=>{
  const {g,u,h,step,cast}=scene()
  cast()
  step(20)
  const first=incomingHits(g,h)
  u.ranks[2]++
  const [blast,burn]=spinFrames(g,u)
  assert.equal(spinPower(blast,h),first[0].power)
  assert.equal(spinPower(burn,h),first[1].power+8)
  const expected=incomingFire(g,h).damage
  step(10)
  u.ranks[2]++
  assert.equal(incomingHits(g,h)[0].power,burn.power)
  step(15)
  assert.ok(Math.abs(h.taken-expected)<1e-7)
})

test('armor checks blast and burn radii separately along the defender’s committed route',()=>{
  const all=Array.from({length:17},(_,i)=>30+15*i)
  for(const [id,action,side,ticks] of [
    [167,'walk',2,[30]],[167,'walk',5.5,[30,45,60,75]],
    [193,'sprint',5.5,[30,45,60]],[193,'dash',2,[30]],[193,'follow',2,[]],
    [537,'dash',5.5,all],[123,'leap',5.5,all.slice(3)],
    [167,'ride',2,[]],[167,'ride',5.5,all]
  ]){
    const {g,u,h,step,cast,warn}=scene(2,id)
    h.x=u.x=51
    h.y+=side
    cast()
    const age=action==='ride'?6:20
    step(age)
    const dir={x:0,y:side>3?-1:1,distance:4}
    if(action==='walk'||action==='sprint'){
      if(action==='sprint')h.sprintUntil=5
      g.input.move=dir
    }else if(action==='ride'){
      h.spawn={x:51,y:50+dir.y*28}
      h.recall=g.time+6
      assert.ok(rideNimbus(h,g.time))
    }else if(action==='follow'){
      h.empowered=4
      g.attack(h,null,dir)
    }else assert.ok(g.cast(h,id===193?1:id===123?2:0,dir))
    const state=()=>[h.hp,h.shield,h.recall,h.x,h.y,h.nimbus?.safe.y,u.warrior.count,g.queue.length,g.seed]
    const before=state(),warning=warn(),forecast=incomingFire(g,h)
    const incoming=incomingHits(g,h)?.filter(hit=>hit.source===u.warrior)??[]
    assert.deepEqual(incoming.map(hit=>hit.at),ticks.filter(n=>n<=age+27).map(n=>n/30),action)
    assert.deepEqual(warning?.frames.map(f=>f.at)??[],ticks.map(n=>n/30),action)
    if(warning){
      assert.equal(warning.entering,side>3)
      assert.equal(warning.first.blast,ticks[0]===30)
      if(warning.entering||action==='dash')assert.ok(!warning.exit)
    }
    assert.deepEqual(state(),before)
    const actual=[],hurt=g.hurt
    g.hurt=function(source,target,...args){
      if(source===u&&target===h)actual.push(Math.round(g.time*30))
      return hurt.call(this,source,target,...args)
    }
    const taken=h.taken
    step(27)
    assert.ok(Math.abs(h.taken-taken-forecast.hpLoss)<1e-6,action)
    step(90-age-27)
    assert.deepEqual(actual,ticks.filter(n=>n<=90),action)
  }
})

test('Flash compares a moving blast entry with its fixed landing and clears after a reversal',()=>{
  const {g,h,step,cast,warn}=scene(5.5)
  cast()
  step(20)
  const point={x:h.x+4,y:h.y}
  g.input.move={x:-1,y:0}
  assert.deepEqual(landingGuide(g,point).labels,['Clears blast'])
  assert.equal(shroudThreat(g,h),undefined)
  g.input.move=east
  assert.ok(!warn()&&!flashThreat(g,point))
  g.input.move={x:-1,y:0}
  assert.ok(g.useCommon(h,east))
  step(25)
  assert.equal(h.taken,0)
})
