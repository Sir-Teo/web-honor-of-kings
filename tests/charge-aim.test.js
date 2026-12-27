import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {chargeAim,chargeStrikeGuide,chargeStrikeTimer} from '../web/charge-aim.js'
import {shape} from '../web/aim.js'
import {observeMovement} from '../web/bot-combat.js'
import {requestSkill} from '../web/skill-buffer.js'
import {skillPath} from '../web/movement-preview.js'
import {rangeHint,towerDanger} from '../web/tower-danger.js'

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
  for(const d of [7,7.001]){
    const {g,u,v,aim,cast,step}=scene(-d)
    v.immune=2
    const start=[u.x,u.y,g.seed,g.time,u.cd[0]]
    const plan=aim()
    assert.deepEqual(plan.targets,d===7?[v]:[])
    assert.equal(!!plan.path,d>7)
    assert.deepEqual([u.x,u.y,g.seed,g.time,u.cd[0]],start)
    cast()
    assert.equal(u.charge,3)
    assert.equal(!!u.chargeDash,d>7)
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
    const target=soldier?g.add(1,'minion',{x:51,y:50},4000,0,1):v
    target.speed=0
    for(let j=1;j<=3;j++){
      g.time=j/30
      target.x=51+sign*(.2*j-1)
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
  for(const speed of [5,7.66,7.67,10]){
    const {g,u,v,step,timer,strike}=runner(speed)
    const ready=strike(),plan=timer()
    const miss=speed>7.6667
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
  const {g,u,v,step,timer,strike}=runner(6,6.2)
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
  const {g,u,v,step,strike,timer}=runner(-6,9.4)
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
