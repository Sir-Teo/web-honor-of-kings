import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {fanPreview} from '../web/fan-aim.js'
import {fanAim,fanTrace} from '../web/fan-contacts.js'
import {flashLanding} from '../web/common.js'
import {fanDanger} from '../web/fan-danger.js'
import {flashThreat} from '../web/flash-danger.js'
import {shroudThreat} from '../web/defensive-skills.js'
import {rideNimbus} from '../web/wukong.js'
import {fanStep,steerFan} from '../web/fan-steering.js'
import {fanForecast,fanCaption} from '../web/shot-forecast.js'
import {combatAim} from '../web/bot-combat.js'
import {incomingHits,incomingFire} from '../web/team-aid.js'
import {changePracticeHero} from '../web/practice.js'
import {dist} from '../web/kits.js'
import {clearLine} from '../web/nav.js'

const hero=id=>heroes.find(h=>h.id===id)
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b)
function scene(distance=7,side=0,id=167){
  const g=new Match(hero(106),{auto:false,groupAim:true,target:'absolute'},null,heroes,null,'Standard',null,hero(id))
  const [u,h]=g.heroes
  Object.assign(u,{x:45,y:50,revealed:20})
  Object.assign(h,{x:45+distance,y:50+side,hp:9000,max:9000,revealed:20})
  g.bot=g.defend=()=>{}
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const aim={x:1,y:0,distance}
  const plan=(v=aim)=>fanAim(g,u,v,e=>g.concealed(e,u.team))
  const cast=(v=aim)=>assert.ok(g.cast(u,0,v))
  function blocker(dx,dy=0){
    const e=g.makeHero(hero(166),h.team,1)
    Object.assign(e,{x:u.x+dx,y:u.y+dy,hp:10000,max:10000,revealed:20})
    g.units.push(e)
    g.heroes.push(e)
    return e
  }
  return {g,u,h,step,aim,plan,cast,blocker}
}

const ticks=hits=>hits.map(hit=>Math.round(hit.at*30))
test('Blossoming Fan follows both APK sweeps, including the far corner on the turn tick',()=>{
  for(const [d,off,times] of [[Math.sqrt(32),0,[18,40]],[11.75,1.75,[33,33]],
    [11.751,0,[]],[7,1.751,[]],[-1.75,-1.75,[8,58]]]){
    const {g,u,h,step,plan,cast}=scene(d,off)
    const entry=plan().contacts.get(h)
    const forecast=entry&&fanForecast(g,h,entry)
    assert.deepEqual(ticks(entry?.hits||[]),times)
    if(entry)assert.match(fanCaption(forecast),/^Both · −\d+ HP$/)
    cast()
    const seed=g.seed
    for(let i=0;i<58;i++){
      const next=i<8?[]:times.filter(t=>t>i)
      assert.deepEqual(ticks(fanDanger(g,h)?.hits||[]),next)
      assert.deepEqual(ticks(incomingHits(g,h)||[]),next.filter(t=>t<=i+27))
      assert.equal(g.seed,seed)
      const hp=h.hp
      step()
      assert.equal(h.hp<hp,times.includes(i+1))
    }
    assert.ok(!u.fan)
    close(h.max-h.hp,forecast?.hpLoss||0)
  }
})

test('falloff follows signed distance on each pass, with a shared half-power floor',()=>{
  const {g,u,h,plan,cast,step,blocker}=scene(7)
  const far=blocker(7.1),near=blocker(6.9)
  const {contacts}=plan()
  const power=contacts.get(near).hits[0].power
  for(const [v,a,b] of [[near,1,.5],[h,.8,.5],[far,.6,.5]]){
    const hits=contacts.get(v).hits
    close(hits[0].power,power*a)
    close(hits[1].power,power*b)
  }
  cast()
  step(45)
  assert.equal(u.fan.hits,6)
  for(const [e,entry] of contacts)close(e.max-e.hp,fanForecast(g,e,entry).hpLoss)
})

