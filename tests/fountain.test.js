import test from 'node:test'
import assert from 'node:assert/strict'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {statusList} from '../web/status-list.js'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {fountains,fountainRadius,springInterval} from '../web/assets/terrain/fountain.js'
import {insideFountain,onSpeedPlatform,fasterToRecall,guardSpeed,guardDuration,springRecovery} from '../web/fountain.js'
import {open,route} from '../web/nav.js'
import {steerBefore,steeringPath} from '../web/ground-steering.js'
import {enemyRanges} from '../web/tower-route.js'
import {defenseFlight} from '../web/structures.js'

function setup(){
  const g=new Match(heroes.find(h=>h.id===109))
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  return g
}
function advance(g,n){
  for(let i=0;i<n;i++)g.tick(1/60)
}

test('both APK recovery circles follow their trigger parents, independent of the spawn inset',()=>{
  assert.equal(fountainRadius,6000/1110)
  assert.equal(springInterval,.25)
  for(const [team,[x,z]] of [[-55.2,-55.1],[54.41,54.46]].entries()){
    const center=fountains[team],dir=team?-1:1
    assert.ok(Math.abs(center.x-(50+x/1.11))<.0001)
    assert.ok(Math.abs(center.y-(50-z/1.11))<.0001)
    const point=d=>({x:center.x+dir*d/Math.SQRT2,y:center.y-dir*d/Math.SQRT2})
    assert.ok(insideFountain(point(fountainRadius-.001),team))
    assert.ok(!insideFountain(point(fountainRadius+.001),team))
    assert.ok(!insideFountain(point(0),1-team))
  }
})

test('spring recovery pulses stay aligned on uneven frames and cannot be farmed at the edge',()=>{
  const p={...fountains[0].slots[2],team:0,hp:100,max:1000,mana:0,maxMana:500}
  springRecovery(p,1,.03)
  assert.deepEqual([p.hp,p.mana],[150,25])
  p.x=30
  springRecovery(p,1.1,.1)
  Object.assign(p,fountains[0].slots[2])
  springRecovery(p,1.24,.14)
  assert.equal(p.hp,150)
  springRecovery(p,1.27,.03)
  assert.equal(p.hp,200)
  springRecovery(p,1.75,.48)
  assert.deepEqual([p.hp,p.mana],[300,100])
  p.x=30
  springRecovery(p,2.1,.35)
  Object.assign(p,fountains[0].slots[2])
  springRecovery(p,7.2,.02)
  assert.equal(p.hp,350)
  p.hp=0
  springRecovery(p,7.5,.3)
  assert.equal(p.hp,0)
})

test('PVP_16 revival points are unshifted, including the eight outside the square minimap',()=>{
  const [blue,red]=fountains
  assert.deepEqual(blue.slots[2],{x:1.4315,y:98.5937})
  assert.deepEqual(red.slots[2],{x:98.6892,y:1.3108})
  const offMap=p=>p.x<0||p.x>100||p.y<0||p.y>100
  for(const f of fountains)assert.equal(f.slots.filter(offMap).length,4)
  const g=setup()
  for(const u of g.heroes){
    const start={x:u.x,y:u.y}
    for(let i=0;i<30;i++)g.walkTo(u,g.bases[u.team],1/30)
    assert.ok(open(u.x,u.y))
    assert.ok(dist(start,u)>u.hero.move/100)
    assert.ok(dist(start,u)<=u.runDistance+1e-7)
    assert.ok(!offMap(u))
  }
})

test('the ten distinct formation slots are walkable, behind the crystals and connected to mid',()=>{
  const g=setup()
  for(const team of [0,1]){
    const allies=g.heroes.filter(u=>u.team===team)
    assert.equal(new Set(allies.map(u=>u.x+','+u.y)).size,5)
    for(const u of allies){
      assert.ok(insideFountain(u,team))
      assert.ok(open(u.x,u.y))
      assert.ok(dist(u,{x:50,y:50})>dist(g.bases[team],{x:50,y:50}))
      assert.ok(route(u,g.bases[team]).length)
      assert.ok(fountains[team].slots.some(p=>dist(p,u)===0))
      g.order(u.spawn)
      assert.deepEqual(g.input.order.goal,u.spawn)
    }
  }
})

