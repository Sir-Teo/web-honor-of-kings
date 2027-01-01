import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {timeSpeed,timePreview,timeRelease,timePoint} from '../web/sun-bin.js'
import {projectSequence,projectHits} from '../web/team-aid.js'
import {healingForecast} from '../web/recovery.js'
import {healthSegments} from '../web/health.js'
import {clearSlows} from '../web/traits.js'
import {frameMotion} from '../web/frame-motion.js'
import {skillDetails} from '../web/skill-details.js'
import {statusList} from '../web/status-list.js'
import {sampleTime} from '../tools/shot-origins.mjs'
import {timeOrigins} from '../web/assets/shot-origins.js'
import {fieldLift} from '../web/attack-motion.js'
import {requestSkill} from '../web/skill-buffer.js'

const east={x:1,y:0}
function arena(){
  const g=new Match(heroes.find(h=>h.id===118)),p=g.player,e=g.heroes[5],a=g.heroes[1]
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(p,{x:40,y:50,ranks:[1,1,1]})
  Object.assign(e,{hero:heroes[2],x:50,y:50,max:6000,hp:6000})
  Object.assign(a,{x:41,y:52})
  return {g,p,e,a}
}

test('Hourglass starts on the 66 ms throw pose and survives only interruptions after that cue',()=>{
  for(const slot of [0,2])for(const silence of [1,2,3,0]){
    const {g,p}=arena()
    assert.ok(g.cast(p,slot,east))
    const active=()=>statusList(g).some(s=>s.key==='hourglass')
    assert.ok(!active())
    for(let tick=1;tick<=8;tick++){
      if(silence===tick)p.silence=1
      g.tick(1/30)
      const started=tick>=2&&(!silence||silence>2)
      assert.equal(active(),started)
      assert.equal(timeSpeed(p,g.time),started?65:0)
    }
    assert.equal(g.timeShots.length,silence?0:1)
    while(g.time<61/30)g.tick(1/30)
    assert.equal(active(),!silence||silence>2)
    g.tick(1/30)
    assert.ok(!active())
  }
})

test('A moving minion intercepts Time Bomb and carries its blast to a different location',()=>{
  const {g,p,e}=arena()
  p.ranks[0]=6
  const m=g.add(1,'minion',{x:46,y:55},2000,0,0)
  g.cast(p,0,east)
  g.tick(timeRelease(0))
  g.tick(.1)
  assert.equal(e.hp,6000)
  m.y=50
  g.tick(.15)
  assert.equal(m.hp,1600)
  assert.ok(m.bomb)
  m.x=51
  g.tick(2.99)
  assert.equal(e.hp,6000)
  g.tick(.02)
  assert.equal(e.hp,4850)
  assert.equal(e.timeRate,.3)
  assert.equal(e.timeSlow,g.time+2)
  clearSlows(e)
  assert.equal(e.timeSlow,0)
})

test('A lethal Time Bomb hit immediately detonates just once around the victim',()=>{
  const {g,p,e}=arena()
  const m=g.add(1,'minion',{x:47,y:50},100,0,0)
  g.cast(p,0,east)
  g.tick(timeRelease(0))
  g.tick(.3)
  assert.equal(m.hp,0)
  assert.equal(e.hp,5425)
  g.tick(4)
  assert.equal(e.hp,5425)
})

test('Time Bomb can miss and Time Lapse deploys at maximum distance if dodged',()=>{
  const {g,p,e}=arena()
  g.cast(p,0,east)
  g.tick(timeRelease(0))
  e.y=76
  g.tick(.6)
  assert.equal(g.timeShots.length,0)
  assert.equal(e.hp,6000)
  g.cast(p,2,east)
  g.tick(timeRelease(2))
  g.tick(.84)
  assert.equal(g.timeFields[0].x,51)
  assert.equal(g.timeFields[0].y,50)
  assert.equal(e.hp,6000)
  e.y=50
  g.tick(5.01)
  assert.equal(e.taken,1500)
  assert.equal(e.hp,4500+e.hero.regen)
  assert.equal(g.timeFields.length,0)
})

