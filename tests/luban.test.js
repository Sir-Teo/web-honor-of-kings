import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {advanceLuban,barrageReady,barrageShape,bombFlight,strafeFrame} from '../web/luban.js'
import {directionalAttack,queuedAttack} from '../web/targeting.js'
import {laneContacts,lastHitHint} from '../web/lane-impact.js'
import {lastHitDamage} from '../web/strikes.js'
import {passiveDetails} from '../web/passive-details.js'
import {muzzles} from '../web/assets/shot-origins.js'
import {clearSlows} from '../web/traits.js'
import {shape} from '../web/aim.js'
import {statusList} from '../web/status-list.js'
import {mapSkill,castInstructions} from '../web/match-keys.js'

const east={x:1,y:0}
function setup(){
  const g=new Match(heroes.find(h=>h.id===112)),u=g.player
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:40,y:50,ranks:[1,1,1]})
  const e=g.heroes[5],other=g.heroes[6]
  // Remove randomized hero defenses so the damage values are reproducible.
  for(const h of [e,other])Object.assign(h,{hero:heroes[2],x:60,y:50,hp:4000,max:5000,shield:0})
  other.x=80
  const advance=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,u,e,other,advance}
}

test('Shark Cannon passes minions, can be dodged and detonates on a late interceptor',()=>{
  const {g,u,e,other,advance}=setup()
  const m=g.add(1,'minion',{x:48,y:50},1000,0,0)
  assert.ok(g.cast(u,1,east))
  advance(6+10)
  assert.equal(g.rockets.length,1)
  assert.equal(m.hp,1000)
  assert.equal(e.hp,4000)
  e.y=54
  other.x=64
  advance(14)
  assert.equal(g.rockets.length,0)
  assert.equal(e.hp,4000)
  assert.equal(other.hp,3500)
  const impact=g.fx.find(f=>f.cannon)
  assert.equal(impact.r,2.5)
  assert.deepEqual(impact.p,{x:62.5,y:50})
  other.x+=5
  assert.equal(impact.p.x,62.5)
  assert.deepEqual(impact.mapHit,{team:u.team,x:61.5,y:50})
  advance(13)
  assert.ok(!g.fx.includes(impact))
})

test('Shark Cannon splash uses each enemy’s missing HP before physical damage',()=>{
  const {g,u,e,other,advance}=setup()
  u.ranks[1]=6
  u.bonus={attack:100}
  Object.assign(other,{x:61,hp:3000,immune:10})
  g.cast(u,1,east)
  advance(6+20)
  assert.equal(e.hp,4000-1025-100)
  assert.equal(other.hp,3000-200)
})

test('Point blank cannon pushes away front attackers, leaving immune and rear units alone',()=>{
  const {g,u,e,other,advance}=setup()
  Object.assign(u,{x:50,y:50})
  Object.assign(e,{x:51})
  Object.assign(other,{x:52,indomitable:5})
  const behind=g.add(1,'minion',{x:49,y:50},1000,0,0)
  g.cast(u,1,east)
  advance(5)
  assert.equal(e.x,51)
  advance(1)
  assert.ok(e.x>51)
  assert.equal(other.x,52)
  assert.equal(behind.x,49)
})

test('Grenade delays damage, reveals and applies a removable rank-scaled slow',()=>{
  const {g,u,e,advance}=setup()
  u.ranks[0]=6
  u.bonus={attack:100}
  e.x=46
  g.cast(u,0,{...east,distance:6})
  advance(17)
  assert.equal(e.hp,4000)
  advance(1)
  assert.equal(e.hp,4000-1040-120)
  assert.equal(e.grenadeRate,.5)
  assert.ok(e.revealed>2&&e.grenadeSlow>2)
  clearSlows(e)
  assert.equal(e.grenadeSlow,0)
  assert.ok(e.revealed>2)
})

