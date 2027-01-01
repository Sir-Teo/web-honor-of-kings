import {lateFlight} from './flight-fixture.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {defensePath,movingContacts} from '../web/attack-forecast.js'
import {directAttackRisk} from '../web/attack-hints.js'
import {counterRisk} from '../web/counter-risk.js'
import {startCountersiege} from '../web/countersiege.js'
import {Match} from '../web/game.js'
import {rideNimbus} from '../web/wukong.js'
import {heroes} from '../web/heroes.js'
import {chargeAim,chargeStrikeGuide,chargeStrikeTimer} from '../web/charge-aim.js'
import {shape} from '../web/aim.js'
import {observeMovement} from '../web/bot-combat.js'
import {requestSkill} from '../web/skill-buffer.js'
import {skillPath} from '../web/movement-preview.js'
import {rangeHint,towerDanger} from '../web/tower-danger.js'
import {whirlTimers} from '../web/whirl-aim.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0}
function scene(d=3,id=167){
  const g=new Match(hero(166),{autoAttack:false,arcana:{},leadAim:true},null,heroes,null,'Standard',null,hero(id))
  const [u,v]=g.heroes
  Object.assign(u,{x:44,y:50,common:'flash',ranks:[1,1,1],revealed:20,nextShop:100})
  Object.assign(v,{x:44+d,y:50,hp:9000,max:9000,revealed:20,nextShop:100,ranks:[1,1,1]})
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const hidden=new Set()
  const aim=(dir=east)=>{
    const r=g.resolveCast(u,0,dir)
    return chargeAim(g,r.v,!!r.aim)
  }
  const cast=(dir=east)=>assert.ok(requestSkill(g,0,dir))
  const strike=()=>chargeStrikeGuide(g,hidden)
  const timer=()=>chargeStrikeTimer(g,hidden,strike())
  return {g,u,v,step,aim,cast,hidden,strike,timer}
}

test('the full inclusive circle suppresses a dash even when dragging away from an immune enemy',()=>{
  for(const d of [6,6.001]){
    const {g,u,v,aim,cast,step}=scene(-d)
    v.immune=2
    const start=[u.x,u.y,g.seed,g.time,u.cd[0]]
    const plan=aim()
    assert.deepEqual(plan.targets,d===6?[v]:[])
    assert.equal(!!plan.path,d>6)
    assert.deepEqual([u.x,u.y,g.seed,g.time,u.cd[0]],start)
    cast()
    assert.equal(u.charge,3)
    assert.equal(!!u.chargeDash,d>6)
    step(6)
    assert.equal(u.x,plan.path?.end.x??44)
  }
})

test('an unaimed press primes while the movement stick or a locked portrait supplies a dash direction',()=>{
  for(const mode of ['tap','move','lock']){
    const {g,u,v,aim,cast,step}=scene(8)
    if(mode==='move'){
      g.settings.dashAim='move'
      g.input.move={x:-1,y:0}
    }else if(mode==='lock')g.lockHero(v)
    const plan=aim(null)
    assert.equal(plan.hint,mode==='tap'?'Tap to prime · Drag to dash':'Dash · Attack within 3s')
    cast(null)
    g.input.move={x:0,y:0}
    step(6)
    assert.equal(u.x,plan.path?.end.x??44)
  }
})

test('hidden units, untargetable heroes and locked towers do not suppress a dash',()=>{
  const {g,u,v,aim,cast}=scene()
  const tower=g.add(1,'tower',{x:43,y:50},1500,1,1)
  const minion=g.add(1,'minion',{x:42,y:50},1500,1,1)
  g.locked=e=>e===tower
  g.concealed=e=>e===minion
  v.untargetableUntil=1
  assert.ok(aim().path)
  g.locked=()=>false
  assert.deepEqual(aim().targets,[tower])
  g.concealed=()=>false
  assert.deepEqual(aim().targets,[tower,minion])
  cast()
  assert.ok(!u.chargeDash)
})

