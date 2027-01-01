import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {beginRecording,captureFrame,finishRecording,frameAt} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {pulseVisible} from '../web/healing-effects.js'

function recording(id,t=30){
  const g=new Match(heroes.find(h=>h.id===id))
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  Object.assign(g.player,{x:49,y:48,ranks:[1,1,1],level:4})
  Object.assign(g.heroes[5],{x:52,y:48,hp:1e5,max:1e5})
  g.time=t
  beginRecording(g)
  return g
}
function advance(g){
  g.tick(1/30)
  captureFrame(g)
}
function near(a,b){assert.ok(Math.abs(a-b)<.002,`${a} != ${b}`)}
const aim={x:1,y:0,distance:7}
const casts=[
  [105,0,'replayTravel'],[105,1,'magma'],[105,2,'tremor'],
  [114,1,'claw'],[114,2,'mechSpin'],[117,0,'hammerDash'],[117,1,'quake'],[117,2,'hurricane'],
  [118,0,'castMotion'],[118,2,'castMotion'],[142,0,'castMotion'],[142,1,'castMotion'],
  [169,1,'castMotion'],[169,2,'castMotion'],[184,1,'castMotion'],[193,0,'castMotion'],
  [123,0,'halberdSlash'],[123,2,'halberd'],[129,2,'dianMotion'],[153,0,'double'],[153,2,'strike'],
  [166,1,'whirlUntil'],[166,2,'excalibur'],[167,1,'leap'],[167,2,'monkeyCast'],
  [174,0,'oak'],[174,2,'vault'],[193,1,'tempestDash'],[193,2,'summoning'],[537,0,'lightningDash'],[537,2,'rising'],
  [538,1,'replayTravel'],[538,2,'star'],[167,'recall','nimbus'],
  [129,'empowered','dianMotion'],[166,'charge','chargeDash'],[167,'empowered','replayTravel'],[193,'empowered','tempestDash'],
  [114,'slam','mechJump']
]
function state(g){
  const u=g.player
  return {
    action:u.action,yaw:u.castMotion?.yaw,castDuration:u.castMotion?.duration,monkey:u.monkeyCast,
    cleave:u.swingMotion?.action==='Spell1'?u.swingMotion.contact:null,
    axe:g.fx.filter(f=>f.dian==='cleave').map(f=>[f.start,f.r,f.p.x,f.p.y]),
    double:u.double?.start,copy:u.double?.v?.x,shadow:[u.double?.x,u.double?.y,u.double?.contact],leap:u.leap?.start,
    strike:g.fx.filter(f=>f.gao==='strike').map(f=>[f.start,f.duration,f.p.x,f.p.y,f.end.x,f.end.y]),
    thunder:u.thunderCast?.origin?.x,slash:u.halberdSlash?.dir.x,arena:u.arena?.center.x,
    star:u.star?.dir?.x,spin:u.hurricane?.face.x,vault:u.vault?.impact?.x,
    landing:u.landedAt??null,jumps:u.nimbus?.jumps,charge:u.chargeDash?.wave.start,
    sweeps:g.shots.filter(s=>s.sweep&&!s.done).map(s=>[s.sweep.kind,s.sweep.yaw,s.meleeAt]),
    trails:g.fx.filter(f=>f.sweep||f.dasher||f.kind==='spear')
      .map(f=>[f.kind,f.style,f.start,f.sweep?.index,f.dasher===u,f.owner===u])
  }
}

