import {lateFlight} from './flight-fixture.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {fieldContact,remainingPulses,visibleField} from '../web/pulse-fields.js'
import {fieldWarning,evadeField,pulseCaption} from '../web/field-danger.js'
import {incomingHits,incomingFire,utilityThreats} from '../web/team-aid.js'
import {shroudThreat,windsThreat} from '../web/defensive-skills.js'
import {landingGuide} from '../web/flash-danger.js'
import {drillRange,startEnemyCast} from '../web/practice-cast.js'
import {changePracticeHero} from '../web/practice.js'

const hero=id=>heroes.find(h=>h.id===id)
const far={x:49,y:50},edge={x:48,y:50}
function scene(d=3,id=167){
  const g=new Match(hero(id),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(167))
  const [h,u]=g.heroes
  Object.assign(h,{x:44+d,y:50,revealed:20,nextShop:100,common:'flash',ranks:[1,1,1]})
  Object.assign(u,{x:44,y:50,revealed:20,nextShop:100,ranks:[1,1,1]})
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const warn=()=>fieldWarning(g)
  const cast=()=>{
    assert.ok(g.cast(u,2))
    return g.pulseFields[0]
  }
  return {g,u,h,step,warn,cast}
}

test('Cudgel announces only the first reachable scan and uses the same single visit as damage',()=>{
  for(const [entry,tick] of [[0,5],[4,5],[5,7],[6,7],[7,8],[8,null]]){
    const {g,h,u,step,cast,warn}=scene(4.001)
    const f=cast()
    assert.deepEqual(f.times,[5/30,7/30,8/30])
    assert.equal(f.radius,4)
    assert.equal(warn(),undefined)
    assert.ok(!incomingHits(g,h))
    assert.deepEqual(landingGuide(g,edge).labels,['In Cudgel · 0.17s'])
    step(entry)
    h.x=48
    if(!tick){
      assert.ok(!warn()&&!incomingHits(g,h)&&!landingGuide(g,h))
      continue
    }
    const seed=g.seed,jobs=g.queue.slice(),amount=incomingFire(g,h).damage
    u.ranks[2]++
    assert.equal(remainingPulses(h,f),1)
    for(let n=entry;n<tick;n++){
      const warning=warn()
      assert.equal(warning.fields[0],f)
      assert.equal(fieldContact(h,f),tick/30)
      const hits=incomingHits(g,h)
      assert.equal(hits.length,1)
      const [hit]=hits
      assert.ok(hit.stun&&hit.spell&&!hit.magic)
      assert.equal(hit.source,f)
      assert.equal(hit.at,tick/30)
      assert.equal(hit.slot,2)
      assert.equal(hit.power,250+.8*(u.bonus?.attack||0))
      assert.equal(shroudThreat(g,h).at,tick/30)
      assert.equal(utilityThreats(g,h).recall,tick/30)
      assert.deepEqual(landingGuide(g,far).labels,['Clears Cudgel'])
      assert.ok(!f.seen.has(h)&&!h.mark)
      if(n===entry){
        assert.equal(g.seed,seed)
        assert.deepEqual(g.queue,jobs)
      }
      step()
    }
    assert.equal(h.taken,amount)
    assert.ok(h.launchedUntil>g.time&&f.seen.has(h))
    assert.equal(h.mark.left,3)
    assert.equal(remainingPulses(h,f),0)
    assert.ok(!warn()&&!incomingHits(g,h)&&!landingGuide(g,edge))
    step(8-tick)
    assert.equal(g.pulseFields.length,0)
    assert.equal(h.taken,amount)
  }
})