test('the path through open ground and walls follows each APK motion sample before landing',()=>{
  for(const [x,y] of [[44,50],[44,41],[46,41]]){
    const {g,u,aim,step,cast}=scene(15)
    Object.assign(u,{x,y})
    Object.assign(g.input,{preview:east,shape:shape(u.hero,0),dashPath:aim().path})
    const {steps,end}=skillPath(g)
    assert.equal(steps.length,5)
    if(y===50){
      // The straight segment grazes a tower, but Arthur skips the sliver
      // between ticks four and five. Moving it onto tick four must warn.
      const tower={team:1,kind:'tower',hp:1,x:46.25,y:59.995,range:10}
      g.defenses=[tower]
      assert.ok(rangeHint(g,{end}).crossing)
      assert.equal(towerDanger(g),undefined)
      tower.x=steps[3].x
      assert.deepEqual(towerDanger(g).move.point,steps[3])
    }
    g.input.preview=null
    cast()
    for(const p of [...steps,end]){
      step()
      assert.ok(Math.hypot(u.x-p.x,u.y-p.y)<1e-7)
    }
  }
})

test('queued Charge accounts for runners entering and leaving reach before a silence lifts',()=>{
  for(const sign of [-1,1])for(const soldier of [false,true]){
    const {g,u,v,aim,step,cast}=scene(12)
    const target=soldier?g.add(1,'minion',{x:50,y:50},4000,0,1):v
    target.speed=0
    for(let j=1;j<=3;j++){
      g.time=j/30
      target.x=50+sign*(.2*j-1)
      target.moving=true
      observeMovement(g,1/30)
    }
    u.silence=.4
    const view=aim()
    assert.equal(view.trails[0].target,target)
    assert.equal(view.trails[0].inside,sign<0)
    assert.equal(!!view.path,sign>0)
    g.settings.leadAim=false
    assert.equal(!!aim().path,sign<0)
    cast()
    for(let i=0;i<9;i++){
      step()
      target.x+=sign*.2
    }
    assert.equal(!!u.chargeDash,!!view.path)
  }
})

test('a queued dash uses the Excalibur landing and checks whether the target survives',()=>{
  for(const lethal of [false,true]){
    const {g,u,v,aim,step,cast}=scene(6)
    if(lethal)v.hp=5
    assert.ok(g.cast(u,2,east))
    const plan=aim()
    assert.equal(!!plan.path,lethal)
    cast()
    step(11)
    assert.equal(u.x,plan.origin.x)
    assert.equal(!!u.chargeDash,lethal)
    step(6)
    assert.equal(u.x,plan.path?.end.x??plan.origin.x)
  }
})

test('point blank and lunging attacks agree on the selected enemy, landing and impact tick',()=>{
  for(const d of [1,6]){
    const {g,u,v,cast,step,strike}=scene(d)
    cast()
    step(3)
    const plan=strike()
    assert.equal(plan.target,v)
    assert.match(plan.description,/Wukong · 0\.3s windup/)
    g.input.attack=true
    step()
    assert.equal(u.charge,0)
    assert.equal(strike(),undefined)
    step(8)
    assert.equal(u.x,plan.landing.x)
    assert.equal(v.hp,9000)
    step()
    assert.ok(v.hp<9000&&v.silence>g.time)
  }
})

test('attack guidance honors auxiliary targets, fog, cooldown expiry and cancelled controls',()=>{
  const {g,u,v,hidden,cast,step,strike,aim}=scene(6)
  const minion=g.add(1,'minion',{x:42,y:50},1500,1,1)
  cast()
  step(3)
  assert.equal(aim(),undefined)
  g.input.attackMode='minion'
  assert.equal(strike().target,minion)
  g.input.attackMode='hero'
  hidden.add(v)
  assert.equal(strike(),undefined)
  hidden.clear()
  assert.equal(strike().target,v)
  u.next=u.charge
  assert.equal(strike(),undefined)
  u.next=0
  for(const key of ['precision','cancel','preview','aiming','movePreview']){
    g.input[key]=true
    assert.equal(strike(),undefined)
    g.input[key]=null
  }
  g.time=u.charge-1/30
  assert.equal(strike(),undefined)
})

function runner(speed,d=4){
  const drill=scene(d),{g,v,step,cast}=drill
  g.practice.ai=true
  g.bot=enemy=>{
    if(enemy!==v)return
    v.x+=speed/30
    v.moving=true
  }
  cast(null)
  step(3)
  return drill
}