test('Shroud and immunity consume a pass without reducing the next hit, timed shields absorb damage',()=>{
  for(const state of [{shroud:1},{invulnerable:.8},{untargetableUntil:.8},{shield:900,shieldUntil:1}]){
    const {g,u,h,step,plan,cast}=scene(7)
    Object.assign(h,state)
    const entry=plan().contacts.get(h),forecast=fanForecast(g,h,entry)
    cast()
    step(11)
    const {hits}=fanDanger(g,h)
    if(state.shroud){
      assert.deepEqual(entry.hits.map(e=>e.blocked),[true,false])
      close(entry.hits[1].power,u.fan.power)
      assert.deepEqual(ticks(hits),[37])
      close(incomingFire(g,h).hpLoss,forecast.hpLoss||0)
    }
    if(state.untargetableUntil)assert.equal(hits[0].at,.8)
    step(30)
    assert.equal(u.fan.hits,forecast.count)
    close(h.max-h.hp,forecast.hpLoss||0)
  }
})

test('Flash turns the launch in windup, then redirects only the return without changing the live fan',()=>{
  for(const delay of [4,12,35]){
    const {g,u,h,step,cast}=scene(4)
    const other=g.makeHero(hero(167),h.team,1)
    Object.assign(other,{x:45,y:54,hp:10000,max:10000,revealed:20})
    g.units.push(other)
    g.heroes.push(other)
    u.common='flash'
    cast()
    step(delay)
    const v={x:0,y:1},landing=flashLanding(u,v)
    const f=u.fan,first={...f,seen:new Set(f.seen)}
    const {legs,contacts}=fanTrace(g,u,f,()=>false,landing)
    assert.deepEqual(f,first)
    if(delay===35)assert.ok(legs[0].back&&legs[0].dy>0)
    else assert.equal(legs[0].dy,delay===4?1:0)
    assert.equal(contacts.get(h)?.hits.length||0,delay===12?1:0)
    const losses=[h,other].map(e=>contacts.has(e)?fanForecast(g,e,contacts.get(e)).hpLoss:0)
    const before=[h.hp,other.hp]
    assert.ok(g.useCommon(u,v))
    step(62)
    assert.ok(!u.fan)
    for(const [i,e] of [h,other].entries())close(before[i]-e.hp,losses[i])
  }
})

test('a hidden caster reveals no return aim and an unseen bystander cannot affect targeting',()=>{
  const {g,u,h,step,cast,blocker,plan}=scene()
  const other=blocker(6,2.4)
  other.hiddenUntil=10
  other.revealed=0
  assert.equal(g.resolveCast(u,0).v.y,0)
  assert.ok(!plan({x:.98,y:.2}).contacts.has(other))
  cast()
  step(8)
  assert.equal(fanDanger(g,h).hits.length,2)
  u.hiddenUntil=10
  u.revealed=0
  assert.equal(fanDanger(g,h).hits.length,1)
  step(15)
  assert.ok(!fanDanger(g,h))
  u.hiddenUntil=0
  assert.equal(fanDanger(g,h).hits.length,1)
  for(const [obj,key,value] of [[g,'replay',true],[g,'winner',0],[h,'hp',0],[h,'recall',1],
    [h,'teleportGuards',1],[g.settings,'shotWarnings',false]]){
    const old=obj[key]
    obj[key]=value
    assert.ok(!fanDanger(g,h))
    obj[key]=old
  }
  assert.ok(changePracticeHero(g,hero(142),'flash'))
  assert.ok(!fanDanger(g,h))
})

test('Group aim and experienced bots can include a second visible hero without overriding manual control',()=>{
  const {g,u,h,aim,plan,blocker}=scene()
  const other=blocker(6,2.4)
  const assisted=g.resolveCast(u,0)
  assert.ok(assisted.target===h)
  for(const target of [h,other])assert.equal(plan(assisted.v).contacts.get(target).hits.length,2)
  assert.equal(g.resolveCast(u,0,aim).v.y,0)
  assert.equal(g.resolveCast(u,0,null,h).v.y,0)
  assert.ok(g.lockHero(h))
  assert.equal(g.resolveCast(u,0).v.y,0)
  g.lockHero(null)
  g.settings.groupAim=false
  assert.equal(g.resolveCast(u,0).v.y,0)
  g.player=h
  for(const level of ['Easy','Standard','Hard']){
    g.difficulty=level
    assert.equal(combatAim(g,u,h,0,7).y>0,level!=='Easy')
  }
})