test('held crossings predict the first Cudgel scan, one launch and the correct defense deadline',()=>{
  for(const [id,d,tick] of [[167,4.25,5],[167,4.6,7],[174,4.85,8],[193,5.25,7],[537,5.75,5]]){
    const {g,h,u,step,cast,warn}=scene(d,id)
    h.x=u.x=51
    h.y+=d
    const far={x:51,y:58}
    const toward={x:0,y:-1,distance:3}
    if(id===193||id===537)assert.ok(g.cast(h,id===193?1:0,toward))
    else g.input.move=toward
    const f=cast()
    const state=()=>[h.hp,h.x,h.y,h.stun,h.mark,f.next,f.seen.size,g.seed]
    const before=state(),warning=warn(),[hit]=warning.pulses
    assert.ok(hit.entering&&!warning.exit&&hit.route.y<=54)
    assert.equal(hit.at,tick/30)
    assert.match(pulseCaption(hit,0),/^Cudgel · Entering · /)
    assert.deepEqual(incomingHits(g,h).map(s=>s.at),[hit.at])
    const predicted=incomingFire(g,h).hpLoss
    if(id===167)assert.equal(shroudThreat(g,h).at,hit.at)
    if(id===174)assert.equal(windsThreat(g,h).hit.at,hit.at)
    assert.deepEqual(landingGuide(g,far).labels,['Clears Cudgel'])
    assert.deepEqual(landingGuide(g,u).labels,['In Cudgel · 0.17s'])
    assert.deepEqual(state(),before)
    step(tick-1)
    assert.ok(!h.mark&&!f.seen.has(h))
    step()
    assert.equal(h.mark.left,3)
    assert.ok(f.seen.has(h)&&!warn())
    step(8-tick)
    assert.ok(Math.abs(h.taken-predicted)<1e-6)
  }
})

test('walking out clears Cudgel and reversing before a late visit restores the prompt',()=>{
  const {g,h,u,step,cast,warn}=scene(3.75)
  h.x=u.x=51
  h.y=53.75
  const far={x:51,y:58}
  const f=cast()
  g.input.move={x:0,y:1}
  const warning=warn()
  assert.ok(!warning.exit&&warning.pulses[0].leaving)
  assert.equal(pulseCaption(warning.pulses[0],0),'Cudgel · Moving clear · 0.17s')
  assert.ok(!incomingHits(g,h)&&!shroudThreat(g,h)&&!landingGuide(g,far))
  step(4)
  assert.ok(!warn())
  g.input.move={x:0,y:-1}
  assert.equal(warn().pulses[0].at,8/30)
  assert.equal(shroudThreat(g,h).at,8/30)
  step(3)
  assert.ok(!f.seen.has(h))
  step()
  assert.equal(h.mark.left,3)
})

test('the first contact spends protection even on a late scan and a held walk cancels Recall',()=>{
  for(const [key,end,hit] of [['shroud',.25,false],['invulnerable',.25,false],['invulnerable',.2,true]]){
    const {g,h,u,step,cast,warn}=scene(4.6)
    h.x=u.x=51
    h.y=54.6
    const far={x:51,y:58}
    g.input.move={x:0,y:-1}
    h[key]=end
    h.recall=.1
    const f=cast()
    assert.equal(!!warn(),hit)
    assert.equal(!!landingGuide(g,far),hit)
    assert.equal(incomingHits(g,h)?.[0].at,hit||key==='shroud'?7/30:undefined)
    step(8)
    assert.ok(f.seen.has(h)&&!h.returnedAt)
    assert.equal(!!h.mark,hit)
  }
})

test('Cudgel skips airborne scans and checks Nimbus before its next step',()=>{
  for(const [id,age,d,tick] of [[123,13,3.5,null],[123,38,5,7],[167,15,5.5,7]]){
    const {g,h,u,step,cast,warn}=scene(d,id)
    h.x=u.x=51
    h.y+=d
    if(id===123)assert.ok(g.cast(h,2,{x:0,y:-1,distance:3}))
    else{
      h.spawn={x:51,y:20}
      h.recall=6
      lateFlight(h,g.time+.65,1.5)
    }
    step(age)
    const f=cast(),at=tick?(age+tick)/30:undefined
    assert.equal(warn()?.pulses[0].at,at)
    assert.equal(incomingHits(g,h)?.[0].at,at)
    step(tick?tick-1:8)
    assert.ok(!f.seen.has(h))
    if(tick){
      step()
      assert.equal(h.mark.left,3)
    }
  }
})