test('Time Lapse interrupts a vulnerable channel and the second blast stays at impact',()=>{
  const {g,p,e}=arena()
  p.ranks[2]=3
  e.beam=3
  g.cast(p,2,east)
  g.tick(timeRelease(2))
  g.tick(.63)
  assert.equal(e.hp,5250)
  assert.equal(e.beam,g.time)
  assert.equal(e.silence,g.time+1)
  assert.equal(e.lapseSlow,g.time+1)
  const m=g.add(1,'minion',{x:50,y:50},4000,0,0)
  e.y=76
  g.hurt(g.heroes[6],p,1e6)
  g.tick(5.01)
  assert.equal(e.taken,750)
  assert.equal(e.hp,5250+e.hero.regen)
  assert.equal(m.hp,1750)
})

test('Time Flux and Hourglass grant flat speed and ranked cooldown reduction',()=>{
  const {g,p,a}=arena()
  g.cast(p,1)
  assert.equal(timeSpeed(p,0),195)
  assert.equal(timeSpeed(a,0),130)
  assert.equal(g.cooldown(p,0),7.5*.925)
  g.tick(2.1)
  assert.equal(timeSpeed(p,g.time),0)
  p.level=15;p.ranks[1]=6;p.cd[1]=0
  g.cast(p,1)
  assert.equal(timeSpeed(p,g.time),390)
  assert.equal(timeSpeed(a,g.time),260)
  assert.equal(g.cooldown(p,1),8.5)
})

test('Each rank returns its share of damage after shields to the caster and nearby allies',()=>{
  for(const [i,rate] of [25,30,35,40,45,50].entries()){
    const {g,p,a,e}=arena()
    p.ranks[1]=i+1
    assert.equal(skillDetails(p,1,0).at(-1),rate+'% damage restored')
    assert.ok(g.cast(p,1))
    assert.ok(statusList(g).find(s=>s.key==='flux').detail.includes('recover '+rate+'%'))
    assert.ok(!e.flux)
    a.vanguardAt=10 // Keep Arthur’s own heal off the two-second boundary.
    a.shield=100
    g.hurt(e,p,600,false,true)
    g.hurt(e,a,500,false,true)
    a.wounded=3
    p.ranks[1]=6
    for(let j=0;j<59;j++)g.tick(1/30)
    assert.equal(healthSegments(p,g.time).pending,6*rate)
    assert.equal(healthSegments(a,g.time).pending,.4*rate)
    assert.equal(healthSegments(a,g.time,false).pending,0)
    g.tick(1/30)
    assert.equal(p.max-p.hp,600-6*rate)
    assert.equal(a.max-a.hp,400-.4*rate)
    assert.equal(p.healing,.4*rate)
  }
})

test('A hit at the end of Time Flux is outside the window even when queued before the heal',()=>{
  const {g,p,e}=arena()
  g.later(e,2,()=>g.hurt(e,p,200,false,true))
  assert.ok(g.cast(p,1))
  g.hurt(e,p,400,false,true)
  g.tick(2)
  assert.equal(p.max-p.hp,500)
})

test('Time previews use the first visible interception and exclude concealed heroes',()=>{
  const {g,p,e}=arena()
  const bomb=shape(p.hero,0),lapse=shape(p.hero,2)
  const m=g.add(1,'minion',{x:46,y:51.25},3000,0,0)
  assert.equal(timePreview(g,p,east,bomb).target,e)
  assert.equal(timePreview(g,p,east,lapse).target,m)
  e.hiddenUntil=5
  assert.equal(timePreview(g,p,east,bomb),null)
  m.y=55
  assert.deepEqual(timePreview(g,p,east,lapse).center,{x:51,y:50})
  g.cast(p,0,east)
  g.tick(timeRelease(0))
  g.tick(.45)
  assert.ok(e.bomb)
})

