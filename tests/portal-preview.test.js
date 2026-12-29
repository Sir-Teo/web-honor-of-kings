import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {dist} from '../web/kits.js'
import {deployWave} from '../web/waves.js'
import {grantVanguard,summon} from '../web/shadow.js'
import {beginPortal,cancelTeleport,teleportLanding} from '../web/portal.js'
import {travelReadout} from '../web/travel-hud.js'
import {portalForecast,channelForecast,arrivalRisk} from '../web/portal-preview.js'

function scene(time=300){
  const g=new Match(heroes[0]),p=g.player
  g.time=time
  g.wave=Infinity
  p.common='teleport'
  g.defend=()=>{}
  g.bot=(u,dt)=>{if(!u.hero)Match.prototype.bot.call(g,u,dt)}
  const step=n=>{while(n-->0)g.tick(1/30)}
  const troops=()=>g.units.filter(u=>u.kind==='minion'&&!u.team)
  const openPortal=()=>{
    Object.assign(p,g.sprite.spawn)
    Object.assign(g.sprite,{hp:0,deadUntil:g.time+60})
    Object.assign(g.portal,{open:true,owner:p})
  }
  return {g,p,step,troops,openPortal}
}

for(const spell of [false,true]){
  const name=spell?'Teleport':'Lane portal'
  test(name+' follows the selected file, side lane turns, speed ramp, stun and expiring slows',()=>{
    for(const time of [10,586,1064]){
      const {g,p,step,troops}=scene(time)
      for(let lane=0;lane<3;lane++)deployWave(g,0,lane)
      step(time===10?55:390)
      const wave=troops()
      Object.assign(wave[0],{stun:g.time+.4,siegeSlow:g.time+1.2,siegeSpeed:.4})
      const plans=wave.map(m=>portalForecast(g,m,spell))
      step(spell?60:90)
      for(const [i,m] of wave.entries()){
        assert.ok(dist(m,plans[i].target)<1e-7,m.skin+' '+time)
        assert.ok(dist(plans[i].point,spell?teleportLanding(p,m):m)<1e-7)
      }
    }
  })

  test(name+' reports tower danger before the wave enters range and reaches its predicted landing',()=>{
    const {g,p,step,troops,openPortal}=scene()
    deployWave(g,0,1)
    step(450)
    if(!spell)openPortal()
    const m=troops()[0],plan=portalForecast(g,m,spell)
    assert.ok(dist(m,plan.defense)>plan.defense.range)
    assert.equal(arrivalRisk(plan),'Tower range')
    assert.ok(spell?g.useCommon(p,{destination:m}):beginPortal(g,p,m))
    for(let n=0;n<(spell?60:90);n++){
      const live=channelForecast(g)
      assert.equal(live,channelForecast(g))
      assert.ok(dist(live.point,plan.point)<1e-7)
      step(1)
    }
    assert.equal(channelForecast(g),undefined)
    assert.equal(p.teleportedAt,g.time)
    assert.ok(dist(plan.point,p)<1e-7)
  })
}

test('the forecast stops to fight a visible wave and never spends a swing or pops a live route',()=>{
  const {g,step,troops}=scene()
  g.spawnWave()
  step(390)
  g.scout(g.player,{x:50,y:50},100,10)
  const wave=troops().filter(m=>m.lane===1)
  const routes=wave.map(m=>m.route?.slice())
  const initial=wave.map(m=>[m.x,m.y,m.step,m.bend,m.next,m.runDistance])
  const {seed}=g,plans=wave.map(m=>portalForecast(g,m,true))
  assert.equal(g.seed,seed)
  assert.deepEqual(wave.map(m=>m.route?.slice()),routes)
  assert.deepEqual(wave.map(m=>[m.x,m.y,m.step,m.bend,m.next,m.runDistance]),initial)
  assert.equal(g.shots.length,0)
  step(60)
  assert.ok(wave.some(m=>m.attackAt))
  for(const [i,m] of wave.entries())assert.ok(dist(m,plans[i].target)<1e-7)
})