test('the visible windup follows Wukong until release and a stun only cancels before release',()=>{
  for(const cancelled of [false,true]){
    const {g,h,u,step,cast,warn}=scene(5)
    const f=cast()
    step()
    u.x=45
    assert.equal(f.x,45)
    assert.ok(warn())
    if(cancelled)u.stun=1
    assert.equal(!!warn(),!cancelled)
    step()
    u.x=42
    u.stun=1
    if(cancelled){
      assert.ok(!f.center&&!g.pulseFields.length&&!warn())
      assert.equal(landingGuide(g,u),undefined)
    }else{
      assert.deepEqual(f.center,{x:45,y:50})
      assert.equal(f.x,45)
      assert.equal(warn().fields[0],f)
      assert.equal(incomingHits(g,h)[0].at,5/30)
    }
    step(6)
    assert.equal(!!h.mark,!cancelled)
  }
})

test('Shroud blocks the whole slam and Winds resists the launch but leaves three marks',()=>{
  for(const id of [167,174]){
    const {g,h,cast,warn,step}=scene(3,id)
    const f=cast()
    if(id===174){
      const plan=windsThreat(g,h)
      assert.equal(plan.control,true)
      assert.ok(plan.saved>0)
    }
    assert.ok(g.cast(h,id===167?0:1))
    if(id===167){
      assert.ok(!warn()&&!landingGuide(g,h))
      assert.equal(incomingHits(g,h)[0].source,f)
      assert.equal(utilityThreats(g,h)?.recall,undefined)
    }
    assert.equal(incomingFire(g,h).damage,0)
    step(5)
    assert.ok(f.seen.has(h))
    assert.ok(!h.launchedUntil&&!h.stun&&!h.taken)
    if(id===167)assert.ok(h.shield&&!h.mark&&!h.shroud)
    else assert.equal(h.mark.left,3)
    step(3)
    assert.ok(!h.taken)
  }
})

test('untargetability defers the hit while invulnerability spends the contact',()=>{
  for(const [key,end,tick] of [['untargetableUntil',7/30,7],['untargetableUntil',.26,8],
    ['untargetableUntil',.27,null],['invulnerable',.2,null],['invulnerable',5/30,5]]){
    const {g,h,cast,warn,step}=scene()
    h[key]=end
    const f=cast()
    assert.equal(fieldContact(h,f),tick?tick/30:undefined)
    assert.equal(!!warn(),!!tick)
    assert.equal(!!incomingHits(g,h),!!tick)
    step(8)
    assert.equal(!!h.mark,!!tick)
    assert.equal(f.seen.has(h),!!tick||key==='invulnerable')
  }
})

test('a visible detached ring gives movement advice without exposing its caster in brush',()=>{
  const {g,h,u,cast,warn,step}=scene()
  const f=cast()
  const concealed=g.concealed.bind(g)
  g.concealed=(e,...args)=>e===u||concealed(e,...args)
  assert.ok(!warn()&&!incomingHits(g,h)&&!landingGuide(g,far))
  step(2)
  assert.ok(visibleField(g,h,f))
  u.x=75
  assert.equal(warn().fields[0].x,44)
  assert.deepEqual(landingGuide(g,far).labels,['Clears Cudgel'])
  assert.ok(!incomingHits(g,h)&&!shroudThreat(g,h))
  step(3)
  assert.ok(h.taken>0&&!warn())
})

