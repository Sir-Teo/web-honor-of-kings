import test from 'node:test'
import assert from 'node:assert/strict'
import {deployWave} from '../web/waves.js'
import {Match} from '../web/game.js'
import {purchase,indexOf,sell} from '../web/equipment.js'
import {attackHits,farmHits} from '../web/counter-contacts.js'
import {armSword} from '../web/weapons.js'
import {advanceLaneShots,shotSchedule} from '../web/lane-projectiles.js'
import {heroes} from '../web/heroes.js'
import {impactDelay,laneContacts,laneForecast,lastHitHint} from '../web/lane-impact.js'
import {lastHitGuide} from '../web/attack-hints.js'
import {lanePlan} from '../web/bot-lane.js'
import {tickRate} from '../web/match-clock.js'
import {lastHitDamage} from '../web/strikes.js'
import {defenseMultiplier} from '../web/mitigation.js'

function setup(id=169){
  const g=new Match(heroes.find(h=>h.id===id),{arcana:{}}),u=g.player
  g.bot=g.defend=g.playerActions=()=>{}
  g.sample=values=>values.at(-1)
  Object.assign(u,{x:50,y:50})
  const d=u.hero.range-.5
  const minion=()=>Object.assign(g.add(1,'minion',{x:50+d,y:50},5000,1,1),{
    lane:u.lane,baseDefense:{armor:180,resist:0}
  })
  const m=minion()
  return {g,u,m,d,minion}
}

function pendingPunch(enhanced=false){
  const {g,u,m,minion}=setup()
  g.wave=Infinity
  const a=Object.assign(g.makeHero(heroes.find(h=>h.id===537),u.team,1),
    {x:53,y:50,ranks:[1,1,1],thunderHit:enhanced?1:0})
  g.heroes.push(a)
  g.units.push(a)
  const soldier=(target,x,y,hp)=>Object.assign(target,{x,y,hp,speed:0,reward:{gold:42,xp:65}})
  soldier(m,55,50,36)
  const other=soldier(minion(),46,52,60)
  const lock=soldier(minion(),54,50,4000)
  const step=n=>{while(n-->0)g.tick(1/tickRate)}
  return {g,u,m,a,other,lock,step,forecast:()=>laneForecast(g,u,m,5)}
}

test('Last Hit redirects from Devara’s pending direct or sweeping punch to a surviving soldier',()=>{
  for(const enhanced of [false,true])for(const direct of [true,false]){
    const {g,u,m,a,other,lock,step}=pendingPunch(enhanced)
    assert.equal(lastHitGuide(g).unit,m)
    g.attack(a,direct?m:lock)
    const pending=a.thunderWindup,seed=g.seed
    const ticks=Math.ceil(pending.at*tickRate)
    assert.equal(lastHitHint(g,m),false)
    assert.equal(lanePlan(g,u,m).target,other)
    g.input.hover=m
    assert.equal(g.auxiliaryTarget('minion'),m)
    g.input.hover=null
    const {unit,gold}=lastHitGuide(g)
    assert.equal(unit,other)
    assert.equal(g.auxiliaryTarget('minion'),other)
    assert.equal(a.thunderWindup,pending)
    assert.equal(g.seed,seed)
    g.attack(u,unit)
    step(ticks-1)
    assert.equal(m.hp,36)
    step(1)
    assert.equal(m.hp,0)
    step(14)
    assert.equal(other.hp,0)
    assert.deepEqual(g.fx.filter(f=>f.lastHit).map(f=>f.text),['+'+gold+'g'])
  }
})

test('a broken punch lock or an unreleased ranged bolt leaves the current last hit available',()=>{
  const {g,m,a,lock,step,forecast}=pendingPunch()
  g.attack(a,lock)
  assert.ok(forecast().hp<=0)
  for(const [obj,key,value] of [[a,'action','Idle'],[a,'retired',true],[a,'team',m.team],
    [lock,'life',lock.life+1],[lock,'x',a.x+4],[m,'invulnerable',1],[m,'teleportGuards',1]]){
    const before=obj[key]
    obj[key]=value
    assert.equal(forecast().hp,m.hp,key)
    obj[key]=before
  }
  a.stun=1
  assert.equal(lastHitHint(g,m),true)
  step(6)
  assert.equal(m.hp,36)
  a.stun=a.next=a.busy=0
  a.x=50
  g.attack(a,m)
  assert.equal(a.thunderWindup.melee,false)
  assert.equal(lastHitHint(g,m),true)
})

test('the enhanced punch checks its wider box and both damage types at contact',()=>{
  for(const enhanced of [false,true]){
    const {g,m,a,lock,step,forecast}=pendingPunch(enhanced)
    Object.assign(m,{y:51.6,hp:1000})
    g.attack(a,lock)
    const before=forecast().hp
    assert.equal(before<m.hp,enhanced)
    step(Math.ceil(a.thunderWindup.at*tickRate))
    assert.ok(Math.abs(before-m.hp)<1e-6)
  }
})

test('lane contact prediction agrees with the first actual damage tick for ordinary attacks',()=>{
  for(const {id} of heroes){
    for(const swing of [null,0,1]){
      const {g,u,m,d}=setup(id)
      if(swing!=null)Object.assign(u,{attackAt:-1,swing})
      const delay=impactDelay(u,m,g.time,d)
      const predicted=Math.ceil(delay*tickRate-1e-8)
      assert.ok(predicted>0,u.hero.name)
      g.attack(u,m)
      for(let i=1;i<=predicted;i++){
        g.tick(1/tickRate)
        assert.equal(m.hp<m.max,i===predicted,u.hero.name+' swing '+swing+' tick '+i)
      }
    }
  }
})

test('a last hit includes equipment ready on contact and excludes a charge expiring in flight',()=>{
  for(const [hero,item,clock] of [[169,1128,'frostbiteReady'],[109,1234,'frostbiteReady'],
    [166,1534,'blowReady'],[169,1134,'master'],[109,1728,'excaliburReady'],[169,1159,'tempestUntil']]){
    for(const late of [false,true]){
      const {g,u,m,d}=setup(hero)
      u.gold=5000
      assert.ok(purchase(u,indexOf(item)))
      g.time=6
      if(item===1728)Object.assign(u,{excaliburStacks:2,excaliburUntil:11})
      if(item===1159)u.tempestCount=4
      const expires=clock==='master'||clock==='tempestUntil'
      const n=laneContacts(g,u,m,d).at[0]
      const at=(6*tickRate+n+Number(late))/tickRate
      if(clock==='master')armSword(u,at-5)
      else u[clock]=at
      const initial=lastHitDamage(g,m)
      const before=structuredClone(u[clock])
      const {damage}=laneForecast(g,u,m,d)
      const {targets}=attackHits(g,u,m,d,()=>true)
      const reflected=farmHits(g,m,targets.get(m)).reduce((sum,e)=>sum+e.damage,0)
      assert.ok(Math.abs(damage-reflected)<1e-6,item+' reflection')
      assert.deepEqual(u[clock],before)
      // The HUD samples a tap next tick. Its matching cooldown boundary
      // is one tick later than the immediate attack used by a bot.
      m.hp=initial+(expires?-1:1)
      assert.equal(lastHitHint(g,m),!expires,item+' tap')
      m.hp=m.max
      g.attack(u,m)
      for(let i=0;i<=n;i++)g.tick(1/tickRate)
      const actual=m.max-m.hp
      assert.ok(Math.abs(damage-actual)<1e-6,item+' '+late+' predicted '+damage+' dealt '+actual)
      assert.equal(damage===initial,late,item+' boundary')
    }
  }
})

test('a bot lets the tower finish a doomed minion and takes the surviving last hit',()=>{
  const {g,u,m,minion}=setup()
  const other=minion()
  m.hp=30
  const damage=lastHitDamage(g,other)
  other.hp=damage+100
  other.siege=true
  const tower=g.defenses.find(a=>a.kind==='tower'&&a.team===u.team)
  for(const v of [m,other])g.shots.push({u:tower,v,life:v.life,x:55,y:50,speed:30,damage:200})
  assert.equal(lastHitHint(g,m),false)
  assert.equal(lastHitHint(g,other),true)
  const plan=lanePlan(g,u,m)
  assert.equal(plan.target,other)
  assert.equal(plan.finish,true)
  assert.equal(laneForecast(g,u,other,9.5).hp,other.hp-130)
  g.attack(u,other)
  for(let i=0;i<17;i++)g.tick(1/tickRate)
  assert.equal(m.hp,0)
  assert.equal(other.hp,0)
  assert.equal(g.fx.filter(f=>f.lastHit).length,1)
})