test('a hidden hero or wave cannot block the estimate, even on a future map cell',()=>{
  const {g,p,step,troops}=scene()
  deployWave(g,0,1)
  step(390)
  const m=troops()[0],e=g.heroes[5]
  const before=portalForecast(g,m,false)
  assert.ok(before.fog)
  Object.assign(e,before.point,{hiddenUntil:g.time+10})
  const other=g.add(1,'minion',before.point,3000,50,4)
  other.lane=1
  other.stun=g.time+5
  assert.ok(g.concealed(e,p.team)&&g.concealed(other,p.team))
  assert.deepEqual(portalForecast(g,m,false),before)
  g.scout(p,before.point,6,5)
  const seen=portalForecast(g,m,false)
  assert.ok(!seen.fog)
  assert.equal(seen.nearby,0)
  e.revealed=g.time+1
  assert.equal(portalForecast(g,m,false).nearby,1)
  assert.ok(dist(seen.point,before.point)>2)
})

test('Shadow Vanguard projection follows the flight and stop without sweeping the live map',()=>{
  const {g,p,step,troops}=scene()
  grantVanguard(g,p)
  assert.ok(summon(g,p,1))
  const dragon=troops()[0],path=g.paths[0]
  const before=structuredClone(path.points)
  const enemy=g.add(1,'minion',dragon,3000,50,4)
  enemy.lane=1
  const flight=portalForecast(g,dragon,true)
  assert.ok(!flight.fog)
  assert.deepEqual(path.points,before)
  assert.equal(dragon.flight.struck.size,0)
  assert.equal(enemy.hp,3000)
  step(60)
  assert.equal(enemy.hp,0)
  assert.ok(dist(flight.target,dragon)<1e-7)
  const landing=portalForecast(g,dragon,true)
  assert.ok(landing.fog)
  step(60)
  assert.ok(!dragon.flight)
  assert.ok(dist(landing.target,dragon)<1e-7)
})

test('new control updates a live estimate and cancellation, replay and spectating clear it',()=>{
  const {g,p,step,troops}=scene()
  deployWave(g,0,2)
  const m=troops()[0]
  assert.ok(g.useCommon(p,{destination:m}))
  const start=channelForecast(g)
  m.stun=g.time+4
  step(1)
  const after=channelForecast(g)
  assert.ok(dist(start.point,after.point)>5)
  assert.equal(dist(after.target,m),0)
  for(const key of ['replay','botPlayer']){
    g[key]=true
    assert.equal(channelForecast(g),undefined)
    g[key]=false
  }
  cancelTeleport(p)
  assert.equal(channelForecast(g),undefined)
  assert.equal(m.teleportGuards,0)
})

test('a portal closing on the arrival tick takes priority over the estimated landing',()=>{
  for(const time of [90,597]){
    const {g,p,openPortal,step}=scene(time)
    openPortal()
    if(time===90)g.sprite.deadUntil=93
    const d=g.defenses.find(v=>!v.team&&v.tier===1)
    assert.ok(!portalForecast(g,d,true).closes)
    const plan=portalForecast(g,d,false)
    assert.equal(arrivalRisk(plan),'Portal closes before arrival')
    assert.ok(beginPortal(g,p,d))
    step(90)
    assert.ok(!g.portal.open&&!g.portal.channel)
    assert.equal(p.teleportedAt,undefined)
  }
})

function underFire(dir=1,tower=true){
  const state=scene(60),{g,openPortal}=state
  openPortal()
  const d=g.defenses.find(a=>a.team&&a.tier===3&&a.lane===1)
  Object.assign(d,{x:55,y:47,atk:510})
  const m=Object.assign(g.add(0,'minion',{x:51,y:47},450,20,1.2),{
    lane:1,step:5,skin:'warrior0',speed:3.5,moving:true,next:100
  })
  const attacker=g.heroes.find(v=>v.team===d.team)
  Object.assign(attacker,{x:m.x+dir*5,y:m.y,revealed:100})
  m.retaliation={attacker,life:attacker.life,until:g.time+2}
  if(tower)g.attack(d,m)
  return {...state,m,d,shot:g.shots[0]}
}