test('Recall restores health and mana on the platform, standing by the crystal does not',()=>{
  const g=setup(),p=g.player
  Object.assign(p,{x:g.bases[0].x,y:g.bases[0].y,hp:500,mana:0})
  advance(g,60)
  assert.equal(p.hp,500)
  assert.ok(p.mana<p.maxMana*.01)
  assert.ok(g.toggleRecall(p))
  advance(g,480)
  assert.equal(dist(p,p.spawn),0)
  assert.ok(p.hp>500&&p.mana>p.maxMana*.2)
  assert.equal(guardSpeed(p,g.time),0)
})

test('only ordinary respawn grants decaying Home Guard and a second defeat clears it',()=>{
  const g=setup(),p=g.player
  assert.equal(guardSpeed(p,0),0)
  assert.equal(guardDuration(0),5.5)
  assert.equal(guardDuration(600),6.5)
  assert.equal(guardDuration(1800),11)
  g.hurt(g.heroes[5],p,10000,false,true)
  g.time=p.deadUntil
  g.tick(1/60)
  const end=p.baseGuardUntil
  assert.ok(Math.abs(guardSpeed(p,g.time)-.5)<1e-6)
  assert.ok(Math.abs(guardSpeed(p,(end+g.time)/2)-.25)<1e-6)
  assert.equal(guardSpeed(p,end),0)
  const x=p.x
  g.walk(p,{x:1,y:0},.1)
  // 360 with Home Guard becomes 540 raw, then 532 effective.
  assert.ok(Math.abs(p.x-x-.532)<1e-5)
  g.hurt(g.heroes[5],p,10000,false,true)
  assert.equal(guardSpeed(p,g.time),0)
})

test('the firing, reveal and escape boundary is eight units from each gun, independent of healing',()=>{
  for(const team of [0,1]){
    const g=setup(),v=g.heroes.find(h=>h.team!==team)
    const gun=g.springs[team],ring=enemyRanges(g,v).find(d=>d.kind==='fountain')
    assert.deepEqual([ring.x,ring.y,ring.range],[gun.x,gun.y,8])
    for(const d of g.defenses)if(d.team===team)d.hp=0
    for(const h of g.heroes)if(h.team===team)Object.assign(h,{x:50,y:50})
    const move=d=>{
      const offset=(team?-1:1)*d*Math.SQRT1_2
      Object.assign(v,{x:gun.x+offset,y:gun.y-offset,hiddenUntil:5})
    }
    move(8.001)
    assert.ok(insideFountain(v,team))
    assert.equal(g.concealed(v,team),true)
    advance(g,1)
    assert.equal(g.shots.length,0)
    move(7.999)
    assert.equal(g.concealed(v,team),false)
    advance(g,1)
    assert.equal(g.shots[0].u,gun)
    move(9)
    advance(g,46)
    assert.equal(v.hp,0)
  }
})

test('a spring reveals invaders, tracks into edge slots and records physical executions',()=>{
  for(const team of [0,1]){
    const g=setup(),v=g.heroes[team?0:5]
    Object.assign(v,fountains[team].slots[1],{hiddenUntil:5})
    for(const u of g.heroes)if(u.team===team)Object.assign(u,{x:50,y:50})
    assert.equal(g.concealed(v,team),false)
    advance(g,1)
    assert.equal(defenseFlight(g.shots,v)?.label,'Fountain shot incoming')
    assert.equal(g.shots[0].damage,9999)
    assert.ok(dist(g.shots[0],g.springs[team])<1)
    advance(g,30)
    assert.equal(v.hp,0)
    assert.equal(g.combatLog[0].by,'Fountain')
    assert.equal(g.combatLog[0].title,'Executed')
    if(team)assert.equal(g.lastRecap.hits[0].type,'physical')
    assert.equal(g.firstBlood,false)
  }
})

test('spring ignores minions and crystal attackers, respects physical immunity, then shoots again',()=>{
  const g=setup(),v=g.player
  g.add(0,'minion',g.heroes[5].spawn,100,0,1)
  Object.assign(v,{x:90,y:10})
  advance(g,60)
  assert.equal(g.springs[1].ready,0)
  Object.assign(v,g.heroes[5].spawn,{immune:g.time+.6})
  advance(g,35)
  assert.equal(v.hp,v.max)
  advance(g,40)
  assert.equal(v.hp,0)
})