test('Minion chooses a surviving last hit while respecting hover, range and immunity',()=>{
  const {g,u,m,minion}=setup()
  const survivor=minion(),closer=minion()
  g.input.attackMode='minion'
  m.hp=30
  survivor.hp=closer.hp=60
  closer.x-=1
  const tower=g.defenses.find(a=>a.kind==='tower'&&a.team===u.team)
  const shot={u:tower,v:m,life:m.life,x:m.x-2,y:m.y,speed:30,damage:200}
  assert.equal(g.attackTarget(),m)
  g.shots.push(shot)
  assert.equal(g.auxiliaryTarget('minion'),closer)
  assert.equal(g.attackTarget(),closer)
  g.input.hover=m
  assert.equal(g.attackTarget(),m)
  g.input.hover=null
  closer.immune=1
  assert.equal(g.attackTarget(),survivor)
  survivor.x+=2
  assert.equal(g.attackTarget(),m)
  survivor.x-=2
  survivor.hp=survivor.max
  assert.equal(g.attackTarget(),m)
  survivor.hp=60
  shot.done=true
  assert.equal(g.attackTarget(),m)
})

test('a protected minion yields to a nearby last hit without overriding hover or chasing',()=>{
  const {g,u,m,minion}=setup()
  const other=minion(),enemy=g.heroes[5]
  enemy.common='teleport'
  m.hp=25
  other.hp=38
  assert.ok(g.useCommon(enemy,{destination:m}))
  g.input.attackMode='minion'
  assert.equal(g.attackTarget(),other)
  assert.equal(lanePlan(g,u,m).target,other)
  g.input.hover=m
  assert.equal(g.attackTarget(),m)
  g.input.hover=null
  other.x+=2
  assert.equal(g.attackTarget(),m)
  other.x-=2
  other.hp=other.max
  assert.equal(g.attackTarget(),m)
  other.hp=38
  g.settings.lastHitHints=false
  g.attack(u,g.attackTarget())
  for(let i=0;i<24;i++)g.tick(1/tickRate)
  assert.equal(other.hp,0)
  assert.equal(m.hp,25)
  assert.ok(g.fx.some(f=>f.lastHit))
})

test('the HUD allows one tick for input while an immediate minion attack starts now',()=>{
  const {g,u,m,d,minion}=setup()
  const other=minion()
  m.hp=30
  other.hp=60
  const tower=g.defenses.find(a=>a.kind==='tower'&&a.team===u.team)
  const hit=laneContacts(g,u,m,d).at[0]
  g.shots.push({u:tower,v:m,life:m.life,x:m.x-hit-.5,y:m.y,speed:tickRate,damage:200})
  g.input.attackMode='minion'
  assert.equal(g.attackTarget(),m)
  assert.equal(g.auxiliaryTarget('minion'),other)
  g.tick(1/tickRate)
  assert.equal(g.attackTarget(),other)
})

test('an archer in windup opens a brief wait then a finish, respecting armor and cancellation',()=>{
  const {g,u,m,d}=setup()
  const damage=lastHitDamage(g,m)
  // 233 ms windup plus 4.1 units of flight at 8/s lands on tick 23.
  const a=g.add(0,'minion',{x:m.x-5.1,y:m.y},1200,90,6)
  Object.assign(a,{skin:'archer0',interval:1.3,earlyWave:true})
  g.attack(a,m)
  const incoming=90*1.2*1.1*defenseMultiplier(a,m,0,false,false)
  m.hp=damage+incoming-1
  const read=()=>laneForecast(g,u,m,d)
  assert.equal(read().wait,false)
  for(let i=0;i<5;i++)g.tick(1/tickRate)
  assert.equal(lanePlan(g,u,m).wait,true)
  a.stun=.5
  assert.deepEqual(read(),{hp:m.hp,damage,wait:false})
  a.stun=0
  for(let i=0;i<2;i++)g.tick(1/tickRate)
  assert.equal(lanePlan(g,u,m).wait,true)
  g.tick(1/tickRate)
  assert.equal(lanePlan(g,u,m).finish,true)
  const expected=read().hp
  for(let i=0;i<16;i++)g.tick(1/tickRate)
  assert.ok(Math.abs(m.hp-expected)<1e-7)
})

test('ignore spent projectiles, old lives and future hits outside the short timing window',()=>{
  const {g,u,m,d}=setup()
  const shot={u:g.defenses.find(a=>a.kind==='tower'&&a.team===u.team),v:m,life:m.life,x:m.x-1.5,y:50,speed:30,damage:60}
  g.shots.push({...shot,done:true},{...shot,life:-1},{...shot,speed:1})
  m.hp=120
  assert.deepEqual(laneForecast(g,u,m,d),{hp:120,damage:lastHitDamage(g,m),wait:false})
})

test('last-hit forecasts include the entire tower charge and the flight after release',()=>{
  const {g,u,m,d}=setup()
  const tower=g.defenses.find(a=>a.kind==='tower'&&a.team===u.team)
  Object.assign(tower,{x:m.x-6,y:m.y})
  g.attack(tower,m)
  const shot=g.shots.at(-1)
  assert.equal(shot.speed,15)
  assert.equal(shot.flyAt,.3)
  const hp=m.hp
  const heroTicks=laneContacts(g,u,m,d).at[0]
  // Nine ticks of charge, twelve ticks of flight to a stationary minion.
  for(let tick=0;tick<21;tick++){
    assert.equal(m.hp,hp)
    const predicted=laneForecast(g,u,m,d)
    assert.equal(predicted.hp,hp-(tick+heroTicks>=21?shot.damage:0))
    g.tick(1/tickRate)
  }
  assert.equal(m.hp,hp-shot.damage)
})

test('crystal shots can take or set up a siege last hit without a tower charge or armor reduction',()=>{
  for(const lethal of [true,false]){
    const {g,u,m,d,minion}=setup()
    const crystal=g.bases[u.team]
    Object.assign(crystal,{x:m.x-5,y:m.y})
    m.siege=true
    m.hp=lethal?40:crystal.atk+lastHitDamage(g,m)-1
    const before=m.hp
    g.attack(crystal,m)
    assert.equal(laneForecast(g,u,m,d).hp,before-crystal.atk)
    assert.equal(lastHitHint(g,m),!lethal)
    const target=lethal?minion():m
    if(lethal)target.hp=60
    assert.equal(g.auxiliaryTarget('minion'),target)
    assert.equal(lanePlan(g,u,m).target,target)
    g.attack(u,target)
    for(let tick=1;tick<=13;tick++){
      g.tick(1/tickRate)
      assert.equal(m.hp,tick<13?before:Math.max(0,before-crystal.atk))
    }
    for(let tick=14;tick<=15;tick++)g.tick(1/tickRate)
    assert.equal(target.hp,0)
    assert.equal(g.fx.filter(f=>f.lastHit).length,1)
  }
})

test('a tower shot opens a Siege Breaker finish before the archer releases',()=>{
  const {g,u,m,d}=setup()
  u.weapons=new Set([1138])
  const normal=lastHitDamage(g,m)
  m.max=4*normal
  m.hp=2.1*normal
  const tower=g.defenses.find(a=>a.kind==='tower'&&a.team===u.team)
  const impact=Math.ceil(impactDelay(u,m,g.time,d)*tickRate-1e-8)
  g.shots.push({u:tower,v:m,life:m.life,x:m.x-impact-1.5,y:m.y,speed:tickRate,damage:normal})
  assert.equal(lanePlan(g,u,m).wait,true)
  assert.equal(lastHitHint(g,m),false)
  for(let i=0;i<3;i++)g.tick(1/tickRate)
  const preview=laneForecast(g,u,m,d)
  assert.ok(preview.hp>normal&&preview.hp<preview.damage)
  assert.equal(lastHitDamage(g,m),normal)
  assert.equal(lanePlan(g,u,m).finish,true)
  assert.equal(lastHitHint(g,m),true)
  g.attack(u,m)
  for(let i=0;i<impact;i++)g.tick(1/tickRate)
  assert.equal(m.hp,0)
  assert.equal(g.fx.filter(f=>f.lastHit).length,1)
})

