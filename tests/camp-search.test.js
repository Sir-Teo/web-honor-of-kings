import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {advanceTime,tickRate} from '../web/match-clock.js'
import {drawAggro,pursuitDisplay,wouldReset,advanceCampHeals} from '../web/jungle.js'
import {clearLine,open} from '../web/nav.js'
import {threatIcon} from '../web/health.js'
import {advanceMarker,advanceExecutes} from '../web/wukong.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {refreshCamps} from '../web/practice.js'
import {unitBar} from '../web/unit-bars.js'
import {healingForecast,barHealing} from '../web/recovery.js'

const dt=1/tickRate
const match=()=>new Match(heroes.find(h=>h.id===167))

test('natural golem entrances resist the launch but allow Cudgel damage and marks until the exact expiry',()=>{
  for(const start of [30,30+24/30,30+25/30,31,120,121]){
    const g=match(),p=g.player,m=g.camps[0]
    if(start>=120)m.deadUntil=120
    g.time=start
    g.wave=Infinity
    g.playerActions=g.bot=g.defend=()=>{}
    g.spawnCamp(m)
    const hp=m.hp,end=m.deadUntil+1
    Object.assign(p,m.spawn,{x:m.x+3,ranks:[1,1,1]})
    assert.ok(g.cast(p,2,{x:-1,y:0}))
    for(let i=0;i<5;i++)g.tick(dt)
    assert.ok(m.hp<hp&&m.mark.left===3)
    assert.equal(m.launchedUntil>g.time,g.time>=end)
    assert.equal(unitBar(g,m,320,120,.4,80).resisting,g.time<end)
  }
})

test('replay seeks preserve entrance protection for both golems and never grant it to smaller camps',()=>{
  const g=match()
  g.time=30
  Object.assign(g.player,g.camps[0].spawn)
  beginRecording(g)
  for(const m of g.camps)g.spawnCamp(m)
  captureFrame(g,true)
  g.time=32
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const t of [31.1,30.5,31,30]){
    seek(t,0,0)
    for(const m of game.camps)assert.equal(m.indomitable>t,!m.wild&&t<31,m.buff)
  }
})

test('refreshing practice cancels a pending heal and bypasses spawn protection',()=>{
  const g=new Match(heroes[1],{auto:false},null,heroes,null,'Standard',null,heroes[0])
  const m=g.camps[0],p=g.player
  g.time=45
  g.spawnCamp(m)
  Object.assign(p,m.spawn,{hp:1000,x:m.x+2})
  g.hurt(p,m,m.max,false,true)
  assert.equal(g.campHeals.length,1)
  assert.ok(refreshCamps(g))
  assert.ok(!g.campHeals.length&&!m.indomitable&&m.hp===m.max)
  fly(g,10)
  assert.equal(p.hp,1000)
})

function fly(g,n){
  for(let i=0;i<n;i++){
    g.time=advanceTime(g.time,dt)
    advanceCampHeals(g,dt)
  }
}

test('all sixteen main camp monsters send one heal to the killer, independently of shared gold',()=>{
  const g=match(),p=g.player,a=g.heroes[1]
  g.time=40
  for(const m of g.camps)g.spawnCamp(m)
  for(const m of g.camps){
    const small=['cub','piglet'].includes(m.buff)
    const before=a.gold
    Object.assign(p,m.spawn,{x:m.x+4,hp:1000})
    Object.assign(a,m.spawn,{hp:1000})
    g.hurt(p,m,m.max,false,true)
    assert.equal(g.campHeals.length,small?0:1,m.buff)
    assert.ok(a.gold>before)
    if(!m.wild)assert.equal(p[m.buff],g.time+70)
    fly(g,11)
    assert.equal(p.hp,1000)
    fly(g,1)
    assert.equal(p.hp,small?1000:1225,m.buff)
    assert.equal(a.hp,1000)
    assert.equal(g.campHeals.length,0)
  }
})

