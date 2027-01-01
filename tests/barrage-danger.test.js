import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {flashLanding} from '../web/common.js'
import {flashThreat} from '../web/flash-danger.js'
import {barrageAim} from '../web/barrage-contacts.js'
import {barrageDanger,evadeBarrage} from '../web/barrage-danger.js'
import {barrageForecast,barrageCaption} from '../web/shot-forecast.js'
import {combatAim} from '../web/bot-combat.js'
import {incomingHits,incomingFire} from '../web/team-aid.js'
import {changePracticeHero} from '../web/practice.js'
import {dist} from '../web/kits.js'

const hero=id=>heroes.find(h=>h.id===id)
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b)
function scene(distance=7,side=0){
  const g=new Match(hero(142),{auto:false,groupAim:true,target:'absolute'},null,heroes,null,'Standard',null,hero(167))
  const [u,h]=g.heroes
  Object.assign(u,{x:45,y:50,revealed:20})
  Object.assign(h,{x:45+distance,y:50+side,hp:9000,max:9000,revealed:20})
  g.bot=g.defend=()=>{}
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const aim={x:1,y:0,distance}
  const plan=(v=aim)=>barrageAim(g,u,v,e=>g.concealed(e,u.team))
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

test('Scorching Barrage follows the APK lanes, acceleration and split impact ticks',()=>{
  const {g,u,h,plan,cast,step}=scene(Math.sqrt(32))
  const {lanes,contacts}=plan()
  assert.deepEqual(lanes.map(p=>[p.x,p.y,p.release]),[-2,-1,0,1,2].map(n=>[43,50+n,.2]))
  const ticks=[19,19,19,20,20]
  assert.deepEqual(contacts.get(h),ticks.map(n=>n/30))
  const forecast=barrageForecast(g,u,h,contacts.get(h))
  assert.match(barrageCaption(forecast),/^5 hits · −\d+ HP$/)
  const hp=h.hp
  cast()
  for(let i=0;i<26;i++){
    const expected=i<6?[]:ticks.filter(n=>n>i)
    const seed=g.seed
    const danger=barrageDanger(g,h)
    assert.equal(danger?.count??0,expected.length)
    assert.equal(g.seed,seed)
    if(danger)assert.equal(danger.first,expected[0]/30)
    assert.deepEqual((incomingHits(g,h)||[]).map(hit=>hit.at).sort((a,b)=>a-b),expected.map(n=>n/30))
    for(const p of g.fireballs)assert.equal(p.seen.size,0)
    if(i===6)close(incomingFire(g,h).hpLoss,forecast.hpLoss)
    const before=h.hp
    step()
    assert.equal(h.hp<before,ticks.includes(i+1))
  }
  close(hp-h.hp,forecast.hpLoss)
  assert.equal(h.burning,5)
})

test('the damage estimate uses repeat reduction, Burning expiry, resistance and timed shields',()=>{
  for(const state of [{burning:7,burningUntil:.9},{burning:8,burningUntil:.64},
    {shield:500,shieldUntil:.65},{invulnerable:.65},{shield:1500,shieldUntil:3}]){
    const {g,u,h,plan,cast,step}=scene(Math.sqrt(32))
    Object.assign(h,state,{baseDefense:{armor:320,resist:170}})
    const hp=h.hp
    const times=plan().contacts.get(h)
    const forecast=barrageForecast(g,u,h,times)
    if(state.invulnerable)assert.equal(forecast.count,2)
    if(state.shield===1500)assert.equal(forecast.protection,'Shielded')
    assert.equal(h.hp,hp)
    cast()
    step(21)
    close(forecast.hpLoss,hp-h.hp)
  }
})

test('five visible contacts can be lethal, blocked, immune or lost to an earlier Recall',()=>{
  const {g,u,h,plan,cast,step}=scene()
  const times=plan().contacts.get(h)
  const label=()=>barrageCaption(barrageForecast(g,u,h,times))
  h.hp=200
  assert.equal(label(),'1 hit · KO')
  h.recall=times[0]-.01
  assert.equal(label(),'Recall')
  h.recall=times[0]
  assert.equal(label(),'1 hit · KO')
  h.recall=0
  g.practice.guard.add(h)
  assert.equal(label(),'Immune')
  g.practice.guard.clear()
  h.shroud=1
  assert.equal(label(),'Shroud')
  cast()
  step(6)
  assert.ok(!barrageDanger(g,h))
  step(17)
  assert.ok(h.shield>0&&!h.burning)
  assert.equal(h.hp,200)
})

test('minions take hits without shortening a lane, while a hero intercepts only the center shots',()=>{
  const {g,u,h,plan,cast,step,blocker}=scene(9)
  const wave=g.add(1,'minion',{x:48,y:50},5000,0,0)
  const other=blocker(3.5)
  const {contacts,lanes}=plan()
  assert.equal(contacts.size,2)
  assert.equal(contacts.get(other).length,3)
  assert.equal(contacts.get(h).length,2)
  assert.equal(lanes.filter(p=>p.length<6).length,3)
  const forecast=[other,h].map(e=>barrageForecast(g,u,e,contacts.get(e)))
  cast()
  step(10)
  assert.equal(barrageDanger(g,h).count,2)
  step(17)
  assert.ok(wave.hp<5000)
  assert.equal(other.burning,3)
  assert.equal(h.burning,2)
  close(other.max-other.hp,forecast[0].hpLoss)
  close(h.max-h.hp,forecast[1].hpLoss)
})

test('a hidden blocker cannot shorten the preview or steer Group aim',()=>{
  const {g,u,h,plan,blocker}=scene()
  const e=blocker(2,.7)
  e.hiddenUntil=10
  e.revealed=0
  const v=g.resolveCast(u,0).v
  assert.equal(v.y,0)
  assert.equal(plan(v).contacts.get(h).length,5)
  assert.equal(plan(v).contacts.has(e),false)
})

test('Group aim changes focus or angle to reach the primary without overriding a drag, portrait or lock',()=>{
  for(const y of [.5,.7]){
    const {g,u,h,aim,plan,blocker,step}=scene()
    const e=blocker(2,y)
    const count=v=>plan(v).contacts.get(h).length
    assert.equal(count(aim),2)
    const assisted=g.resolveCast(u,0)
    assert.ok(assisted.target===h)
    assert.equal(count(assisted.v),3)
    if(y===.5)assert.equal(assisted.v.distance,9)
    else assert.ok(assisted.v.y<0)
    assert.equal(count(g.resolveCast(u,0,aim).v),2)
    assert.equal(count(g.resolveCast(u,0,null,h).v),2)
    assert.ok(g.lockHero(h))
    assert.equal(count(g.resolveCast(u,0).v),2)
    g.lockHero(null)
    g.settings.groupAim=false
    assert.equal(g.resolveCast(u,0).aim,null)
    g.settings.groupAim=true
    assert.ok(g.cast(u,0))
    step(27)
    assert.equal(h.burning,3)
    assert.equal(e.burning,2)
  }
})

test('Standard and Hard adjust a static shot but keep a lead on moving heroes',()=>{
  const {g,h,u,blocker,plan}=scene()
  blocker(2,.7)
  g.player=h
  for(const level of ['Easy','Standard','Hard']){
    g.difficulty=level
    const aim=combatAim(g,u,h,0,7)
    assert.equal(plan(aim).contacts.get(h).length,level==='Easy'?2:3)
  }
  h.observed={x:h.x,y:h.y,at:g.time,life:h.life,speed:4,dx:0,dy:1}
  assert.ok(combatAim(g,u,h,0,7).y>.2)
})

test('all suggested sidesteps match live contact counts across focus, range, lateral offset and delay',()=>{
  let checks=0,partial=0
  for(const delay of [0,3,6,9])for(const d of [2,3.5,5.65,7,9,10.5]){
    for(const offset of [0,.4,.7,1,1.6])for(const focus of [3,6,9]){
      const {g,h,step,cast}=scene(d,offset)
      cast({x:1,y:0,distance:focus})
      step(6+delay)
      const danger=barrageDanger(g,h),v=danger?.exit
      if(!v)continue
      checks++
      if(v.hits)partial++
      assert.ok(v.hits<danger.count)
      const old=h.burning||0
      const start={x:h.x,y:h.y}
      for(let i=0;i<22;i++){
        step()
        const left=v.d-dist(start,h)
        if(left>0)g.walk(h,v,1/30,left)
      }
      assert.equal((h.burning||0)-old,v.hits,JSON.stringify({d,offset,focus,delay}))
    }
  }
  assert.ok(checks>=240&&partial>0)
})

test('dismiss the warning after a dodge, Recall, losing vision, hero swap or defeat',()=>{
  const {g,u,h,cast,step}=scene()
  cast()
  step(6)
  const danger=barrageDanger(g,h)
  assert.ok(danger.exit)
  h.recall=danger.first
  assert.ok(barrageDanger(g,h))
  h.recall-=.001
  assert.ok(!barrageDanger(g,h))
  h.recall=0
  for(const [obj,key,value] of [[g,'replay',true],[g,'winner',0],[h,'hp',0],[h,'y',55],
    [g.settings,'shotWarnings',false],[h,'teleportGuards',1],[u,'retired',true]]){
    const old=obj[key]
    obj[key]=value
    assert.ok(!barrageDanger(g,h),key)
    obj[key]=old
  }
  u.revealed=0
  u.hiddenUntil=5
  assert.ok(barrageDanger(g,h))
  assert.ok(!incomingHits(g,h))
  assert.ok(changePracticeHero(g,hero(166),'heal',0))
  assert.ok(!barrageDanger(g,h))
})

test('no unsafe arrow while stunned, surrounded by tower range or too late to move',()=>{
  const {g,h,u,cast,step}=scene()
  cast()
  step(6)
  h.stun=.3
  assert.ok(!barrageDanger(g,h).exit)
  h.stun=0
  g.defenses=[{team:u.team,hp:1,x:h.x,y:h.y,range:9}]
  assert.ok(!barrageDanger(g,h).exit)
  g.defenses=[]
  assert.ok(barrageDanger(g,h).exit)
  step(14)
  assert.ok(!barrageDanger(g,h).exit)
})

test('a bot waits for visible flight before moving and can dodge all five fireballs',()=>{
  const {g,h,cast,step}=scene(9)
  g.settings.shotWarnings=false
  cast()
  for(let i=0;i<11;i++){
    assert.equal(evadeBarrage(g,h,1/30),false)
    step()
  }
  assert.ok(evadeBarrage(g,h,1/30))
  for(let i=0;i<17;i++){
    step()
    evadeBarrage(g,h,1/30)
  }
  assert.equal(h.hp,h.max)
})

function crossingBarrage(x,side,tick,{ally=false,follow=false,flash=false,hp=10000,shield=0,id=193}={}){
  const g=new Match(hero(ally?167:id),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(142))
  const [h,a]=g.heroes
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(a,{x:45,y:50,revealed:30,nextShop:Infinity,ranks:[1,1,1]})
  Object.assign(h,{x:54,y:flash?54:50,common:'flash',nextShop:Infinity})
  const blade=ally?g.makeHero(hero(id),h.team,1):h
  if(ally){
    g.units.push(blade)
    g.heroes.push(blade)
  }
  Object.assign(blade,{x,y:50+side,hp,max:10000,shield,shieldUntil:5,ranks:[1,1,1],nextShop:Infinity,combatUntil:30})
  assert.ok(g.cast(a,0,{x:1,y:0,distance:9}))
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

test('a committed or interrupted dash changes the accelerated Barrage lanes and repeat damage',()=>{
  for(const [x,y,tick,options,expected] of [
    [53,2,11,{},[22,22,23,23,23]],[53,2,11,{interrupted:true},[]],
    [49,0,15,{follow:true},[17,17]],[51,0,7,{},[]],
    [53,2,11,{ally:true},[]],[53,2,11,{ally:true,hp:1},[24,24,24,24]],
    [53,2,11,{ally:true,hp:1,shield:1200},[]],[51,0,15,{ally:true},[24,24,24]],
    [53,4,11,{ally:true,follow:true},[]],
    [53,2,11,{id:166},[22,22,23,23,23]],[51,0,7,{id:167},[]],
    [53,4,11,{id:537},[22,22,23,23,23]],[53,2,11,{id:537},[]],
    [53,2,11,{id:167,ally:true},[]],[51,0,15,{id:166,ally:true},[24,24,24,24,24]]
  ]){
    const {g,h,blade,step}=crossingBarrage(x,y,tick,options)
    if(options.interrupted)blade.action='Idle'
    const state=()=>[g.time,g.seed,h.hp,blade.hp,blade.shield,blade.x,blade.y,blade.tempestDash?.end,
      ...g.fireballs.map(p=>[p.x,p.y,p.left,p.seen.size,p.struck.size])]
    const before=state()
    const guard=h.shield,forecast=incomingFire(g,h)
    const times=()=>incomingHits(g,h)?.map(hit=>Math.round(hit.at*30)).sort((a,b)=>a-b)??[]
    assert.deepEqual(times(),expected)
    const danger=barrageDanger(g,h)
    assert.equal(danger?.count??0,expected.length)
    if(!options.ally)assert.ok(!danger?.exit)
    assert.deepEqual(state(),before)
    for(let i=tick+1;i<=27;i++){
      const remaining=expected.filter(at=>at>=i)
      assert.deepEqual(times(),remaining)
      const warning=barrageDanger(g,h)
      assert.equal(warning?.count??0,remaining.length)
      if(warning)assert.equal(warning.first,remaining[0]/30)
      const burned=h.burning||0
      step()
      assert.equal((h.burning||0)-burned,expected.filter(at=>at===i).length)
    }
    close(h.taken+guard-h.shield,forecast.damage)
    if(options.hp===1)assert.equal(!!blade.hp,!!options.shield)
  }
})

test('Flash preserves the moving ally in each lane but never borrows cover from a hidden hero',()=>{
  for(const [x,y,tick,count,id] of [
    [51,0,7,5],[51,0,15,3],[53,2,11,0],
    [51,0,15,5,166],[53,2,11,0,167],[53,4,11,0,537]
  ]){
    const {g,h,blade,step}=crossingBarrage(x,y,tick,{ally:true,flash:true,id})
    const dir={x:0,y:-1},point=flashLanding(h,dir)
    const cue=flashThreat(g,point)
    if(count){
      assert.equal(cue.label,'Fireballs ×'+count)
      assert.equal(cue.at,24/30)
    }else{
      assert.ok(!cue)
      const visible=g.concealed
      g.concealed=e=>e===blade
      assert.equal(flashThreat(g,point).label,'Fireballs ×5')
      g.concealed=visible
    }
    assert.ok(g.useCommon(h,dir))
    step(23-tick)
    assert.equal(h.taken,0)
    step()
    assert.equal(h.burning||0,count)
  }
})

test('a lethal interception consumes just the lanes it catches, even on a shared impact tick',()=>{
  for(const hp of [1,390,10000]){
    const {g,u,h,aim,plan,cast,step,blocker}=scene(9)
    const front=blocker(3.5)
    Object.assign(front,{hp,baseDefense:{resist:0}})
    const before=[front.hp,front.burning,g.seed]
    const {contacts,lanes}=plan()
    const caught=hp===1?1:hp===390?2:3
    assert.equal(contacts.get(front).length,caught)
    assert.equal(contacts.get(h).length,5-caught)
    assert.equal(lanes.filter(p=>p.length<6).length,caught)
    assert.deepEqual([front.hp,front.burning,g.seed],before)
    const forecast=barrageForecast(g,u,h,contacts.get(h))
    const actual=[],hurt=g.hurt.bind(g)
    g.hurt=(source,target,...args)=>{
      if(source===u&&target.hero)actual.push([target,g.time])
      return hurt(source,target,...args)
    }
    cast(aim)
    step(6)
    assert.equal(barrageDanger(g,h).count,5-caught)
    step(23)
    for(const hero of [h,front])
      assert.deepEqual(actual.filter(([e])=>hero===e).map(([,t])=>t),contacts.get(hero))
    close(h.max-h.hp,forecast.hpLoss)
  }
})