test('a visible charged bolt can cost the lane portal its moving target, while Teleport guards it',()=>{
  for(const dir of [-1,1])for(const spell of [false,true]){
    const {g,p,m,step,shot}=underFire(dir)
    const before={...shot},start={...m},seed=g.seed
    const plan=portalForecast(g,m,spell)
    assert.deepEqual(shot,before)
    assert.deepEqual(m,start)
    assert.equal(g.seed,seed)
    assert.ok(spell?g.useCommon(p,{destination:m}):beginPortal(g,p,m))
    if(spell){
      assert.ok(plan.point&&!plan.lostAt)
      assert.equal(travelReadout(g).state,'active')
      step(60)
      assert.equal(m.hp,m.max)
      assert.ok(dist(plan.point,p)<1e-7)
    }else{
      const ticks=dir===1?14:22
      assert.equal(plan.lostAt,60+ticks/30)
      assert.equal(plan.point,null)
      assert.equal(arrivalRisk(plan),'Minion may fall before arrival')
      for(let i=1;i<=ticks;i++){
        assert.equal(channelForecast(g).lostAt,plan.lostAt)
        assert.equal(travelReadout(g).state,'danger')
        step(1)
      }
      assert.equal(m.hp,0)
      assert.equal(g.time,plan.lostAt)
      assert.equal(travelReadout(g).text,'Portal · Target lost')
      assert.equal(g.portal.ready,0)
    }
  }
})

test('portal loss respects sight, stale projectiles, closure and same-tick warning settings',()=>{
  const {g,p,m,shot}=underFire()
  const forecast=()=>portalForecast(g,m,false)
  const x=shot.x
  shot.x=80
  assert.ok(forecast().point)
  shot.x=x
  shot.life++
  assert.ok(forecast().point)
  shot.life--
  shot.expires=g.time+.3
  assert.ok(forecast().point)
  delete shot.expires
  g.sprite.deadUntil=g.time+.4
  assert.equal(arrivalRisk(forecast()),'Portal closes before arrival')
  g.sprite.deadUntil=g.time+2
  assert.equal(arrivalRisk(forecast()),'Minion may fall before arrival')
  g.sprite.deadUntil=g.time+60
  assert.ok(beginPortal(g,p,m))
  assert.equal(travelReadout(g).state,'danger')
  g.settings.shotWarnings=false
  assert.ok(channelForecast(g).point)
  assert.equal(travelReadout(g).state,'active')
  g.settings.shotWarnings=true
  assert.equal(travelReadout(g).state,'danger')
})

test('the portal counts crystal crossfire on its final tick, through the last tick of an allied guard',()=>{
  for(const tick of [60,61,90,91]){
    const {g,p,m,shot,step}=underFire()
    m.stun=65
    shot.damage=250
    const ally=g.heroes[1]
    ally.common='teleport'
    if(tick<=61)assert.ok(g.useCommon(ally,{destination:m}))
    else m.hp=550
    const base=g.bases[1]
    g.shots.push({u:base,v:m,life:m.life,x:m.x+4,y:m.y,speed:30,damage:480,flyAt:60+(tick-4)/30})
    const lost=tick===61||tick===90
    assert.ok(beginPortal(g,p,m))
    const plan=channelForecast(g)
    assert.equal(plan.lostAt,lost?60+tick/30:undefined)
    step(90)
    assert.equal(p.teleportedAt,lost?undefined:63)
    assert.equal(m.hp,plan.hp)
    assert.equal(m.hp===0,lost)
    if(!lost)assert.equal(dist(p,plan.point),0)
  }
})

function laneAttack(type,dir=1){
  const state=underFire(dir,false),{g,m}=state
  const close=type==='warrior'||type==='super'
  const enemy=Object.assign(g.add(1,'minion',{x:m.x+(close?1.4:4),y:m.y},2000,400,close?2.2:6),{
    lane:1,step:4,skin:type+'1',speed:3.5,siege:['cannon','ballista','siege'].includes(type)
  })
  g.attack(enemy,m)
  enemy.next=100
  return {...state,enemy,shot:g.shots[0]}
}

