import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {dashDanger} from '../web/dash-danger.js'
import {incomingHits,incomingFire,utilityThreats} from '../web/team-aid.js'
import {shroudThreat,windsThreat} from '../web/defensive-skills.js'
import {flashThreat} from '../web/flash-danger.js'
import {flashLanding} from '../web/common.js'
import {evadeProjectile} from '../web/bot-combat.js'
import {drillLanding,startEnemyCast} from '../web/practice-cast.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},side={x:0,y:1}
function scene(d=3,id=167,armored=false){
  const g=new Match(hero(id),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(193))
  const [h,u]=g.heroes
  Object.assign(h,{x:44+d,y:50,revealed:10,nextShop:100,common:'flash',ranks:[1,1,1]})
  Object.assign(u,{x:44,y:50,revealed:10,nextShop:100,ranks:[1,1,1],armorUntil:armored?.1:0})
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const warn=()=>dashDanger(g,h)
  const cast=()=>assert.ok(g.cast(u,1,east))
  return {g,u,h,step,warn,cast}
}

test('each visible cut carries the same cast power, identity and first contact through every rescan',()=>{
  for(const [d,armor,ticks] of [[3,false,[6,15]],[4,false,[7,15]],[5,false,[14,15]],[6,false,[16]],
    [6.5,false,[18]],[6.51,false,[]],[7.5,true,[18]],[7.51,true,[]]]){
    const {g,u,h,step,warn,cast}=scene(d,167,armor)
    cast()
    const {seed}=g,jobs=g.queue.slice(),amount=incomingFire(g,h).damage
    const sources=warn()?.hits.map(hit=>hit.path.source)??[]
    assert.equal(sources.length,ticks.length)
    assert.deepEqual(g.queue,jobs)
    assert.equal(g.seed,seed)
    u.ranks[1]++
    for(let n=1;n<=21;n++){
      const hits=ticks.filter(t=>t>=n)
      const warning=warn()?.hits??[],predicted=incomingHits(g,h)??[]
      assert.deepEqual(warning.map(f=>f.at),hits.map(t=>t/30))
      assert.deepEqual(predicted.map(f=>f.at),hits.map(t=>t/30))
      for(const [i,hit] of predicted.entries()){
        assert.equal(hit.source,sources[ticks.indexOf(hits[i])])
        assert.equal(hit.source,warning[i].path.source)
        assert.equal(hit.source.seen.has(h),false)
        assert.equal(hit.stun,hits[i]>=15)
      }
      assert.equal(utilityThreats(g,h)?.recall,hits[0]?hits[0]/30:undefined)
      const before=h.taken
      step()
      assert.equal(h.taken>before,hits[0]===n)
    }
    assert.equal(h.taken,amount)
    assert.equal(!!h.launchedUntil,ticks.length>0)
    assert.ok(sources.every(s=>s.seen.has(h)))
  }
})

test('an ally inside only the first slash changes isolation there without leaking a concealed body',()=>{
  const {g,h,cast,step}=scene()
  cast()
  const isolated=incomingHits(g,h)[0].power
  const m=g.add(h.team,'minion',{x:h.x,y:51.8},4000,0,0)
  const hidden=g.concealed.bind(g)
  g.concealed=(v,...args)=>v===m||hidden(v,...args)
  assert.deepEqual(incomingHits(g,h).map(f=>f.power),[isolated,isolated])
  g.concealed=hidden
  const [first,last]=incomingHits(g,h)
  assert.equal(first.power*1.5,isolated)
  assert.equal(last.power,isolated)
  const dmg=incomingFire(g,h).damage
  step(18)
  assert.equal(h.taken,dmg)
})

test('the final two ticks follow Kaizer after recovery and expire exactly at 700 ms',()=>{
  for(const n of [19,20,21]){
    const {g,u,h,step,warn,cast}=scene(7)
    cast()
    step(n-1)
    assert.ok(!u.tempestDash&&!warn())
    u.x+=1
    assert.equal(warn()?.hits[0].at,n===21?undefined:n/30)
    assert.equal(!!incomingHits(g,h),n<21)
    step()
    assert.equal(!!h.launchedUntil,n<21)
    assert.ok(!warn())
  }
})

test('temporary physical immunity and untargetability allow a late hit, invulnerability consumes it',()=>{
  for(const status of ['immune','untargetableUntil','invulnerable']){
    const {h,step,warn,cast}=scene()
    h[status]=.3
    cast()
    const late=status!=='invulnerable'
    assert.deepEqual(warn().hits.map(f=>f.at),late?[.3,.5]:[.5])
    step(8)
    assert.equal(h.taken,0)
    step()
    assert.equal(h.taken>0,late)
    assert.equal(warn().hits.length,1)
    step(6)
    assert.ok(h.launchedUntil)
  }
})

test('a late Shroud covers both cuts while an early block leaves a real launch deadline',()=>{
  for(const d of [3,5]){
    const {g,h,step,warn,cast}=scene(d)
    cast()
    assert.equal(shroudThreat(g,h).at,d===3?.2:14/30)
    assert.ok(g.cast(h,0))
    assert.equal(warn()?.hits[0].at,d===3?.5:undefined)
    if(d===3)assert.ok(warn().exit&&!warn().exit.partial)
    step(16)
    assert.equal(!!h.launchedUntil,d===3)
    assert.equal(h.taken,0)
    assert.ok(!shroudThreat(g,h)&&!warn())
  }
})