test('the flight path, sight radius and countdown follow the same cast in any direction',()=>{
  const {g,u,advance}=setup()
  const spec=shape(u.hero,2)
  assert.ok(mapSkill(112,2))
  assert.ok(!mapSkill(112,0))
  assert.match(castInstructions({clickCast:true},112,2,'C'),/Press C to aim on field or minimap/)
  assert.ok(g.cast(u,2,{x:.6,y:-.8}))
  const ship=g.airships[0],status=()=>statusList(g).find(x=>x.key==='airSupport')
  const d=()=>Math.hypot(ship.x-40,ship.y-50)
  assert.ok(Math.abs(d()-spec.offset)<.001)
  assert.equal(ship.range,spec.width)
  assert.equal(status().end,ship.until)
  assert.equal(status().label,'Air Support 14s')
  u.x=80;u.y=20
  advance(211)
  assert.ok(Math.abs(d()-(spec.offset+spec.reach)/2)<.1)
  assert.equal(status().label,'Air Support 7s')
  advance(208)
  assert.ok(Math.abs(d()-spec.reach)<.1)
  advance(2)
  assert.equal(status(),undefined)
  assert.ok(!g.scouts.includes(ship.sight))
})

test('Air Support scans on the same tick at every cast phase and keeps scouting after the last scan',()=>{
  for(let phase=0;phase<30;phase++){
    const {g,u,e,other}=setup()
    e.hp=e.max=other.hp=other.max=50000
    g.time=phase/30
    assert.ok(g.cast(u,2,east))
    const ship=g.airships[0]
    const status=()=>statusList(g).find(x=>x.key==='airSupport')
    assert.match(status().detail,/Scanning · 19 scans left/)
    // Follow the center so each scan has a target. Record actual bomb
    // warnings independently of the timer in the status panel.
    const scans=[]
    for(let tick=1;tick<=420;tick++){
      g.time=(phase+tick)/30
      e.x=other.x=ship.x
      const previous=g.bombs.at(-1)
      advanceLuban(g,1/30)
      if(g.bombs.length&&g.bombs.at(-1)!==previous)scans.push(tick)
      if(tick===22)assert.match(status().detail,/Next scan in 0.03s · 18 scans left/)
      if(tick===404)assert.match(status().detail,/Next scan in 0.03s · 1 scan left\./)
      if(tick===405){
        assert.match(status().detail,/No more scans/)
        assert.ok(g.bombs.length)
      }
      if(tick===419)assert.equal(status().label,'Air Support 1s')
    }
    assert.deepEqual(scans,[1,23,45,68,90,113,135,158,180,203,225,248,270,293,315,338,360,383,405])
    assert.equal(g.airships.length,0)
    assert.equal(status(),undefined)
  }
})

test('Air Support samples sight independently of target searches and aircraft movement',()=>{
  const {g,u,advance}=setup()
  g.cast(u,2,east)
  const [scout]=g.scouts,[ship]=g.airships
  for(let tick=1;tick<420;tick++){
    advance(1)
    const sampled=Math.ceil(Math.floor(tick/7.5)*7.5)
    assert.ok(Math.abs(scout.x-(41.5+.05*sampled))<1e-8)
    assert.ok(Math.abs(ship.x-(41.5+.05*tick))<1e-8)
    assert.equal(scout.until,ship.until)
  }
  advance(1)
  assert.equal(g.scouts.length,0)
})

test('Air Support skips repeat marks even when the first bomb misses and expires at 14s',()=>{
  const {g,u,e,advance}=setup()
  u.ranks[2]=3
  e.x=45
  g.cast(u,2,east)
  assert.equal(u.cd[2],20)
  advance(2)
  const scout=g.scouts[0]
  assert.equal(scout.x,41.5)
  assert.equal(g.bombs.length,1)
  e.x=47
  advance(21)
  assert.equal(e.hp,4000)
  assert.ok(scout.x>42.5)
  assert.equal(g.bombs.length,0)
  advance(42)
  assert.equal(e.hp,4000)
  advance(1)
  assert.equal(e.hp,2960)
  assert.equal(e.bombRate,.5)
  assert.ok(e.bombSlow>g.time)
  advance(375)
  assert.equal(g.airships.length,0)
  assert.equal(g.scouts.length,0)
})