test('suggested walks dodge both passes or save the return after a late start',()=>{
  let checks=0,partial=0
  for(const delay of [8,14,22,31,36])for(const d of [2,4,5.65,7,9,10.5]){
    for(const offset of [0,.4,.7,1,1.6]){
      const {g,h,u,step,cast}=scene(d,offset)
      cast()
      step(delay)
      const danger=fanDanger(g,h),v=danger?.exit
      if(!v)continue
      checks++
      if(v.hits)partial++
      assert.ok(v.hits<danger.hits.length)
      const f=u.fan,old=f.hits,start={x:h.x,y:h.y}
      while(u.fan){
        step()
        const left=v.d-dist(start,h)
        if(left>0)g.walk(h,v,1/30,left)
      }
      assert.equal(f.hits-old,v.hits,JSON.stringify({d,offset,delay}))
    }
  }
  assert.ok(checks>70&&partial>0)
})

test('walking to the suggested spot hits after a four-tick reaction, even after the turn',()=>{
  let choices=0,returning=0
  for(const d of [1,3,5,7,9])for(const side of [1.8,2.2,2.8,3.4,-2.2,-3,-4]){
    for(const delay of [8,15,25,32,34,37,41,45]){
      const {g,u,h,step,cast}=scene(d,side)
      cast()
      step(delay)
      const f=u.fan,before={...f,seen:new Set(f.seen)},seed=g.seed
      const plan=fanStep(g,u,()=>false)
      assert.equal(g.seed,seed)
      assert.deepEqual(f,before)
      if(!plan)continue
      choices++
      if(!f.left)returning++
      assert.equal(plan.added[0],h)
      assert.ok(!fanTrace(g,u,f,()=>false).contacts.has(h))
      const from={x:u.x,y:u.y}
      step(4)
      while(u.fan){
        step()
        const left=plan.d-dist(u,from)
        if(left>0)g.walk(u,plan.v,1/30,left)
      }
      assert.equal(f.hits,1,JSON.stringify({d,side,delay}))
      assert.ok(h.hp<h.max)
    }
  }
  assert.ok(choices>=60&&returning>0)
})

test('the route keeps existing return hits, respects sight and avoids tower and spell zones',()=>{
  const {g,u,h,step,cast,blocker}=scene(5,2.4)
  const hint=()=>fanStep(g,u,e=>g.concealed(e,u.team))
  cast()
  step(7)
  assert.ok(!hint())
  step(3)
  assert.ok(hint())
  for(const key of ['shroud','untargetableUntil','invulnerable']){
    h[key]=5
    assert.ok(!hint(),key)
    h[key]=0
  }
  const other=blocker(4,-1.2)
  assert.ok(!hint(),'avoid losing an existing return hit')
  other.revealed=0
  other.hiddenUntil=5
  assert.ok(hint())
  h.revealed=0
  h.hiddenUntil=5
  assert.ok(!hint())
  h.hiddenUntil=0
  g.practice.guard.add(h)
  assert.ok(!hint())
  g.practice.guard.delete(h)
  const area={x:u.x,y:u.y+6,team:1,hp:1,range:5.9}
  g.defenses.push(area)
  assert.ok(!hint())
  g.defenses.pop()
  g.warn(h,area,area.range,1,'breeze')
  assert.ok(!hint())
  g.warnings.pop()
  assert.ok(hint())
  u.stun=2
  assert.ok(!hint())
  u.stun=0
  step(23)
  assert.ok(!hint(),'walking the distance by catch time alone cannot bend a late return')
})

test('a bot recovers a missed fan without interrupting a basic windup or overriding retreat',()=>{
  for(const mode of ['walk','retreat','windup','easy']){
    const {g,u,h,cast,step}=scene(5,2.4)
    g.time=80
    g.botPlayer=g.practice.ai=true
    g.bot=(v,dt)=>{if(v===u)g.heroBot(u,dt)}
    u.nextShop=u.next=u.cd[1]=u.cd[2]=100
    u.joinedWave=true
    cast()
    const f=u.fan
    step(7)
    assert.equal(u.y,50)
    if(mode==='retreat')u.hp=u.max*.12
    if(mode==='easy'){
      g.difficulty='Easy'
      g.player=h
    }
    if(mode==='windup'||mode==='easy'){
      g.bot=()=>{}
      step()
      if(mode==='windup')u.swingMotion={contact:g.time+1}
      assert.ok(!steerFan(g,u,h,1/30),mode)
      continue
    }
    step(58)
    if(mode==='retreat'){
      assert.ok(u.retreat)
      assert.ok(u.x<45)
    }else{
      assert.equal(f.hits,1)
      assert.ok(u.y>51&&h.hp<h.max)
    }
  }
})

