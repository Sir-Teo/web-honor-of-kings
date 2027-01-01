import {linearFlight} from './flight-fixture.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {travel} from '../web/nav.js'
import {targetMarker} from '../web/target-rings.js'
import {startDaybreak} from '../web/daybreak.js'
import {rideNimbus} from '../web/wukong.js'

function scene(id=109){
  const g=new Match(heroes.find(h=>h.id===id))
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  const p=g.player,[v,a,b]=g.heroes.slice(5,8)
  Object.assign(p,{activeItem:1156,x:20,y:50,baseSpeed:0,bonus:{}})
  for(const [i,e] of [v,a,b].entries())
    Object.assign(e,{x:[25,24,27][i],y:50,hp:10000,max:10000,revealed:5})
  g.input.hover=v
  g.settings.leadAim=false
  startDaybreak(p,g.time)
  const step=n=>{while(n-->0)g.tick(1/30)}
  return {g,p,v,a,b,step}
}

test('Sunpool ranks visible enemies around the moving primary at contact',()=>{
  const {g,p,v,a,b}=scene()
  v.observed={x:v.x,y:v.y,at:0,life:v.life,dx:1,dy:0,speed:3}
  assert.equal(targetMarker(g).sunpool,a)
  g.settings.leadAim=true
  const marker=targetMarker(g)
  assert.equal(marker.sunpool,b)
  assert.equal(targetMarker(g,null,null,new Set([b])).sunpool,a)
  assert.deepEqual([v.x,a.x,b.x,p.next,g.shots.length],[25,24,27,0,0])
  b.immune=2
  assert.equal(targetMarker(g).sunpool,undefined)
})

test('Sunpool tracks moving minions, keeps spawn order on ties and excludes structures',()=>{
  const {g,v,a,b}=scene(152)
  b.x=v.x+1
  const m=g.add(1,'minion',{x:22,y:50},2000,1,1)
  g.projectileTracks=new WeakMap([[m,{x:m.x,y:m.y,at:0,life:m.life,dx:1,dy:0,speed:6}]])
  assert.equal(targetMarker(g).sunpool,a)
  g.settings.leadAim=true
  assert.equal(targetMarker(g).sunpool,m)
  assert.equal(targetMarker(g,null,null,new Set([m])).sunpool,a)
  g.input.hover=g.defenses.find(e=>e.team===1&&e.hp&&!g.locked(e))
  assert.equal(targetMarker(g)?.sunpool,undefined)
})

test('Sunpool follows an arrow beyond the tap ring and expires on its impact tick',()=>{
  const {g,p,v,a,step}=scene()
  g.attack(p,v)
  const shot=g.shots.find(s=>s.u===p)
  const at=targetMarker(g).sunpoolGuide.at
  assert.ok(at>.4)
  step(12)
  assert.ok(!shot.launch)
  g.input.hover=v
  const before=[shot.x,shot.y,shot.travel,p.weaponRoll.used]
  p.daybreakUntil=at
  assert.equal(targetMarker(g).sunpool,undefined)
  p.daybreakUntil=at+.001
  assert.equal(targetMarker(g).sunpool,a)
  assert.equal(targetMarker(g).sunpoolGuide.at,at)
  assert.deepEqual([shot.x,shot.y,shot.travel,p.weaponRoll.used],before)
  step(Math.round((at-g.time)*30)-1)
  assert.equal(a.hp,a.max)
  step(1)
  assert.ok(a.hp<a.max)
})

test('Wang Zhaojun can spend Sunpool once on a later icicle through physical immunity',()=>{
  const {g,p,v,a,step}=scene(152)
  p.hits=2
  v.invulnerable=.32
  v.immune=1
  g.attack(p,v)
  const ice=g.shots.filter(s=>s.ice)
  assert.equal(ice.length,3)
  const at=targetMarker(g).sunpoolGuide.at
  assert.ok(at>.32&&at<.45)
  step(9)
  assert.equal(a.hp,a.max)
  assert.equal(targetMarker(g).sunpool,a)
  step(Math.round((at-g.time)*30))
  assert.ok(a.hp<a.max)
  const hp=a.hp
  step(5)
  assert.equal(a.hp,hp)
})

test('a canceled launch or spent roll cannot paint another Sunpool hit',()=>{
  const {g,p,v,a}=scene(174)
  p.nextBolt=2
  const fast=targetMarker(g).sunpoolGuide.at
  p.nextBolt=0
  assert.ok(targetMarker(g).sunpoolGuide.at>fast)
  p.nextBolt=2
  g.attack(p,v)
  assert.equal(targetMarker(g).sunpool,a)
  const primary=g.shots.find(s=>s.u===p&&!s.secondary)
  primary.done=true
  assert.equal(targetMarker(g).sunpool,undefined)
  primary.done=false
  p.weaponRoll.used=true
  assert.equal(targetMarker(g).sunpool,undefined)
})