test('forced displacement keeps the damage lane and pins each muzzle on the corresponding launch',()=>{
  for(const speed of [0,150]){
    const {g,u,e,other,advance}=setup()
    u.barrage=true
    u.bonus.speed=speed
    e.x=47
    Object.assign(other,{x:47,y:52})
    g.attack(u,e)
    const {busy,next}=u
    const rate=1.1+speed/100
    assert.ok(Math.abs(next-1.7/rate)<1e-8)
    let count=0,previous=0,hits=0
    for(let i=0;i<Math.ceil((1.1/rate+5/60)*30);i++){
      u.y=50+i*.2
      const before=e.hp
      advance(1)
      const frame=strafeFrame(u,g.time,g.time+1/60)
      assert.ok(frame>=previous)
      previous=frame
      assert.equal(other.hp,4000)
      assert.deepEqual([u.busy,u.next],[busy,next])
      if(e.hp!==before)hits++
      if(u.swingMotion.fired!==g.time)continue
      assert.equal(i+1,Math.ceil([.1,.6,1.1][count]/rate*30))
      const cue=[6,24,43][count++]
      const [sample,,forward,side,h]=muzzles.find(([frame])=>frame===cue)
      assert.equal(frame,sample)
      const flash=g.fx.find(f=>f.strafe)
      assert.deepEqual(flash.p,{x:40,y:50})
      assert.deepEqual(flash.end,{x:50,y:50})
      assert.deepEqual(flash.strafe,{x:u.x+forward,y:u.y-side,height:h+.08,flight:8/60})
    }
    assert.equal(count,3)
    assert.equal(hits,3)
    if(speed){
      advance(Math.ceil((next-g.time)*30))
      assert.ok(g.time>u.next)
      g.attack(u,e)
      assert.equal(u.attackAt,g.time)
      assert.equal(u.swingMotion.strafe,undefined)
    }
  }
})

test('Suppressive Fire waits for the gun, snapshots the lane and checks each pulse independently',()=>{
  const {g,u,e,other,advance}=setup()
  u.barrage=true
  e.x=47
  other.x=50
  other.y=52
  g.attack(u,e)
  const lane=g.fx.find(f=>f.kind==='strafeLane')
  assert.deepEqual(lane.end,{x:50,y:50})
  assert.equal(lane.r,1)
  assert.equal(u.swingMotion.contact,u.attackAt+1.1/1.1)
  u.face={x:0,y:1}
  advance(1)
  assert.equal(e.hp,4000)
  assert.ok(!g.fx.some(f=>f.strafe))
  advance(2)
  assert.equal(e.hp,4000)
  assert.equal(g.strafes.length,1)
  advance(3)
  const damage=4000-e.hp
  assert.ok(damage>0)
  assert.deepEqual(g.fx.find(f=>f.strafe).end,lane.end)
  advance(2)
  e.y=52;other.y=50
  advance(13)
  assert.equal(e.hp,4000-damage)
  assert.equal(other.hp,4000-damage)
  u.stun=g.time+1
  advance(12)
  assert.equal(other.hp,4000-damage)
  assert.ok(!g.fx.some(f=>f.strafe||f.kind==='strafeLane'))
})

test('base-speed A5B1 sweeps the default lane once per round and stops at ten units',()=>{
  const {g,u,e,other,advance}=setup()
  Object.assign(u,{baseSpeed:0,barrage:true})
  Object.assign(e,{x:50,y:50})
  Object.assign(other,{x:45,y:51.001})
  const close=g.add(1,'minion',{x:42,y:50},3000,0,0)
  const corner=g.add(1,'minion',{x:50,y:51},3000,0,0)
  const beyond=g.add(1,'minion',{x:50.001,y:50},3000,0,0)
  const contacts=new Map()
  g.hurt=(source,target)=>{
    if(!contacts.has(target))contacts.set(target,[])
    contacts.get(target).push(Math.round(g.time*30))
  }
  g.attack(u,e)
  assert.equal(u.next,1.7)
  advance(51)
  assert.deepEqual(contacts.get(close),[3,18,33])
  assert.deepEqual(contacts.get(e),[7,22,37])
  assert.deepEqual(contacts.get(corner),contacts.get(e))
  assert.equal(contacts.has(other)||contacts.has(beyond),false)
  assert.equal(g.strafes.length,0)
})

test('sidestepping after release dodges the shot even if its caster cancels the channel',()=>{
  const {g,u,e,other,advance}=setup()
  u.barrage=true
  e.x=50
  other.x=49
  g.attack(u,e)
  advance(3)
  assert.equal(g.strafes.length,1)
  e.y+=1.1
  g.input.move.y=1
  advance(1)
  assert.equal(u.swingMotion,null)
  assert.equal(other.hp,4000)
  advance(35)
  assert.equal(e.hp,4000)
  assert.equal(other.hp,4000-295)
  assert.equal(g.strafes.length,0)
})