test('Devara contacts follow every combo step in each stance, at melee and at range',()=>{
  for(const legacy of [false,true])for(const enhanced of [false,true])
    for(const melee of [false,true])for(const step of enhanced?[0]:[0,1,2]){
      const {g,u,m,d}=setup(537)
      if(melee)m.x=u.x+2
      if(legacy)u.legacyUntil=10
      if(enhanced)u.thunderHit=10
      u.thunderStep=step;u.thunderUntil=2
      const predicted=Math.ceil(impactDelay(u,m,0,melee?2:d)*tickRate-1e-8)
      assert.ok(predicted>0)
      g.attack(u,m)
      for(let i=1;i<=predicted;i++){
        g.tick(1/tickRate)
        assert.equal(m.hp<m.max,i===predicted)
      }
    }
})

test('same-tick tower shots resolve after pre-queue attacks and before ordinary attacks',()=>{
  for(const id of [110,537,114,538,169,166])for(const close of id===537?[false,true]:[false]){
    const {g,u,m}=setup(id)
    if(close)m.x=u.x+2
    const d=m.x-u.x
    if(id===114){g.time=2;u.slam=5}
    if(id===538)Object.assign(u,{willUntil:5,stacks:3})
    const predicted=Math.ceil(impactDelay(u,m,g.time,d)*tickRate-1e-8)
    assert.ok(predicted>0)
    const tower=g.defenses.find(a=>a.kind==='tower'&&a.team===u.team)
    m.hp=1
    g.shots.push({u:tower,v:m,life:m.life,x:m.x-predicted+.5,y:m.y,speed:tickRate,damage:10})
    const finish=id!==169&&id!==166&&(id!==537||close)
    assert.equal(laneForecast(g,u,m,d).hp>0,finish)
    g.attack(u,m)
    for(let i=1;i<=predicted;i++){
      g.tick(1/tickRate)
      assert.equal(m.hp===0,i===predicted,u.hero.name)
    }
    assert.equal(g.fx.some(f=>f.lastHit),finish,u.hero.name)
  }
})

test('Wildfire scales with missing health after an earlier tower shot',()=>{
  const {g,u,m,d}=setup(538)
  Object.assign(u,{willUntil:5,stacks:3})
  const tower=g.defenses.find(a=>a.kind==='tower'&&a.team===u.team)
  g.shots.push({u:tower,v:m,life:m.life,x:m.x-1.5,y:m.y,speed:tickRate,damage:m.max/2})
  const {hp,damage}=laneForecast(g,u,m,d)
  assert.ok(Math.abs(damage-2*lastHitDamage(g,m))<1e-7)
  g.attack(u,m)
  for(let i=0;i<30;i++)g.tick(1/tickRate)
  assert.ok(Math.abs(m.hp-(hp-damage))<1e-7)
})

test('the player hint only predicts incoming damage within immediate attack range',()=>{
  const {g,u,m,d}=setup()
  const tower=g.defenses.find(a=>a.kind==='tower'&&a.team===u.team)
  m.hp=lastHitDamage(g,m)+30
  const shot={u:tower,v:m,life:m.life,x:m.x-1,y:m.y,speed:30,damage:60}
  g.shots.push(shot)
  assert.equal(lastHitHint(g,m),true)
  u.x-=2
  assert.equal(lastHitHint(g,m),false)
  u.x=m.x-d
  u.next=2
  assert.equal(lastHitHint(g,m),false)
  u.next=0
  assert.equal(lastHitHint(g,m),true)
  shot.done=true
  assert.equal(lastHitHint(g,m),false)
  m.hp=10
  assert.equal(lastHitHint(g,m),true)
  m.immune=3
  assert.equal(lastHitHint(g,m),false)
})

const bursts=[
  [112,{barrage:true},3],[152,{hits:2},3],[174,{nextBolt:5},2],
  [538,{stacks:1,willUntil:5},4],[538,{stacks:2,willUntil:5},3]
]

function burst(id,buffs,speed=0){
  const {g,u,m,d}=setup(id)
  Object.assign(u,buffs)
  u.bonus.speed=speed
  const tower=g.defenses.find(a=>a.kind==='tower'&&a.team===u.team)
  const shoot=(tick,amount)=>g.shots.push({u:tower,v:m,life:m.life,x:m.x-tick+.25,y:m.y,speed:tickRate,damage:amount})
  const {at,early}=laneContacts(g,u,m,d)
  const run=()=>{
    const hits=[],hurt=g.hurt.bind(g)
    g.hurt=(source,target,...args)=>{
      if(source===u&&target===m)hits.push(Math.round(g.time*tickRate))
      return hurt(source,target,...args)
    }
    g.attack(u,m)
    for(let i=0;i<at.at(-1)+1;i++)g.tick(1/tickRate)
    return hits
  }
  return {g,u,m,d,shoot,at,early,run}
}

test('each burst contact follows the actual hand, icicle, muzzle or spear at all attack rates',()=>{
  for(const [id,buffs,count] of bursts)for(const speed of [0,40,100,200]){
    const {at,run,u}=burst(id,buffs,speed)
    assert.equal(at.length,count)
    assert.deepEqual(run(),at,u.hero.name+' +'+speed)
  }
})

test('an allied tower landing between strikes can give or take the last hit without changing the previewed state',()=>{
  for(const [id,buffs] of bursts)for(const outcome of ['first','tower','later']){
    const {g,u,m,d,shoot,at,early,run}=burst(id,buffs)
    const full=lastHitDamage(g,m)
    m.hp=outcome==='first'?1:outcome==='tower'?full*.95:full+10
    shoot(at[0]+(early?0:1),outcome==='tower'?full:20)
    const before=JSON.stringify([g.seed,u,m,g.shots])
    const forecast=laneForecast(g,u,m,d)
    const finish=outcome!=='tower'
    const label=u.hero.name+' '+outcome
    assert.equal(forecast.hp>0&&forecast.hp<=forecast.damage,finish,label)
    // A player tap starts a tick later than the bot already acting.
    assert.equal(lastHitHint(g,m),outcome==='later',label)
    assert.equal(JSON.stringify([g.seed,u,m,g.shots]),before,label)
    run()
    assert.equal(m.hp,0,label)
    assert.equal(g.fx.some(f=>f.lastHit),finish,label)
  }
})

test('allied damage crosses the Siege Breaker threshold between icicles and triggers no extra weapon roll',()=>{
  const {g,u,m,d,at,shoot,run}=burst(152,{hits:2})
  u.weapons=new Set([1138,1159,1135])
  m.hp=m.max*.5+500
  const full=lastHitDamage(g,m)
  shoot(at[1],480)
  shoot(at[2],10)
  const {hp,damage}=laneForecast(g,u,m,d)
  assert.ok(damage>full)
  assert.equal(hp,m.hp-490)
  run()
  assert.ok(Math.abs(m.hp-(hp-damage))<1e-6,m.hp+' vs '+(hp-damage))
})

test('a bot waits for a shot just after the last pulse, then fires on the first winning tick',()=>{
  const {g,u,m,d,at,shoot,run}=burst(112,{barrage:true})
  const last=at.at(-1)
  m.hp=lastHitDamage(g,m)+50
  shoot(last+1,60)
  assert.equal(laneForecast(g,u,m,d).wait,true)
  assert.equal(lanePlan(g,u,m).wait,true)
  assert.equal(lastHitHint(g,m),false)
  g.tick(1/tickRate)
  assert.equal(lastHitHint(g,m),true)
  assert.equal(lanePlan(g,u,m).wait,true)
  g.tick(1/tickRate)
  assert.equal(lastHitHint(g,m),true)
  assert.equal(lanePlan(g,u,m).finish,true)
  run()
  assert.ok(g.fx.some(f=>f.lastHit))
})

test('a tower that would steal a burst kill can set up the first hit if the bot delays',()=>{
  const {g,u,m,d,at,shoot,run}=burst(112,{hits:4})
  const full=lastHitDamage(g,m)
  m.hp=full
  shoot(at[0],full*.8)
  const forecast=laneForecast(g,u,m,d)
  assert.equal(forecast.hp,0)
  assert.equal(forecast.wait,true)
  assert.equal(lanePlan(g,u,m).wait,true)
  g.tick(1/tickRate)
  assert.equal(lastHitHint(g,m),true)
  assert.equal(lanePlan(g,u,m).finish,true)
  run()
  assert.ok(g.fx.some(f=>f.lastHit))
})