for(const [id,slot,key] of casts)test(`seek ${id} ${slot} in reverse with ${key}`,()=>{
  const g=recording(id),u=g.player,samples=[]
  advance(g)
  if(slot==='recall'){
    g.toggleRecall(u)
    g.toggleRecall(u)
  }else if(typeof slot==='string'){
    u[slot]=40
    if(id===129)g.heroes[5].x=54
    g.attack(u,g.heroes[5])
  }else assert.ok(g.cast(u,slot,aim))
  for(let i=0;i<100;i++){
    advance(g)
    samples.push({t:g.time,state:structuredClone(state(g)),x:u.x,y:u.y,
      ends:g.fx.filter(f=>f.dasher).map(f=>({...f.end}))})
  }
  const track=structuredClone(finishRecording(g))
  assert.ok(track.field.actors.find(a=>a.kind==='hero').changes[key]?.some((v,i)=>i%2&&v))
  const {game,seek}=fieldPlayback(g,track.field)
  for(const {t,state:expected,x,y,ends} of samples.reverse()){
    seek(t,5)
    assert.deepEqual(state(game),expected,`time ${t}`)
    near(game.player.x,x)
    near(game.player.y,y)
    game.fx.filter(f=>f.dasher).forEach((f,i)=>{
      near(f.end.x,ends[i].x)
      near(f.end.y,ends[i].y)
    })
  }
  seek(30,0)
  assert.ok(!game.player[key])
  assert.equal(game.fx.length,0)
})

test('late game Starburn stays smooth in both views, including the detached spear trail',()=>{
  const g=recording(538,2410),u=g.player,samples=[]
  assert.ok(g.cast(u,2,aim))
  for(let i=0;i<48;i++){
    advance(g)
    samples.push({t:g.time,x:u.x})
  }
  const track=finishRecording(g),{game,seek}=fieldPlayback(g,track.field)
  for(let i=0;i<samples.length-1;i++){
    const a=samples[i],b=samples[i+1],t=(a.t+b.t)/2
    const x=(a.x+b.x)/2
    seek(t,0)
    near(game.player.x,x)
    assert.ok(Math.abs(frameAt(track,t).heroes[0].x-x)<.006)
    const trail=game.fx.find(f=>f.follows)
    if(trail)near(trail.end.x,x)
  }
  near(Math.max(...samples.map(s=>s.x)),56)
  assert.equal(game.player.x,49)
  assert.equal(track.field.events.filter(e=>e.follows).length,2)
})

test('Kaizer can seek both blades across launch, rebound and catch',()=>{
  for(const armored of [false,true]){
    const g=recording(193),samples=[]
    if(armored)g.player.armorUntil=36
    Object.assign(g.heroes[6],{x:54,y:48})
    assert.ok(g.cast(g.player,0,aim))
    for(let i=0;i<30;i++){
      advance(g)
      const b=g.player.blade
      samples.push({time:g.time,x:b?.x,release:b?.release})
    }
    const track=finishRecording(g).field
    assert.ok(track.spells.filter(s=>s.key==='blade').length>=3)
    const {game,seek}=fieldPlayback(g,track)
    for(const {time,x,release} of samples.reverse()){
      seek(time,0)
      const b=game.player.blade
      if(x==null)assert.ok(!b)
      else{
        near(b.x,x)
        assert.equal(b.armored,armored)
        assert.equal(b.release,release)
      }
    }
  }
})

test('ice warning and storm restore the correct team and impact point per pulse',()=>{
  const g=recording(152),e=g.heroes[5]
  assert.ok(g.cast(g.player,1,{...aim,distance:3}))
  for(let i=0;i<30;i++)advance(g)
  assert.ok(g.cast(g.player,2,{...aim,distance:3}))
  for(let i=0;i<21;i++)advance(g)
  const contact=g.time
  e.x=53
  for(let i=0;i<18;i++)advance(g)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const [t,pulse,x] of [[g.time,1,53],[contact,0,52]]){
    seek(t,0)
    const f=game.fx.find(f=>f.kind==='winter')
    assert.equal(f.caster,game.player)
    assert.equal(f.pulse,pulse)
    assert.equal(f.impacts.find(p=>p.unit===game.heroes[5]).x,x)
  }
  seek(31.4,0)
  const storm=game.fx.find(f=>f.kind==='winter')
  assert.equal(storm.pulse,-1)
  assert.equal(storm.impacts.length,0)
  seek(30.4,0)
  assert.equal(game.fx.find(f=>f.kind==='prison').team,0)
  assert.ok(!game.fx.some(f=>f.kind==='winter'))
})