test('Suppressive Fire scales each non-hero hit in the skill panel, forecast and actual burst',()=>{
  for(const [level,base] of [[1,120],[2,128.5715],[8,180.0005],[15,240.001]]){
    const {g,u,advance}=setup()
    Object.assign(u,{level,atk:300,bonus:{attack:100},barrage:true})
    const m=g.add(1,'minion',{x:46,y:50},3000,0,0)
    const shot=base+150
    assert.ok(passiveDetails(u).includes(Math.round(shot)+' vs. minions'))
    assert.ok(Math.abs(lastHitDamage(g,m)-shot*3)<1e-8)
    g.attack(u,m)
    advance(5)
    assert.ok(Math.abs(m.hp-(m.max-shot))<1e-8)
    advance(30)
    assert.ok(Math.abs(m.hp-(m.max-3*shot))<1e-8)
  }
})

test('Luban starts a fresh attack sequence on the two-second boundary regardless of speed',()=>{
  for(const speed of [0,200]){
    const {g,u,e,advance}=setup()
    const badge=()=>statusList(g).find(s=>s.key==='barrage').label
    u.bonus.speed=speed
    e.x=46
    g.attack(u,e)
    assert.equal(u.action,'Atk1')
    assert.equal(u.hits||0,0)
    advance(7)
    assert.equal(u.hits,1)
    assert.equal(u.barrageUntil,2)
    advance(52)
    assert.equal(badge(),'Barrage 1/4 · 1s')
    advance(1)
    assert.equal(badge(),'Barrage 0/4')
    g.attack(u,e)
    assert.equal(u.action,'Atk1')
  }
})

test('the barrage guide stays on a released Last Hit through windup, even beside a portrait lock',()=>{
  for(const lock of [false,true]){
    const {g,u,e,advance}=setup()
    const m=g.add(1,'minion',{x:42,y:50},9000,0,1)
    Object.assign(e,{x:40,y:52})
    Object.assign(u,{barrage:true,barrageUntil:5,next:.16})
    if(lock)assert.ok(g.lockHero(e))
    Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'minion'})
    advance(1)
    Object.assign(g.input,{attack:false,attackMode:null,hover:e})
    assert.equal(g.attackTarget(),e)
    const reservation=g.input.bufferedAttack
    for(let n=0;n<4;n++){
      const guide=directionalAttack(g,barrageShape.reach)
      assert.equal(guide,reservation)
      assert.equal(guide.target,m)
      advance(1)
    }
    assert.equal(u.lastStrike.target,m)
    assert.equal(u.action,'Atk3')
    assert.deepEqual(u.face,east)
    assert.equal(g.lockedTarget(),lock?e:null)
  }
})

test('a lost barrage reservation previews no replacement and never mutates the lock or queue',()=>{
  for(const loss of ['fog','life','defeat','reach','untargetable','rendered fog']){
    const {g,u,e,other,advance}=setup()
    Object.assign(e,{x:52,y:50})
    Object.assign(other,{x:50,y:52})
    Object.assign(u,{x:50,barrage:true,barrageUntil:5,next:.14})
    assert.ok(g.tapPortrait(e))
    advance(1)
    g.input.hover=other
    const {lock,bufferedAttack}=g.input
    assert.equal(queuedAttack(g),bufferedAttack)
    if(loss==='fog')e.hiddenUntil=2
    if(loss==='life')e.life++
    if(loss==='defeat')e.hp=0
    if(loss==='reach')e.x=u.x+barrageShape.reach+.1
    if(loss==='untargetable')e.untargetableUntil=2
    const hidden=loss==='rendered fog'?new Set([e]):undefined
    assert.equal(queuedAttack(g,hidden),undefined,loss)
    assert.equal(directionalAttack(g,barrageShape.reach,hidden),undefined,loss)
    assert.equal(g.input.lock,lock)
    assert.equal(g.input.bufferedAttack,bufferedAttack)
  }
})