test('a wall can force a diagonal step or rule out a reachable catch entirely',()=>{
  for(const [x,y,canWalk] of [[44,49,true],[43,48,false]]){
    const {g,u,h,cast,step}=scene()
    Object.assign(u,{x,y})
    Object.assign(h,{x:x+5,y:y+2.4})
    assert.ok(!clearLine(u,{x,y:y+1.5}))
    cast()
    step(10)
    const plan=fanStep(g,u,()=>false)
    assert.equal(!!plan,canWalk)
    if(plan){
      assert.ok(clearLine(u,plan.end))
      assert.ok(plan.v.x>.4)
      step(4)
      while(u.fan){
        step()
        g.walk(u,plan.v,1/30,dist(u,plan.end))
      }
      assert.ok(h.hp<h.max)
    }
  }
})

test('bots can bend the return through an observed sidestep in either movement order',()=>{
  for(const first of [true,false])for(const speed of [1.5,1.75,2,2.5]){
    const {g,u,h,cast,step}=scene(5)
    cast()
    const f=u.fan
    g.botPlayer=g.practice.ai=true
    let corrections=0
    if(!first)g.units.reverse()
    g.bot=(actor,dt)=>{
      if(actor===h)g.walk(h,{x:0,y:1},dt,speed*dt)
      if(actor===u&&steerFan(g,u,h,dt))corrections++
    }
    step(64)
    assert.ok(corrections>0)
    assert.equal(f.hits,2,JSON.stringify({first,speed}))
  }
})

test('a soldier defeated on the way out cannot spend falloff again on the return',()=>{
  for(const mode of ['defeated','resistant','protected','immune']){
    const {g,u,h,plan,cast,step}=scene(7)
    const m=g.add(1,'minion',{x:53,y:50},300,1,1)
    m.revealed=10
    if(mode==='resistant')m.baseDefense={resist:1200}
    if(mode==='protected')m.teleportGuards=1
    if(mode==='immune')m.invulnerable=3
    const {contacts}=plan()
    const heroHits=contacts.get(h),soldier=contacts.get(m)
    const factor=mode==='defeated'?.6:mode==='immune'?.8:.5
    close(heroHits.hits[1].power,heroHits.hits[0].power*factor)
    assert.equal(soldier.hits.length,mode==='defeated'?1:mode==='immune'?0:2)
    const expected=fanForecast(g,h,heroHits)
    assert.equal(m.hp,300)
    cast()
    step(17)
    assert.equal(u.fan.hits,0)
    const live=fanTrace(g,u,u.fan,()=>false).contacts.get(h)
    close(fanForecast(g,h,live).hpLoss,expected.hpLoss)
    step(29)
    close(h.max-h.hp,expected.hpLoss)
    if(mode==='defeated')assert.equal(m.hp,0)
  }
})

// A defender has live stick input even with offensive Lead disabled.
function defending(distance,side=0,id=167){
  const g=new Match(hero(id),{autoAttack:false,arcana:{},leadAim:false},null,heroes,null,'Standard',null,hero(106))
  const [h,u]=g.heroes
  Object.assign(u,{x:45,y:50,revealed:20,nextShop:20})
  Object.assign(h,{x:45+distance,y:50+side,hp:9000,max:9000,revealed:20,nextShop:20,common:'flash'})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  assert.ok(g.cast(u,0,{x:1,y:0,distance}))
  for(let n=0;n<8;n++)g.tick(1/30)
  const f=u.fan
  function resolve(){
    const times=[]
    while(u.fan&&g.time<3){
      const before=f.hits
      g.tick(1/30)
      for(let n=before;n<f.hits;n++)times.push(Math.round(g.time*30))
    }
    assert.ok(!u.fan)
    return times
  }
  return {g,h,u,f,resolve}
}

test('steering changes both incoming fan passes and Shroud before the next tick',()=>{
  const {g,h,u,f,resolve}=defending(8,2.5)
  const seed=g.seed
  const toward={x:0,y:-1},away={x:0,y:1}
  g.input.move=toward
  const danger=fanDanger(g,h)
  assert.deepEqual(ticks(danger.hits),[24,34])
  assert.ok(danger.entering&&!danger.exit)
  assert.ok(danger.hits[0].point.y<h.y)
  assert.deepEqual(ticks(incomingHits(g,h)),[24,34])
  assert.equal(shroudThreat(g,h).at,24/30)
  g.input.move=away
  assert.ok(!fanDanger(g,h)&&!incomingHits(g,h)&&!shroudThreat(g,h))
  g.input.move=toward
  g.botPlayer=true
  assert.ok(!fanDanger(g,h)&&!incomingHits(g,h))
  g.botPlayer=false
  u.hiddenUntil=10
  u.revealed=0
  assert.deepEqual(ticks(fanDanger(g,h).hits),[24])
  assert.ok(!incomingHits(g,h))
  u.revealed=20
  assert.equal(g.seed,seed)
  assert.equal(h.y,52.5)
  assert.equal(f.seen.size,0)
  assert.deepEqual(resolve(),[24,34])
})