test('a retreating bot walks past the crystal to recover at its own fountain',()=>{
  const g=setup(),u=g.heroes[6]
  Object.assign(u,{x:90,y:10,hp:100,retreat:true})
  g.bot=(a,dt)=>{if(a===u)Match.prototype.bot.call(g,a,dt)}
  advance(g,240)
  assert.ok(insideFountain(u,1))
  assert.ok(u.hp>u.max*.3)
})

test('retreat compares the walk to first healing with Recall, including bends and speed changes',()=>{
  const u={team:0,spawn:fountains[0].slots[1],x:32,y:96}
  assert.ok(dist(u,u.spawn)>28)
  assert.equal(fasterToRecall(u,4,7),false)
  Object.assign(u,{x:28,y:85})
  assert.ok(dist(u,fountains[0])-fountainRadius<28)
  assert.ok(route(u,u.spawn).length>1)
  assert.equal(fasterToRecall(u,4,7),true)
  assert.equal(fasterToRecall(u,6,7),false)
  Object.assign(u,u.spawn)
  assert.equal(fasterToRecall(u,4,7),false)
})

test('a safe marksman recalls after breaking contact instead of walking the entire lane',()=>{
  for(const risk of ['clear','pursued','fighting','silenced']){
    const g=setup(),u=g.heroes.find(h=>h.hero.id===169&&h.team===0)
    g.time=54
    Object.assign(u,{x:45,y:94,retreat:true,hp:u.max*.35,lastFight:50,gold:0,recoveryReady:100})
    if(risk==='fighting')u.lastFight=53
    if(risk==='silenced')u.silence=55
    if(risk==='pursued')Object.assign(g.heroes[5],{x:50,y:94})
    Match.prototype.bot.call(g,u,1/30)
    if(risk==='clear'){
      assert.equal(u.recall,61)
      assert.equal(u.x,45)
    }else{
      assert.equal(u.recall,0,risk)
      assert.ok(u.x<45,risk)
    }
  }
})

test('red speed extends a little farther toward Mid than recovery, while blue shares a center',()=>{
  const [a,b]=fountains
  assert.deepEqual(a.speedCenter,{x:a.x,y:a.y})
  assert.deepEqual(b.speedCenter,{x:99,y:.955})
  const u={x:b.x-(fountainRadius+.01),y:b.y,team:1}
  assert.equal(insideFountain(u,1),false)
  assert.equal(onSpeedPlatform(u),true)
})

test('home speed applies on both platforms, never to enemy heroes or minions, and cannot double on respawn',()=>{
  const g=setup(),p=g.player
  for(const team of [0,1]){
    Object.assign(p,fountains[team].slots[2],{team,spawnedAt:0,baseGuardUntil:5.5})
    assert.equal(g.walkSpeed(p),5.32)
    assert.equal(g.walkSpeed(p,p.face,4),5.32)
    Object.assign(p,fountains[1-team].slots[2])
    assert.equal(g.walkSpeed(p,p.face,2.75),4.5)
    assert.equal(g.walkSpeed(p,p.face,6),3.6)
    const m=g.add(team,'minion',fountains[team].slots[2],500,20,3)
    assert.equal(g.walkSpeed(m),m.speed)
  }
})

test('entering and exiting either APK movement circle divides walking time at the boundary',()=>{
  for(const team of [0,1])for(const entering of [false,true])for(const hz of [10,30,60]){
    const g=setup(),p=g.player,f=fountains[team].speedCenter,side=team?-1:1
    const component=side*(entering?-1:1)/Math.SQRT2
    const d=fountainRadius+(entering?.2:-.2)
    Object.assign(p,{team,x:f.x+side*d/Math.SQRT2,y:f.y-side*d/Math.SQRT2})
    const before=entering?3.6:5.32,after=entering?5.32:3.6
    for(let i=0;i<hz/10;i++)g.walk(p,{x:component,y:-component},1/hz)
    const expected=fountainRadius+(entering?-1:1)*(.1-.2/before)*after
    assert.ok(Math.abs(dist(p,f)-expected)<1e-6)
  }
})