test('rewinding an interrupted heal restores its channel separately from the effect expiry',()=>{
  const g=recording(166)
  g.player.recoverUntil=35
  g.healingPulse(g.player,'recovery',1.6)
  advance(g)
  g.player.recoverUntil=0
  for(let i=0;i<30;i++)advance(g)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  seek(31,0)
  assert.ok(!game.fx.some(f=>f.kind==='healing'))
  for(const [t,visible] of [[30.3,false],[30.05,true]]){
    seek(t,0)
    const f=game.fx.find(f=>f.kind==='healing')
    assert.equal(f.target,game.player)
    assert.equal(pulseVisible(f,new Set()),visible)
  }
})

test('dash interpolation starts at takeoff even between regular position samples',()=>{
  for(const [id,slot] of [[538,2],[105,0],[167,1]]){
    const g=recording(id)
    advance(g)
    advance(g)
    const x=g.player.x
    assert.ok(g.cast(g.player,slot,aim))
    if(id===538){
      for(let i=0;i<15;i++)advance(g)
      near(g.player.x,x)
    }
    if(id===167){
      advance(g)
      assert.equal(g.player.x,x)
    }
    const start=g.time
    advance(g)
    const landed=g.player.x
    assert.ok(landed>x)
    for(let i=0;i<9;i++)advance(g)
    const track=finishRecording(g),{game,seek}=fieldPlayback(g,track.field)
    for(const f of [.5,0,-.5,.25,.75]){
      const t=start+f/30,expected=x+(landed-x)*Math.max(f,0)
      seek(t,0)
      near(game.player.x,expected)
      near(frameAt(track,t).heroes[0].x,expected)
    }
  }
})

test('a Flash that cancels Nimbus never interpolates through the intervening terrain',()=>{
  const g=recording(167),u=g.player
  u.common='flash'
  g.toggleRecall(u)
  g.toggleRecall(u)
  for(let i=0;i<10;i++)advance(g)
  assert.ok(u.nimbus)
  const from=u.x
  assert.ok(g.useCommon(u,aim))
  assert.ok(!u.nimbus)
  advance(g)
  const arrival=g.time,to=u.x
  assert.ok(to>from)
  for(let i=0;i<10;i++)advance(g)
  const track=finishRecording(g),{game,seek}=fieldPlayback(g,track.field)
  for(const [t,x] of [[arrival,to],[arrival-.001,from],[arrival+.01,to]]){
    seek(t,0)
    near(game.player.x,x)
    near(frameAt(track,t).heroes[0].x,x)
  }
})

test('Recall starts, cancels and returns near the fountain between map frames',()=>{
  const g=new Match(heroes.find(h=>h.id===106)),p=g.player
  const from=p.spawn.x+1.4
  p.x=from
  beginRecording(g)
  advance(g)
  assert.ok(g.toggleRecall(p))
  advance(g)
  const started=g.time
  g.toggleRecall(p)
  advance(g)
  const canceled=g.time
  assert.ok(g.toggleRecall(p))
  for(let i=0;i<225;i++)advance(g)
  const arrival=p.returnedAt
  assert.ok(arrival>7)
  const track=finishRecording(g),{game,seek}=fieldPlayback(g,track.field)
  for(const t of [arrival,arrival-.001,started,canceled,arrival+.02,0]){
    seek(t,0)
    const marker=frameAt(track,t).heroes[0]
    const x=t<arrival?from:p.spawn.x
    near(game.player.x,x)
    assert.ok(Math.abs(marker.x-x)<.01)
    assert.equal(marker.recall,game.player.recall>t)
    if(t===started||t===canceled)assert.equal(marker.recall,t===started)
  }
})

test('Nimbus keeps the last fraction of the flight when landing between map frames',()=>{
  const g=recording(167),p=g.player
  assert.ok(g.toggleRecall(p))
  assert.ok(g.toggleRecall(p))
  let before
  for(let i=0;i<210&&!p.landedAt;i++){
    before={t:g.time,x:p.x}
    advance(g)
  }
  assert.ok(p.landedAt)
  assert.ok(before.x>p.spawn.x)
  const mid=(before.t+p.landedAt)/2,x=(before.x+p.spawn.x)/2
  for(let i=0;i<10;i++)advance(g)
  const track=finishRecording(g),{game,seek}=fieldPlayback(g,track.field)
  seek(mid,0)
  near(game.player.x,x)
  near(frameAt(track,mid).heroes[0].x,x)
})

