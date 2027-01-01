import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {startEnemyCast,drillRange,drillLanding} from '../web/practice-cast.js'
import {practiceCommand,practiceTeleport,changePracticeHero,placeTargets} from '../web/practice.js'
import {tickRate} from '../web/match-clock.js'

const hero=id=>heroes.find(h=>h.id===id)
function scene(id=109){
  const g=new Match(hero(167),{auto:false},null,heroes,null,'Standard',null,hero(id))
  const [p,u]=g.heroes
  g.defend=()=>{}
  const step=(n=1)=>{for(let i=0;i<n;i++)g.tick(1/tickRate)}
  return {g,u,p,step}
}

test('all enemy skills start through the real cast path after exactly thirty ticks',()=>{
  for(const h of heroes)for(const [i,[name]] of h.skills.entries()){
    const {g,p,u,step}=scene(h.id)
    step(7)
    const playerCooldowns=[...p.cd]
    assert.ok(startEnemyCast(g,i),name)
    step(29)
    assert.equal(u.cd[i],0,name)
    step()
    assert.ok(u.cd[i]>g.time,name)
    assert.equal(g.practice.enemyCast,null,name)
    assert.deepEqual(p.cd,playerCooldowns,name)
  }
})

test('repeat refreshes just the selected slot, never skips the warning and leaves AI idle',()=>{
  const {g,u,p,step}=scene()
  practiceCommand(g,p,'ai')
  u.route=[{x:46,y:50}]
  u.moving=true
  u.mana=0
  u.commonReady=25
  u.cd=[40,50,60]
  assert.ok(startEnemyCast(g,1,true,true))
  assert.equal(g.practice.ai,false)
  assert.equal(g.practice.enemyCast.point,null)
  assert.equal(u.route,null)
  assert.equal(u.moving,false)
  step(29)
  assert.equal(u.cd[1],50)
  step()
  assert.equal(u.mana,0)
  assert.equal(g.practice.enemyCast.at,7)
  const first=u.cd[1]
  assert.ok(first>7&&first<50)
  step(179)
  assert.equal(u.cd[1],first)
  assert.equal(g.practice.recentHits.length,1)
  assert.equal(g.practice.recentHits[0].cause,'Strike a Pose')
  step()
  assert.equal(u.cd[1],first+6)
  assert.equal(g.practice.enemyCast.at,13)
  assert.deepEqual([u.cd[0],u.cd[2],u.commonReady],[40,60,25])
  step(35)
  assert.equal(g.practice.recentHits.length,2)
  assert.equal(g.practice.combo,null)
})

test('Frigid Prison locks the opening spot or samples the player at cast time',()=>{
  for(const fixed of [true,false]){
    const {g,u,p,step}=scene(152)
    Object.assign(u,{x:50,y:50})
    Object.assign(p,{x:45,y:50,revealed:30})
    assert.ok(startEnemyCast(g,1,true,fixed))
    step(29)
    p.y=54
    step(18)
    const prison=g.warnings.find(w=>w.strike?.u===u)
    assert.equal(prison.x,45)
    assert.equal(prison.y,fixed?50:54)
    step(24)
    assert.equal(p.frozen>g.time,!fixed)
    assert.equal(p.hp===p.max,fixed)
    p.y=46
    step(156)
    assert.equal(g.warnings.find(w=>w.strike?.u===u).y,fixed?50:46)
  }
})

test('a fixed shot can fly through fog, live aim loses sight of a hidden player',()=>{
  for(const fixed of [true,false]){
    const {g,u,p,step}=scene(169)
    assert.ok(startEnemyCast(g,2,false,fixed))
    p.hiddenUntil=5
    step(30)
    assert.equal(u.cd[2]>g.time,fixed)
    if(!fixed)assert.match(g.message,/Out of sight/)
  }
})

test('silencing an enemy skips a beat without spending or refunding cooldowns and mana',()=>{
  const {g,u,p,step}=scene()
  u.silence=1.1
  u.mana=0
  u.cd[1]=21
  assert.ok(startEnemyCast(g,1,true))
  step(30)
  assert.match(g.message,/interrupted/)
  assert.equal(u.cd[1],21)
  assert.ok(u.mana<5)
  step(179)
  assert.equal(u.cd[1],21)
  assert.equal(p.hp,p.max)
  step()
  assert.ok(u.cd[1]<21&&u.cd[1]>7)
})

