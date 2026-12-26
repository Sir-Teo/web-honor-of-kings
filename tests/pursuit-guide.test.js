import assert from 'node:assert/strict'
import test from 'node:test'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {clearLine} from '../web/nav.js'
import {lockRange} from '../web/targeting.js'
import {pursuitGuide} from '../web/pursuit-guide.js'

function lane(id=109,from=[72,43],to=[57,43]){
  const g=new Match(heroes.find(h=>h.id===id),{autoAttack:false,skillIndicator:'precise'})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  g.time=60
  const p=Object.assign(g.player,{x:from[0],y:from[1],ranks:[1,1,1],level:4})
  const h=Object.assign(g.heroes[5],{x:to[0],y:to[1],revealed:1000})
  const slot=id===109?1:2
  const aim=()=>({x:(h.x-p.x)/dist(p,h),y:(h.y-p.y)/dist(p,h),distance:dist(p,h)})
  function preview(){
    const a=aim(),r=g.resolveCast(p,slot,a)
    Object.assign(g.input,{shape:shape(p.hero,slot),castTarget:r.target,preview:a,castError:r.error,skillIndicator:r.indicator})
    return pursuitGuide(g)
  }
  function launch(){
    Object.assign(g.input,{preview:null,castTarget:null,skillIndicator:null,castError:null})
    return g.cast(p,slot,aim())
  }
  return {g,p,h,preview,launch,slot,tick:()=>g.tick(1/30)}
}

test('a marked skill follows the preview to the first reachable casting point, even around a bank',()=>{
  for(const id of [109,174]){
    const {g,p,h,slot,preview,launch,tick}=lane(id)
    const before=p.mana,guide=preview()
    assert.ok(guide.target===h&&guide.slot===slot)
    if(id===109){
      assert.ok(guide.via.length>0)
      assert.match(guide.text,/^In tower range/)
    }
    let from=p
    for(const point of [...guide.via,guide.end]){
      assert.ok(clearLine(from,point))
      assert.ok(dist(point,h)<=lockRange)
      from=point
    }
    const reach=shape(p.hero,slot).reach
    assert.ok(Math.abs(dist(guide.end,h)-reach)<1e-5)
    assert.ok(launch())
    assert.equal(p.mana,before)
    assert.equal(p.cd[slot],0)
    const route=g.input.order.walk.path.slice()
    assert.deepEqual(pursuitGuide(g),guide)
    assert.deepEqual(g.input.order.walk.path,route)
    let steps=0
    while(g.input.order&&dist(p,h)>reach&&steps++<150)tick()
    assert.ok(dist(p,guide.end)<1e-5)
    assert.ok(Math.abs(g.time-60-guide.seconds)<.07)
    assert.equal(pursuitGuide(g),undefined)
    assert.ok(p.cd[slot]>g.time&&!g.input.order)
    assert.equal(p.mana,before-p.hero.cost[slot])
  }
})

test('a marked skill casts on the step that catches a retreating enemy',()=>{
  for(const id of [109,174]){
    const {g,p,h,slot,launch,tick}=lane(id,[40,50],[50,50])
    const reach=shape(p.hero,slot).reach,mana=p.mana
    Object.assign(h,{x:p.x+reach+.01,slow:g.time+5})
    g.bot=(u,dt)=>{if(u===h)g.walk(u,{x:1,y:0},dt)}
    assert.ok(launch())
    assert.ok(g.input.order?.target===h)
    assert.equal(p.mana,mana)
    assert.equal(p.cd[slot],0)
    Object.assign(g.heroes[6],{x:p.x+reach-.2,y:p.y})
    tick()
    assert.ok(!g.input.order)
    assert.ok((p.vault?.target??g.dajiShots[0]?.target)===h)
    assert.equal(p.mana,mana-p.hero.cost[slot])
    assert.ok(p.cd[slot]>g.time)
  }
})