test('fan Flash cues compare the held course to a fixed landing',()=>{
  const {g,h,resolve}=defending(8,2.5)
  const toward={x:0,y:-1},away={x:0,y:1}
  const safe=flashLanding(h,away),inside=flashLanding(h,toward)
  g.input.move=toward
  assert.deepEqual(flashThreat(g,safe),{label:'Clears fan',at:24/30,clear:true})
  g.input.move=away
  assert.ok(!flashThreat(g,safe))
  const risk=flashThreat(g,inside)
  assert.equal(risk.label,'In fan path')
  assert.equal(risk.at,24/30)
  g.input.move={x:0,y:0}
  assert.ok(g.useCommon(h,toward))
  assert.deepEqual(resolve(),[24,34])
})

test('a moving target can take both sweeps at the tip, but a single Shroud blocks that turn',()=>{
  for(const block of [false,true]){
    const {g,h,resolve}=defending(11.75)
    g.input.move={x:-1,y:0}
    if(block)h.shroud=1.25
    const expected=block?[]:[33,33]
    assert.deepEqual(ticks(fanDanger(g,h)?.hits||[]),expected)
    assert.deepEqual(resolve(),expected)
  }
})

test('walked fan contacts follow timed movement, combat speed and protection through the return',()=>{
  for(const [state,expected] of [[{},[16,36]],[{sprintUntil:1.4},[18,33]],[{boots:1426},[17,35]],
    [{stun:.65},[14,38]],[{slow:.55,slowUntil:.77},[15,36]],[{invulnerable:.8},[36]],[{untargetableUntil:.8},[24,36]]]){
    const {g,h,resolve}=defending(4)
    Object.assign(h,state)
    g.input.move={x:1,y:0}
    const danger=fanDanger(g,h)
    assert.deepEqual(ticks(danger.hits),expected)
    if(danger.exit)assert.equal(danger.exit.partial,danger.exit.hits>0)
    assert.deepEqual(ticks(incomingHits(g,h)||[]),expected.filter(n=>n<=35))
    assert.deepEqual(resolve(),expected)
  }
})

test('a fan hit interrupts Nimbus before the return without moving the real rider during preview',()=>{
  const {g,h,resolve}=defending(10)
  h.recall=g.time+7
  assert.ok(rideNimbus(h,g.time))
  const safe={...h.nimbus.safe}
  const danger=fanDanger(g,h)
  assert.deepEqual(ticks(danger.hits),[29,33])
  assert.ok(!danger.exit)
  assert.deepEqual(ticks(incomingHits(g,h)),[29,33])
  assert.deepEqual(h.nimbus.safe,safe)
  assert.deepEqual(resolve(),[29,33])
  assert.ok(!h.nimbus)
})

test('a committed leap can leave the fan, meet its return or land under both sweeps on the turn tick',()=>{
  for(const lead of [false,true])for(const [frame,times,pass] of [
    [0,[17],'Out'],[4,[],null],[8,[45],'Return'],[12,[45,45],'Both']
  ]){
    const {g,u,h,aim,step,cast}=scene(5,0,123)
    g.settings.leadAim=lead
    assert.ok(g.cast(h,2,aim))
    step(frame)
    h.observed={at:g.time,x:h.x,y:h.y,life:h.life,dx:0,dy:1,speed:5}
    const seed=g.seed
    const trace=fanPreview(g,u,aim,()=>false)
    const entry=trace.contacts.get(h),read=entry&&fanForecast(g,h,entry)
    assert.deepEqual(ticks(entry?.hits??[]),times)
    assert.equal(read?.pass??null,pass)
    assert.equal(trace.dodges.includes(h),!pass)
    if(frame>=8)assert.ok(trace.trails.some(p=>p.target===h&&p.p===h.halberd.to))
    const hidden=fanPreview(g,u,aim,e=>e===h)
    assert.ok(!hidden.contacts.has(h)&&!hidden.dodges.length&&!hidden.trails.length)
    assert.equal(g.seed,seed)
    assert.equal(!!combatAim(g,u,h,0,5),!!pass)
    cast()
    step(8)
    const visible=fanDanger(g,h)
    assert.deepEqual(ticks(visible?.hits??[]),times)
    assert.ok(!visible?.exit)
    assert.deepEqual(ticks(incomingHits(g,h)??[]),times.filter(t=>t<=frame+35))
    step(50)
    assert.deepEqual(ticks(g.practice.recentHits),times)
    close(h.max-h.hp,read?.hpLoss??0)
  }
})