test('a target out of range skips the cast even when a minion could receive it',()=>{
  const {g,u,p,step}=scene()
  p.revealed=9
  assert.ok(startEnemyCast(g,1))
  g.wave=0
  step(29)
  const m=g.units.find(m=>m.kind==='minion'&&m.team===0)
  Object.assign(m,{x:u.x+1,y:u.y,stun:12})
  p.x-=15
  step()
  assert.equal(u.cd[1],0)
  assert.match(g.message,/Out of range/)
  assert.equal(g.practice.enemyCast,null)
})

test('restarting during a beam cannot turn the new drill into a cancel command',()=>{
  const {g,u,step}=scene(142)
  assert.ok(startEnemyCast(g,2))
  step(30)
  const beam=u.beam,ready=u.cd[2]
  assert.ok(startEnemyCast(g,2))
  step(30)
  assert.ok(beam>g.time)
  assert.equal(u.beam,beam)
  assert.equal(u.cd[2],ready)
  assert.match(g.message,/busy/)
})

test('Practice commands clear future casts and leave released shots in flight',()=>{
  const {g,p,step}=scene()
  assert.ok(startEnemyCast(g,1,true))
  step(44)
  assert.ok(g.dajiShots.length)
  assert.ok(practiceCommand(g,p,'ai'))
  assert.equal(g.practice.enemyCast,null)
  practiceCommand(g,p,'ai')
  step(18)
  assert.ok(p.stun>g.time)
})

test('queued casts cannot cross deaths, substitutions, teleport or target resets',()=>{
  for(const reset of [
    ({g,p})=>practiceTeleport(g,50,50,p),
    ({g})=>placeTargets(g,'pair'),
    ({g})=>changePracticeHero(g,hero(166),'flash'),
    ({g})=>changePracticeHero(g,hero(166),'flash',1),
    ({u})=>{u.hp=0;u.deadUntil=25;return true},
    ({p})=>{p.life++;return true}
  ]){
    const setup=scene(),{g,step}=setup
    assert.ok(startEnemyCast(g,0,true))
    assert.ok(reset(setup))
    step()
    assert.equal(g.practice.enemyCast,null)
    step(40)
    assert.equal(g.heroes[1].cd[0],0)
  }
})

test('invalid, dead, completed and 5v5 matches cannot start an enemy cast',()=>{
  const {g,u,p}=scene()
  practiceCommand(g,p,'ai')
  for(const i of [null,-1,.5,3,'1'])assert.equal(startEnemyCast(g,i),false)
  u.hp=0
  assert.equal(startEnemyCast(g,0),false)
  u.hp=u.max
  g.winner=1
  assert.equal(startEnemyCast(g,1),false)
  assert.ok(g.practice.ai)
  assert.equal(startEnemyCast(new Match(hero(167)),1),false)
})

test('Impact drills use the real field without replacing the opponent’s equipment, spells or cooldowns',()=>{
  for(const [id,radius] of [[1341,4.5],[1351,6]]){
    const {g,u,p,step}=scene()
    Object.assign(u,{impactReady:80,commonReady:10,cd:[6,10,20]})
    const before=[u.activeItem,...u.bag]
    assert.ok(startEnemyCast(g,id,true,true))
    assert.equal(g.practice.enemyCast.point,null)
    step(29)
    assert.ok(!u.impactField)
    step()
    assert.equal(u.impactField.radius,radius)
    assert.equal(g.practice.enemyCast.at,7)
    step(22)
    assert.ok(!p.frozen)
    step()
    assert.equal(!!p.frozen,id===1351)
    step(157)
    assert.equal(u.impactField.radius,radius)
    assert.equal(u.impactReady,80)
    assert.equal(u.commonReady,10)
    assert.deepEqual(u.cd,[6,10,20])
    assert.deepEqual([u.activeItem,...u.bag],before)
  }
})