test('tap previews agree with queued and immediate player inputs at the exact tower impact boundary',()=>{
  for(const [id,buffs] of [[169,{}],[166,{}],...bursts])for(const ready of [0,.15,.18]){
    for(const outcome of ['win','lose']){
      const {g,u,m,at,early,shoot}=burst(id,buffs)
      // Put a lethal tower shot on the first contact or one tick to
      // either side. Queued spear and cannon hits beat same-tick shots.
      u.next=ready
      m.hp=1
      const start=Math.max(1,Math.ceil(ready*tickRate))
      shoot(start+at[0]-Number(early)+Number(outcome==='win'),500)
      const label=[u.hero.name,ready,outcome].join(' ')
      const expected=outcome==='win'
      assert.equal(lastHitHint(g,m),expected,label)
      delete g.playerActions
      Object.assign(g.input,{attack:true,attackMode:'minion',attackPressed:true})
      g.tick(1/tickRate)
      Object.assign(g.input,{attack:false,attackMode:null})
      for(let i=1;i<30;i++)g.tick(1/tickRate)
      assert.equal(m.hp,0,label)
      assert.equal(g.fx.some(f=>f.lastHit),expected,label)
    }
  }
})

test('a tap near the end of recovery uses the buffs active when the swing can start',()=>{
  const {g,u,m}=setup(174)
  u.next=.18
  const normal=lastHitDamage(g,m)
  u.nextBolt=.19
  m.hp=normal+20
  assert.ok(lastHitDamage(g,m)>m.hp)
  assert.equal(lastHitHint(g,m),false)
  u.nextBolt=.21
  assert.equal(lastHitHint(g,m),true)
  assert.equal(u.nextBolt,.21)
})

test('a queued spear loses its last-hit hint if the extra reach expires before release',()=>{
  const {g,u,m}=setup(538)
  Object.assign(u,{next:.18,stacks:3,willUntil:.19})
  Object.assign(m,{hp:1,x:u.x+6})
  assert.equal(lastHitHint(g,m),false)
  u.willUntil=.21
  assert.equal(lastHitHint(g,m),true)
})

test('a released allied basic attack takes a minion before the player can finish it',()=>{
  const {g,u,m,d,minion}=setup()
  const ally=g.heroes.slice(1,5).find(h=>h.hero.ranged&&![110,537].includes(h.hero.id))
  assert.ok(ally)
  Object.assign(ally,{x:m.x-4,y:m.y})
  const other=minion()
  m.hp=1
  other.hp=5
  g.attack(ally,m)
  const shot=g.shots.find(s=>s.u===ally)
  const windup=shot.launch.at
  g.tick(windup-.001)
  assert.equal(laneForecast(g,u,m,d).hp,1)
  assert.equal(lastHitHint(g,m),true)
  g.tick(.002)
  assert.ok(shot.travel>0)
  assert.equal(m.hp,1)
  assert.ok(laneForecast(g,u,m,d).hp<=0)
  assert.equal(lastHitHint(g,m),false)
  assert.equal(lanePlan(g,u,m).target,other)
  g.attack(u,other)
  for(let i=0;i<24;i++)g.tick(1/tickRate)
  assert.equal(m.hp,0)
  assert.equal(other.hp,0)
})

function crossfire(tick){
  const g=new Match(heroes.find(h=>h.id===169),{arcana:{},autoAttack:false}),u=g.player
  Object.assign(u,{x:50,y:50,lane:1})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  deployWave(g,1,1)
  const [m,other,bow]=g.units.slice(-3)
  Object.assign(bow,{skin:'archer1',interval:1.3})
  Object.assign(m,{x:58.2,y:50,hp:35})
  Object.assign(other,{x:55,y:52,hp:50})
  deployWave(g,0,1)
  const ally=g.units.at(-3)
  Object.assign(ally,{x:57.2,y:50,hp:30})
  // The bow launches at 233 ms and its leading edge starts one unit
  // ahead. Aim just inside the requested impact tick.
  Object.assign(bow,{x:ally.x,y:ally.y-1-8*((tick-.2)/tickRate-.233)})
  g.attack(bow,ally)
  g.attack(ally,m)
  const step=n=>{while(n-->0)g.tick(1/tickRate)}
  return {g,u,m,other,ally,bow,step}
}

test('a warrior slain before contact leaves the last hit available, including after the arrow launches',()=>{
  for(const tick of [14,15,16]){
    const {g,u,m,other,ally,bow,step}=crossfire(tick)
    const target=tick<15?m:other,draw=ally.windup
    const check=()=>{
      const {seed}=g,bolt=bow.windup,shots=g.shots.map(s=>[s.x,s.y,s.done])
      assert.equal(lastHitHint(g,m),target===m)
      assert.equal(lastHitGuide(g).unit,target)
      assert.equal(g.auxiliaryTarget('minion'),target)
      assert.equal(lanePlan(g,u,m).target,target)
      const copy=Object.create(m)
      const schedule=shotSchedule(g,u.team,new Map([[m,copy]]))
      for(let i=1;i<=15;i++)advanceLaneShots(g,schedule,i,g.time+i/tickRate)
      assert.equal(copy.hp,target===m?35:0)
      assert.equal(g.seed,seed)
      assert.equal(ally.windup,draw)
      assert.equal(bow.windup,bolt)
      assert.deepEqual(g.shots.map(s=>[s.x,s.y,s.done]),shots)
    }
    check()
    step(7)
    assert.equal(bow.windup,null)
    check()
    step(8)
    assert.equal(m.hp,target===m?35:0)
    assert.equal(ally.hp,tick>15?30:0)
  }
})

test('an interrupted counterattack cannot save a minion, but a released arrow survives its archer',()=>{
  for(const tick of [6,7]){
    const {g,m,bow,step}=crossfire(14)
    const tower=g.defenses.find(d=>d.team===0&&d.kind==='tower')
    bow.hp=30
    g.shots.push({u:tower,v:bow,x:bow.x,y:bow.y-tick/3,life:bow.life,speed:10,damage:100})
    assert.equal(lastHitHint(g,m),tick===7)
    step(15)
    assert.equal(bow.hp,0)
    assert.equal(m.hp,tick===7?35:0)
  }
})

test('the last-hit estimate respects sight, immunity, expired projectiles and combined damage during a draw',()=>{
  const {g,m,bow,ally,step}=crossfire(14)
  bow.stun=1
  const tower=g.defenses.find(d=>d.team===1&&d.kind==='tower')
  const shot={u:tower,v:ally,x:ally.x+2,y:ally.y,life:ally.life,speed:30,damage:20}
  g.shots.push(shot)
  assert.equal(lastHitHint(g,m),false)
  const second={...shot,x:90,speed:300}
  g.shots.push(second)
  assert.equal(lastHitHint(g,m),false)
  second.x=ally.x+3
  second.expires=.01
  assert.equal(lastHitHint(g,m),false)
  second.expires=.5
  assert.equal(lastHitHint(g,m),true)
  ally.invulnerable=.05
  assert.equal(lastHitHint(g,m),false)
  ally.invulnerable=0
  step(15)
  assert.equal(m.hp,35)
})

test('at seven units a ballista hits on tick 18 and the last-hit hint leads the winning press by one tick',()=>{
  for(const press of [2,3]){
    const {g,u,m,d}=setup(169)
    g.time=241
    g.wave=Infinity
    g.spawnWave()
    const cart=g.units.find(a=>a.skin==='ballista0'&&a.lane===2)
    Object.assign(cart,{x:m.x-7,y:m.y})
    const target=g.units.find(a=>a.skin==='warrior1'&&a.lane===2)
    Object.assign(target,{x:m.x,y:m.y,hp:300})
    g.attack(cart,target)
    // 205 ms at 1.2 attacks/s, then 6 units to first contact at 15/s.
    assert.ok(Math.abs(cart.windup.release-g.time-.205/1.2)<1e-8)
    assert.equal(cart.windup.hitRadius,1)
    assert.equal(laneContacts(g,u,target,d).at[0],15)
    assert.equal(laneForecast(g,u,target,d).wait,true)
    for(let tick=1;tick<=18;tick++){
      g.tick(1/tickRate)
      if(tick===1||tick===2)assert.equal(lastHitHint(g,target),tick===2)
      if(tick===press){
        assert.equal(laneForecast(g,u,target,d).wait,press===2)
        g.attack(u,target)
      }
      if(tick===17)assert.equal(target.hp===300,press===3)
    }
    assert.equal(target.hp,0)
    assert.equal(u.gold,300+(press===3?70:47))
  }
})