test('Lead Aim checks the sword radius after the dash has locked, through the actual contact tick',()=>{
  for(const speed of [5,6.34,8.33,8.34,10]){
    const {g,u,v,step,timer,strike}=runner(speed)
    const ready=strike(),plan=timer()
    const miss=speed>8.3333
    assert.equal(plan.miss,miss)
    assert.equal(plan.label,miss?'Miss · 0.3s':'Strike · 0.3s')
    assert.equal(ready.landing.x,v.x-1.5)
    g.settings.leadAim=false
    assert.equal(timer().miss,false)
    g.settings.leadAim=true
    g.input.attack=true
    step()
    g.input.attack=false
    assert.equal(u.charge,0)
    const shot=u.chargeDash.shot
    assert.equal(shot.v,v)
    for(let i=0;i<9;i++){
      const contact=timer()
      assert.equal(contact.at,plan.at)
      assert.equal(contact.miss,miss)
      assert.ok(Math.abs(contact.point.x-plan.point.x)<1e-7)
      assert.equal(v.hp,9000)
      step()
    }
    assert.equal(g.time,plan.at)
    assert.equal(!!v.silence,!miss)
    assert.equal(v.hp<9000,!miss)
    assert.equal(!!v.holyMark,!miss)
    assert.equal(timer(),undefined)
  }
})

test('a buffered attack uses the visible position at windup, before the remaining nine steps',()=>{
  const {g,u,v,step,strike,timer}=runner(6)
  u.next=g.time+4/30
  const guide=strike(),plan=timer()
  assert.ok(Math.abs(guide.landing.x-(v.x+.6-1.5))<1e-8)
  Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'basic'})
  step()
  g.input.attack=false
  assert.equal(g.input.bufferedAttack?.target,v)
  step(3)
  assert.equal(u.attackAt,guide.windup)
  assert.ok(Math.abs(u.chargeDash.to.x-guide.landing.x)<1e-7)
  assert.equal(timer().at,plan.at)
  step(9)
  assert.ok(v.hp<9000)
})

test('a runner escaping before windup gets a range warning without a fictitious landing',()=>{
  const {g,u,v,step,timer,strike}=runner(6,5.2)
  u.next=g.time+4/30
  assert.equal(strike().landing,undefined)
  assert.equal(timer().label,'Leaving range')
  Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'basic'})
  step()
  g.input.attack=false
  step(4)
  assert.equal(timer(),undefined)
  assert.ok(u.charge>g.time)
  assert.equal(v.hp,9000)
})

test('the committed timer follows a change of course, a lost lock and a point-blank strike',()=>{
  const {g,u,v,step,timer,hidden}=runner(10)
  g.attack(u,v)
  assert.equal(timer().miss,true)
  g.bot=()=>{}
  step()
  assert.equal(timer().miss,false)
  hidden.add(v)
  assert.equal(timer(),undefined)
  hidden.clear()
  v.life++
  assert.equal(timer(),undefined)
  step()
  assert.equal(timer(),undefined)

  const near=scene(1)
  near.cast()
  near.step(3)
  near.g.attack(near.u,near.v)
  assert.ok(!near.u.chargeDash)
  assert.equal(near.timer().label,'Strike · 0.3s')
  near.step(8)
  assert.equal(near.timer().label,'Strike · 0.03s')
  near.step()
  assert.equal(near.timer(),undefined)
  assert.ok(near.v.silence)
})

test('the timer respects defenses at impact, including silence through a shield',()=>{
  for(const [state,title,damage,silence] of [
    [{indomitable:1},'No silence',true,false],[{immune:1},'Immune',false,false],
    [{invulnerable:1},'Immune',false,false],[{immune:.4},'Strike',true,true],
    [{shield:1000,shieldUntil:1},'Strike',false,true],[{shroud:1},'Strike',true,true]
  ]){
    const {g,v,step,cast,timer}=scene(5)
    Object.assign(v,state)
    cast()
    step(3)
    assert.equal(timer().label,title+' · 0.3s')
    g.input.attack=true
    step(10)
    assert.equal(v.hp<9000,damage)
    assert.equal(!!v.silence,silence)
  }
})