test('lane portal follows each lane weapon through draw, release, pursuit and a missed melee swing',()=>{
  for(const type of ['warrior','super','archer','wizard','cannon','ballista','siege','vanguard']){
    for(const dir of [1,-1]){
      const {g,p,m,enemy,shot,step}=laneAttack(type,dir)
      const before={...shot},pose={...enemy},target={...m}
      const plan=portalForecast(g,m,false)
      const miss=type==='warrior'&&dir<0
      assert.equal(!!plan.lostAt,!miss,type+' '+dir)
      assert.ok(portalForecast(g,m,true).point)
      assert.deepEqual(shot,before)
      assert.deepEqual(enemy,pose)
      assert.deepEqual(m,target)
      assert.ok(beginPortal(g,p,m))
      while(g.portal.channel){
        assert.equal(channelForecast(g).lostAt,plan.lostAt,type+' '+dir+' '+g.time)
        step(1)
      }
      if(miss){
        assert.ok(enemy.interrupted)
        assert.equal(p.teleportedAt,63)
        assert.ok(dist(plan.point,p)<1e-7)
      }else{
        assert.equal(m.hp,0)
        assert.equal(g.time,plan.lostAt)
        assert.equal(g.travelHint.reason,'Target lost')
      }
    }
  }
})

test('an interrupted draw is safe, but a visible released arrow survives its shooter',()=>{
  for(const released of [false,true]){
    const {g,p,m,enemy,shot,step}=laneAttack('archer',-1)
    assert.ok(beginPortal(g,p,m))
    const deadline=channelForecast(g).lostAt
    assert.ok(deadline)
    if(released){
      while(enemy.windup)step(1)
      enemy.hp=0
    }else enemy.stun=g.time+1
    step(1)
    assert.equal(g.shots.includes(shot),released)
    assert.equal(channelForecast(g).lostAt,released?deadline:undefined)
    assert.equal(travelReadout(g).state,released?'danger':'active')
    step(30)
    assert.equal(!m.hp,released)
  }
})

test('minion damage respects armor and can combine with a tower bolt within the same channel',()=>{
  const {g,p,m,d,step}=laneAttack('archer',-1)
  m.baseDefense={armor:600}
  assert.ok(portalForecast(g,m,false).point)
  d.atk=230
  g.attack(d,m)
  const plan=portalForecast(g,m,false)
  assert.ok(plan.lostAt)
  assert.ok(beginPortal(g,p,m))
  step(22)
  assert.equal(m.hp,220)
  assert.equal(channelForecast(g).lostAt,plan.lostAt)
  step(7)
  assert.equal(g.time,plan.lostAt)
  assert.equal(g.travelHint.reason,'Target lost')
})

test('a hidden bow draw stays private and a detached arrow must be in team sight',()=>{
  const {g,m,enemy,shot,step}=laneAttack('archer',-1)
  const plan=()=>portalForecast(g,m,false)
  const x=enemy.x
  enemy.x=m.x+10
  enemy.range=12
  assert.ok(g.concealed(enemy,m.team))
  assert.ok(plan().point)
  enemy.x=x
  enemy.range=6
  const deadline=plan().lostAt
  assert.ok(deadline)
  while(enemy.windup)step(1)
  enemy.x=80
  assert.ok(g.concealed(enemy,m.team))
  assert.equal(plan().lostAt,deadline)
  const arrowX=shot.x
  shot.x=m.x+10
  assert.ok(plan().point)
  shot.x=arrowX
  assert.equal(plan().lostAt,deadline)
})

test('a visible ranged attack can close a portal landing after release, even when its caster falls',()=>{
  const {g,step}=scene()
  const m=Object.assign(g.add(0,'minion',{x:50,y:50},50,20,10),{lane:1,step:4,stun:g.time+5})
  const a=g.heroes.find(h=>h.team)
  Object.assign(a,{x:99,y:99,hp:0})
  const s={u:a,v:m,life:m.life,x:65,y:50,speed:30,damage:200,handX:0,hitRadius:1}
  g.shots.push(s)
  const lost=()=>portalForecast(g,m,false).lostAt
  assert.equal(lost(),undefined)
  s.x=55
  s.launch={}
  assert.equal(lost(),undefined)
  s.launch=null
  assert.equal(lost(),g.time+4/30)
  assert.equal(portalForecast(g,m,true).lostAt,undefined)
  g.settings.shotWarnings=false
  assert.equal(lost(),undefined)
  g.settings.shotWarnings=true
  assert.equal(m.hp,50)
  step(3)
  assert.equal(m.hp,50)
  step(1)
  assert.equal(m.hp,0)
})