test('a dodged outward pass does not spend damage before a second hero',()=>{
  const {g,u,h,aim,step,plan,blocker,cast}=scene(5,0,123)
  const other=blocker(8)
  assert.ok(g.cast(h,2,aim))
  step(4)
  const {contacts}=plan()
  assert.ok(!contacts.has(h))
  const entry=contacts.get(other)
  assert.deepEqual(entry.hits.map(hit=>hit.power),[635,508])
  const read=fanForecast(g,other,entry)
  cast()
  step(58)
  assert.equal(h.hp,h.max)
  // Arthur recovers at two seconds, after both fan hits.
  const damage=g.practice.recentHits.map(hit=>hit.hp)
  assert.deepEqual(damage,[635,508])
  close(damage[0]+damage[1],read.hpLoss)
})

function dashThroughFan(delay,enter,distance=8,ally=false,id=193){
  const side=enter?(id===193?4:3.4):0
  const state=defending(ally?8:distance,ally?0:side,ally?167:id)
  const {g,h,f}=state
  const k=ally?g.makeHero(hero(id),h.team,1):h
  if(ally){
    Object.assign(k,{x:45+distance,y:50+side,revealed:20,nextShop:20})
    g.heroes.push(k)
    g.units.push(k)
  }
  k.ranks=[1,1,1]
  for(let n=8;n<delay;n++)g.tick(1/30)
  const dir={x:0,y:enter?-1:1}
  if(id===193||id===537)assert.ok(g.cast(k,id===193?1:0,dir))
  else{
    const target=g.add(1,'minion',{x:k.x,y:k.y+4*dir.y},5000,1,1)
    if(id===166)k.charge=g.time+4
    else k.empowered=g.time+4
    g.attack(k,target)
    assert.ok(k.chargeDash||k.staffDash)
  }
  return {...state,k,warning:()=>fanDanger(g,h),shield:()=>incomingHits(g,h)?.filter(hit=>hit.source===f)||[]}
}

test('Blade Tempest can enter or clear either fan pass, including both sweeps on the turn tick',()=>{
  for(const [delay,enter,distance,expected] of [
    [8,true,8,[24,34]],[8,false,8,[]],[22,false,8,[24]],[22,true,8,[30,34]],
    [22,true,11.75,[33,33]],[22,false,11.75,[]],[34,true,8,[42]]
  ]){
    const {g,h,u,f,warning,shield,resolve}=dashThroughFan(delay,enter,distance)
    const before=[h.x,h.y,f.x,f.y,f.hits,f.seen.size,g.seed]
    for(const lead of [false,true]){
      g.settings.leadAim=lead
      const risk=warning()
      assert.deepEqual(ticks(risk?.hits||[]),expected)
      assert.ok(!risk?.entering&&!risk?.exit)
      assert.deepEqual(ticks(shield()),expected)
    }
    u.hiddenUntil=10
    u.revealed=0
    assert.deepEqual(ticks(warning()?.hits||[]),expected.filter(n=>n<=33).slice(0,1))
    assert.deepEqual(shield(),[])
    u.hiddenUntil=0
    u.revealed=20
    assert.deepEqual([h.x,h.y,f.x,f.y,f.hits,f.seen.size,g.seed],before)
    assert.deepEqual(resolve(),expected)
  }
})

test('a Flash landing replaces the committed dash for both fan passes',()=>{
  for(const enter of [false,true]){
    const {g}=dashThroughFan(8,enter)
    assert.deepEqual(flashThreat(g,{x:53,y:50}),{label:'In fan path',at:24/30,clear:false})
    assert.deepEqual(flashThreat(g,{x:53,y:54}),enter?{label:'Clears fan',at:24/30,clear:true}:undefined)
  }
})