test('turning off attack timing hides the timer and keeps the landing guide',()=>{
  const {g,u,v,strike,step,cast,timer}=scene()
  cast()
  step(3)
  g.settings.attackTiming=false
  assert.equal(timer(),undefined)
  assert.ok(strike().landing)
  g.attack(u,v)
  assert.equal(timer(),undefined)
  g.settings.attackTiming=true
  assert.ok(timer())
  u.stun=1
  assert.equal(timer(),undefined)
})

test('a retreating Arthur can keep a buffered strike when the enemy follows him',()=>{
  const {g,u,v,step,strike,timer}=runner(-6,8.4)
  u.x+=3;v.x+=3
  step(10)
  u.next=g.time+4/30
  g.input.move={x:-1,y:0}
  const guide=strike(),plan=timer()
  assert.ok(guide?.landing)
  Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'basic'})
  step()
  g.input.attack=false
  assert.ok(g.input.bufferedAttack?.target===v)
  step(3)
  assert.ok(Math.abs(u.chargeDash.to.x-guide.landing.x)<1e-7)
  assert.equal(timer().at,plan.at)
  step(9)
  assert.ok(v.hp<9000)
})

test('breaking a beam shield restores silence unless independent control immunity survives',()=>{
  for(const [shield,purifyUntil,silence,gear] of [
    [1,0,true],[1000,0,false],[1,2,false],[290,0,false],[290,0,true,1126],[290,0,true,1134]
  ]){
    const {g,u,v,cast,step,timer}=scene(5,142)
    if(gear)u.weapons=new Set([gear])
    Object.assign(v,{shield,shieldUntil:3,indomitable:3,purifyUntil})
    cast()
    step(3)
    const ready=timer()
    assert.equal(v.shield,shield)
    g.input.attack=true
    step(4)
    const committed=timer()
    step(6)
    assert.equal(!!v.silence,silence)
    assert.equal(ready.label,(silence?'Strike':'No silence')+' · 0.3s')
    assert.equal(committed.label,(silence?'Strike':'No silence')+' · 0.20s')
  }
})

function overlap(d=5.65,id=167,wait=4){
  const drill=scene(d,id),{g,u,step,cast,hidden,timer}=drill
  cast(null)
  assert.ok(g.cast(u,1))
  step(wait)
  const press=()=>{
    Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'basic'})
    step()
    g.input.attack=false
  }
  const spin=()=>whirlTimers(g,hidden,undefined,timer())?.timers[0]
  return {...drill,press,spin}
}

test('Whirl and the charged sword share a damage preview without consuming marks or shields',()=>{
  for(const shield of [0,320,1500])for(const marked of [false,true]){
    const {g,u,v,timer,spin,press,step}=overlap()
    Object.assign(v,{shield,shieldUntil:4})
    if(marked)v.holyMark={owner:u,until:2}
    const state=()=>[g.time,g.seed,u.charge,u.whirls[0].next,u.whirls[0].visits.has(v),v.hp,v.shield,v.holyMark?.until]
    const before=state()
    const view=timer(),plan=view.forecast
    assert.ok(plan.combined)
    assert.equal(plan.whirl.at,12/30)
    assert.match(view.label,/^Whirl \+ Strike · (−\d+ HP|Shielded)$/)
    assert.equal(spin(),undefined)
    assert.deepEqual(state(),before)
    press()
    assert.equal(spin().at,plan.whirl.at)
    assert.equal(timer().forecast.remaining,plan.remaining)
    step(7)
    assert.equal(g.time,plan.whirl.at)
    const left=timer().forecast
    assert.equal(left.remaining,plan.remaining)
    assert.equal(left.combined,false)
    assert.ok(spin().at>view.at)
    step(2)
    assert.equal(v.hp,plan.remaining)
    assert.ok(Math.abs(plan.loss-(9000-v.hp))<1e-7)
    assert.ok(Math.abs(plan.absorbed-(shield-v.shield))<1e-7)
    assert.ok(v.holyMark.until>5)
  }
})

test('alternating APK sword motion can enter the same Whirl radius on different scans',()=>{
  for(const second of [false,true]){
    const {g,u,v,timer,press,spin,step}=overlap(4.8)
    if(second)Object.assign(u,{attackAt:-1,swing:0})
    const plan=timer().forecast,scan=second?9:12
    assert.equal(plan.whirl.at,scan/30)
    press()
    assert.equal(u.action,second?'Atk2':'Atk1')
    assert.equal(spin().at,plan.whirl.at)
    step(scan-6)
    assert.equal(v.hp,9000)
    step()
    assert.equal(g.time,plan.whirl.at)
    assert.ok(v.hp<9000)
  }
})