test('A fourth windup just inside the chain can release past expiry and grants five seconds from windup',()=>{
  const {g,u,e,advance}=setup()
  e.x=46
  for(let i=0;i<3;i++){
    g.attack(u,e)
    assert.equal(u.action,i===1?'Atk2':'Atk1')
    advance(30)
    assert.equal(u.hits,i+1)
    assert.equal(u.barrageUntil,i+2)
  }
  advance(29)
  g.attack(u,e)
  assert.equal(u.action,'Atk2')
  advance(1)
  assert.ok(!barrageReady(u))
  assert.equal(statusList(g).find(s=>s.key==='barrage').label,'Barrage 3/4')
  advance(6)
  assert.equal(u.hits,4)
  assert.equal(u.barrageUntil,269/30)
  advance(142)
  assert.ok(barrageReady(u))
  advance(1)
  assert.ok(!barrageReady(u))
  assert.equal(u.hits,0)
})

test('An interrupted continuation keeps the original chain deadline and retries the same pose',()=>{
  const {g,u,e,advance}=setup()
  u.bonus.speed=200
  e.x=46
  g.attack(u,e)
  advance(20)
  g.attack(u,e)
  assert.equal(u.action,'Atk2')
  u.stun=g.time+.2
  advance(20)
  assert.equal(u.hits,1)
  assert.equal(u.barrageUntil,2)
  g.attack(u,e)
  assert.equal(u.action,'Atk2')
  u.stun=g.time+.2
  advance(20)
  assert.equal(u.hits,0)
  assert.equal(u.barrageUntil,0)
})

test('Losing sight after a last-tick continuation clears the count without extending it',()=>{
  const {g,u,e,advance}=setup()
  e.x=46
  g.attack(u,e)
  advance(59)
  g.attack(u,e)
  advance(1)
  const badge=()=>statusList(g).find(s=>s.key==='barrage').label
  assert.equal(badge(),'Barrage 1/4')
  e.hiddenUntil=3
  advance(1)
  assert.equal(badge(),'Barrage 0/4')
  advance(6)
  assert.equal(u.hits,0)
})

test('Every Luban skill grants or refreshes five seconds of barrage reach',()=>{
  for(const i of [0,1,2]){
    const {g,u,advance}=setup()
    assert.ok(g.cast(u,i,east))
    assert.equal(u.barrageUntil,5)
    advance(149)
    assert.ok(barrageReady(u))
    assert.equal(g.attackReach(),10)
    assert.equal(g.attackReach(u,5),u.range)
    advance(1)
    assert.ok(!barrageReady(u))
    assert.equal(g.attackReach(),u.range)
  }
  const {g,u,advance}=setup()
  assert.ok(g.cast(u,0,east))
  advance(120)
  assert.ok(g.cast(u,2,east))
  assert.equal(u.barrageUntil,9)
  advance(30)
  assert.ok(barrageReady(u))
})

test('The minion hint drops the last barrage tick if a tap would launch a regular shot',()=>{
  const {g,u,advance}=setup()
  assert.ok(g.cast(u,0,{x:-1,y:0}))
  advance(148)
  const m=g.add(1,'minion',{x:46,y:50},300,0,0)
  m.stun=10
  assert.ok(lastHitHint(g,m))
  advance(1)
  assert.equal(laneContacts(g,u,m,6).at.length,3)
  assert.ok(lastHitDamage(g,m)>=m.hp)
  assert.ok(!lastHitHint(g,m))
  advance(1)
  assert.equal(laneContacts(g,u,m,6).at.length,1)
  assert.ok(lastHitDamage(g,m)<m.hp)
})

test('Fourth shot readies a piercing barrage scaling with level and attack equipment',()=>{
  const {g,u,e,advance}=setup()
  u.level=15
  u.bonus={attack:100}
  e.x=46
  for(let i=0;i<4;i++){g.attack(u,e);advance(30)}
  assert.ok(barrageReady(u))
  assert.equal(g.shots.length,0)
  e.hp=4000
  g.time=5 // keep the full attack between regeneration ticks
  e.x=50
  g.attack(u,e)
  advance(35)
  assert.equal(u.action,'Atk3')
  assert.equal(e.hp,4000-3*(140+275))
  assert.equal(barrageReady(u),false)
})