for(const [id,buff] of [[166,'charge'],[167,'empowered'],[193,'empowered']])
test(heroes.find(h=>h.id===id).name+' includes tower shots between dash landing and the ninth tick hit',()=>{
  const {g,u,m}=setup(id)
  Object.assign(u,{[buff]:3,ranks:[1,1,1]})
  Object.assign(m,{x:u.x+g.attackReach(),siege:true})
  const tower=g.defenses.find(a=>a.kind==='tower'&&a.team===u.team)
  g.shots.push({u:tower,v:m,life:m.life,x:m.x+8,y:m.y,speed:30,damage:200})
  const damage=lastHitDamage(g,m)
  m.hp=damage+100
  assert.equal(laneForecast(g,u,m,g.attackReach()).hp,m.hp-130)
  assert.equal(lastHitHint(g,m),true)
  g.attack(u,m)
  for(let i=0;i<8;i++)g.tick(1/tickRate)
  assert.equal(m.hp,damage-30)
  g.tick(1/tickRate)
  assert.equal(m.hp,0)
  assert.ok(g.fx.some(f=>f.lastHit))
})

test('Dian Wei last-hit timing follows the axe while a charge is still moving',()=>{
  for(const distance of [2,5.3]){
    const {g,u,m}=setup(129)
    m.x=u.x+distance
    u.ranks[0]=1
    assert.ok(g.cast(u,0))
    const forecast=laneContacts(g,u,m,distance)
    assert.deepEqual(forecast.at,[3])
    const before=m.hp
    g.attack(u,m)
    for(let i=1;i<=3;i++){
      g.tick(1/tickRate)
      assert.equal(m.hp<before,i===3)
    }
    assert.equal(!!u.dianMotion,distance>u.range)
  }
})

test('Wildfire forecasts include attack speed up to launch, then a fixed wave speed',()=>{
  for(const speed of [0,100,200])for(const d of [3,5,5.01,10,11.5]){
    const {g,u,m}=setup(538)
    m.x=u.x+d
    Object.assign(u,{baseSpeed:speed,stacks:3,willUntil:5})
    const expected=1/(1+speed/200)+Math.max(0,d-5)/24
    const [at]=laneContacts(g,u,m,d).at
    assert.equal(at,Math.ceil(expected*tickRate-1e-8))
    assert.equal(impactDelay(u,m,g.time,d),expected)
    g.attack(u,m)
    u.baseSpeed=50
    for(let tick=1;tick<=at;tick++){
      g.tick(1/tickRate)
      assert.equal(m.hp<m.max,tick===at,'speed '+speed+' distance '+d+' tick '+tick)
    }
  }
})

test('later icicles and spear passes spend each ready item once, independently of the weapon roll',()=>{
  for(const [id,buffs] of bursts.filter(([id])=>id===152||id===538)){
    for(const item of [1128,1234,1534,1728])for(const window of ['second','last','miss']){
      const {g,u,m,d}=setup(id)
      u.gold=5000
      assert.ok(purchase(u,indexOf(item)))
      Object.assign(u,buffs)
      const {at}=laneContacts(g,u,m,d)
      const ready=(window==='second'?at[1]:at.at(-1)+Number(window==='miss'))/tickRate
      if(item===1728)Object.assign(u,{excaliburStacks:2,excaliburUntil:5,excaliburReady:ready})
      else if(item===1534)u.blowReady=ready
      else u.frostbiteReady=ready
      const base=lastHitDamage(g,m)
      const {damage}=laneForecast(g,u,m,d)
      const {targets}=attackHits(g,u,m,d,()=>true)
      const projected=farmHits(g,m,targets.get(m)).reduce((sum,e)=>sum+e.damage,0)
      const name=[id,u.stacks,item,window].join(' ')
      assert.equal(damage>base,item!==1728&&window!=='miss',name)
      assert.ok(Math.abs(projected-damage)<1e-6,name)
      g.attack(u,m)
      for(let i=0;i<=at.at(-1);i++)g.tick(1/tickRate)
      assert.ok(Math.abs(m.max-m.hp-damage)<1e-6,name)
    }
  }
})

test('one Frostbite is shared across a group caught by the second spear pass',()=>{
  const {g,u,m,d,minion}=setup(538)
  const other=minion()
  u.gold=5000
  assert.ok(purchase(u,indexOf(1128)))
  Object.assign(u,{stacks:1,willUntil:5})
  const {at}=laneContacts(g,u,m,d)
  u.frostbiteReady=at[1]/tickRate
  const {targets}=attackHits(g,u,other,d,()=>true)
  const expected=[m,other].map(v=>{
    const hits=targets.get(v)
    return farmHits(g,v,hits).reduce((sum,e)=>sum+e.damage,0)
  })
  assert.ok(expected[0]>expected[1])
  g.attack(u,other)
  for(let i=0;i<=at.at(-1);i++)g.tick(1/tickRate)
  for(const [i,v] of [m,other].entries())assert.ok(Math.abs(v.max-v.hp-expected[i])<1e-6)
})

test('Last Hit chooses the spear recipient even when another soldier has less HP',()=>{
  const {g,u,m,d,minion}=setup(538),other=minion()
  u.gold=5000
  assert.ok(purchase(u,indexOf(1128)))
  Object.assign(u,{stacks:1,willUntil:5})
  u.frostbiteReady=laneContacts(g,u,m,d).at[1]/tickRate
  m.hp=660
  other.hp=590
  other.x-=1
  const before=JSON.stringify([u,m,other])
  assert.equal(lastHitHint(g,other),false)
  assert.equal(lastHitHint(g,m),true)
  assert.equal(g.auxiliaryTarget('minion'),m)
  g.input.hover=other
  assert.equal(g.auxiliaryTarget('minion'),other)
  g.input.hover=null
  assert.equal(JSON.stringify([u,m,other]),before)
  u.next=.8
  assert.equal(lastHitHint(g,other),false)
  u.next=0
  g.attack(u,g.auxiliaryTarget('minion',u.range,0))
  for(let i=0;i<26;i++)g.tick(1/tickRate)
  assert.equal(m.hp,0)
  assert.ok(other.hp>0)
})

test('all spear forms share item triggers and critical steps in visible contact order',()=>{
  for(const n of [1,2,3])for(const item of [1128,1234,1534,1728,1134,1133,1159,13310,1135]){
    const {g,u,m,minion}=setup(538),other=minion()
    // The earlier spawn receives the strip first. Wildfire travels
    // far enough to reach the nearer second spawn a tick earlier.
    if(n===3)m.x+=4
    other.x-=1.5
    u.gold=5000
    assert.ok(purchase(u,indexOf(item)))
    Object.assign(u,{stacks:n,willUntil:5,critCharge:50})
    if(item===1134||item===13310)armSword(u,0)
    if(item===1135)u.sparks=2
    const {at}=laneContacts(g,u,m,m.x-u.x)
    if(item===1128||item===1234)u.frostbiteReady=(at[1]||0)/tickRate
    const forecast=[m,other].map(v=>laneForecast(g,u,v,v.x-u.x).damage)
    g.attack(u,m)
    for(let i=0;i<=at.at(-1)+1;i++)g.tick(1/tickRate)
    for(const [i,v] of [m,other].entries())
      assert.ok(Math.abs(v.max-v.hp-forecast[i])<1e-6,[n,item,i,forecast[i],v.max-v.hp].join(' '))
  }
})

test('a fallen soldier cannot spend Frostbite or a critical step on later passes',()=>{
  for(const n of [1,2,3]){
    const {g,u,m,minion}=setup(538),other=minion()
    u.gold=8000
    assert.ok(purchase(u,indexOf(1128)))
    assert.ok(purchase(u,indexOf(1133)))
    Object.assign(u,{stacks:n,willUntil:5,critCharge:50})
    m.hp=1
    m.x-=1
    if(n===3)other.x+=4
    const d=other.x-u.x
    u.frostbiteReady=(laneContacts(g,u,m,m.x-u.x).at[1]||0)/tickRate
    const {damage}=laneForecast(g,u,other,d)
    const {at}=laneContacts(g,u,other,d)
    g.attack(u,other)
    for(let i=0;i<=at.at(-1)+1;i++)g.tick(1/tickRate)
    assert.equal(m.hp,0)
    assert.ok(Math.abs(other.max-other.hp-damage)<1e-6,[n,other.max-other.hp,damage].join(' '))
  }
})