test('an equal-tick Whirl can trigger Shroud before the sword, never after the sword lands',()=>{
  for(const same of [true,false]){
    const {v,timer,press,spin,step}=overlap(2,167,same?17:16)
    v.shroud=2
    const view=timer()
    if(same){
      assert.equal(view.forecast.whirl.at,view.at)
      assert.equal(view.label,'Immune · 0.3s')
    }else{
      assert.equal(view.forecast.whirl,undefined)
      assert.equal(view.label,'Strike · 0.3s')
    }
    press()
    assert.equal(spin().label.startsWith('Shroud'),true)
    step(9)
    assert.equal(v.hp,view.forecast.remaining)
    assert.equal(!!v.holyMark,!same)
    assert.equal(!!v.silence,!same)
    assert.equal(!!v.shroud,!same)
  }
})

test('a Whirl visit can remove the last protection from a strike that could not break the beam alone',()=>{
  const {g,u,v,timer,press,step}=overlap(5,142)
  Object.assign(v,{shield:350,shieldUntil:2,indomitable:2})
  const view=timer()
  assert.match(view.description,/Silence on hit/)
  assert.equal(view.forecast.absorbed,350)
  press()
  step(9)
  assert.equal(v.shield,0)
  assert.equal(view.forecast.remaining,v.hp)
  assert.ok(v.silence>g.time)
  assert.equal(v.holyMark.owner,u)
})

test('Lead Aim samples the moving victim at each Whirl scan even if the sword will miss',()=>{
  for(const speed of [8.35,10]){
    const {g,u,v,timer,spin,press,step}=overlap(4.6,167,0)
    g.practice.ai=true
    g.bot=enemy=>{
      if(enemy!==v)return
      v.x+=speed/30
      v.moving=true
    }
    step(4)
    const view=timer()
    assert.equal(view.miss,true)
    if(speed===8.35)assert.match(view.description,/Miss · Whirl · −[0-9]+ HP/)
    assert.equal(!!view.forecast.whirl,speed===8.35)
    press()
    assert.equal(spin()?.at,view.forecast.whirl?.at)
    step(9)
    assert.equal(v.hp,view.forecast.remaining)
    assert.equal(v.hp<9000,speed===8.35)
    assert.equal(v.silence,0)
    assert.ok(!u.chargeDash)
  }
})

test('a Whirl kill cancels the pending sword and stops the target countdown',()=>{
  const {v,timer,press,step,spin}=overlap()
  v.hp=50
  const view=timer()
  assert.equal(view.forecast.finish,'Whirl KO')
  assert.equal(view.forecast.loss,50)
  press()
  step(7)
  assert.equal(v.hp,0)
  assert.equal(timer(),undefined)
  assert.equal(spin(),undefined)
})

test('a lethal early visit shortens the lunge unless Destiny preserves the target',()=>{
  for(const item of ['none','destiny','revive']){
    const {g,u,v,press,step,timer,strike}=overlap(4.8)
    Object.assign(u,{attackAt:-1,swing:0})
    v.hp=50
    if(item==='destiny')v.weapons=new Set([1127])
    if(item==='revive')v.defenseItems=new Set([1337])
    const guide=strike(),plan=timer().forecast
    assert.equal(plan.whirlFinish,9/30)
    assert.equal(!!plan.stop,item!=='destiny')
    assert.equal(plan.remaining,item==='destiny'?1:0)
    if(plan.stop)assert.ok(plan.stop.x<guide.landing.x)
    press()
    assert.ok(timer().label.endsWith('0.13s'))
    step(9)
    assert.equal(v.hp,plan.remaining)
    assert.equal(u.x,(plan.stop??guide.landing).x)
    assert.equal(!!v.revives,item==='revive')
    assert.equal(g.time,14/30)
  }
})