test('Grenade flight snapshots the release and impact points before Luban moves',()=>{
  const {g,u,advance}=setup()
  g.cast(u,0,{...east,distance:8})
  advance(2)
  assert.equal(g.bombs.length,0)
  u.x=41
  advance(1)
  const b=g.bombs[0]
  u.x=34
  const start=bombFlight(b,b.release),mid=bombFlight(b,b.release+.25),end=bombFlight(b,b.at)
  assert.equal(b.release,.1)
  assert.equal(b.at,.6)
  assert.ok(Math.abs(start.x-40.50199)<1e-5)
  assert.ok(Math.abs(start.y-50.41359)<1e-5)
  assert.ok(Math.abs(mid.x-(start.x+48)/2)<1e-5)
  assert.equal(end.x,48)
  assert.ok(start.dz>0&&end.dz<0&&mid.z>start.z&&end.z<start.z)
  advance(15)
  assert.equal(g.bombs.length,0)
})

test('Air Support shell drops from the release position and lands on the original warning',()=>{
  const {g,u,e,advance}=setup()
  e.x=46
  g.cast(u,2,east)
  advance(1)
  const b=g.bombs[0],ship=g.airships[0]
  const start=bombFlight(b,b.release)
  assert.equal(start.x,ship.x)
  assert.equal(start.dz,0)
  e.x=53
  advance(10)
  assert.ok(ship.x>start.x)
  assert.equal(bombFlight(b,b.release).x,start.x)
  const falling=bombFlight(b,g.time),end=bombFlight(b,b.at)
  assert.ok(falling.z<start.z&&falling.z>end.z&&end.dz<falling.dz)
  assert.equal(end.x,46)
  advance(11)
  assert.equal(g.bombs.length,0)
  assert.equal(e.hp,4000)
})


test('Luban’s projectile effects have complete APK references and drawable geometry',()=>{
  const read=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
  const models=read('luban-projectiles'),sources=read('sources')
  for(const key of ['jet','ray','streak','impact','rails','muzzle','warning','rim','scan','beacon','plume','blast','fragments']){
    const {position,uv,index}=models[key],n=position.length/3
    if(key==='plume')assert.equal(models[key].rgba.length,n*4)
    assert.equal(uv.length,2*n)
    assert.ok(index.length&&index.length%3===0&&index.every(i=>Number.isInteger(i)&&i>=0&&i<n))
    for(const role of ['Mesh','Material','Texture2D','prefab']){
      assert.match(sources['luban/'+key+'/'+role].sha256,/^[a-f0-9]{64}$/)
    }
  }
})

test('Shark Cannon checks the release position, pushes once, and never steers after firing',()=>{
  const {g,u,e,other,advance}=setup()
  Object.assign(u,{x:50,y:50})
  Object.assign(e,{x:51,y:50})
  Object.assign(other,{x:52,y:54})
  g.cast(u,1,east)
  assert.equal(g.canRecall(u),false)
  assert.equal(g.cast(u,0),false)
  advance(5)
  assert.equal(e.x,51)
  u.y=54
  u.face={x:0,y:1}
  advance(1)
  const r=g.rockets[0]
  assert.equal(r.drawing,false)
  assert.deepEqual([r.x,r.y,r.dx,r.dy,r.travel],[50,54,1,0,0])
  assert.equal(e.x,51)
  assert.ok(other.x>52)
  const pushed=other.x
  u.stun=g.time+5
  u.y=57
  advance(2)
  assert.equal(other.x,pushed)
  assert.equal(r.y,54)
  assert.ok(Math.abs(r.travel-(20*2/30+12.5*(2/30)**2))<1e-7)
  advance(4)
  assert.equal(other.hp,3500)
})

test('control before cannon release cancels knockback and travel without refunding the cooldown',()=>{
  for(const status of ['stun','silence','moonUntil']){
    const {g,u,e,advance}=setup()
    Object.assign(u,{x:50,y:50})
    e.x=51
    g.cast(u,1,east)
    advance(4)
    u[status]=g.time+1
    advance(6)
    assert.equal(g.rockets.length,0)
    assert.equal(e.hp,4000)
    assert.equal(e.x,51)
    assert.equal(u.shotReady,0)
    assert.ok(u.cd[1]>g.time)
  }
})

