import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {flashLanding} from '../web/common.js'
import {flashThreat} from '../web/flash-danger.js'
import {cinderAim,cinderFrames,cinderHits} from '../web/cinder-contacts.js'
import {cinderDanger,evadeCinders} from '../web/cinder-danger.js'
import {combatAim} from '../web/bot-combat.js'
import {incomingFire,incomingHits} from '../web/team-aid.js'
import {changePracticeHero} from '../web/practice.js'
import {dist} from '../web/kits.js'

const east={x:1,y:0},hero=id=>heroes.find(h=>h.id===id)
function scene(distance=7,side=0){
  const g=new Match(hero(142),{auto:false,groupAim:true},null,heroes,null,'Standard',null,hero(167))
  const [u,h]=g.heroes
  Object.assign(u,{x:45,y:50,revealed:20})
  Object.assign(h,{x:45+distance,y:50+side,hp:9000,max:9000,revealed:20})
  g.bot=g.defend=()=>{}
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const add=(x,y=50)=>g.add(1,'minion',{x,y},8000,0,0)
  const aim=(v=east)=>cinderAim(g,u,v,e=>g.concealed(e,u.team))
  const cast=(v=east)=>assert.ok(g.cast(u,1,v))
  return {g,u,h,step,add,aim,cast}
}

test('the aim, flight and ground guides agree with all six live impacts',()=>{
  const {g,h,step,aim,cast}=scene()
  const plan=aim(),frames=cinderFrames(g,plan)
  const ticks=[19,34,49,64,79,94]
  assert.equal(plan.first===h,true)
  assert.deepEqual(frames.map(f=>f.at),ticks.map(i=>i/30))
  assert.deepEqual(frames.map(f=>f.center.x),[51.25,51.75,52.25,52.75,53.25,53.75])
  assert.equal(cinderHits(frames,h).count,6)
  cast()
  for(let i=0;i<110;i++){
    const seed=g.seed,remaining=ticks.filter(at=>at>i&&i>=6)
    const danger=cinderDanger(g,h)
    assert.equal(danger?.count??0,remaining.length,'tick '+i)
    if(remaining.length){
      assert.equal(danger.stun,i<19)
      assert.equal(danger.first.at,remaining[0]/30)
      assert.equal(danger.first.center.x,frames[ticks.indexOf(remaining[0])].center.x)
    }
    const hits=incomingHits(g,h)??[]
    assert.deepEqual(hits.map(hit=>hit.at),remaining.filter(n=>n<=i+27).map(n=>n/30))
    assert.equal(g.seed,seed)
    const hp=h.hp
    step()
    assert.equal(hp>h.hp,ticks.includes(i+1))
  }
})

test('a minion takes the stun while the drift reaches a hero outside the initial circle',()=>{
  const {g,h,step,add,aim,cast}=scene()
  const blocker=add(49)
  const plan=aim(),frames=cinderFrames(g,plan)
  assert.equal(plan.first===blocker,true)
  assert.equal(plan.origin.x,48.25)
  assert.equal(cinderHits(frames,h).count,2)
  cast()
  step(6)
  const danger=cinderDanger(g,h)
  assert.ok(!danger.stun&&danger.exit)
  assert.equal(danger.first.at,73/30)
  assert.equal(incomingFire(g,h).damage,0)
  step(7)
  assert.ok(blocker.stun>g.time)
  assert.ok(!h.stun)
  const hp=h.hp
  step(59)
  assert.equal(h.hp,hp)
  const forecast=incomingFire(g,h)
  step(16)
  assert.equal(hp-h.hp,forecast.hpLoss)
  assert.equal(h.burning,2)
  assert.ok(!cinderDanger(g,h))
})