test('a hidden, protected or off-axis bystander cannot take a forecasted Frostbite',()=>{
  const {g,u,m,d}=setup(538)
  u.gold=5000
  assert.ok(purchase(u,indexOf(1128)))
  Object.assign(u,{stacks:2,willUntil:5})
  const hit=()=>laneForecast(g,u,m,d).damage
  const full=hit(),enemy=g.heroes[5]
  Object.assign(enemy,{x:u.x+1,y:u.y,hp:5000,invulnerable:0,hiddenUntil:5})
  assert.ok(g.concealed(enemy,u.team))
  assert.equal(hit(),full)
  enemy.hiddenUntil=0
  enemy.immune=5
  assert.equal(hit(),full)
  enemy.immune=0
  assert.ok(hit()<full)
  enemy.y+=1.501
  assert.equal(hit(),full)
})

test('a piercing shot spends the weapon roll on the first visible minion it reaches',()=>{
  for(const hero of [110,112])for(const item of [1128,1234,1534,1728,1134,1133,1159,13310,1135]){
    const {g,u,m,d,minion}=setup(hero)
    // The aim target spawned first. Put the later spawn in front of it.
    const front=minion()
    front.x-=2
    u.gold=5000
    assert.ok(purchase(u,indexOf(item)))
    if(hero===112)u.barrage=true
    if(item===1134||item===13310)armSword(u,0)
    if(item===1135)u.sparks=2
    const {at}=laneContacts(g,u,m,d)
    const expected=[front,m].map(v=>laneForecast(g,u,v,v.x-u.x).damage)
    g.attack(u,m)
    for(let i=0;i<=at.at(-1)+1;i++)g.tick(1/tickRate)
    for(const [i,v] of [front,m].entries())
      assert.ok(Math.abs(v.max-v.hp-expected[i])<1e-6,[hero,item,i,expected[i],v.max-v.hp].join(' '))
  }
})

test('Frostbite can come ready between two feather contacts without another weapon roll',()=>{
  for(const late of [0,1]){
    const {g,u,m,d,minion}=setup(110),front=minion()
    front.x-=3
    u.gold=8000
    for(const item of [1728,1234])assert.ok(purchase(u,indexOf(item)))
    const end=laneContacts(g,u,m,d).at[0]
    assert.ok(laneContacts(g,u,front,d-3).at[0]<end)
    u.frostbiteReady=(end+late)/tickRate
    const damage=laneForecast(g,u,m,d).damage
    const {targets}=attackHits(g,u,m,d,()=>true)
    const projected=farmHits(g,m,targets.get(m)).reduce((s,e)=>s+e.damage,0)
    g.attack(u,m)
    for(let i=0;i<=end;i++)g.tick(1/tickRate)
    assert.ok(Math.abs(m.max-m.hp-damage)<1e-6)
    assert.ok(Math.abs(damage-projected)<1e-6)
  }
})

test('a tower can claim the kill between Strafe rounds with an item equipped',()=>{
  const {g,u,m,d,shoot,at,run}=burst(112,{barrage:true})
  u.gold=5000
  assert.ok(purchase(u,indexOf(1728)))
  const {at:rounds}=laneContacts(g,u,m,d)
  assert.equal(rounds.length,at.length)
  m.hp=500
  shoot(rounds[1]-1,2000)
  assert.equal(laneForecast(g,u,m,d).hp,0)
  assert.equal(lastHitHint(g,m),false)
  run()
  assert.equal(m.hp,0)
  assert.ok(!g.fx.some(f=>f.lastHit))
})

test('the last-hit window uses damage modifiers on the impact tick, including the ten-minute boundary',()=>{
  for(const id of [169,166,152])for(const buff of ['jungle','rageUntil','weakenedUntil','fearlessUntil']){
    const {g,u,m,d}=setup(id)
    if(id===152)u.hits=2
    const {at}=laneContacts(g,u,m,d)
    const boundary=at.at(-1)
    g.time=600-boundary/tickRate
    g.wave=Infinity
    if(buff==='jungle')u.jungle={tier:1}
    else Object.assign(u,{[buff]:600,weakness:.25,fearless:8})
    const initial=lastHitDamage(g,m)
    const {damage}=laneForecast(g,u,m,d)
    assert.notEqual(damage,initial,id+' '+buff)
    if(at.length===1){
      m.hp=(initial+damage)/2
      assert.equal(lastHitHint(g,m),damage>initial)
      m.hp=m.max
    }
    g.attack(u,m)
    for(let i=0;i<boundary;i++)g.tick(1/tickRate)
    assert.equal(g.time,600)
    assert.ok(Math.abs(m.max-m.hp-damage)<1e-6,id+' '+buff+' predicted '+damage+' dealt '+(m.max-m.hp))
  }
})

test('released arrows include one weapon hit after the shafts without consuming the live roll',()=>{
  for(const item of [1155,1126,1135,1134,1728])for(const enhanced of [false,true]){
    const {g,u,m,d}=setup(109)
    const ally=g.heroes.slice(1,5).find(a=>a.hero.id===169)
    Object.assign(ally,{x:m.x-5,y:m.y,gold:5000})
    assert.ok(purchase(ally,indexOf(item)))
    if(enhanced)Object.assign(ally,{chastise:3,chastiseUntil:5})
    if(item===1135)ally.sparks=2
    if(item===1134&&!enhanced)armSword(ally,g.time)
    if(item===1728)Object.assign(ally,{magic:350,excaliburUntil:5,excaliburStacks:2})
    m.baseDefense.resist=300
    g.attack(ally,m)
    const shot=g.shots.find(s=>s.u===ally)
    assert.equal(laneForecast(g,u,m,d).hp,m.max)
    for(let i=0;shot.launch&&i<20;i++)g.tick(1/tickRate)
    assert.equal(m.hp,m.max)
    assert.ok(!shot.launch)
    // A charge earned after release belongs to the next swing.
    if(item===1134&&enhanced)armSword(ally,g.time)
    const before=structuredClone(shot.roll)
    const forecast=laneForecast(g,u,m,d)
    assert.deepEqual(laneForecast(g,u,m,d),forecast)
    assert.deepEqual(shot.roll,before)
    for(let i=0;i<20;i++)g.tick(1/tickRate)
    assert.ok(shot.roll.used)
    assert.ok(Math.abs(m.hp-forecast.hp)<1e-6,item+' '+enhanced+' predicted '+forecast.hp+' actual '+m.hp)
  }
})

test('a lethal allied Precision hit moves the helmet and the actual press to a surviving minion',()=>{
  const {g,u,m,minion}=setup(109)
  const ally=g.heroes.slice(1,5).find(a=>a.hero.id===169)
  Object.assign(ally,{x:m.x-5,y:m.y,gold:5000})
  assert.ok(purchase(ally,indexOf(1155)))
  g.attack(ally,m)
  const shot=g.shots.find(s=>s.u===ally)
  for(let i=0;shot.launch&&i<20;i++)g.tick(1/tickRate)
  const other=minion()
  m.hp=shot.damage*defenseMultiplier(ally,m,g.time,false)+1
  other.hp=m.hp+1
  u.atk=500
  assert.equal(lastHitHint(g,m),false)
  assert.equal(g.auxiliaryTarget('minion')===other,true)
  assert.equal(lanePlan(g,u,m).target===other,true)
  g.input.attackMode='minion'
  assert.equal(g.attackTarget()===other,true)
  g.attack(u,g.attackTarget())
  for(let i=0;i<30;i++)g.tick(1/tickRate)
  assert.equal(m.hp,0)
  assert.equal(other.hp,0)
  assert.equal(g.fx.filter(f=>f.lastHit).length,1)
})