test('targets can leave or enter the knockback lane before fire on a partial step',()=>{
  const {g,u,e,other}=setup()
  Object.assign(u,{x:50,y:50})
  Object.assign(e,{x:51,y:50})
  Object.assign(other,{x:52,y:54})
  g.cast(u,1,east)
  g.time=.19
  e.y=54
  other.y=50
  g.tick(.03)
  assert.equal(e.x,51)
  assert.ok(other.x>52)
  assert.ok(Math.abs(g.rockets[0].travel-.405)<1e-7)
})

test('stepping, recall, a brief stun or a successful cast interrupt only pending pulses',()=>{
  for(const action of ['step','stun','recall','grenade']){
    const {g,u,e,advance}=setup()
    e.x=46
    u.barrage=true
    g.attack(u,e)
    const next=u.next
    advance(5)
    const hp=e.hp
    assert.ok(hp<4000)
    assert.equal(statusList(g).find(x=>x.key==='barrage').label,'Firing 1/3')
    if(action==='step')g.input.move.y=1
    if(action==='stun')u.stun=g.time+.05
    if(action==='recall')assert.ok(g.toggleRecall(u))
    if(action==='grenade'){
      const aim={x:-1,y:0,distance:7}
      u.cd[0]=1
      assert.equal(g.cast(u,0,aim),false)
      assert.equal(u.swingMotion.pulse,0)
      u.cd[0]=0
      assert.ok(g.cast(u,0,aim))
      assert.ok(barrageReady(u))
    }
    advance(1)
    assert.equal(u.swingMotion,null,action)
    assert.equal(u.next,next)
    assert.ok(!g.fx.some(f=>f.kind==='strafeLane'))
    assert.ok(g.fx.some(f=>f.strafe))
    advance(15)
    assert.equal(e.hp,hp,action)
    assert.ok(!g.fx.some(f=>f.strafe))
  }
})

test('a held stick allows one opening shot, a new step cancels windup',()=>{
  for(const moving of [true,false]){
    const {g,u,e,advance}=setup()
    e.x=46
    u.barrage=true
    if(moving)g.input.move.y=1
    g.input.attack=true
    advance(1)
    const m=u.swingMotion
    assert.equal(m.pulse,-1)
    g.input.attack=false
    g.input.move.y=1
    advance(15)
    assert.equal(m.pulse,moving?0:-1)
    assert.equal(e.hp<4000,moving)
    assert.equal(u.swingMotion,null)
  }
})

test('a held stick still releases one barrage round when the firing step is held',()=>{
  for(const mode of ['tap','reserved','chase']){
    const {g,u,e,advance}=setup()
    u.barrage=true
    e.x=u.x+g.attackReach()-.01
    Object.assign(g.settings,{autoAttack:false,chase:'long',chaseWhenMove:mode==='chase'})
    Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'basic',hover:e})
    if(mode==='reserved'){
      u.next=2/30
      advance(1)
      g.input.attack=false
    }
    g.input.move.x=-1
    advance(1)
    const motion=u.swingMotion
    assert.equal(u.x,40)
    assert.equal(motion?.pulse,-1)
    g.input.attack=false
    advance(15)
    assert.ok(u.x<40)
    assert.equal(motion.pulse,0)
    assert.ok(e.hp<4000)
    assert.equal(u.swingMotion,null)
  }
})

test('releasing and restarting the stick interrupts an opening round',()=>{
  const {g,u,e,advance}=setup()
  e.x=46
  u.barrage=true
  g.input.move.y=1
  g.input.attack=true
  advance(1)
  const burst=u.swingMotion
  g.input.attack=false
  g.input.move.y=0
  advance(1)
  g.input.move.y=1
  advance(15)
  assert.equal(burst.pulse,-1)
  assert.equal(e.hp,4000)
  assert.equal(u.swingMotion,null)
})

test('holding basic attack at maximum speed lets the final pulse land before firing again',()=>{
  const {g,u,e,advance}=setup()
  e.x=46
  u.bonus.speed=190
  u.barrage=true
  g.attack(u,e)
  const m=u.swingMotion
  const next=u.next
  assert.ok(Math.abs(next-1.7/3)<1e-8)
  g.input.attack=true
  advance(16)
  assert.equal(m.pulse,2)
  assert.equal(e.hp,4000-3*295)
  assert.equal(u.attackAt,m.start)
  advance(1)
  assert.ok(Math.abs(u.attackAt-next)<1e-8)
})