test('a surviving portal minion slows on the impact tick of a visible icicle or Dryad arrow',()=>{
  for(const id of [152,174])for(const dir of [-1,1]){
    const {g,m,step}=underFire(dir,false)
    const a=m.retaliation.attacker
    Object.assign(a,g.makeHero(heroes.find(h=>h.id===id),1,1),{x:m.x+dir*5,y:m.y,nextShop:Infinity})
    m.retaliation.life=a.life
    const shot={u:a,v:m,life:m.life,x:m.x+dir*3,y:m.y,handX:0,hitRadius:1,
      speed:12,damage:45,ice:id===152,dryad:id===174}
    g.shots.push(shot)
    const before={...m}
    const preview=portalForecast(g,m,false,.8)
    const guarded=portalForecast(g,m,true,.8)
    assert.deepEqual(m,before)
    step(24)
    assert.ok(m.hp>0&&(m.frostEnd>g.time||m.dryadSlow>g.time))
    assert.equal(guarded.hp,before.hp)
    assert.equal(preview.hp,m.hp)
    assert.ok(dist(m,preview.target)<1e-7,JSON.stringify([id,dir,m.x,preview.target.x]))
    assert.ok(dist(m,guarded.target)>.01)
  }
})

function towerSiege(time=300){
  const match=scene(time),{g,openPortal}=match
  openPortal()
  const d=g.defenses.find(v=>!v.team&&v.tier===3&&v.lane===1)
  g.bot=()=>{}
  g.defend=v=>{if(v===d)Match.prototype.defend.call(g,v)}
  d.next=Infinity
  function attack(skin='archer1',power=400,gap=4){
    const m=g.add(1,'minion',{x:d.x+gap,y:d.y},2000,power,6)
    Object.assign(m,{skin,lane:1,speed:3.5})
    g.attack(m,d)
    return m
  }
  return {...match,d,attack}
}

test('the lane portal tracks a tower under fire from draw through the final released missile tick',()=>{
  for(const skin of ['warrior1','wizard1','archer1','ballista1','cannon1']){
    const {g,p,d,step,attack}=towerSiege()
    d.hp=300
    const m=attack(skin),shot=m.windup
    const plan=portalForecast(g,d,false)
    assert.equal(arrivalRisk(plan),'Tower may fall before arrival',skin)
    assert.equal(plan.hp,0)
    assert.equal(plan.point,null)
    assert.equal(shot,m.windup)
    assert.equal(d.hp,300)
    assert.ok(beginPortal(g,p,d))
    for(let n=0;g.portal.channel&&n<90;n++){
      assert.equal(channelForecast(g).lostAt,plan.lostAt,skin)
      assert.match(travelReadout(g).text,/Tower falls in /)
      step(1)
    }
    assert.equal(g.time,plan.lostAt,skin)
    assert.equal(d.hp,0)
    assert.equal(travelReadout(g).text,'Portal · Target lost')
    assert.equal(g.portal.ready,0)
  }
})

test('tower travel applies the plate earned by the first hit to the next shot without changing live shields',()=>{
  for(const time of [200,240]){
    const {g,d,step,attack}=towerSiege(time)
    d.hp=5700
    attack()
    attack('cannon1')
    const plan=portalForecast(g,d,false)
    assert.equal(plan.hp,time===200?5300:4900)
    assert.equal(d.shield,0)
    assert.equal(d.plates,0)
    assert.equal(d.hp,5700)
    step(50)
    assert.equal(d.hp,plan.hp)
    assert.equal(d.plates,time===200?1:0)
  }
})

test('a tower preview ignores protected, canceled and out-of-window impacts and respects the warnings setting',()=>{
  const {g,d,p,step,attack}=towerSiege()
  d.hp=60
  const m=attack()
  assert.equal(portalForecast(g,d,true).hp,60)
  assert.equal(portalForecast(g,d,false,1/30).hp,60)
  g.settings.shotWarnings=false
  assert.equal(portalForecast(g,d,false).hp,60)
  g.settings.shotWarnings=true
  const guard=g.heroes[1]
  guard.common='teleport'
  assert.ok(g.useCommon(guard,{destination:d}))
  assert.equal(portalForecast(g,d,false).hp,60)
  cancelTeleport(guard)
  assert.equal(portalForecast(g,d,false).hp,0)
  m.stun=g.time+1
  assert.equal(portalForecast(g,d,false).hp,60)
  assert.ok(beginPortal(g,p,d))
  step(90)
  assert.equal(p.teleportedAt,g.time)
  assert.equal(d.hp,60)
})