test('a dashing ally at the turn changes return damage only for visible unblocked hits',()=>{
  for(const [enter,guard,scale] of [[false,false,.8],[true,false,.5],[true,true,.8]]){
    const {g,h,k,f,shield}=dashThroughFan(22,enter,11.75,true)
    if(guard)k.invulnerable=2
    const concealed=g.concealed.bind(g)
    g.concealed=(e,team)=>e===k||concealed(e,team)
    assert.equal(shield()[1].power,f.power*.8)
    g.concealed=concealed
    assert.deepEqual(shield().map(hit=>hit.power),[f.power,f.power*scale])
    const predicted=fanForecast(g,h,{hits:shield()})
    while(g.time<34/30)g.tick(1/30)
    assert.equal(f.hits,enter&&!guard?4:2)
    close(h.max-h.hp,predicted.hpLoss)
  }
})

test('a dashing ally killed by the outward sweep spends no second hit at the turn',()=>{
  const {g,h,k,f,shield}=dashThroughFan(22,true,11.75,true)
  k.hp=1
  const hits=shield()
  assert.deepEqual(hits.map(hit=>hit.power),[f.power,f.power*.6])
  const predicted=fanForecast(g,h,{hits})
  while(g.time<33/30)g.tick(1/30)
  assert.equal(k.hp,0)
  assert.equal(f.hits,2)
  assert.equal(shield()[0].power,f.power*.6)
  g.tick(1/30)
  assert.equal(f.hits,3)
  close(h.max-h.hp,predicted.hpLoss)
})

test('Thunderblaze, charge and staff dashes meet each fan pass on its own sweep',()=>{
  for(const [id,enter,distance,expected] of [
    [537,true,8,[25,34]],[537,false,8,[24]],[166,true,8,[27,34]],
    [167,true,11.75,[33,33]],[167,false,11.75,[]]
  ]){
    const {g,h,f,warning,shield,resolve}=dashThroughFan(22,enter,distance,false,id)
    const before=[h.x,h.y,h.taken,h.shield,f.hits,f.seen.size,g.seed]
    const risk=warning()
    assert.deepEqual(ticks(risk?.hits??[]),expected)
    assert.ok(!risk?.exit&&!risk?.entering)
    assert.deepEqual(ticks(shield()),expected)
    assert.equal(flashThreat(g,{x:53,y:50}).at,24/30)
    const fire=incomingFire(g,h)
    assert.deepEqual([h.x,h.y,h.taken,h.shield,f.hits,f.seen.size,g.seed],before)
    const taken=h.taken-h.shield
    assert.deepEqual(resolve(),expected)
    close(h.taken-h.shield-taken,fire.damage)
  }
})

test('only a visible, uninterrupted allied dash can spend both fan contacts at the turn',()=>{
  for(const [id,enter,stop,scale] of [[537,true,false,.5],[166,false,false,.8],[167,true,true,.8]]){
    const {g,h,k,f,shield}=dashThroughFan(22,enter,11.75,true,id)
    if(stop)k.stun=2
    const concealed=g.concealed.bind(g)
    g.concealed=(e,team)=>e===k||concealed(e,team)
    assert.equal(shield()[1].power,f.power*.8)
    g.concealed=concealed
    const hits=shield()
    assert.deepEqual(hits.map(hit=>hit.power),[f.power,f.power*scale])
    const projected=fanForecast(g,h,{hits})
    while(g.time<34/30)g.tick(1/30)
    assert.equal(f.hits,scale===.5?4:2)
    close(h.max-h.hp,projected.hpLoss)
  }
})

test('a staff hit can slow a sprinting Wukong enough to catch the returning fan',()=>{
  for(const immune of [false,true]){
    const {g,h,u,f,resolve}=defending(8,2)
    const target=g.add(u.team,'minion',{x:h.x,y:h.y-4},5000,1,1)
    if(immune)target.immune=2
    h.empowered=g.time+4
    g.attack(h,target)
    assert.ok(h.staffDash)
    h.sprintUntil=g.time+3
    g.input.move.y=1
    const expected=immune?[24]:[24,34]
    assert.deepEqual(ticks(fanDanger(g,h).hits),expected)
    assert.deepEqual(ticks(incomingHits(g,h).filter(hit=>hit.source===f)),expected)
    assert.deepEqual(resolve(),expected)
  }
})