test('Air Support locks a ground point and its 1.5-unit splash after a 670 ms warning',()=>{
  const {g,u,e,other,advance}=setup()
  e.x=46
  assert.equal(shape(u.hero,2).reach,22.5)
  assert.equal(shape(u.hero,2).width,5)
  g.cast(u,2,east)
  advance(1)
  const b=g.bombs[0]
  assert.equal(b.center.x,46)
  assert.ok(Math.abs(b.release-g.time-.2)<1e-8)
  assert.ok(Math.abs(b.at-b.release-.47)<1e-8)
  e.x=47.5
  other.x=47.501
  advance(20)
  assert.equal(e.hp,4000)
  advance(1)
  assert.equal(e.hp,3480)
  assert.equal(other.hp,4000)
  assert.equal(g.fx.find(f=>f.kind==='ring'&&f.ordnance==='air').r,1.5)
})

test('accelerated cannon flight is independent of frame partition and inverts for bot reactions',async()=>{
  const {rocketStep,rocketContact}=await import('../web/projectiles.js')
  const s={travel:0}
  for(const t of [.01,.02,.12,.45,.1,.3]){
    const distance=rocketStep(s,t)
    assert.ok(Math.abs(rocketContact(s,distance)-t)<1e-9)
    s.travel+=distance
  }
  assert.ok(Math.abs(s.travel-32.5)<1e-9)
  assert.equal(rocketStep({travel:0},2),90)
  assert.ok(Math.abs(rocketContact(s,57.5)-1)<1e-9)
  assert.equal(rocketContact(s,-.1),0)
})

test('Shark Cannon uses independent launch and flight boxes and reveals only struck units',()=>{
  const {g,u,e,other,advance}=setup()
  const add=(x,y)=>g.add(1,'minion',{x,y},1500,0,0)
  const corner=add(43.5,52.5),wide=add(43,52.51),past=add(43.51,50)
  Object.assign(e,{x:60,y:51.5,hiddenUntil:10})
  other.x=61.01
  const edge=add(61,50)
  g.cast(u,1,east)
  advance(6)
  assert.ok(corner.x>43.5)
  assert.equal(wide.x,43)
  assert.equal(past.x,43.51)
  advance(18)
  assert.equal(e.hp,4000)
  advance(1)
  assert.equal(e.hp,3500)
  assert.ok(e.revealed>g.time)
  assert.equal(edge.hp,1050)
  assert.equal(other.hp,4000)
  assert.ok(!(other.revealed>g.time))
  assert.deepEqual(g.fx.find(f=>f.cannon).p,{x:58.5,y:50})
})

test('a grenade can be interrupted before release but survives the death of its caster in flight',()=>{
  for(const early of [true,false]){
    const {g,u,e,advance}=setup()
    e.x=46
    e.level=15 // Kill XP must not change the victim's HP during flight.
    g.cast(u,0,{...east,distance:6})
    advance(early?2:3)
    assert.equal(g.bombs.length,early?0:1)
    assert.ok(barrageReady(u))
    g.hurt(e,u,u.max*2,false,true)
    assert.equal(u.hp,0)
    assert.ok(!barrageReady(u))
    assert.equal(u.barrageUntil,0)
    const before=e.hp
    advance(16)
    assert.equal(g.bombs.length,0)
    assert.equal(u.grenadeCast,null)
    assert.equal(before-e.hp,early?0:520)
  }
})

test('grenade sight, warning and splash use the same boundary and preserve the original partial tick deadline',()=>{
  const {g,u,e,other}=setup()
  Object.assign(e,{x:46,y:52.5})
  Object.assign(other,{x:46,y:52.501})
  assert.equal(shape(u.hero,0).width,2.5)
  g.cast(u,0,{...east,distance:6})
  g.tick(.09)
  assert.equal(g.warnings.length,0)
  g.tick(.03)
  assert.equal(g.bombs[0].at,.6)
  assert.equal(g.warnings[0].at,.6)
  assert.equal(g.warnings[0].radius,2.5)
  assert.equal(g.fx.find(f=>f.ordnance==='grenade').start,.1)
  g.tick(.479)
  assert.equal(e.hp,4000)
  g.tick(.001)
  assert.equal(e.hp,3480)
  assert.equal(other.hp,4000)
  assert.equal(g.scouts[0].range,2.5)
})