test('released icicles share one weapon hit in both the helmet and the interceptor forecast',()=>{
  for(const state of ['ready','spent','defeated','new life']){
    const {g,u,m,d}=setup(109)
    const ally=g.makeHero(heroes.find(h=>h.id===152),0,1)
    Object.assign(ally,{x:m.x-7,y:m.y,hits:2,gold:5000})
    g.heroes.push(ally)
    g.units.push(ally)
    assert.ok(purchase(ally,indexOf(1155)))
    g.attack(ally,m)
    for(let i=0;i<7;i++)g.tick(1/tickRate)
    const shots=g.shots.filter(s=>s.u===ally)
    assert.equal(shots.length,3)
    const roll=shots[0].roll
    assert.ok(roll&&shots.every(s=>s.roll===roll&&!s.launch))
    if(state==='spent')roll.used=true
    if(state==='defeated')Object.assign(ally,{hp:0,respawn:10})
    if(state==='new life')ally.life++
    const {hp}=laneForecast(g,u,m,d)
    const body={...m}
    const schedule=shotSchedule(g,u.team,new Map([[m,body]]))
    for(let i=1;i<=20;i++)advanceLaneShots(g,schedule,i,g.time+i/tickRate)
    assert.ok(Math.abs(body.hp-hp)<1e-6,state)
    assert.equal(!!roll.used,state==='spent')
    assert.equal(m.hp,m.max)
    for(let i=0;i<20;i++)g.tick(1/tickRate)
    assert.ok(Math.abs(m.hp-hp)<1e-6,state+' predicted '+hp+' actual '+m.hp)
  }
})

test('the helmet tracks delayed equipment damage from release through the last queued tick',()=>{
  for(const item of [1128,1234,1534])for(const kill of [true,false]){
    const {g,u,m,d,minion}=setup(109)
    const ally=g.heroes.slice(1,5).find(a=>a.hero.id===169)
    Object.assign(ally,{x:m.x-5,y:m.y,gold:5000})
    assert.ok(purchase(ally,indexOf(item)))
    Object.assign(m.baseDefense,{resist:420})
    const expected=lastHitDamage(g,m,ally)
    g.attack(ally,m)
    const shot=g.shots.find(s=>s.u===ally)
    const other=minion()
    m.hp=expected+(kill?-1:1)
    other.hp=m.hp+1
    const chosen=kill?other:m
    u.atk=800
    assert.ok(g.auxiliaryTarget('minion')===m)
    for(let i=0;i<20&&shot.launch;i++)g.tick(1/tickRate)
    const read=()=>{
      const projected=laneForecast(g,u,m,d)
      assert.ok(Math.abs(projected.hp-(kill?-1:1))<1e-6,item+' projected '+projected.hp)
      assert.equal(lastHitHint(g,m),!kill)
      assert.ok(g.auxiliaryTarget('minion')===chosen)
      assert.ok(lanePlan(g,u,m).target===chosen)
      g.input.attackMode='minion'
      assert.ok(g.attackTarget()===chosen)
    }
    const before=m.hp
    read()
    assert.equal(m.hp,before)
    assert.equal(ally.blowReady,undefined)
    assert.equal(ally.frostbiteReady,undefined)
    for(let i=0;i<20&&m.hp===before;i++)g.tick(1/tickRate)
    assert.ok(m.hp>0&&m.hp<before)
    // The arrow is gone. The follow-up is committed but has not landed.
    assert.ok(!g.shots.includes(shot))
    const queued=m.hp
    read()
    assert.equal(m.hp,queued)
    g.tick(1/tickRate)
    assert.ok(Math.abs(m.hp-(kill?0:1))<1e-6)
  }
})

test('a charged item keeps the committed amount after a sale but never follows either unit into a new life',()=>{
  for(const change of ['sale','source','target','teleport','retired']){
    const {g,u,m,d}=setup(109)
    const ally=g.heroes[1]
    ally.gold=5000
    assert.ok(purchase(ally,indexOf(1534)))
    Object.assign(ally,{x:52,y:50,hp:1000})
    g.hurt(ally,m,1)
    const damage=ally.max*.07*defenseMultiplier(ally,m,g.time,false,true)
    if(change==='sale')assert.ok(sell(ally,0))
    if(change==='source')ally.life++
    if(change==='target')m.life++
    if(change==='retired')ally.retired=true
    if(change==='teleport')m.teleportGuards=1
    const before=ally.hp,expected=m.hp-(change==='sale'?damage:0)
    const first=laneForecast(g,u,m,d)
    assert.deepEqual(laneForecast(g,u,m,d),first)
    assert.equal(ally.hp,before)
    assert.ok(Math.abs(first.hp-expected)<1e-6,change)
    g.tick(1/tickRate)
    assert.ok(Math.abs(m.hp-expected)<1e-6,change)
    if(change==='sale')assert.ok(Math.abs(ally.hp-before-damage/2)<1e-6)
  }
})

test('a released attack and the next attack cannot both collect the same cooldown',()=>{
  for(const item of [1128,1234,1534]){
    const {g,u,m,d}=setup(169)
    u.gold=5000
    assert.ok(purchase(u,indexOf(item)))
    g.attack(u,m)
    const shot=g.shots.find(s=>s.u===u)
    for(let i=0;shot.launch&&i<20;i++)g.tick(1/tickRate)
    const {hp,damage}=laneForecast(g,u,m,d)
    assert.ok(m.hp-hp>damage)
    for(let i=0;i<30;i++)g.tick(1/tickRate)
    assert.ok(Math.abs(m.hp-hp)<1e-6)
    g.attack(u,m)
    for(let i=0;i<24;i++)g.tick(1/tickRate)
    assert.ok(Math.abs(m.hp-hp+damage)<1e-6,item)
  }
})

test('a cooldown that ends between released icicles activates only once, even with the weapon roll spent',()=>{
  for(const item of [1128,1234,1534]){
    const {g,u,m,d}=setup(109)
    const ally=g.makeHero(heroes.find(h=>h.id===152),0,1)
    Object.assign(ally,{x:m.x-7,y:m.y,hits:2,gold:5000})
    g.heroes.push(ally)
    g.units.push(ally)
    assert.ok(purchase(ally,indexOf(item)))
    assert.ok(purchase(ally,indexOf(1155)))
    const key=item===1534?'blowReady':'frostbiteReady'
    const {at}=laneContacts(g,ally,m,7)
    ally[key]=at[1]/tickRate
    g.attack(ally,m)
    for(let i=0;i<=at[0];i++)g.tick(1/tickRate)
    assert.equal(ally[key],at[1]/tickRate)
    const shots=g.shots.filter(s=>s.u===ally)
    assert.equal(shots.length,2)
    assert.ok(shots.every(s=>!s.launch&&s.roll.used))
    const before=m.hp
    const {hp}=laneForecast(g,u,m,d)
    const body={...m}
    const schedule=shotSchedule(g,u.team,new Map([[m,body]]))
    for(let i=1;i<=12;i++)advanceLaneShots(g,schedule,i,g.time+i/tickRate)
    assert.ok(Math.abs(body.hp-hp)<1e-6)
    assert.equal(m.hp,before)
    assert.equal(ally[key],at[1]/tickRate)
    for(let i=0;i<12;i++)g.tick(1/tickRate)
    assert.ok(Math.abs(m.hp-hp)<1e-6,item+' predicted '+hp+' actual '+m.hp)
    assert.ok(ally[key]>g.time)
  }
})

test('each hero can secure a last hit with Reign on the tick after primary damage',()=>{
  for(const {id,name} of heroes){
    const {g,u,m,d}=setup(id)
    g.wave=Infinity
    const ordinary=laneForecast(g,u,m,d).damage
    m.hp=Math.ceil(ordinary)+40
    assert.equal(lastHitHint(g,m),false,name)
    Object.assign(u,{reign:90,boltReady:0})
    const before=[m.hp,u.boltReady,g.queue.length,g.seed]
    const first=laneContacts(g,u,m,d).at[0]
    assert.equal(lastHitHint(g,m),true,name)
    const forecast=laneForecast(g,u,m,d,1,undefined,1)
    assert.equal(forecast.finish,(first+2)/tickRate,name)
    assert.deepEqual([m.hp,u.boltReady,g.queue.length,g.seed],before)
    g.attack(u,m)
    for(let n=0;n<first;n++)g.tick(1/tickRate)
    assert.ok(m.hp>0,name)
    assert.equal(lastHitHint(g,m),false,name+' already has a bolt queued')
    g.tick(1/tickRate)
    assert.equal(m.hp,0,name)
    assert.ok(Math.abs(u.boltReady-(3+(first+1)/tickRate))<1e-8,name)
  }
})

test('an earlier allied shot can deny Reign but a homing shot tied with the discharge loses the race',()=>{
  for(const delta of [0,1,2]){
    const {g,u,m,d}=setup()
    g.wave=Infinity
    m.hp=190
    Object.assign(u,{reign:90,boltReady:0})
    const tower=g.defenses.find(a=>a.kind==='tower'&&a.team===u.team)
    const contact=laneContacts(g,u,m,d).at[0]
    g.shots.push({u:tower,v:m,life:m.life,x:m.x-contact-delta,y:50,speed:30,damage:500})
    const hit=laneForecast(g,u,m,d)
    assert.equal(hit.hp>0&&hit.hp<=hit.damage,delta>0)
    g.attack(u,m)
    for(let n=0;n<=contact;n++)g.tick(1/tickRate)
    assert.equal(m.hp,0)
    assert.equal(g.fx.some(f=>f.reign),delta>0)
  }
})

