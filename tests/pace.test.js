import test from 'node:test'
import assert from 'node:assert/strict'
import {matchClock,tickRate} from '../web/match-clock.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {wealth,purchase,indexOf} from '../web/equipment.js'
import {passiveGold} from '../web/economy.js'
import {nextIncome} from '../web/passive-income.js'
import {passiveXP,xpNeeded} from '../web/skill-order.js'
import {roamTick} from '../web/roaming.js'
import {marchSpeed} from '../web/waves.js'
import {riverDistances} from '../web/lane-routes.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
test('every unmodified hero covers the same distance per speed point as mid minions',()=>{
  for(const hero of heroes)for(const fps of [3,30,60]){
    const g=new Match(hero),p=g.player,clock=matchClock()
    Object.assign(p,{x:48,y:50})
    g.input.move={x:1,y:0}
    g.bot=g.defend=()=>{}
    for(let frame=0;frame<fps;frame++){
      const {steps}=clock.advance(1/fps)
      for(let i=0;i<steps;i++)g.tick(1/tickRate)
      clock.measured(steps,steps)
    }
    near(g.time,1)
    // Blade Tempest adds 10 points out of combat, including level one.
    const rested=hero.id===193?10:0
    near(p.x-48,(hero.move+rested)/350*marchSpeed(1,0))
    near(p.y,50)
  }
  for(const distances of riverDistances)distances.forEach((d,lane)=>{
    assert.ok(Math.abs(d/marchSpeed(lane,0)-(lane===1?15:20))<1)
  })
})

test('Flash covers one second at 400 movement speed on unobstructed ground',()=>{
  const g=new Match(heroes[0]),u=g.player
  const start={x:48,y:50}
  for(const direction of [{x:1,y:0},{x:.6,y:.8}]){
    Object.assign(u,start,{speed:4,commonReady:0})
    for(let i=0;i<tickRate;i++)g.walk(u,direction,1/tickRate)
    const {x,y}=u
    near(Math.hypot(x-start.x,y-start.y),4)
    Object.assign(u,start)
    assert.ok(g.useCommon(u,direction))
    near(u.x,x)
    near(u.y,y)
  }
})

test('5v5 passive gold arrives on the match second, including during defeat',()=>{
  for(const hz of [15,30,60]){
    const g=new Match(heroes[0]),u=g.player
    g.wave=Infinity
    g.bot=g.defend=()=>{}
    g.time=29
    for(let i=0;i<hz-1;i++)g.tick(1/hz)
    assert.equal(u.gold,300)
    g.tick(1/hz)
    assert.equal(u.gold,303)
    u.hp=0;u.deadUntil=60
    for(let i=0;i<2*hz;i++)g.tick(1/hz)
    assert.equal(u.gold,309)
  }
  assert.equal(passiveGold(0,60),93)
  assert.equal(passiveGold(29.5,240),633)
  assert.equal(passiveGold(240,600),1080)
})

test('Guerrilla checks total wealth when an ally spends their cash',()=>{
  const g=new Match(heroes.find(h=>h.id===184)),[u,a,b]=g.heroes
  assert.ok(purchase(u,indexOf(1701)))
  assert.ok(purchase(a,0))
  b.gold=250
  assert.ok(a.gold<b.gold&&wealth(a)>wealth(b))
  g.time=3
  roamTick(g,0)
  assert.equal(b.gold,255)
  assert.equal(wealth(a),300)
})

test('a payout jumps once on each APK rate boundary and preview matches payment',()=>{
  let prior=0
  for(const [at,xp] of [[30,2],[60,3],[240,4],[420,5],[600,6],[780,7],[2100,7]]){
    assert.equal(passiveXP(at-1.1,at-.1),prior)
    assert.equal(passiveXP(at-.9,at-.001),0)
    assert.deepEqual(nextIncome(at-.01),{at,xp,gold:3})
    assert.equal(passiveXP(at-.001,at-1e-10),xp)
    assert.equal(passiveGold(at-.001,at-1e-10),3)
    assert.equal(passiveXP(at-1e-10,at+.99),0)
    assert.deepEqual(nextIncome(at),{at:at+1,xp,gold:3})
    prior=xp
  }
  assert.deepEqual(nextIncome(0),{at:30,xp:2,gold:3})
  assert.equal(passiveXP(900,780),0)
})

test('XP costs keep rising after the ultimate and late rates integrate over replay seeks',()=>{
  for(let i=2;i<15;i++)assert.ok(xpNeeded(i)>xpNeeded(i-1))
  assert.deepEqual(Array.from({length:14},(_,i)=>xpNeeded(i+1)),
    [160,298,446,524,613,713,825,950,1088,1240,1406,1585,1778,1984])
  assert.equal(xpNeeded(15),Infinity)
  const sum=60+180*(3+4+5+6)+121*7
  near(passiveXP(0,900),sum)
  let total=0
  for(let i=0;i<27000;i++)total+=passiveXP(i/30,(i+1)/30)
  near(total,sum)
})