test('retreating bots keep walking and save Recovery until an incoming bolt clears',()=>{
  for(const risk of ['bolt','immune','stale']){
    const g=setup(),u=g.heroes.find(h=>h.hero.id===169&&h.team===0)
    g.time=54
    g.botPlayer=true
    g.settings.shotWarnings=false
    Object.assign(u,{x:45,y:94,retreat:true,hp:u.max*.35,lastFight:50,gold:0,shield:400,shieldUntil:60})
    if(risk==='immune')u.immune=55
    const tower=g.defenses.find(d=>d.team!==u.team&&d.kind==='tower')
    const shot={u:tower,v:u,x:49,y:94,life:u.life,speed:20,damage:200,done:risk==='stale'}
    g.shots.push(shot)
    Match.prototype.bot.call(g,u,1/30)
    if(risk==='bolt'){
      assert.equal(u.recall,0)
      assert.equal(u.recoveryReady,0)
      assert.ok(u.x<45)
      shot.done=true
      Match.prototype.bot.call(g,u,1/30)
    }
    assert.equal(u.recall,61,risk)
    assert.equal(u.recoveryReady,114,risk)
  }
})

test('the 10, 15 and 20 minute Home Guard transitions select once at respawn and survive replay seeks',()=>{
  for(const [at,duration] of [[600-1/30,5.5],[600,6.5],[900-1/30,6.5],[900,8.5],[1200-1/30,8.5],[1200,11]]){
    const g=setup(),u=g.player
    g.time=at-1/30
    Object.assign(u,{hp:0,deadUntil:at})
    beginRecording(g)
    g.tick(1/30)
    captureFrame(g)
    assert.equal(u.spawnedAt,at)
    assert.equal(u.baseGuardUntil,at+duration)
    assert.equal(guardSpeed(u,at),.5)
    assert.ok(statusList(g).find(s=>s.key==='baseGuardUntil').detail.includes(duration+'s'))
    g.time=at+duration/2
    Object.assign(u,{x:20,y:80})
    captureFrame(g,true)
    assert.equal(guardSpeed(u,g.time),.25)
    const speed=g.walkSpeed(u)
    g.time=at+duration
    captureFrame(g,true)
    const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
    seek(g.time,0)
    assert.equal(guardSpeed(game.player,g.time),0)
    seek(at+duration/2,0)
    assert.equal(game.walkSpeed(game.player),speed)
    seek(at-1/30,0)
    assert.ok(!game.player.baseGuardUntil)
  }
})

test('only the allied platform restores soldiers, with no hero-only haste',()=>{
  for(const team of [0,1]){
    const g=setup()
    const m=g.add(team,'minion',fountains[team],1000,1,2)
    m.hp=250
    advance(g,1)
    assert.equal(m.hp,300)
    assert.equal(g.walkSpeed(m),m.speed)
    Object.assign(m,fountains[1-team].slots[2])
    advance(g,20)
    assert.equal(m.hp,300)
  }
})

test('fountain status caps each gain, counts remaining pulses and clears at full HP and mana',()=>{
  const g=setup(),p=g.player
  Object.assign(p,{hp:801,max:1000,mana:398,maxMana:500})
  const badge=()=>statusList(g).find(s=>s.key==='springPulseAt')
  springRecovery(p,1,.03)
  g.time=1
  assert.equal(badge().label,'Fountain · +50 HP · +25 mana')
  assert.equal(badge().end,2)
  assert.match(badge().detail,/4 pulses left/)
  Object.assign(p,{hp:992,mana:496})
  assert.equal(badge().label,'Fountain · +8 HP · +4 mana')
  assert.match(badge().detail,/1 pulse left/)
  g.time=1.25
  springRecovery(p,g.time,.25)
  assert.equal(badge(),undefined)
})

test('skill and homing previews cross the speed circle at the same position as a held walk',()=>{
  for(const team of [0,1])for(const entering of [false,true]){
    const g=setup(),p=g.player,f=fountains[team].speedCenter
    const side=team?-Math.SQRT1_2:Math.SQRT1_2
    const d=fountainRadius+(entering?.45:-.45)
    Object.assign(p,{team,x:f.x+side*d,y:f.y-side*d})
    const x=entering?-side:side
    const v=g.input.move={x,y:-x}
    const path=steeringPath(g,p)
    const last=steerBefore(g,p,16/30)
    const samples=Array.from({length:15},(_,i)=>path((i+2)/30))
    for(let i=0;i<15;i++){
      g.walk(p,v,1/30)
      assert.ok(dist(p,samples[i])<1e-6)
    }
    assert.ok(dist(p,last)<1e-6)
  }
})