test('queued Charge sees Nimbus leave the circle before release without walking prediction',()=>{
  const {g,u,v,aim,cast,step}=scene(3)
  g.settings.leadAim=false
  v.recall=5
  rideNimbus(v,-.65)
  u.shotReady=10/30
  const plan=aim()
  assert.equal(plan.hint,'Dash · Attack within 3s')
  assert.equal(plan.trails[0].inside,false)
  cast()
  step(9)
  assert.deepEqual(plan.trails[0].p,{x:v.x,y:v.y})
  step()
  assert.deepEqual(u.chargeDash.to,plan.path.end)
})

test('the charged sword locks before the flight step and separates misses from lost reservations',()=>{
  for(const lead of [false,true])for(const [d,wait] of [[3,1],[3,4],[5.2,4]]){
    const {g,u,v,strike,timer,step}=scene(d)
    g.settings.leadAim=lead
    v.recall=5
    lateFlight(v,0)
    u.charge=3
    u.next=wait/30
    const before=structuredClone(v.nimbus),guide=strike(),plan=timer()
    assert.equal(plan.label,d===3?'Miss · 0.3s':'Leaving range')
    assert.deepEqual(v.nimbus,before)
    Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'basic'})
    step()
    g.input.attack=false
    step(wait-1)
    if(d===3){
      assert.deepEqual(u.chargeDash.to,guide.landing)
      assert.equal(timer().miss,true)
      assert.deepEqual(timer().point,plan.point)
    }else assert.ok(!u.chargeDash&&u.charge>g.time)
    step(9)
    assert.equal(v.hp,9000)
    assert.ok(v.nimbus&&!v.holyMark)
  }
})

test('an earlier Whirl can ground Nimbus in sword reach, even through an absorb shield',()=>{
  for(const barrier of ['none','shield','shroud']){
    const {g,v,timer,press,step}=overlap(5)
    g.settings.leadAim=false
    v.recall=5
    lateFlight(v,g.time+.17)
    if(barrier==='shield')Object.assign(v,{shield:1500,shieldUntil:4})
    if(barrier==='shroud')v.shroud=4
    const before=structuredClone(v.nimbus),view=timer()
    const missed=barrier==='shroud'
    assert.ok(view.forecast.whirl.at<view.at)
    assert.equal(view.miss,missed)
    const windup=g.time+1/30
    const path=defensePath(g,g.player,false,windup)
    const scene=Object.assign(Object.create(g),{time:windup})
    const forecast=movingContacts(scene,g.player,v,v,path)
    assert.equal(forecast.contacts?.length===0,missed)
    if(!missed)assert.deepEqual(forecast.point(v,view.at),view.point)
    assert.deepEqual(v.nimbus,before)
    press()
    assert.equal(timer().miss,missed)
    step(8)
    assert.ok(Math.hypot(v.x-view.point.x,v.y-view.point.y)<1e-7)
    step()
    assert.equal(!!v.nimbus,missed)
    assert.equal(!!v.silence,!missed)
    assert.ok(Math.abs(view.forecast.remaining-v.hp)<1e-6)
  }
})

test('queued Charge follows steering through silence and checks the dash circle before the release step',()=>{
  for(const lead of [false,true])for(const [dir,gap,stun,dash] of [
    [1,.2,0,false],[-1,-.2,0,true],[1,.2,5,false],[-1,-.2,5,true],
    // Three full steps after a stun move less than half a unit.
    [1,.46,5,true],[-1,-.46,5,false]
  ]){
    const {g,u,v,aim,cast,step}=scene()
    Object.assign(u,{x:46,y:44,silence:.3,stun:stun/30})
    Object.assign(v,{x:52+gap,y:44})
    g.settings.leadAim=lead
    g.input.move.x=dir
    const plan=aim()
    assert.equal(!!plan.path,dash)
    assert.equal(plan.targets.includes(v),!dash)
    assert.equal(u.x,46)
    cast()
    step(8)
    assert.ok(Math.abs(plan.origin.x-u.x)<1e-7)
    step()
    assert.equal(!!u.chargeDash,dash)
    if(dash)assert.deepEqual(u.chargeDash.to,plan.path.end)
  }
})

test('a queued dash samples a flick once, including when a stun consumes that step',()=>{
  for(const stun of [0,.1]){
    const {g,u,v,aim,cast,step}=scene()
    Object.assign(u,{x:46,y:44,silence:.3,stun})
    Object.assign(v,{x:52.1,y:44})
    g.input.flick={x:1,y:0}
    const plan=aim()
    assert.equal(!!plan.path,!!stun)
    cast()
    g.input.move=g.input.flick
    delete g.input.flick
    step()
    g.input.move={x:0,y:0}
    step(7)
    assert.ok(Math.abs(plan.origin.x-u.x)<1e-7)
    step()
    assert.equal(!!u.chargeDash,!!stun)
  }
})