test('a drill cannot borrow Pure Sky’s control exception, and a follow-up waits for the freeze',()=>{
  const {g,u,p,step}=scene()
  u.activeItem=11311
  u.stun=2
  assert.ok(startEnemyCast(g,1351,true,false,true))
  step(30)
  assert.ok(!u.impactField&&!g.practice.enemyCast.follow)
  step(180)
  assert.ok(u.impactField&&g.practice.enemyCast.follow)
  step(22)
  assert.ok(!p.frozen&&!(u.attackAt>0))
  step()
  assert.ok(p.frozen>g.time)
  assert.equal(u.attackAt,g.time)
  assert.ok(!g.practice.enemyCast.follow)
})

test('the enemy drill measures real cast and enhanced attack reach without moving either hero',()=>{
  for(const [id,i,attack,action,reach] of [[129,0,true,'Cleave',4.9],[129,1,false,'Stomp',4.2],
      [110,2,false,'Volley',20.1],[110,1,true,'Feather',6.5],[112,0,true,'Strafe',10],[112,1,true,'Strafe',10],[112,2,true,'Strafe',10],
      [184,1,false,'Direct hit',11],[118,2,false,'Time Lapse',16],[118,0,false,'Time Bomb',11],[153,1,false,'Sling',9.5],[129,2,true,'Cast',6],[167,0,true,'Staff',5],[167,2,true,'Staff',5],[109,1,false,'Cast',7.5],
      [109,2,true,'Cast',8],[174,2,false,'Cast',7.5],[166,2,false,'Cast',6]]){
    const {g,p,u}=scene(id)
    Object.assign(u,{x:50,y:50,revealed:1})
    Object.assign(p,{x:50+reach+.36,y:50})
    assert.deepEqual(drillRange(g,i,attack),{action,reach,closer:.4})
    assert.equal(p.x,50+reach+.36)
    p.x-=.4
    assert.equal(drillRange(g,i,attack).closer,0)
    Object.assign(u,{revealed:0,hiddenUntil:2})
    assert.ok(!drillRange(g,i,attack))
  }
  const {g,u,p,step}=scene(129)
  assert.equal(drillRange(g,0,true).closer,.8)
  assert.ok(!drillRange(g,0,false))
  assert.ok(startEnemyCast(g,0,false,false,true))
  p.x+=.6;p.y-=.6
  assert.equal(drillRange(g,0,true).closer,0)
  step(31)
  assert.ok(u.dianMotion.cleave)
  assert.ok(!drillRange(scene(167).g,1,true))
  assert.ok(!drillRange(scene(167).g,1351,true))
})

test('Practice compares the actual dash endpoint with the next basic or enhanced attack',()=>{
  for(const [id,i] of [[105,0],[117,0],[153,2],[166,0],[167,1],[193,1],[537,0],[538,1]]){
    for(const d of [1,5,7.25,8,11]){
      const {g,u,p,step}=scene(id)
      Object.assign(u,{x:44,y:50,revealed:10})
      Object.assign(p,{x:44+d,y:50,revealed:10})
      g.wave=Infinity
      const result=drillLanding(g,i,true)
      const label=id+' at '+d
      assert.ok(result,label)
      if(id===117){
        assert.equal(result.reach,4)
        if(d===7.25)assert.ok(result.inRange&&result.gap>u.range)
      }
      if(id===153){
        assert.equal(result.strike,d<=8,label)
        assert.equal(result.inRange,d>=5&&d<=7.8,label)
      }
      assert.ok(startEnemyCast(g,i,false,false,true))
      for(let n=0;n<90&&g.practice.enemyCast;n++)step()
      assert.equal(u.attackAt===g.time,result.inRange,label)
      assert.ok(Math.abs(Math.hypot(p.x-u.x,p.y-u.y)-result.gap)<1e-7,label)
    }
  }
})

test('Practice separates Split radius, Strike coverage and the follow-up across terrain',()=>{
  const {g,p,u}=scene(153)
  Object.assign(u,{x:52,y:50,revealed:10})
  Object.assign(p,{x:59.25,y:50,revealed:10})
  assert.deepEqual(drillRange(g,0,false),{action:'Split',reach:3.5,closer:3.8})
  assert.equal(drillLanding(g,2,false).strike,false)
  p.x=59.15
  const preview=drillLanding(g,2,true)
  assert.equal(preview.strike,false)
  assert.equal(preview.inRange,false)
  p.x=59.125
  assert.equal(drillLanding(g,2,false).strike,true)
  u.hiddenUntil=2
  u.revealed=0
  assert.ok(!drillRange(g,0,false)&&!drillLanding(g,2,true))
})