test('the healing orb follows the killer and checks life, healing reduction and missing HP on arrival',()=>{
  for(const mode of ['death','revive','full','wound','escape','dodge']){
    const g=match(),p=g.heroes[5],m=g.camps[0]
    g.time=45
    g.spawnCamp(m)
    Object.assign(p,m.spawn,{x:m.x+4,hp:p.max})
    g.hurt(p,m,m.max,false,true)
    fly(g,6)
    const [orb]=g.campHeals
    assert.ok(Math.abs(orb.x-m.x-2)<1e-6)
    p.hp=mode==='full'?p.max-15:1000
    p.x=orb.x;p.y+=3
    if(mode==='wound')p.imperil=g.time+1
    if(mode==='death')p.hp=0
    if(mode==='revive')p.life++
    if(mode==='escape')p.y+=65
    if(mode==='dodge')p.untargetableUntil=g.time+1
    const hp=p.hp
    fly(g,8)
    assert.equal(p.hp,hp)
    fly(g,mode==='escape'?200:1)
    assert.equal(g.campHeals.length,0)
    assert.equal(p.hp,hp+({full:15,wound:225*.65,dodge:225}[mode]??0),mode)
  }
})

test('the health preview combines inbound orbs in arrival order with the live healing cap and debuff',()=>{
  const g=match(),p=g.player,[a,b]=g.camps
  g.time=41
  for(const m of [a,b])g.spawnCamp(m)
  Object.assign(p,a.spawn,{hp:p.max-300,imperil:41.3})
  a.x=p.x+6
  Object.assign(b,{x:p.x+2,y:p.y})
  for(const m of [a,b])g.hurt(p,m,m.hp,false,true)
  const estimate=()=>healingForecast(p,g.time,g)
  const plan=estimate()
  assert.equal(plan.rows[0].key,'campHeal')
  assert.equal(plan.rows[0].next,41.2)
  assert.equal(plan.rows[0].left,2)
  assert.equal(plan.rows[0].first,225*.65)
  assert.equal(barHealing(plan),300)
  fly(g,6)
  assert.equal(barHealing(estimate()),300-225*.65)
  fly(g,12)
  assert.equal(p.hp,p.max)
  assert.equal(estimate(),undefined)
})

test('a recorded heal retraces the turn after a seek without becoming a hostile shot',()=>{
  const g=match(),m=g.camps[0],p=g.player
  g.time=40
  g.spawnCamp(m)
  Object.assign(p,m.spawn,{x:m.x+4,hp:1000})
  beginRecording(g)
  g.hurt(p,m,m.max,false,true)
  for(let i=0;i<=16;i++){
    captureFrame(g,true)
    if(i===6){p.x=m.x+2;p.y+=3}
    fly(g,1)
  }
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const i of [12,16,3,12]){
    seek(40+i/30,0,0)
    assert.equal(game.shots.length,0)
    assert.equal(game.campHeals.length,i===16?0:1)
    assert.equal(game.player.replayPending??0,i===16?0:225)
    if(i===16)assert.equal(game.player.hp,1225)
    else{
      const [orb]=game.campHeals
      assert.equal(orb.v,game.player)
      assert.equal(orb.trail.length,i)
      assert.ok(dist(orb,{x:m.x+Math.min(6,i)/3,y:m.y+Math.max(0,i-6)/3})<1e-4)
    }
  }
})

function step(g,m){
  g.time=advanceTime(g.time,dt)
  g.golem(m,dt)
}

test('one failed search holds all twenty camps without rearming a strike or changing the current life',()=>{
  const g=match(),p=g.player
  g.time=30
  for(const m of g.camps){
    g.golem(m,0)
    Object.assign(p,m.spawn)
    drawAggro(m,p,g.time)
    m.hp-=200
    const {x,y,hp,life,alertAt}=m
    g.golem(m,0)
    assert.ok(m.monsterStrike?.v===p)
    const next=m.next
    p.x+=13
    step(g,m)
    assert.ok(!m.aggro&&m.search?.target===p&&!m.returning&&!m.moving&&!m.monsterStrike)
    assert.equal(threatIcon(m,p,g.time),undefined)
    g.golem(m,dt)
    assert.deepEqual([m.x,m.y,m.hp,m.next,m.life],[x,y,hp,next,life])
    p.x=x
    step(g,m)
    assert.ok(m.aggro===p&&!m.search&&!m.returning&&!m.monsterStrike)
    assert.deepEqual([m.hp,m.next,m.alertAt],[hp,next,alertAt])
    p.untargetableUntil=advanceTime(g.time,2*dt)
    step(g,m)
    assert.ok(m.search&&!m.aggro)
    step(g,m)
    assert.ok(!m.search&&m.aggro===p&&m.hp===hp)
  }
})