test('a marked approach stops before the final step if mana or cooldown prevents the cast',()=>{
  for(const blocked of ['mana','cooldown']){
    const {g,p,slot,launch,tick}=lane(109,[40,50],[48.01,50])
    assert.ok(launch())
    if(blocked==='mana')p.mana=0
    else p.cd[slot]=g.time+3
    const ready=p.cd[slot]
    tick()
    assert.ok(!g.input.order&&!g.dajiShots.length)
    assert.equal(p.x,40)
    assert.equal(p.cd[slot],ready)
  }
})

test('a chase can stop on the near bank without following the full corridor behind the target',()=>{
  const {g,p,h,tick}=lane(109,[67,52],[78,41])
  g.order(null,h)
  const guide=pursuitGuide(g)
  assert.ok(guide.via.length&&guide.seconds<2.6)
  assert.ok(guide.end.x>73&&guide.end.y>45)
  for(let k=0;k<120&&dist(p,h)>g.attackReach();k++)tick()
  assert.ok(dist(p,guide.end)<1e-5)
  assert.ok(Math.abs(g.time-60-guide.seconds)<.07)
  assert.equal(pursuitGuide(g),undefined)
  tick()
  assert.ok(p.lastStrike?.target===h)
})

test('an approach that requires breaking lock is rejected before moving or spending resources',()=>{
  const {g,p,slot,preview,launch,tick}=lane(109,[52,78],[65,69])
  const mana=p.mana
  assert.equal(preview(),undefined)
  assert.equal(g.input.castError,'No path in lock range')
  assert.equal(launch(),false)
  for(let i=0;i<5;i++)tick()
  assert.ok(!g.input.order&&!p.cd[slot]&&!p.route)
  assert.deepEqual([p.x,p.y,p.mana],[52,78,mana])
})

test('the approach refreshes on movement, honors a stun and never follows a hidden or respawned enemy',()=>{
  const {g,p,h,launch,tick}=lane()
  assert.ok(launch())
  const start=pursuitGuide(g)
  assert.equal(pursuitGuide(g,new Set([h])),undefined)
  p.stun=g.time+.25
  assert.ok(Math.abs(pursuitGuide(g).seconds-start.seconds-.25)<1e-6)
  p.stun=0
  h.x+=3
  const next=pursuitGuide(g)
  assert.ok(next.seconds<start.seconds)
  assert.notDeepEqual(next.end,start.end)
  tick()
  assert.deepEqual(g.input.order.walk.path[0],next.end)
  h.life++
  assert.equal(pursuitGuide(g),undefined)
  tick()
  assert.ok(!g.input.order)
})

test('a displacement invalidates a cached bend even if the old waypoint is still walkable',()=>{
  const {g,p,h,launch,tick}=lane()
  assert.ok(launch())
  tick()
  const previous=g.input.order.walk
  Object.assign(p,{x:70,y:39})
  assert.ok(clearLine(p,previous.path.at(-1)))
  const next=pursuitGuide(g)
  assert.equal(next.via.length,0)
  assert.ok(Math.abs(dist(next.end,h)-8)<1e-5)
  assert.ok(g.input.order.walk===previous)
  tick()
  assert.notEqual(g.input.order.walk,previous)
  assert.deepEqual(g.input.order.walk.path[0],next.end)
})

test('crossings are distinct from exposed destinations and shot warnings leave the walk time available',()=>{
  const {g,p,h,preview}=lane(109,[50,48],[35,48])
  for(const d of g.defenses)d.hp=0
  const d=Object.assign(g.bases[1],{hp:1000,x:46.5,y:48,range:1})
  const plan=preview()
  assert.match(plan.text,/^Crosses crystal range/)
  assert.ok(dist(p,d)>d.range&&dist(plan.end,d)>d.range)
  g.settings.shotWarnings=false
  const quiet=preview()
  assert.equal(quiet.seconds,plan.seconds)
  assert.match(quiet.text,/^Walk · ~/)
  assert.notEqual(quiet.color,plan.color)
  g.input.cancel=true
  assert.equal(pursuitGuide(g),undefined)
  g.input.cancel=false
  p.mana=0
  assert.equal(pursuitGuide(g),undefined)
  p.mana=p.maxMana
  Object.assign(h,{revealed:0,hiddenUntil:100})
  assert.equal(pursuitGuide(g),undefined)
})