test('the last pulse of a missed shot can reach heroes beyond its maximum range',()=>{
  const {g,h,step,aim,cast}=scene(14.65)
  const plan=aim(),frames=cinderFrames(g,plan)
  assert.ok(!plan.first)
  assert.equal(plan.origin.x,55)
  assert.equal(cinderHits(frames,h).count,1)
  cast()
  step(27)
  const danger=cinderDanger(g,h)
  assert.ok(danger.exit&&!danger.stun)
  assert.equal(danger.first.at,102/30)
  h.x+=.1
  assert.ok(!cinderDanger(g,h))
  h.x-=.1
  step(74)
  assert.ok(!cinderDanger(g,h).exit)
  step()
  assert.equal(h.burning,1)
  assert.ok(!cinderDanger(g,h))
})

test('Shroud blocks the direct contact without erasing five later pulses',()=>{
  const {g,h,step,cast}=scene()
  cast()
  step(12)
  assert.ok(cinderDanger(g,h).stun)
  h.indomitable=1
  assert.equal(cinderDanger(g,h).stun,false)
  h.indomitable=0
  assert.ok(g.cast(h,0))
  const danger=cinderDanger(g,h)
  assert.ok(!danger.stun&&danger.count===5&&danger.first.at===34/30)
  const hp=h.hp
  step(7)
  assert.equal(h.hp,hp)
  assert.ok(!h.stun&&h.shield>0)
  const shield=h.shield
  step(15)
  assert.ok(h.shield<shield)
  assert.equal(h.burning,1)
})

test('a visible orb warns through fog without exposing its caster or concealed blockers',()=>{
  const {g,h,u,step,cast,add,aim}=scene()
  const blocker=add(48.1)
  g.concealed=e=>e===blocker||e===u
  assert.ok(aim().first===h)
  cast()
  step(6)
  assert.ok(cinderDanger(g,h).stun)
  assert.equal(incomingHits(g,h),undefined)
  step(5)
  assert.ok(g.cinders[0].first===blocker)
  assert.ok(!cinderDanger(g,h).stun)
  u.hp=0
  assert.ok(cinderDanger(g,h))
  h.x=90
  assert.ok(!cinderDanger(g,h))
})

test('Recall, visibility, controls and replacement clear the right parts of the guide',()=>{
  const {g,h,step,cast}=scene()
  cast()
  step(6)
  const {first,exit}=cinderDanger(g,h)
  assert.ok(exit)
  h.recall=first.at
  assert.ok(cinderDanger(g,h))
  h.recall-=.001
  assert.ok(!cinderDanger(g,h))
  h.recall=0
  for(const [obj,key,value] of [[g,'replay',true],[h,'invulnerable',10],[h,'untargetableUntil',10],
    [g,'winner',0],[g.settings,'shotWarnings',false],[h,'hp',0],[h,'teleportGuards',1]]){
    const old=obj[key]
    obj[key]=value
    assert.ok(!cinderDanger(g,h),key)
    obj[key]=old
  }
  g.practice.guard.add(h)
  assert.ok(!cinderDanger(g,h))
  g.practice.guard.clear()
  h.stun=.5
  assert.ok(!cinderDanger(g,h).exit)
  h.stun=0
  g.defenses=[{team:0,hp:1,x:h.x,y:h.y,range:9}]
  assert.ok(!cinderDanger(g,h).exit)
  g.defenses=[]
  assert.ok(changePracticeHero(g,hero(166),'heal',0))
  assert.ok(!cinderDanger(g,h))
  step(100)
  assert.equal(h.hp,h.max)
})

test('following the manual arrow clears the orb and the vortex that forms beyond it',()=>{
  const {g,h,step,cast}=scene(9,.45)
  cast()
  step(6)
  const v=cinderDanger(g,h).exit
  assert.ok(v)
  const start={x:h.x,y:h.y}
  for(let i=0;i<110;i++){
    step()
    const d=v.d-dist(start,h)
    if(d>0)g.walk(h,v,1/30,d)
  }
  assert.equal(h.hp,h.max)
  assert.ok(!h.stun)
})