test('Use Burst recasts Wings on the first legal tick and preserves the six-second beat',()=>{
  const {g,u,p,step}=scene(110)
  p.hp=p.max=30000
  assert.ok(startEnemyCast(g,2,true,false,false,true))
  step(30)
  const d=g.practice.enemyCast,ready=u.cd[2]
  assert.equal(d.recastAt,2)
  assert.equal(d.at,7)
  step(29)
  assert.ok(u.volley)
  u.mana=0
  step()
  assert.equal(u.volley,null)
  assert.equal(u.cd[2],ready)
  assert.equal(d.recastAt,null)
  step(14)
  assert.ok(!g.feathers.some(f=>f.scatter))
  step()
  assert.ok(g.feathers.some(f=>f.scatter))
  step(135)
  assert.equal(u.volley.start,7)
  assert.equal(d.recastAt,8)
})

test('a missed Burst cannot cast fresh Wings or scatter another volley',()=>{
  for(const reason of ['stun','cancel','replace']){
    const {g,u,step}=scene(110)
    startEnemyCast(g,2,false,false,true,true)
    step(59)
    const ready=u.cd[2]
    if(reason==='cancel')u.volley=null
    if(reason==='replace')u.volley.start-=.5
    if(reason==='stun')u.stun=3
    const original=u.volley
    step()
    assert.equal(g.practice.enemyCast,null)
    assert.equal(u.cd[2],ready)
    assert.equal(u.volley,original)
    step(16)
    assert.ok(!g.feathers.some(f=>f.scatter))
  }
})

test('Use Burst stays scoped to Garuda’s ultimate',()=>{
  for(const [id,slot] of [[110,1],[109,2]]){
    const {g,step}=scene(id)
    startEnemyCast(g,slot,false,false,false,true)
    assert.equal(g.practice.enemyCast.burst,false)
    step(30)
    assert.equal(g.practice.enemyCast,null)
  }
})

test('Practice scatters the remaining ammo on the chosen tick and repeats after the follow-up',()=>{
  for(const [delay,left] of [[1,86],[3,46],[5,6]]){
    const {g,u,p,step}=scene(110)
    p.hp=p.max=50000
    assert.ok(startEnemyCast(g,2,true,false,true,true,delay))
    step(30)
    const drill=g.practice.enemyCast,ready=u.cd[2]
    assert.equal(drill.recastAt,1+delay)
    step(30*delay-1)
    assert.ok(u.volley&&!u.attackAt)
    step()
    const zone=g.warnings.find(w=>w.kind==='dread')
    assert.equal(zone.at,g.time+.5)
    assert.equal(zone.scatter.count,left)
    assert.equal(u.cd[2],ready)
    assert.equal(u.volley,null)
    assert.ok(drill.follow)
    step(20)
    assert.ok(!u.attackAt)
    step()
    assert.equal(u.attackAt,g.time)
    assert.equal(drill.follow,false)
    step(180-30*delay-21)
    assert.equal(u.volley.start,7)
    assert.equal(drill.recastAt,7+delay)
  }
})

test('a canceled late Burst cannot spend another volley or schedule its attack',()=>{
  const {g,u,p,step}=scene(110)
  p.hp=p.max=50000
  startEnemyCast(g,2,false,false,true,true,5)
  step(179)
  const left=u.volley.left
  u.stun=g.time+1
  step()
  assert.equal(g.practice.enemyCast,null)
  assert.match(g.message,/Burst skipped/)
  assert.ok(u.volley&&u.volley.left<=left)
  step(25)
  assert.ok(!u.attackAt&&!g.feathers.some(f=>f.scatter))
})

test('a delayed basic attack cannot move the next Wings cast off the six-second interval',()=>{
  const {g,u,p,step}=scene(110)
  p.hp=p.max=50000
  startEnemyCast(g,2,true,false,true,true,5)
  step(180)
  u.next=10
  step(30)
  assert.ok(!u.attackAt)
  assert.equal(u.volley.start,7)
  assert.equal(g.practice.enemyCast.recastAt,12)
})