test('Charge checks dash reach on release and tracks the sword through a committed escape',()=>{
  for(const [id,slot,age,wait] of [[105,0,0,1],[538,1,0,1],[538,2,4,4],[129,2,4,1],[167,1,0,1]]){
    for(const lead of [false,true])for(const sword of [false,true]){
      const d=sword?3:6.8
      const {g,u,v,timer,aim,cast,step}=scene(d,id)
      g.settings.leadAim=lead
      Object.assign(u,{x:43,y:44})
      Object.assign(v,{x:u.x+d,y:44})
      g.add(0,'minion',{x:v.x+(id===167?3:5),y:v.y},5000,1,1)
      assert.ok(g.cast(v,slot,{x:1,y:0,distance:5}))
      step(age)
      u.x=v.x-d
      if(!sword){
        u.shotReady=g.time+4/30
        const plan=aim()
        assert.equal(!!plan.path,!plan.targets.includes(v))
        cast()
        step(4)
        assert.ok(u.charge>g.time)
        assert.equal(!!plan.path,!!u.chargeDash)
        continue
      }
      u.charge=3
      u.next=g.time+wait/30
      const plan=timer()
      assert.equal(plan.label,'Miss · 0.3s')
      Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'basic'})
      step()
      g.input.attack=false
      step(wait-1)
      assert.equal(u.lastStrike?.target,v)
      const committed=timer()
      assert.equal(committed.miss,true)
      assert.ok(Math.hypot(plan.point.x-committed.point.x,plan.point.y-committed.point.y)<1e-7)
      step(9)
      assert.equal(v.hp,9000)
    }
  }
})

test('a charged tap forecasts the actual tower switch and reflected HP when both heroes dash',()=>{
  for(const id of [105,167,537,538,129,193])for(const dx of [-1,1])for(const wait of [1,4]){
    const {g,u,v,step,timer}=scene(3,id)
    Object.assign(g.settings,{leadAim:false,tapHealthBars:true})
    Object.assign(u,{x:43,y:44,indomitable:20})
    Object.assign(v,{x:46,y:44})
    g.sample=()=>false
    g.add(0,'minion',{x:v.x+dx*(id===167?3:5),y:v.y},5000,1,1)
    const slot=id===105||id===537?0:id===129?2:1
    assert.ok(g.cast(v,slot,{x:dx,y:0,distance:5}))
    step(id===193?3:id===129?4:0)
    Object.assign(u,{x:v.x-3,charge:g.time+3,next:wait===1?g.time:g.time+wait/30})
    const cover=g.add(0,'minion',{x:u.x,y:u.y+3},5000,1,1)
    const tower=g.add(1,'tower',{x:u.x+2,y:u.y+2},5000,1,1)
    Object.assign(tower,{range:11,focus:cover})
    g.defenses=[tower]
    startCountersiege(g,v)
    const before=[g.time,g.seed,u.hp,v.hp,v.spirit,v.sweepDash?.seen.size]
    const plan=timer(),risk=directAttackRisk(g,v)
    const loss=wait===1?counterRisk(g,u,v,true)?.loss:undefined
    assert.deepEqual([g.time,g.seed,u.hp,v.hp,v.spirit,v.sweepDash?.seen.size],before)
    let returned=0
    const hurt=g.hurt.bind(g)
    g.hurt=(actor,target,...args)=>{
      const hp=target.hp,result=hurt(actor,target,...args)
      if(target===u&&args[4]==='Countersiege')returned+=hp-u.hp
      return result
    }
    assert.ok(g.tapLock(v,'bar'))
    step(wait+10)
    const tag=[id,dx,wait].join(' ')
    assert.equal(tower.focus===u,!!risk,tag)
    if(plan?.forecast)assert.ok(Math.abs(v.hp-plan.forecast.remaining)<1e-6,tag)
    if(wait===1)assert.ok(Math.abs((loss??0)-returned)<1e-6,tag)
  }
})