test('a stale life, continued untargetability or another distant hit cannot extend the retry',()=>{
  for(const reason of ['revive','hidden','poke','handoff']){
    const g=match(),p=g.player,m=g.camps[0],ally=g.heroes[1]
    g.time=35
    g.golem(m,0)
    Object.assign(p,m.spawn)
    g.hurt(p,m,50,false,true)
    m.x-=1
    if(reason==='hidden')p.untargetableUntil=40
    else p.x+=13
    step(g,m)
    const retry=m.search.retryAt
    if(reason==='revive'){p.life++;p.x=m.x}
    if(reason==='poke')g.hurt(p,m,20,false,true)
    if(reason==='handoff'){
      Object.assign(ally,m.spawn)
      g.hurt(ally,m,20,false,true)
    }
    step(g,m)
    assert.equal(g.time,retry)
    assert.ok(!m.search)
    if(reason==='handoff')assert.ok(m.aggro===ally&&m.monsterStrike?.v===ally&&!m.returning)
    else assert.ok(!m.aggro&&m.returning&&m.moving&&!m.threat)
  }
})

test('the home radius chooses when to walk and the last step never exceeds the camp speed',()=>{
  for(const gap of [.59,.6,1.3]){
    const g=match(),m=g.camps[0],p=g.player
    g.time=60
    g.golem(m,0)
    Object.assign(p,m.spawn,{x:m.x+14})
    m.x-=gap
    m.hp-=1000
    m.aggro=p
    step(g,m)
    assert.ok(m.search)
    for(let i=0;i<18;i++){
      const from={x:m.x,y:m.y}
      step(g,m)
      assert.ok(dist(from,m)<=m.speed*dt+1e-7)
      if(!m.returning)break
    }
    assert.ok(!m.returning&&!m.moving&&m.hp===m.max)
    assert.ok(Math.abs(dist(m,m.spawn)-(gap<.6?gap:0))<1e-6)
    assert.deepEqual(m.face,m.homeFace)
  }
})

test('a golem can close to attack reach without trying to cross a blocked bank',()=>{
  const g=match(),p=g.player,m=g.camps[0]
  g.time=45
  g.golem(m,0)
  Object.assign(p,m.spawn,{x:m.x+m.range+.65})
  assert.ok(open(p.x,p.y)&&!clearLine(m,p)&&!wouldReset(m,p))
  drawAggro(m,p,g.time)
  for(let i=0;i<10&&!m.monsterStrike;i++)step(g,m)
  assert.ok(m.monsterStrike?.v===p&&!m.returning)
  assert.ok(Math.abs(dist(p,m)-m.range)<1e-6&&Math.abs(dist(m,m.spawn)-.65)<1e-6)
})

test('the Lizard pursuit cue is local to the attacker and survives backward seeks',()=>{
  const g=match(),p=g.player
  const lizard=game=>game.camps.find(m=>m.buff==='lizard')
  const m=lizard(g)
  g.time=30
  g.golem(m,0)
  Object.assign(p,m.spawn,{x:m.x+6})
  beginRecording(g)
  g.hurt(p,m,10,false,true)
  captureFrame(g,true)
  assert.ok(pursuitDisplay(g,m))
  g.time=31.5
  g.golem(m,0)
  captureFrame(g,true)
  assert.ok(!pursuitDisplay(g,m))
  g.time=32
  p.x=m.x+4
  g.hurt(p,m,10,false,true)
  g.golem(m,0)
  captureFrame(g,true)
  assert.ok(pursuitDisplay(g,m))
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const [t,team,shown] of [[32,0,true],[31.6,0,false],[30.2,1,false],[30.2,0,true]]){
    seek(t,0,team)
    assert.equal(pursuitDisplay(game,lizard(game)),shown)
  }
})

test('Wukong sees the 15 percent line only on actors with the execution passive',()=>{
  const g=match()
  for(const m of [...g.camps,g.sprite,g.falcon,...g.bosses]){
    m.max=10000;m.hp=1500
    const enabled=!m.boss&&m.buff!=='bear'
    assert.equal(advanceMarker(g,m),enabled?'Excute_bl_killunable':undefined,m.buff)
    assert.ok(!advanceExecutes(m))
    m.hp--
    assert.equal(advanceMarker(g,m),enabled?'Excute_bl_killable':undefined,m.buff)
    assert.equal(advanceExecutes(m),!m.boss)
    m.returning=true
    assert.equal(advanceMarker(g,m),undefined)
    m.returning=false
    assert.equal(advanceMarker({player:g.player,visionTeam:1,replay:true},m),undefined)
    assert.equal(advanceMarker({player:{hero:{id:166}}},m),undefined)
  }
})