test('Starburn endings use the dash tip or the return tick and wait for real spear recovery',()=>{
  for(const [ending,ticks,attackTick,action] of [['spin',20,62,'Spell3_3'],['sweep',39,86,'Spell3_2']]){
    const {g,p,u,step}=scene(538)
    p.hp=p.max=50000
    assert.ok(startEnemyCast(g,2,true,false,true,ending))
    step(30)
    const d=g.practice.enemyCast,ready=u.cd[2],{tip,origin}=u.star
    const point=ending==='spin'?tip:origin
    assert.equal(d.recastAt,(30+ticks)/tickRate)
    u.mana=0
    step(ticks-1)
    assert.equal(u.stacks,1)
    step()
    assert.equal(u.star,null)
    assert.equal(u.action,action)
    assert.equal(u.stacks,2)
    assert.equal(u.cd[2],ready)
    assert.deepEqual([u.x,u.y],[point.x,point.y])
    assert.equal(d.recastAt,null)
    step(attackTick-30-ticks-1)
    assert.ok(d.follow)
    step()
    assert.equal(u.attackAt,g.time)
    assert.equal(d.follow,false)
    step(210-attackTick)
    assert.equal(u.star.start,7)
    assert.equal(d.recastAt,(210+ticks)/tickRate)
  }
})

test('Sweep measures the return spot only when visible and only for Starburn',()=>{
  const {g,u,p}=scene(538)
  assert.deepEqual(drillRange(g,2,true,'sweep'),{action:'Sweep',reach:5.5,closer:.2})
  assert.equal(drillRange(g,2,false,'spin'),undefined)
  assert.equal(drillRange(g,2,false,'full'),undefined)
  Object.assign(p,{x:u.x-5.5,y:u.y})
  assert.equal(drillRange(g,2,false,'sweep').closer,0)
  Object.assign(u,{hiddenUntil:10,revealed:0})
  assert.equal(drillRange(g,2,false,'sweep'),undefined)
  for(const [id,i,ending] of [[538,0,'spin'],[538,2,'full'],[538,2,true],[110,2,'sweep']]){
    const {g,step}=scene(id)
    startEnemyCast(g,i,false,false,false,ending)
    step(30)
    assert.equal(g.practice.enemyCast,null)
  }
})

test('Sweep tracks on landing, respects fixed aim and loses a hidden target',()=>{
  for(const fixed of [false,true])for(const hide of [false,true]){
    const {g,u,p,step}=scene(538)
    Object.assign(p,{x:u.x-2.8,y:u.y-2.8,hp:50000,max:50000})
    const notices=[]
    g.notice=s=>notices.push(s)
    startEnemyCast(g,2,false,fixed,false,'sweep')
    step(68)
    p.x+=5.6
    p.y+=5.6
    if(hide)Object.assign(p,{hiddenUntil:10,revealed:0})
    step()
    assert.equal(g.practice.enemyCast,null)
    if(hide&&!fixed){
      assert.deepEqual(notices,['Sweep skipped · Out of sight'])
      assert.equal(u.stacks,1)
      continue
    }
    assert.equal(u.stacks,2)
    assert.equal(u.face.x>0,!fixed)
    const before=p.taken
    step(6)
    assert.equal(p.taken>before,!fixed)
  }
})

test('an interrupted Starburn cannot spend another recast or schedule an attack',()=>{
  for(const [ending,ticks] of [['spin',20],['sweep',39]])for(const reason of ['replace','cancel','stun']){
    const {g,u,step}=scene(538)
    startEnemyCast(g,2,false,false,true,ending)
    step(29+ticks)
    const cd=u.cd[2]
    if(reason==='replace')u.star.start-=.1
    if(reason==='cancel')u.star=null
    if(reason==='stun')u.stun=4
    step()
    assert.equal(g.practice.enemyCast,null)
    assert.equal(u.stacks,1)
    assert.equal(u.cd[2],cd)
  }
})

test('Moonslash measures the visible strip and opens on the third and eleventh cast ticks',()=>{
  const {g,u,p,step}=scene(538)
  assert.deepEqual(drillRange(g,0,false),{action:'Moonslash',reach:5.5,closer:.2})
  Object.assign(u,{hiddenUntil:10,revealed:0})
  assert.equal(drillRange(g,0,false),undefined)
  u.revealed=10
  Object.assign(p,{x:u.x-5.5,y:u.y})
  assert.equal(drillRange(g,0,true).closer,0)
  startEnemyCast(g,0)
  step(32)
  assert.equal(p.taken,0)
  step()
  const first=p.taken
  assert.ok(first>0&&p.stun>g.time)
  step(7)
  assert.equal(p.taken,first)
  step()
  assert.ok(p.taken>first)
})