test('bot reactions wait for continuous sight and ignore a projectile stopped well short',()=>{
  const {g,h,step,cast,add}=scene(9,.45)
  cast()
  step(6)
  for(let i=0;i<5;i++){
    assert.equal(evadeCinders(g,h,1/30),false)
    step()
  }
  const blocker=add(48.5)
  assert.equal(evadeCinders(g,h,1/30),false)
  blocker.hp=0
  g.settings.shotWarnings=false
  assert.equal(evadeCinders(g,h,1/30),true)
  assert.ok(h.y>50.45)
})

test('Group aim threads a visible blocker but leaves explicit directions and portraits alone',()=>{
  const {g,h,u,add,aim,step}=scene()
  const blocker=add(49,50.55)
  const plan=g.resolveCast(u,1)
  assert.ok(plan.target===h&&plan.v.y<0&&aim(plan.v).first===h)
  assert.ok(aim(g.resolveCast(u,1,east).v).first===blocker)
  assert.ok(aim(g.resolveCast(u,1,null,h).v).first===blocker)
  g.settings.groupAim=false
  assert.ok(aim(g.resolveCast(u,1).v).first===blocker)
  g.settings.groupAim=true
  assert.ok(g.cast(u,1))
  step(19)
  assert.ok(h.stun>g.time&&!blocker.stun)
})

test('Group aim keeps all six hits on the primary while catching a second visible hero',()=>{
  const {g,h,u,aim}=scene()
  const ally=g.add(1,'hero',{x:h.x,y:52.4},5000,0,0)
  Object.assign(ally,{hero:hero(166),revealed:10})
  g.heroes.push(ally)
  const plan=g.resolveCast(u,1)
  const frames=cinderFrames(g,aim(plan.v))
  assert.ok(plan.v.y>0&&plan.target===h)
  assert.ok(!cinderHits(cinderFrames(g,aim()),ally))
  assert.equal(cinderHits(frames,h).count,6)
  assert.ok(cinderHits(frames,ally).count>0)
  g.concealed=e=>e===ally
  assert.equal(g.resolveCast(u,1).v.y,0)
})

test('Standard bots can angle past a blocker while Easy bots aim straight ahead',()=>{
  const {g,h,u,add,aim}=scene()
  const blocker=add(49,50.55)
  g.player=h
  for(const level of ['Standard','Hard','Easy']){
    g.difficulty=level
    const v=combatAim(g,u,h,1,7)
    assert.ok(aim(v).first===(level==='Easy'?blocker:h))
  }
})

function crossingOrb(x,side,{role='self',follow=false,tick=7,id=193}={}){
  const self=role==='self'||role==='splash'
  const g=new Match(hero(self?id:167),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(142))
  const [h,a]=g.heroes
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(a,{x:45,y:50,revealed:30,nextShop:Infinity,ranks:[1,1,1]})
  Object.assign(h,{x:54,y:role==='flash'?54:50,hp:15000,max:15000,common:'flash',nextShop:Infinity})
  const blade=self?h:g.makeHero(hero(id),h.team,1)
  if(!self){
    g.units.push(blade)
    g.heroes.push(blade)
  }
  Object.assign(blade,{x,y:50+side,ranks:[1,1,1],nextShop:Infinity})
  if(role==='splash')g.add(h.team,'minion',{x:48,y:50},9000,0,0)
  assert.ok(g.cast(a,1,east))
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  step(tick)
  const dir={x:0,y:side>=2?-1:1}
  if(id===537)assert.ok(g.cast(blade,0,dir))
  else if(id!==193){
    const target=g.add(a.team,'minion',{x,y:blade.y+(id===167?3.1:4)*dir.y},5000,0,1)
    if(id===166)blade.charge=g.time+4
    else blade.empowered=g.time+4
    g.attack(blade,target)
  }else if(follow){
    blade.empowered=g.time+4
    g.player=blade
    g.attack(blade,null,dir)
    g.player=h
  }else assert.ok(g.cast(blade,1,dir))
  assert.ok(blade.tempestDash||blade.lightningDash||blade.chargeDash||blade.staffDash)
  return {g,h,blade,step}
}