test('rewinding across a canceled barrage restores the lane and the right muzzle sample',()=>{
  const g=recording(112),u=g.player
  u.barrage=true
  g.attack(u,g.heroes[5])
  captureFrame(g)
  for(let i=0;i<35&&u.swingMotion.pulse<1;i++)advance(g)
  const firing=g.time
  assert.equal(u.swingMotion.pulse,1)
  g.input.move.y=1
  advance(g)
  const stop=g.time
  for(let i=0;i<14;i++)advance(g)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const [t,pulse] of [[g.time,null],[firing,1],[firing-.13,0],[stop,null]]){
    seek(t,0)
    assert.equal(game.player.swingMotion?.pulse??null,pulse)
    assert.equal(game.fx.some(f=>f.kind==='strafeLane'),pulse!==null)
    assert.equal(game.fx.some(f=>f.strafe),t===firing||t===stop)
  }
})

test('rewinding Afterglow restores the caster team for both the warning and the impact',()=>{
  for(const team of [0,1]){
    const g=recording(team?174:169),u=g.heroes[team*5]
    assert.equal(u.hero.id,169)
    Object.assign(u,{ranks:[1,1,1],mana:500})
    assert.ok(g.cast(u,1,{x:team?-1:1,y:0,distance:3}))
    captureFrame(g)
    for(let i=0;i<42;i++)advance(g)
    const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
    for(const [time,phase] of [[31.4,null],[30.9,'strike'],[30.2,null],[30.5,'aim'],[31,'strike']]){
      seek(time,0)
      const zones=game.fx.filter(f=>f.solar)
      assert.equal(zones.length,phase?1:0)
      if(!phase)continue
      const [fx]=zones
      assert.equal(fx.team,team)
      assert.equal(fx.solar,phase)
      assert.equal(fx.p.x,team?49:52)
      assert.equal(fx.r,3)
    }
  }
})

test('seeking through Tremble, Mortals separates the landing from a displaced sweep',()=>{
  const g=recording(123),u=g.player
  Object.assign(u,{x:45,y:50})
  const enemy=g.heroes[5]
  Object.assign(enemy,{x:46,y:50})
  assert.ok(g.cast(u,2,{x:1,y:0,distance:5}))
  for(let i=0;i<90;i++){
    if(i===55)assert.ok(g.useCommon(u,aim))
    advance(g)
  }
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const seconds of [2.3,1.55,1.92,1,2.8,2.9,2.12]){
    seek(30+seconds,0)
    const p=game.player
    assert.equal(!!p.halberd,seconds<1.5)
    assert.equal(!!p.halberdSlash?.sweep,seconds>=1.5&&seconds<2.1)
    if(seconds>=1.5){
      assert.deepEqual(p.arena.center,{x:50,y:50})
      assert.equal(p.arena.defense,150)
      assert.equal(p.arena.until,36.5)
    }else assert.ok(!p.arena)
    const spin=game.fx.find(f=>f.halberd==='sweep')
    if(seconds>=2.1&&seconds<2.89){
      assert.equal(spin.r,5.3)
      near(spin.yaw,Math.PI/2)
      assert.deepEqual(spin.p,{x:54,y:50})
    }else assert.equal(spin,undefined)
  }
})

test('Wildfire keeps its release position, speed and front across repeated seeks',()=>{
  const g=recording(538),u=g.player
  Object.assign(u,{stacks:3,willUntil:g.time+5,baseSpeed:0})
  g.attack(u,g.heroes[5])
  for(let i=0;i<45;i++)advance(g)
  const track=structuredClone(finishRecording(g))
  const {game,seek}=fieldPlayback(g,track.field)
  for(const t of [31.25,31.41,31.03,30.99,31.15]){
    seek(t,0)
    const f=game.fx.find(f=>f.style==='wildfire')
    if(t<31||t>=31.4)assert.equal(f,undefined)
    else{
      assert.equal(f.start,31)
      assert.equal(f.p.x,49)
      assert.equal(f.end.x,60.5)
      assert.equal(f.front,5)
      assert.equal(f.speed,24)
    }
  }
})