test('released icicles share one Reign cooldown with the projected follow-up attack',()=>{
  for(const ready of [0,1]){
    const {g,u,m,d}=setup(152)
    g.wave=Infinity
    Object.assign(u,{hits:2,reign:90})
    const {at}=laneContacts(g,u,m,d)
    u.boltReady=at[ready]/tickRate
    const first=laneForecast(g,u,m,d)
    g.attack(u,m)
    for(let n=0;n<7;n++)g.tick(1/tickRate)
    assert.equal(g.shots.filter(s=>s.u===u&&!s.launch).length,3)
    const next=laneForecast(g,u,m,d)
    assert.ok(Math.abs(next.hp-(m.hp-first.damage))<1e-6)
    const body={...m}
    const schedule=shotSchedule(g,u.team,new Map([[m,body]]))
    for(let i=1;i<=20;i++)advanceLaneShots(g,schedule,i,g.time+i/tickRate)
    assert.ok(Math.abs(body.hp-next.hp)<1e-6)
    for(let n=0;n<20;n++)g.tick(1/tickRate)
    assert.ok(Math.abs(m.hp-next.hp)<1e-6)
    assert.equal(u.boltReady,3+(at[ready]+1)/tickRate)
    assert.equal(next.damage,lastHitDamage(g,m))
  }
})

test('Last Hit accounts for Storm before each hero’s contact and leaves same-tick lightning until after the swing',()=>{
  for(const {id,name} of heroes)for(const offset of [-1,0]){
    const {g,u,m,d}=setup(id)
    g.wave=Infinity
    const first=laneContacts(g,u,m,d).at[0]
    assert.ok(first>1,name)
    const hp=m.hp
    Object.assign(u,{stormUntil:90,stormBolt:(first+offset)/tickRate})
    const preview=laneForecast(g,u,m,d)
    assert.equal(preview.hp,offset?hp-m.max*.2:hp,name)
    assert.equal(m.hp,hp)
    assert.equal(u.stormBolt,(first+offset)/tickRate)
    g.attack(u,m)
    for(let i=1;i<first;i++)g.tick(1/tickRate)
    assert.ok(Math.abs(preview.hp-m.hp)<1e-6,name)
    g.tick(1/tickRate)
    assert.ok(m.hp<hp-m.max*.2,name)
  }
})

test('Storm previews include allied true damage and respect guards, vision, expiry and cooldown',()=>{
  for(const mode of ['ally','expire','spent','guard','hidden']){
    const {g,u,m,d}=setup()
    const a=g.heroes.find(h=>h!==u&&h.team===u.team)
    Object.assign(a,{x:m.x-1,y:m.y,stormBolt:2/tickRate,stormUntil:mode==='expire'?2/tickRate:90})
    m.hp=m.max*.2
    if(mode==='spent')a.stormBolt=3
    if(mode==='guard')m.teleportGuards=1
    if(mode==='hidden')g.concealed=(e,team)=>e===m||Match.prototype.concealed.call(g,e,team)
    const expected=mode==='ally'?0:m.hp
    assert.equal(laneForecast(g,u,m,d).hp,expected,mode)
    g.tick(1/tickRate)
    g.tick(1/tickRate)
    assert.equal(m.hp,expected,mode)
  }
})

test('equipment damage can stop a draw on the release tick before the projectile pass',()=>{
  for(const tick of [14,15]){
    const {g,m,ally,bow,step}=crossfire(tick)
    bow.stun=1
    const u=g.heroes.find(h=>h.team===1)
    Object.assign(u,{x:56,y:50,weapons:new Set([1128]),nextShop:Infinity})
    g.shots.push({u,v:ally,x:ally.x,y:ally.y-tick/3,life:ally.life,speed:10,handX:0,damage:5})
    assert.equal(lastHitHint(g,m),tick===14)
    step(14)
    assert.ok(ally.hp>0)
    assert.equal(lastHitHint(g,m),tick===14)
    step(2)
    assert.equal(ally.hp,0)
    assert.equal(m.hp,tick===14?35:0)
  }
})

test('Crimson damage before a last hit changes both the button and bot target, a tied pulse follows the attack',()=>{
  for(const delta of [-1,0,1]){
    const {g,u,m,d,minion}=setup()
    const other=minion(),owner=g.heroes[1]
    const strike=laneContacts(g,u,m,d).at[0]
    const step=n=>{while(n-->0)g.tick(1/tickRate)}
    m.hp=20
    other.hp=45
    m.burn={owner,next:(strike+delta)/tickRate,left:1}
    const before={...m.burn}
    assert.equal(laneForecast(g,u,m,d).hp,delta<0?-15:20)
    assert.equal(lanePlan(g,u,m).target,delta<0?other:m)
    assert.equal(lastHitHint(g,m),delta>0)
    assert.equal(lastHitGuide(g).unit,delta>0?m:other)
    assert.equal(g.auxiliaryTarget('minion'),delta>0?m:other)
    assert.deepEqual(m.burn,before)
    g.attack(u,m)
    step(strike-1)
    assert.equal(m.hp,delta<0?0:20)
    step(1)
    assert.equal(m.hp,0)
  }
})

test('an archer can trade through a lethal burn on release but not a tick earlier',()=>{
  for(const tick of [14,15]){
    const {g,m,ally,bow,step}=crossfire(14)
    bow.stun=1
    const owner=g.heroes.find(h=>h.team===1)
    ally.burn={owner,next:tick/tickRate,left:1}
    assert.equal(lastHitHint(g,m),tick===14)
    assert.equal(ally.burn.left,1)
    step(15)
    assert.equal(ally.hp,0)
    assert.equal(m.hp,tick===14?35:0)
  }
})

test('a released basic can refresh a due Crimson pulse before a reserved arrow, a secondary cannot',()=>{
  for(const secondary of [false,true]){
    const {g,u,m,d}=setup(),a=g.heroes[1]
    g.wave=Infinity
    Object.assign(a,{x:50,y:51,crimson:2,level:10})
    m.hp=1500
    m.burn={owner:u,next:1/30,left:1}
    g.shots.push({u:a,v:m,x:m.x+1,y:m.y,handX:0,life:m.life,speed:30,damage:12,secondary})
    const forecast=laneForecast(g,u,m,d,30,undefined,1)
    assert.equal(m.burn.left,1)
    assert.equal(m.burn.owner,u)
    for(let i=0;i<30;i++)g.tick(1/tickRate)
    g.attack(u,m)
    const n=laneContacts(g,u,m,d).at[0]
    for(let i=1;i<n;i++)g.tick(1/tickRate)
    assert.equal(m.burn,null)
    assert.ok(Math.abs(forecast.hp-m.hp)<1e-7)
  }
})

test('a Crimson slow changes which side of the burn tick a homing arrow reaches',()=>{
  for(const secondary of [false,true]){
    const {g,u,m}=setup(),a=g.heroes[1],d=3.65
    Object.assign(a,{x:50,y:52,crimson:20})
    Object.assign(m,{x:u.x+d,speed:3.5,skin:'warrior1',moving:true,hp:5000,
      retaliation:{attacker:u,life:u.life,until:4},burn:{owner:a,next:7/tickRate,left:1}})
    g.wave=Infinity
    g.bot=(e,dt)=>{if(e===m)Match.prototype.bot.call(g,e,dt)}
    g.shots.push({u:a,v:m,x:m.x+1,y:m.y,speed:30,damage:1,handX:0,life:m.life,secondary})
    const before={...m.burn},forecast=laneForecast(g,u,m,d,0,undefined,1)
    assert.equal(m.chillStacks,undefined)
    assert.deepEqual(m.burn,before)
    const tick=secondary?7:8
    g.attack(u,m)
    for(let n=1;n<tick;n++)g.tick(1/tickRate)
    assert.ok(Math.abs(forecast.hp-m.hp)<1e-7,JSON.stringify([secondary,forecast.hp,m.hp]))
    g.tick(1/tickRate)
    assert.ok(m.hp<4900)
  }
})