test('Recall beats a later scan but Flash would cancel Recall and expose its new landing',()=>{
  const {g,h,step,cast,warn}=scene()
  cast()
  h.recall=4/30
  assert.ok(!warn()&&!incomingHits(g,h)&&!landingGuide(g,far))
  assert.deepEqual(landingGuide(g,edge).labels,['In Cudgel · 0.17s'])
  h.recall=5/30
  assert.deepEqual(landingGuide(g,far).labels,['Clears Cudgel'])
  assert.ok(warn()&&incomingHits(g,h))
  step(5)
  assert.ok(h.taken>0&&!h.recall)
})

test('Flash separates the mark from a launch when physical immunity outlasts control immunity',()=>{
  for(const launch of [true,false]){
    const {g,h,cast,step}=scene(3,174)
    h.immune=1
    h.indomitable=launch?5/30:6/30
    cast()
    const risk=launch?'Cudgel launch':'Cudgel marks'
    assert.deepEqual(landingGuide(g,h).labels,[risk+' · 0.17s'])
    assert.equal(incomingFire(g,h).damage,0)
    step(5)
    assert.equal(h.taken,0)
    assert.equal(!!h.launchedUntil,launch)
    assert.equal(h.mark.left,3)
  }
})

test('only a walk that clears the edge before the hit gets an arrow',()=>{
  const {g,h,u,cast,warn,step}=scene(3.6)
  cast()
  g.defenses=[]
  const exit=warn().exit
  assert.ok(exit?.x>0&&exit.d>.4)
  assert.ok(!fieldWarning(g,far).exit)
  g.defenses.push({team:u.team,x:h.x+6.02,y:h.y,range:6,hp:1})
  assert.ok(!warn().exit)
  g.defenses=[]
  h.stun=.3
  assert.ok(!warn().exit)
  h.stun=0
  h.action='Spell3'
  h.busy=.25
  assert.ok(!warn().exit)
  h.busy=0
  step()
  assert.ok(!warn().exit)
})

test('a bot needs enough visible time and a reachable exit to dodge a late scan',()=>{
  const {g,h,u,step,cast}=scene(4.02,174)
  cast()
  for(let n=0;n<5;n++){
    assert.equal(evadeField(g,h,1/30),false)
    step()
  }
  h.x=u.x+3.94
  assert.ok(evadeField(g,h,1/30))
  assert.ok(h.x>48)
  step(3)
  assert.ok(!h.taken&&!h.mark)
})

test('practice replacement, guards, replay and warnings off clear the ring and Flash advice',()=>{
  const {g,h,u,cast,step,warn}=scene()
  cast()
  for(const [obj,key,value] of [[g,'replay',true],[g,'winner',1],[g.settings,'shotWarnings',false],
    [h,'hp',0],[h,'teleportGuards',1],[u,'hp',0],[u,'life',u.life+1],[u,'retired',true]]){
    const prior=obj[key]
    obj[key]=value
    assert.ok(!warn()&&!landingGuide(g,h),key)
    obj[key]=prior
  }
  g.practice.guard.add(h)
  assert.ok(!warn()&&!landingGuide(g,h))
  g.practice.guard.clear()
  step(2)
  assert.ok(warn())
  assert.ok(changePracticeHero(g,hero(166),'heal',1))
  assert.ok(!warn()&&!incomingHits(g,h)&&!landingGuide(g,h))
  step(7)
  assert.ok(!h.mark&&!h.taken)
})

test('Practice distinguishes Cudgel range from the longer staff follow-up',()=>{
  const {g,h,u,warn,step}=scene(5)
  assert.deepEqual(drillRange(g,2,false),{action:'Cudgel',reach:4,closer:1})
  assert.deepEqual(drillRange(g,2,true),{action:'Staff',reach:5,closer:0})
  assert.ok(startEnemyCast(g,2,false,false,true))
  step(30)
  assert.ok(!warn())
  assert.deepEqual(landingGuide(g,edge).labels,['In Cudgel · 0.17s'])
  step(8)
  assert.ok(!h.mark&&!h.taken)
  step(8)
  assert.equal(u.staffDash.target,h)
  step(9)
  assert.ok(h.taken>0&&!h.mark)
})