test('a runner crosses the feather ahead of the lock and moves the Sunpool center',()=>{
  const {g,p,v,a,b,step}=scene(110)
  Object.assign(p,{x:50,y:50})
  Object.assign(v,{x:56,y:50})
  Object.assign(a,{x:52,y:52})
  Object.assign(b,{x:52,y:53})
  a.observed={x:a.x,y:a.y,at:0,life:a.life,dx:0,dy:-1,speed:6}
  g.attack(p,v)
  assert.equal(targetMarker(g).sunpool,undefined)
  g.settings.leadAim=true
  const marker=targetMarker(g)
  assert.equal(marker.sunpool,b)
  assert.equal(marker.sweep.hits[0].target,a)
  assert.equal(targetMarker(g,null,null,new Set([a])).sunpool,undefined)
  const shot=g.feathers[0]
  assert.equal(shot.seen.size,0)
  const ticks=Math.round(marker.sunpoolGuide.at*30)
  for(let i=0;i<ticks;i++){
    assert.equal(b.hp,b.max)
    step(1)
    a.y-=.2
  }
  assert.ok(shot.seen.has(a))
  assert.ok(b.hp<b.max)
  assert.equal(targetMarker(g).sunpool,undefined)
  assert.ok(!targetMarker(g).sweep.targets.includes(a))
})

test('a blocked first Strafe round leaves Sunpool for a later round, including after the tap ring',()=>{
  const {g,p,v,a,b,step}=scene(112)
  Object.assign(p,{x:40,barrage:true})
  Object.assign(v,{x:47,immune:.5})
  Object.assign(a,{x:47,y:52})
  b.x=60
  g.attack(p,v)
  const marker=targetMarker(g)
  assert.equal(marker.sweep.plan.count,3)
  assert.equal(marker.sunpool,a)
  assert.equal(marker.sunpoolGuide.at,21/30)
  step(12)
  g.input.hover=null
  const next=targetMarker(g)
  assert.equal(next.sweep.plan.count,2)
  assert.equal(next.sunpoolGuide.at,21/30)
  assert.equal(a.hp,a.max)
  step(9)
  assert.ok(a.hp<a.max)
  assert.equal(targetMarker(g).sweep.plan.count,1)
  assert.equal(targetMarker(g).sunpool,undefined)
  const hp=a.hp
  step(15)
  assert.equal(a.hp,hp)
})

test('two Strafe contacts on the same tick spend the roll in spawn order',()=>{
  const {g,p,v,a,b,step}=scene(112)
  Object.assign(p,{x:40,barrage:true})
  Object.assign(v,{x:46})
  Object.assign(a,{x:44.5})
  Object.assign(b,{x:44.5,y:51.2})
  g.attack(p,v)
  const {sunpoolGuide,sweep}=targetMarker(g)
  assert.equal(sweep.hits[0].target,v)
  assert.equal(sweep.hits[1].target,a)
  assert.equal(sunpoolGuide.target,a)
  assert.equal(sunpoolGuide.at,5/30)
  step(5)
  assert.ok(p.weaponRoll.used)
  assert.equal(b.hp,b.max)
})

test('turning away interrupts the queued lane but preserves the released Strafe round',()=>{
  const {g,p,v,a,b,step}=scene(112)
  Object.assign(p,{x:40,barrage:true})
  Object.assign(v,{x:49})
  Object.assign(a,{x:49,y:52})
  b.x=60
  g.attack(p,v)
  step(3)
  g.input.move={x:0,y:-1}
  const lane=targetMarker(g)
  assert.equal(lane.sweep.plan.count,1)
  assert.equal(lane.sunpool,a)
  step(1)
  assert.ok(!p.swingMotion)
  assert.equal(targetMarker(g).sweep.plan.count,1)
  step(3)
  assert.ok(a.hp<a.max)
  assert.equal(targetMarker(g).sweep,undefined)
  assert.equal(targetMarker(g).sunpool,undefined)
})

test('a movement order on the muzzle tick keeps that round and drops later ones',()=>{
  for(const windup of [1,2]){
    const {g,p,v,a,b,step}=scene(112)
    Object.assign(p,{x:40,barrage:true})
    Object.assign(v,{x:47})
    Object.assign(a,{x:47,y:52})
    b.x=60
    g.attack(p,v)
    step(windup)
    g.input.move={x:0,y:-1}
    const marker=targetMarker(g)
    const fires=windup===2
    assert.equal(marker.sweep?.plan.count??0,Number(fires))
    assert.equal(!!marker.sunpool,fires)
    step(6)
    assert.equal(a.hp<a.max,fires)
    assert.ok(!p.swingMotion)
  }
})