test('Cloudchaser can chain Moonslash on landing, recover into Devastation and repeat',()=>{
  const {g,p,u,step}=scene(538)
  p.hp=p.max=50000
  u.cd[0]=90
  startEnemyCast(g,1,true,false,true,'moon')
  step(30)
  const {enemyCast:d}=g.practice
  assert.equal(d.recastAt,42/tickRate)
  assert.equal(u.cd[0],90)
  step(11)
  assert.ok(u.sweepDash)
  const end=u.sweepDash.to
  step()
  assert.deepEqual([u.x,u.y],[end.x,end.y])
  assert.equal(u.stacks,2)
  assert.equal(u.action,'Spell1')
  assert.ok(u.cd[0]>g.time&&u.cd[0]<90)
  assert.equal(d.recastAt,null)
  step(11)
  assert.ok(d.follow)
  step()
  assert.equal(u.attackAt,g.time)
  assert.equal(u.action,'Spell5')
  assert.equal(d.follow,false)
  step(156)
  assert.equal(u.sweepDash.wave.start,7)
  step(12)
  assert.equal(u.action,'Spell1')
  assert.equal(u.stacks,2)
})

test('Moonslash checks the landing, sight and fixed aim before the follow-up',()=>{
  for(const fixed of [true,false])for(const hide of [true,false]){
    const {g,p,u,step}=scene(538)
    const notices=[]
    g.notice=s=>notices.push(s)
    startEnemyCast(g,1,false,fixed,false,'moon')
    step(41)
    const end=u.sweepDash.to
    Object.assign(p,{x:end.x+2.5,y:end.y+2.5})
    if(hide)Object.assign(p,{hiddenUntil:10,revealed:0})
    step()
    assert.equal(g.practice.enemyCast,null)
    if(hide&&!fixed){
      assert.deepEqual(notices,['Moonslash skipped · Out of sight'])
      assert.equal(u.stacks,1)
      continue
    }
    assert.equal(u.stacks,2)
    assert.equal(u.face.x>0,!fixed)
    const before=p.taken
    step(3)
    assert.equal(p.taken>before,!fixed)
  }
})

test('no Moonslash or enhanced attack follows an interrupted or replaced dash',()=>{
  for(const reason of ['stun','silence','stop','replace']){
    const {g,u,p,step}=scene(538)
    const notices=[]
    g.notice=s=>notices.push(s)
    u.cd[0]=90
    startEnemyCast(g,1,false,false,true,'moon')
    step(33)
    if(reason==='stun')u.stun=g.time+.05
    if(reason==='stop')g.practice.enemyCast=null
    if(reason==='replace')startEnemyCast(g,2)
    step(8)
    if(reason==='silence')u.silence=g.time+.1
    const mana=u.mana
    step(14)
    assert.ok(u.mana>=mana)
    assert.equal(u.cd[0],90)
    assert.equal(u.stacks,1)
    assert.ok(!u.attackAt)
    assert.deepEqual(notices,['stun','silence'].includes(reason)?['Moonslash skipped · Enemy interrupted']:[])
  }
})

test('the combo preview uses actual dash travel and two stacks for enhanced attack reach',()=>{
  for(const [x,gap] of [[44,5],[44,9.5],[44,9.51],[44,11.1],[52,7.25]]){
    const {g,p,u,step}=scene(538)
    Object.assign(u,{x,y:50,revealed:10})
    Object.assign(p,{x:x+gap,y:50,revealed:10})
    const landing=drillLanding(g,1,true,true)
    assert.equal(landing.reach,7)
    startEnemyCast(g,1,false,false,true,'moon')
    step(42)
    assert.ok(Math.abs(Math.hypot(p.x-u.x,p.y-u.y)-landing.gap)<1e-7)
    const before=p.taken
    step(3)
    assert.equal(p.taken>before,landing.moon)
    step(9)
    assert.equal(u.attackAt===g.time,landing.inRange)
  }
})