test('an unsupported hero arrow warns only while its flight is visible, with or without its shooter',()=>{
  const {g,d,step}=towerSiege()
  const u=g.heroes.find(h=>h.team&&h.hero.range>4)
  const s={u,v:d,x:u.x,y:u.y,handX:0,handY:0,speed:100,damage:400,life:d.life}
  g.shots.push(s)
  assert.equal(portalForecast(g,d,false).hp,d.max)
  Object.assign(s,{x:d.x+1,y:d.y})
  const plan=portalForecast(g,d,false)
  assert.equal(plan.hp,d.max-180)
  step(1)
  assert.equal(d.hp,plan.hp)
})

test('visible lightning bolts hit the selected tower or minion, with bonus damage only on troops',()=>{
  for(const target of ['tower','minion','enhanced']){
    const {g,d,step}=towerSiege()
    const u=g.makeHero(heroes.find(h=>h.id===537),1,1)
    g.heroes.push(u)
    g.units.push(u)
    Object.assign(u,{x:d.x+6,y:d.y,thunderHit:target==='minion'?0:g.time+5})
    const v=target==='tower'?d:Object.assign(g.add(0,'minion',d,2000,0,0),{lane:1,stun:g.time+5})
    if(v===d)d.hp=25
    g.attack(u,v)
    assert.equal(portalForecast(g,v,false).hp,v.hp)
    for(let n=0;n<30&&u.thunderWindup;n++)step(1)
    const bolt=g.shots.find(s=>s.u===u)
    assert.ok(bolt?.thunder)
    assert.equal(!!bolt.enhanced,target==='enhanced')
    const plan=portalForecast(g,v,false)
    assert.ok(plan.hp<v.hp)
    if(v===d)assert.equal(plan.hp,0)
    step(15)
    assert.equal(plan.hp,v.hp)
  }
})

test('moving a hidden archer across a jungle boundary cannot change the public HP estimate',()=>{
  const {g,d}=towerSiege(155)
  const u=g.heroes.find(h=>h.team&&h.hero.range>4)
  const m=Object.assign(g.add(0,'minion',d,1200,0,0),{lane:1,stun:g.time+5})
  for(const v of [d,m]){
    g.shots=[{u,v,x:v.x+1,y:v.y,handX:0,handY:0,speed:100,damage:400,life:v.life}]
    const estimates=[[1,1],[12,36]].map(([x,y])=>{
      Object.assign(u,{x,y})
      assert.ok(g.concealed(u,v.team))
      return portalForecast(g,v,false).hp
    })
    assert.ok(estimates[0]<v.hp)
    assert.equal(estimates[0],estimates[1])
  }
})

test('a tower hit on the final channel tick cancels travel, one tick later permits landing',()=>{
  for(const flight of [3,4]){
    const {g,p,d,step}=towerSiege()
    d.hp=25
    assert.ok(beginPortal(g,p,d))
    step(87)
    const u=g.heroes.find(h=>h.team&&h.hero.range>4)
    g.shots.push({u,v:d,x:d.x+flight,y:d.y,handX:0,handY:0,speed:30,damage:400,life:d.life})
    assert.equal(travelReadout(g).text,flight===3?'Portal · 0.10s · Tower falls in 0.10s':'Portal · Mid tower · 0.10s')
    step(3)
    assert.equal(p.teleportedAt===g.time,flight===4)
    assert.equal(d.hp,flight===3?0:25)
  }
})

test('tower counterfire can cancel the draw or remove support from a released arrow',()=>{
  for(const lead of [0,15,16,17]){
    const {g,d,step}=towerSiege()
    d.hp=300
    const m=Object.assign(g.add(1,'minion',{x:d.x+6,y:d.y},50,400,6),{skin:'archer1',lane:1,speed:3.5})
    d.next=0
    g.attack(d,m)
    d.next=Infinity
    step(lead)
    g.attack(m,d)
    const shot=m.windup
    const plan=portalForecast(g,d,false)
    assert.ok(plan.point)
    assert.equal(m.windup,shot)
    assert.equal(m.hp,50)
    step(30)
    assert.equal(m.hp,0)
    assert.equal(d.hp,lead<=15?120:300)
    assert.equal(plan.hp,d.hp)
  }
})