test('Strafe samples a moving target separately for each round of the committed lane',()=>{
  const {g,p,v,a,b,step}=scene(112)
  Object.assign(p,{x:40,barrage:true})
  Object.assign(v,{x:47})
  Object.assign(a,{x:44,y:52})
  b.x=60
  g.attack(p,v)
  const direction=e=>({x:e.x,y:e.y,at:g.time,life:e.life,dx:0,dy:-1,speed:3})
  v.observed=direction(v)
  a.observed=direction(a)
  const fixed=targetMarker(g).sweep
  assert.equal(fixed.plan.count,3)
  assert.ok(!fixed.targets.includes(a))
  g.settings.leadAim=true
  const moving=targetMarker(g).sweep
  assert.equal(moving.plan.count,1)
  assert.ok(moving.targets.includes(a))
  assert.ok(!targetMarker(g,null,null,new Set([a])).sweep.targets.includes(a))
  const expected=moving.hits.map(h=>[h.target===v,h.at[0]])
  const hits=[],hurt=g.hurt.bind(g)
  g.hurt=(actor,target,...args)=>{
    if(actor===p&&args[4]==='Strafe')hits.push([target===v,g.time])
    return hurt(actor,target,...args)
  }
  for(let i=0;i<38;i++){
    step(1)
    for(const e of [v,a])travel(e,{x:0,y:-1},.1)
  }
  assert.deepEqual(hits,expected)
})

function sunpoolRide(id,leadAim,elapsed,dx,dy,primary=false){
  const match=scene(id)
  const {g,p,v,a,b}=match
  Object.assign(g.settings,{leadAim,autoAttack:false,autoBuy:false})
  Object.assign(p,{x:44,y:50,barrage:true})
  Object.assign(v,{x:50,y:50})
  Object.assign(a,{x:50+dx,y:50+dy})
  Object.assign(b,{x:50,y:53.7})
  const rider=primary?v:a
  Object.assign(rider,{hero:heroes.find(h=>h.id===167),recall:6})
  linearFlight(rider,.65-elapsed)
  const hits=[],hurt=g.hurt
  g.hurt=function(source,target,...args){
    if(source===p&&args[4]==='Daybreak')hits.push({target,at:g.time})
    return hurt.call(this,source,target,...args)
  }
  g.attack(p,v)
  return {...match,hits}
}

test('Sunpool ranks a visible Nimbus crossing against a closer stationary neighbor at impact',()=>{
  for(const lead of [false,true])for(const [id,elapsed,dx,dy,tick] of [
    [110,.55,-6,8,11],[112,.65,-6,4,5],[109,.25,-6,2,18],[152,.25,-4,2,16],[174,.55,-4,2,5]
  ]){
    const {g,p,a,b,step,hits}=sunpoolRide(id,lead,elapsed,dx,dy)
    const before=structuredClone(a.nimbus)
    const {sunpoolGuide:guide}=targetMarker(g)
    assert.equal(guide.target,a)
    assert.equal(guide.at,tick/30)
    assert.equal(targetMarker(g,null,null,new Set([a])).sunpool,b)
    assert.deepEqual(a.nimbus,before)
    assert.ok(!p.weaponRoll.used)
    step(tick-1)
    assert.deepEqual(guide.p,{x:a.x,y:a.y})
    assert.equal(hits.length,0)
    step(1)
    assert.equal(hits.length,1)
    assert.equal(hits[0].target,a)
    assert.equal(hits[0].at,guide.at)
    assert.ok(!a.nimbus&&p.weaponRoll.used)
  }
})

test('Sunpool drops a stale extra hit when Nimbus carries the primary out of reach',()=>{
  for(const id of [109,152,174])for(const lead of [false,true]){
    const {g,v,hits,step}=sunpoolRide(id,lead,id===174?.55:.25,-2,-6,true)
    assert.equal(targetMarker(g).sunpoolGuide,undefined)
    step(60)
    assert.deepEqual(hits,[])
    assert.equal(v.hp,v.max)
  }
})

test('a homing hit on the Nimbus landing tick still triggers Sunpool',()=>{
  for(const id of [109,152,174])for(const left of [1,2]){
    const {g,p,v,a,step}=scene(id)
    Object.assign(p,{x:44})
    Object.assign(v,{x:50,hero:heroes.find(h=>h.id===167)})
    Object.assign(a,{x:50,y:53})
    g.attack(p,v)
    const at=targetMarker(g).sunpoolGuide.at
    step(Math.round(at*30)-left)
    v.recall=g.time+.025
    assert.ok(rideNimbus(v,g.time))
    assert.equal(targetMarker(g)?.sunpoolGuide?.at,left===1?at:undefined)
    step(left)
    assert.equal(a.hp<a.max,left===1)
    assert.equal(v.hp<v.max,left===1)
  }
})