test('Protecting Winds suppresses the physical cuts and their launch through the final scan',()=>{
  const {g,h,step,warn,cast}=scene(3,174)
  cast()
  assert.equal(windsThreat(g,h).saved,Math.round(incomingFire(g,h).damage))
  assert.ok(g.cast(h,1))
  assert.ok(!warn()&&!incomingHits(g,h))
  step(22)
  assert.ok(!h.launchedUntil&&!h.taken)
})

test('an amber sidestep clears only the launch, a full exit clears every active box',()=>{
  for(const d of [3,5,6]){
    const {g,h,step,warn,cast}=scene(d)
    cast()
    const {exit}=warn()
    assert.equal(!!exit.partial,d===3)
    g.input.move=exit
    step(22)
    assert.equal(h.taken>0,d===3)
    assert.ok(!h.launchedUntil)
  }
})

test('Flash compares both landing directions, including a previously missed slash after recovery',()=>{
  for(const late of [false,true]){
    const {g,h,step,warn,cast}=scene()
    cast()
    const v=late?{x:0,y:-1}:side
    if(late){
      h.y+=4
      step(18)
      assert.ok(!warn())
    }
    const point=flashLanding(h,v)
    const plan=flashThreat(g,point)
    assert.equal(plan.clear,!late)
    assert.equal(plan.at,late?19/30:.2)
    assert.equal(plan.label,late?'In Tempest launch':'Clears Blade Tempest')
    assert.ok(g.useCommon(h,v))
    step(22)
    assert.equal(!!h.launchedUntil,late)
  }
})

test('no stale hints after interruption, death, loss of sight, hero replacement or a disabled overlay',()=>{
  for(const key of ['stun','hp','life','hidden','action','settings']){
    const {g,u,h,step,warn,cast}=scene()
    cast()
    step(3)
    assert.ok(warn())
    if(key==='hidden')Object.assign(u,{hiddenUntil:5,revealed:0})
    else if(key==='settings')g.settings.shotWarnings=false
    else u[key]=key==='hp'?0:key==='life'?u.life+1:2
    assert.ok(!warn()&&!flashThreat(g,h))
    if(key==='settings')assert.ok(incomingHits(g,h))
    else assert.ok(!incomingHits(g,h)&&!shroudThreat(g,h))
  }
})

test('bots respect reaction time and can clear the launch without seeing an unreleased skill',()=>{
  const {g,h,step,cast}=scene(6,166)
  assert.equal(evadeProjectile(g,h,1/30),false)
  cast()
  let first
  for(let n=0;n<22;n++){
    if(evadeProjectile(g,h,1/30))first??=n
    step()
  }
  assert.equal(first,5)
  assert.equal(h.taken,0)
})

test('Practice previews both contact times, including armor changing before release',()=>{
  for(const [d,armor,expected] of [[3,0,['0.20s','0.50s']],[5,0,['0.47s','0.50s']],
    [6.5,0,[undefined,'0.60s']],[7,1,[undefined,undefined]],[7,2,[undefined,'0.53s']]]){
    const {g,u,step,warn}=scene(d)
    if(armor===1)u.armorUntil=.9
    if(armor===2){u.summoning=.8;g.later(u,.8,()=>u.armorUntil=8)}
    assert.deepEqual(drillLanding(g,1,false).tempest,expected)
    assert.ok(startEnemyCast(g,1))
    step(29)
    assert.ok(!warn())
    step()
    assert.deepEqual((warn()?.hits??[]).map(hit=>(hit.at-1).toFixed(2)+'s'),expected.filter(Boolean))
  }
})

test('incoming Blade Tempest warnings recheck airborne allies and launch interruption on each scan',()=>{
  for(const tick of [4,12,28,30,32,39])for(const safe of [false,true]){
    const {g,u,h,cast,step,warn}=scene()
    const ally=g.makeHero(hero(123),h.team,1)
    Object.assign(ally,{x:48,y:51,revealed:10,nextShop:100,ranks:[1,1,1]})
    g.units.push(ally)
    g.heroes.push(ally)
    assert.ok(g.cast(ally,2,{x:-1,y:0,distance:1}))
    step(tick)
    if(safe)u.indomitable=5
    cast()
    const hits=incomingHits(g,h)??[],damage=incomingFire(g,h).damage
    assert.equal(hits.length,safe||tick<30?2:tick<39?1:0)
    for(let i=0;i<20;i++){
      const remaining=hits.filter(hit=>hit.at>g.time)
      assert.deepEqual(warn()?.hits.map(hit=>hit.at)??[],remaining.map(hit=>hit.at))
      assert.deepEqual((incomingHits(g,h)??[]).map(hit=>hit.power),remaining.map(hit=>hit.power))
      step()
    }
    assert.ok(Math.abs(damage-h.taken)<1e-6)
  }
})