test('At 30 Hz, both shots release on tick eight and contact at different distances and times',()=>{
  for(const [distance,bomb,lapse] of [[3,10,10],[7,17,20],[10,22,27],[11,23,30]]){
    for(const i of [0,2]){
      const {g,p,e}=arena()
      e.x=p.x+distance
      assert.ok(g.cast(p,i,east))
      const contact=i?lapse:bomb
      for(let tick=1;tick<contact;tick++){
        g.tick(1/30)
        assert.equal(g.timeShots[0].drawing,tick<8)
        assert.equal(e.hp,6000)
      }
      g.tick(1/30)
      assert.equal(g.timeShots.length,0)
      assert.equal(e.hp,i?5500:5800)
    }
  }
})

test('The two rectangular shots hit at their far corners and miss just outside each edge',()=>{
  for(const [i,width,reach,speed,front] of [[0,1,11,18,2],[2,1.375,12.5,12,2.5]]){
    for(const [dx,dy,hit] of [[reach,width,true],[reach+.01,0,false],[6,width+.01,false]]){
      const {g,p,e}=arena()
      Object.assign(e,{x:40+dx,y:50+dy})
      const spec=shape(p.hero,i),preview=timePreview(g,p,east,spec)
      assert.equal(spec.reach,reach)
      assert.equal(spec.width,width)
      assert.equal(preview?.target===e,hit)
      g.cast(p,i,east)
      g.tick(.266+(reach-front)/speed-.001)
      assert.equal(g.timeShots.length,1)
      g.tick(.002)
      assert.equal(g.timeShots.length,0)
      if(i)assert.equal(g.timeFields[0].x,hit?e.x:51)
      else assert.equal(!!e.bomb,hit)
    }
  }
})

test('A miss travels to the orb center, while the two blast radii include only units inside the edge',()=>{
  for(const [i,r] of [[0,3],[2,5]]){
    const {g,p,e}=arena()
    e.y=i?70:50
    const center=i?51:50
    const inside=g.add(1,'minion',{x:center,y:50+r},4000,0,0)
    const outside=g.add(1,'minion',{x:center,y:50+r+.01},4000,0,0)
    g.cast(p,i,east)
    for(let j=0;j<120;j++)g.tick(1/30)
    if(i){
      assert.equal(g.timeFields[0].radius,r)
      assert.equal(g.timeFields[0].x,center)
    }else assert.equal(e.bomb,null)
    assert.equal(inside.hp,4000-(i?500:575))
    assert.equal(outside.hp,4000)
  }
})

test('Time Flux grants its full benefit on the eight-unit boundary only',()=>{
  for(const d of [8,8.01]){
    const {g,p,a}=arena()
    Object.assign(a,{x:p.x+d,y:p.y})
    assert.equal(shape(p.hero,1).reach,8)
    g.cast(p,1)
    assert.equal(timeSpeed(a,0),d===8?130:0)
  }
})

test('Time Lapse preview and deployment agree at the map edge',()=>{
  const {g,p}=arena()
  Object.assign(p,{x:96,y:45})
  const preview=timePreview(g,p,east,shape(p.hero,2))
  assert.equal(preview.radius,5)
  assert.deepEqual(preview.center,{x:100,y:45})
  g.cast(p,2,east)
  g.tick(timeRelease(2))
  g.tick(.65)
  const {x,y}=g.timeFields[0]
  assert.deepEqual({x,y},preview.center)
})

test('The target sees the cast-time bomb damage, then the strongest active slow',()=>{
  const {g,p,e}=arena()
  p.magic=100
  p.ranks[0]=3
  assert.deepEqual(skillDetails(p,0,g.time),['300 on hit','865 explosion damage','21% slow'])
  g.cast(p,0,east)
  g.tick(timeRelease(0))
  p.magic=0
  g.tick(.45)
  assert.ok(statusList(g).some(s=>s.key==='hourglass'))
  g.player=e
  const status=key=>statusList(g).find(s=>s.key===key)
  const warning=status('timeBomb')
  assert.ok(warning.negative)
  assert.equal(warning.end,e.bomb.until)
  assert.match(warning.detail,/865 magic damage.*21%.*Purify/)
  assert.equal(e.hp,5700)
  g.tick(3.01)
  assert.equal(e.hp,4835)
  assert.ok(!status('timeBomb'))
  assert.match(status('timeSlow').label,/21%/)
  g.cast(p,2,east)
  g.tick(timeRelease(2))
  g.tick(.65)
  assert.ok(!status('timeSlow'))
  assert.match(status('lapseSlow').label,/90%/)
  g.tick(1.01)
  assert.ok(status('timeSlow')&&!status('lapseSlow'))
  clearSlows(e)
  assert.ok(!status('timeSlow'))
})