test('45 seconds of 5v5 give the same positions, purchases and wave rewards through repeated stalls',()=>{
  function opening(frames){
    const clock=matchClock(),g=new Match(heroes[0],{arcana:{}},null,heroes)
    g.playerActions=dt=>g.bot(g.player,dt)
    for(const seconds of frames){
      const {steps}=clock.advance(seconds)
      for(let j=0;j<steps;j++)g.tick(1/tickRate)
      clock.measured(steps,steps*.5)
    }
    near(g.time,45)
    assert.equal(g.wave,76)
    assert.ok(g.heroes.some(h=>h.level>1))
    return g.heroes.map(h=>({
      x:h.x,y:h.y,hp:h.hp,level:h.level,xp:h.xp,gold:h.gold,total:wealth(h),
      items:h.bag.slice(),cooldowns:h.cd.slice(),next:h.next
    }))
  }
  const steady=opening(Array(2700).fill(1/60))
  assert.deepEqual(opening(Array(60).fill(.75)),steady)
  // A second-long draw after 40 seconds at 30 Hz, then 4 FPS.
  // Stop exactly at 45 seconds without draining any extra frames.
  assert.deepEqual(opening([...Array(1200).fill(1/30),1,...Array(16).fill(.25)]),steady)
})

test('the 5v5 HUD, passive gold, common spell and map timers change on the same tick',async()=>{
  const {spellStatus}=await import('../web/score-signals.js')
  const {campSeconds}=await import('../web/jungle.js')
  const {nextPit}=await import('../web/river.js')
  const {canUseCommon}=await import('../web/common.js')
  const g=new Match(heroes[0]),p=g.player
  g.bot=g.defend=g.playerActions=()=>{}
  g.wave=Infinity
  p.commonReady=60
  for(let tick=1;tick<=240*tickRate;tick++){
    g.tick(1/tickRate)
    if(tick===60*tickRate-1){
      assert.equal(p.gold,390)
      assert.equal(g.sprite.hp,0)
      assert.equal(canUseCommon(g,p),false)
    }
    if(tick%tickRate)continue
    const seconds=tick/tickRate
    assert.equal(g.time,seconds)
    assert.equal(p.gold,300+3*Math.max(0,seconds-29))
    assert.equal(spellStatus(g,p),seconds<60?(60-seconds)+'s':'Ready')
    assert.equal(canUseCommon(g,p),seconds>=60)
    assert.equal(campSeconds(g,g.camps[0]),Math.max(0,30-seconds))
    assert.equal(!!g.camps[0].hp,seconds>=30)
    assert.equal(!!g.sprite.hp,seconds>=60)
    assert.equal(!!g.bosses[0].hp,seconds>=240)
    if(seconds<240)assert.equal(nextPit(g,g.bosses[0]).seconds,240-seconds)
  }
})

test('delayed effects resolve on the scheduled tick without rounding away partial delays',()=>{
  for(const step of [1/30,.1]){
    const g=new Match(heroes[0]),events=[]
    g.tick(.1)
    g.later(null,.2,()=>events.push(['strike',g.time]))
    g.later(null,.201,()=>events.push(['tail',g.time]))
    for(let i=0;i<Math.round(.2/step)-1;i++)g.tick(step)
    assert.deepEqual(events,[])
    g.tick(step)
    assert.deepEqual(events,[['strike',.3]])
    g.tick(.001)
    assert.deepEqual(events,[['strike',.3],['tail',.301]])
  }
})

test('automatic skill upgrade lands on the last tick of its six-second countdown',()=>{
  const g=new Match(heroes[0]),p=g.player
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  // Adding six directly to 905/30 rounds above the 1085/30 boundary.
  g.time=904/tickRate
  p.xp=xpNeeded(1)
  g.tick(1/tickRate)
  assert.equal(p.points,1)
  for(let i=1;i<6*tickRate;i++)g.tick(1/tickRate)
  assert.equal(p.points,1)
  g.tick(1/tickRate)
  assert.equal(g.time,1085/tickRate)
  assert.equal(p.points,0)
})

test('movement, passive income and cooldowns reach the command time after consecutive stalls',()=>{
  const clock=matchClock(),g=new Match(heroes[0]),p=g.player
  g.time=28.5
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(p,{x:47,y:50,speed:4})
  g.input.move={x:1,y:0}
  p.cd[0]=30
  const simulate=n=>{for(let i=0;i<n;i++)g.tick(1/tickRate)}
  simulate(clock.advance(.9).steps)
  simulate(clock.beforeCommand(.6))
  near(p.x-47,6)
  assert.equal(g.time,30)
  assert.equal(p.gold,303)
  p.ranks[0]=1
  assert.ok(g.cast(p,0,{x:1,y:0}))
  assert.equal(clock.advance(0).steps,0)
})

test('lane units keep overlapping movement penalties through their exact expiry ticks',()=>{
  const g=new Match(heroes[0])
  const m=g.add(0,'minion',{x:50,y:50},500,60,2)
  Object.assign(m,{speed:4,slow:4,freezeSlow:3,freezeRate:.25,siegeSlow:2,siegeSpeed:.4})
  for(const [time,speed] of [[1,4*.75*.4*.55],[2,4*.75*.55],[3,4*.55],[4,4]]){
    g.time=time
    near(g.walkSpeed(m),speed)
  }
})

test('effect and warning expiry preserve list and spawn order for live consumers',()=>{
  const g=new Match(heroes[0]),p=g.player
  g.wave=Infinity
  g.bot=g.playerActions=g.defend=()=>{}
  const {fx,warnings,scouts}=g
  for(const until of [1,3,1,2,1]){
    fx.push({start:0,duration:until})
    warnings.push({at:until})
    g.scout(p,p,3,until)
  }
  g.time=1-1/tickRate
  g.tick(1/tickRate)
  assert.equal(fx,g.fx)
  assert.deepEqual(fx.map(f=>f.duration),[3,2])
  assert.deepEqual(warnings.map(w=>w.at),[3,2])
  assert.deepEqual(scouts.map(s=>s.until),[3,2])
})