test('a late Winter shard keeps its own fall and landing after a backward seek',async()=>{
  const {readFileSync}=await import('node:fs')
  const {winterShards,winterLandings}=await import('../web/winter-effects.js')
  const {fall}=JSON.parse(readFileSync(new URL('../web/assets/winter.json',import.meta.url)))
  const g=recording(152),e=g.heroes[5],late=g.heroes[6]
  Object.assign(late,{x:68,y:48,hp:10000,max:10000})
  assert.ok(g.cast(g.player,2,{...aim,distance:3}))
  const frames=[]
  function landings(game,t){
    const f=game.fx.find(f=>f.kind==='winter'),hits=[]
    winterLandings(f,t-f.start-.5,new Set(),(u,p,age)=>{
      const index=game.heroes.indexOf(u)
      if(index===5||index===6)hits.push([index,p.x,Math.round(age*1000)])
    })
    return hits
  }
  const sample=(game,t)=>{
    const f=game.fx.find(f=>f.kind==='winter'),shards=[]
    winterShards(game,f,t-f.start-.5,fall,(u,p,phase)=>{
      const index=game.heroes.indexOf(u)
      if(index===5||index===6)shards.push([index,p.x,phase.height,phase.scale])
    })
    return shards
  }
  for(let n=1;n<=39;n++){
    if(n===22)late.x=54
    if(n===25)late.x=55
    advance(g)
    if([21,24,25,30,34,36,39].includes(n))frames.push([g.time,sample(g,g.time),landings(g,g.time)])
  }
  const landing=frames[1][1].find(([index])=>index===6)
  near(landing[2],0)
  near(landing[3],1)
  assert.equal(frames[2][1].find(([index])=>index===6)[1],54)
  assert.deepEqual(frames[3][2],[[6,54,200]])
  assert.ok(frames[4][1].find(([index])=>index===6)[2]>0)
  assert.ok(e.hp>0)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const [t,expected,bursts] of frames.reverse()){
    seek(t,0)
    assert.deepEqual(landings(game,t),bursts)
    const actual=sample(game,t)
    assert.equal(actual.length,expected.length)
    actual.forEach((row,i)=>row.forEach((value,j)=>near(value,expected[i][j])))
  }
})

test('seeking through a prison, overlapping stun and Purify keeps the original frost clock',()=>{
  const g=recording(152),e=g.heroes[5]
  assert.ok(g.cast(g.player,1,{...aim,distance:3}))
  for(let i=0;i<37;i++)advance(g)
  const {prisonAt,prisonUntil}=e
  near(prisonAt,31.2)
  assert.equal(prisonUntil,e.frozen)
  e.stunStart=g.time
  e.stun=prisonUntil+1
  advance(g)
  const during=g.time
  e.common='cleanse'
  g.useCommon(e)
  advance(g)
  const after=g.time
  assert.equal(e.prisonUntil,0)
  // A subsequent equipment freeze has its own control timer.
  e.frozen=e.stun=g.time+.75
  advance(g)
  const track=structuredClone(finishRecording(g).field)
  const {game,seek}=fieldPlayback(g,track)
  const v=game.heroes[5]
  seek(g.time,0)
  assert.ok(v.frozen>g.time&&!v.prisonUntil)
  seek(during,0)
  near(v.prisonAt,prisonAt)
  near(v.prisonUntil,prisonUntil)
  assert.ok(v.stunStart>v.prisonAt)
  seek(31.1,0)
  assert.ok(!v.prisonAt&&!v.prisonUntil)
  seek(after,0)
  assert.ok(!v.frozen&&!v.prisonUntil)
  seek(31.21,0)
  near(v.prisonAt,prisonAt)
})