for(const i of [0,2])test('Time projectile '+i+' interpolates to visible contacts and ignores hidden ones until impact',()=>{
  const {g,p,e}=arena(),hidden=new Set()
  const view=frameMotion(g,hidden)
  g.cast(p,i,east)
  g.tick(timeRelease(i))
  view.capture()
  g.tick(1/30)
  const shot=g.timeShots[0],x=shot.x
  function sample(progress){
    view.prepare(progress/30)
    view.project(()=>true)
    return view.flight.timeShots[0].x
  }
  assert.ok(Math.abs(sample(.5)-x-(i?12:18)/60)<1e-6)
  e.x=x+(i?2.5:2)+.2
  assert.ok(Math.abs(sample(.5)-x-.1)<1e-6)
  hidden.add(e)
  assert.ok(Math.abs(sample(.5)-x-(i?12:18)/60)<1e-6)
  assert.equal(shot.x,x)
  g.tick(1/30)
  assert.equal(g.timeShots.length,0)
  if(i)assert.equal(g.timeFields[0].x,e.x)
  else assert.ok(e.bomb)
})

test('Sun Bin samples the two hands and raised left hand at the APK launch events',()=>{
  assert.deepEqual(sampleTime(),timeOrigins)
  assert.deepEqual([0,1,2].map(timeRelease),[.266,0,.266])
})

test('a queued Time Lapse keeps its own aim while the bomb is still flying',()=>{
  const {g,p}=arena()
  assert.ok(requestSkill(g,0,east))
  assert.ok(requestSkill(g,2,{x:0,y:1}))
  for(let i=0;i<9;i++)g.tick(1/30)
  const [bomb,field]=g.timeShots
  assert.equal(g.input.bufferedSkill,null)
  assert.equal(bomb.drawing,false)
  assert.equal(bomb.dx,1)
  assert.equal(field.drawing,true)
  assert.equal(field.dy,1)
  p.y=99
  g.tick(timeRelease(2)+.04)
  assert.deepEqual(g.timeFields.map(f=>[f.x,f.y]),[[40,100]])
})

for(const i of [0,2]){
  test('Time projectile '+i+' stays invisible until release, leaves the hand and rejoins the ground path',()=>{
    const {g,p}=arena(),view=frameMotion(g,new Set())
    g.cast(p,i,east)
    g.tick(timeRelease(i)-.01)
    assert.equal(g.cast(p,1),false)
    view.project(()=>true)
    assert.equal(view.flight.timeShots.length,0)
    p.x=41
    p.face={x:0,y:1}
    g.tick(.01)
    const shot=g.timeShots[0],[,,forward,side,height]=timeOrigins[i/2]
    assert.equal(shot.drawing,false)
    assert.deepEqual(shot.origin,{x:41,y:50})
    assert.deepEqual(timePoint(shot),{x:41+forward,y:50-side,height:height+fieldLift})
    p.stun=g.time+1
    g.tick(.35)
    assert.deepEqual(timePoint(shot),{x:42+(i?12:18)*.35,y:50,height:1.5})
    g.tick(.21)
    assert.ok(i?g.timeFields.length:g.heroes[5].bomb)
  })

  test('Time projectile '+i+' can be interrupted before release',()=>{
    for(const key of ['stun','silence','moonUntil','life','hp']){
      const {g,p,e}=arena()
      g.cast(p,i,east)
      g.tick(.1)
      if(key==='life')p.life++
      else p[key]=key==='hp'?0:2
      g.tick(.1)
      assert.equal(g.timeShots.length,0,key)
      g.tick(.7)
      assert.ok(!e.bomb&&!g.timeFields.length&&e.hp===6000)
    }
  })

  test('Time projectile '+i+' spends only the remainder of a tick in flight',()=>{
    const {g,p}=arena()
    g.cast(p,i,east)
    g.tick(timeRelease(i)+.05)
    assert.ok(Math.abs(g.timeShots[0].x-(i?40.6:40.9))<1e-8)
  })
}