test('Cinders follows dash interception, direct stun and later drifting pulses without moving the orb',()=>{
  for(const [x,y,options,first,count,stun] of [
    [49,0,{},0,0,false],[49,2,{},13,6,true],
    [49,3,{},15,5,true],[49,2,{tick:11,follow:true},14,6,true],
    [49,0,{role:'splash'},11,1,false],[49,0,{role:'splash',tick:11},0,0,false],
    [49,0,{role:'ally'},24,6,true],[49,2,{role:'ally'},0,0,false],
    [51,2,{role:'ally'},77,2,false],[53,4,{role:'ally',follow:true},21,6,false],
    [49,2,{id:166},13,6,true],[49,0,{id:167},0,0,false],
    [49,2,{id:167,tick:11},15,5,true],[49,3,{id:537},13,6,true],
    [49,0,{id:166,role:'splash'},11,1,false],[49,2,{id:537,role:'splash',tick:11},26,5,false],
    [51,2,{id:167,role:'ally'},77,2,false],[53,4,{id:537,role:'ally'},21,6,false]
  ]){
    const {g,h,blade,step}=crossingOrb(x,y,options)
    const p=g.fireballs[0],c=g.cinders[0]
    const state=()=>[g.time,g.seed,p?.x,p?.left,c?.ticks,blade.x,blade.y,blade.tempestDash?.end,h.taken,h.shield]
    const before=state()
    const danger=cinderDanger(g,h)
    const expected=Array.from({length:count},(_,i)=>first+i*15)
    assert.equal(danger?.count??0,count)
    assert.equal(!!danger?.stun,stun)
    if(count)assert.equal(danger.first.at,first/30)
    if(h===blade)assert.ok(!danger?.exit)
    const start=options.tick??7
    assert.deepEqual(incomingHits(g,h)?.map(hit=>hit.at)??[],expected.filter(i=>i<=start+27).map(i=>i/30))
    const forecast=incomingFire(g,h)
    assert.deepEqual(state(),before)
    // Burning counts successful hits even while Thunderblaze absorbs
    // the damage. Natural shield expiry must not count as a pulse.
    const actual=[],taken=h.taken,guard=h.shield
    for(let i=start+1;i<=106;i++){
      const prior=h.burning||0
      step()
      if(h.burning>prior)actual.push(i)
      if(i===first)assert.equal(h.stun>g.time,stun)
      if(i===start+27)assert.ok(Math.abs(h.taken-taken+guard-h.shield-forecast.damage)<1e-6)
    }
    assert.deepEqual(actual,expected)
  }
})

test('Flash holds its landing fixed while a visible teammate crosses the flying Cinders orb',()=>{
  for(const [x,side,tick,label,id] of [
    [49,0,24,'Cinders stun'],[49,2,0],[51,2,77,'In vortex'],
    [49,0,24,'Cinders stun',166],[49,2,0,undefined,167],[53,4,21,'In vortex',537]
  ]){
    const {g,h,blade,step}=crossingOrb(x,side,{role:'flash',id})
    const dir={x:0,y:-1},point=flashLanding(h,dir)
    const cue=flashThreat(g,point)
    assert.equal(cue?.label,label)
    if(cue)assert.equal(cue.at,tick/30)
    if(!tick){
      const visible=g.concealed
      g.concealed=e=>e===blade
      assert.equal(flashThreat(g,point).label,'Cinders stun')
      g.concealed=visible
    }
    assert.ok(g.useCommon(h,dir))
    step((tick||106)-8)
    assert.equal(h.taken,0)
    step()
    assert.equal(h.taken>0,!!tick)
  }
})