test('the Time Flux tile, HP bar and actual payout agree across healing-penalty deadlines',()=>{
  for(const [wounded,imperil,expected] of [[2,2,100],[1,2.1,65],[2.1,3,10]]){
    const {g,p,e}=arena()
    assert.ok(g.cast(p,1))
    Object.assign(p,{shield:100,wounded,imperil,imperilItem:1331})
    g.hurt(e,p,500,false,true)
    const flux=()=>statusList(g).find(s=>s.key==='flux')
    assert.deepEqual(flux().label,['Time Flux · 2.0s','+'+expected+' HP'])
    assert.match(flux().detail,/400 HP lost after shields/)
    assert.equal(flux().icon,'assets/skills/118-1.png')
    assert.equal(healthSegments(p,0).pending,expected)
    p.ranks[1]=6
    for(let i=0;i<59;i++)g.tick(1/30)
    assert.equal(flux().timer,'0.1s')
    assert.equal(flux().label[1],'+'+expected+' HP')
    const hp=p.hp
    g.tick(1/30)
    assert.equal(p.hp-hp,expected)
    assert.equal(flux(),undefined)
  }
})

test('the scheduled return uses Bloodline after earlier Recovery pulses and respects the cap',()=>{
  const {g,p,e}=arena()
  Object.assign(p,{max:5000,hp:3500,defenseItems:new Set([1334])})
  assert.ok(g.cast(p,1))
  g.hurt(e,p,400,false,true)
  g.recover(p)
  const projected=healingForecast(p,g.time,g)
  // The first two pulses lift HP past 3400. Flux was registered before
  // Recovery so the third pulse cannot change its Bloodline tier.
  assert.ok(Math.abs(projected.flux-115)<1e-8)
  const read=()=>statusList(g).find(s=>s.key==='flux')
  assert.equal(read().label[1],'+115 HP')
  p.hp=p.max-10
  assert.equal(healingForecast(p,0,g).flux,0)
  assert.match(read().detail,/0 HP expected/)
  p.hp=3100
  for(let i=0;i<59;i++)g.tick(1/30)
  const hp=p.hp
  g.tick(1/30)
  assert.ok(Math.abs(p.hp-hp-115-150*1.1)<1e-8)
})

test('incoming damage credits only post-shield HP loss before the Time Flux tick, without spending it',()=>{
  for(const penalty of [false,true]){
    const {g,p,e}=arena()
    Object.assign(p,{hp:700,shield:100,shieldUntil:3})
    if(penalty)e.weapons=new Set([11210])
    assert.ok(g.cast(p,1))
    const hits=[[1,500],[2,350]].map(([at,power])=>({u:e,at,power,pure:true}))
    const expected=penalty?15:50
    const snapshot=()=>[p.hp,p.shield,p.imperil,p.flux.damage,g.queue.length]
    const before=snapshot()
    const forecast=projectSequence(g,p,hits)
    assert.deepEqual(forecast.map(r=>r.hp),[300,expected])
    assert.equal(projectHits(g,p,hits).health,expected)
    assert.deepEqual(snapshot(),before)
    for(const hit of hits){
      for(let i=0;i<30;i++)g.tick(1/30)
      g.hurt(e,p,hit.power,false,true)
    }
    assert.equal(p.hp,expected)
  }
})

test('Time Flux cannot rescue an earlier lethal hit or use a concealed target in an aim preview',()=>{
  const {g,p,e}=arena()
  p.hp=500
  g.cast(p,1)
  g.hurt(e,p,400,false,true)
  const hit=at=>({u:e,at,power:150,pure:true})
  assert.equal(projectSequence(g,p,[hit(1),hit(2)]).length,1)
  assert.equal(projectSequence(g,p,[hit(2)])[0].hp,50)
  g.concealed=()=>true
  assert.equal(projectSequence(g,p,[hit(2)],p,e.team)[0].hp,0)
})
