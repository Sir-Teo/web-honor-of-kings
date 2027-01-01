import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {healthSegments,status,controlProgress,protectionFrame,threatIcon} from '../web/health.js'
import {attributeState} from '../web/attribute-hud.js'
import {passiveXP} from '../web/skill-order.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {monsterSmite} from '../web/objective-smite.js'
import {fieldPlayback} from '../web/field-playback.js'

function recording(id){
  const g=new Match(heroes.find(h=>h.id===id))
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(g.player,{x:48,y:50,ranks:[1,1,1]})
  Object.assign(g.heroes[5],{x:51,y:50,hp:20000,max:20000})
  beginRecording(g)
  return g
}
function tick(g,n=1){
  for(let i=0;i<n;i++){
    g.tick(1/30)
    captureFrame(g)
  }
}
function at(g,t){
  g.time=t
  captureFrame(g)
}
function replay(g){
  const track=structuredClone(finishRecording(g).field)
  return {...fieldPlayback(g,track),track}
}

test('Sling preserves the owner and the change from gold to white on the trigger tick',()=>{
  const g=recording(153),p=g.player,v=g.heroes[5]
  assert.ok(g.cast(p,1,{x:1,y:0}))
  tick(g,13)
  assert.ok(v.dagger)
  const before=g.time
  tick(g,1)
  g.hurt(p,v,5)
  captureFrame(g)
  assert.ok(v.dagger.triggered)
  const trigger=g.time
  tick(g,100)
  const {game,seek}=replay(g),target=game.heroes[5]
  for(const time of [trigger,0,g.time,before,trigger]){
    seek(time,5)
    if(time===0||time===g.time){assert.ok(!target.dagger);continue}
    assert.equal(target.dagger.owner,game.player)
    assert.equal(target.dagger.triggered,time===trigger)
    assert.deepEqual(Object.keys(target.dagger).sort(),['owner','triggered','until'])
  }
})

test('Golden Cudgel marks and minion threat survive mutation and out-of-order seeks',()=>{
  const g=recording(167),p=g.player,v=g.heroes[5]
  const m=g.add(1,'minion',{x:50,y:50},10000,10,3)
  Object.assign(m,{skin:'archer1',lane:1,focusedLife:p.life})
  at(g,.1)
  assert.ok(g.cast(p,2))
  g.tick(.17)
  at(g,.27)
  assert.equal(v.mark.left,3)
  assert.equal(m.mark.left,3)
  for(const t of [.28,.29,.30]){
    m.mark.left--
    v.mark.left--
    at(g,t)
  }
  m.focusedLife=null
  at(g,.31)
  const {game,seek}=replay(g)
  for(const [time,n] of [[.30,0],[.28,2],[.27,3],[.29,1],[.1,0],[.31,0]]){
    seek(time,1)
    const troop=game.units.find(u=>u.skin==='archer1')
    assert.equal(threatIcon(troop,game.player,time),time===.1?'Battle_MinionHatred':undefined)
    for(const u of [game.heroes[5],troop])assert.equal(u.mark?.left??0,n)
  }
})

test('Time Flux keeps its cast rank through damage, rank changes, expiration and rewind',()=>{
  const g=recording(118),p=g.player
  p.ranks[1]=5
  assert.ok(g.cast(p,1))
  tick(g)
  g.hurt(g.heroes[5],p,400,false,true)
  tick(g)
  p.ranks[1]=6
  tick(g,58)
  assert.equal(p.max-p.hp,220)
  const {game,seek}=replay(g)
  for(const [frame,expected] of [[60,0],[2,180],[1,0],[59,180],[60,0]]){
    seek(frame/30,0)
    assert.equal(healthSegments(game.player,frame/30).pending,expected)
  }
})

test('Shield layers, Time Flux recovery and silence progress match the live bar between movement samples',()=>{
  const g=recording(118),p=g.player
  p.hp=p.max-500
  p.flux={until:4,damage:520}
  Object.assign(p,{silenceStart:1,silence:3,rescueUntil:3,rescue:100,lightUntil:3,lightShield:90,
    manaShieldUntil:2,manaShield:80,stormUntil:3,stormShield:55,bloodUntil:3,furyShield:23,
    iceUntil:3,iceBarrier:33,shield:18.5,veil:42})
  at(g,1)
  const first=healthSegments(p,1)
  p.flux.damage+=80
  p.shield=7.5
  p.wounded=2
  at(g,1.02)
  const second=healthSegments(p,1.02)
  assert.equal(first.pending,130)
  assert.equal(second.pending,150) // Wounded ends before the return.
  p.flux=null
  Object.assign(p,{shield:0,veil:0,immune:5})
  at(g,4)
  const {game,seek}=replay(g),actor=game.player
  seek(4,0)
  assert.equal(status(actor,4)[0],'Battle_WuliMianYi_Tag')
  assert.equal(healthSegments(actor,4).general,0)
  assert.equal(actor.replayShieldAt,null)
  for(const [time,expected] of [[1.02,second],[1,first],[1.02,second]]){
    seek(time,0)
    assert.deepEqual(healthSegments(actor,time),expected)
    assert.equal(actor.replayShieldAt,1)
    assert.equal(controlProgress(actor,time),(3-time)/2)
  }
})

test('Devara energy, stat pulse onset, protection priority and XP use original match time',()=>{
  const g=recording(537),p=g.player
  Object.assign(p,{resolve:5,weapons:new Set([1127]),magicItems:new Set([1227]),indomitable:3,brand:4})
  at(g,1)
  const state=attributeState(p,p,1)
  Object.assign(p,{resolve:6,curtainReady:121})
  at(g,2)
  p.manaShieldReady=125
  at(g,4)
  for(let i=1;i<=180;i++){
    p.xp=passiveXP(0,30+i/30)+(i>=90?10:0)
    at(g,30+i/30)
  }
  const {game,seek,track}=replay(g),actor=game.player
  assert.equal(track.actors.find(a=>a.kind==='hero').changes.replayXP.length,4)
  for(const t of [36,32,33,30.1]){
    seek(t,1)
    assert.equal(actor.xp,passiveXP(0,t)+(t>=33?10:0))
  }
  seek(4,0)
  assert.equal(protectionFrame(actor,4),undefined)
  assert.equal(actor.replayAttribute,null)
  seek(2,0)
  assert.equal(actor.resolve,6)
  assert.equal(status(actor,2)[0],'controlled_immunity')
  assert.deepEqual(actor.replayAttribute,{...state,start:1})
  assert.equal(protectionFrame(actor,2),'Battle_SoulFore_ChiRe')
  seek(1,0)
  assert.equal(actor.resolve,5)
  assert.equal(protectionFrame(actor,1),'Battle_SoulFore_Mingdao')
  seek(0,0)
  assert.equal(actor.resolve||0,0)
  assert.equal(protectionFrame(actor,0),undefined)
})

test('Time Flux retains Bloodline tiers at fractional HP thresholds through overlapping healing reductions',()=>{
  const g=recording(118),p=g.player
  Object.assign(p,{hp:900.01,max:1001,defenseItems:new Set([1334]),flux:{until:5,damage:200},imperil:3,imperilItem:1331})
  const frames=[]
  function sample(t,expected){
    at(g,t)
    const pending=healthSegments(p,t).pending
    assert.ok(Math.abs(pending-expected)<1e-8)
    frames.push([t,pending,p.imperilItem])
  }
  sample(1,52.5)
  p.imperil=5.5
  sample(1.01,34.125)
  Object.assign(p,{hp:800.01,wounded:6,imperilItem:12211})
  sample(1.02,5.5)
  p.wounded=5 // Exactly at payout, only Imperil will still apply.
  sample(2.2,35.75)
  p.defenseItems=null
  sample(2.3,32.5)
  p.imperil=5
  sample(3.2,50)
  sample(6,0)
  const {game,seek,track}=replay(g)
  assert.deepEqual(track.actors.find(a=>a.kind==='hero').changes.replayBloodline,[1,.05,1.02,.1,2.3,0])
  for(const [t,pending,item] of [...frames].reverse().concat(frames)){
    seek(t,0)
    assert.equal(healthSegments(game.player,t).pending,pending)
    assert.equal(game.player.imperilItem,item)
  }
})

test('rewinding across income changes and the level-up keeps the live XP remainder',()=>{
  const g=recording(166)
  at(g,29)
  tick(g,65*30)
  assert.deepEqual([g.player.level,g.player.xp],[2,5])
  const {game,seek,track}=replay(g)
  // The rate change itself needs no extra sample between the initial
  // anchor and the level-up. A seek can resolve each whole-second tick.
  const xp=track.actors.find(a=>a.kind==='hero').changes.replayXP
  assert.deepEqual(xp.filter((_,i)=>i%2===0),[0,93])
  for(const [time,level,amount] of [[93,2,2],[59.99,1,60],[60,1,63],[29.99,1,0],
    [30,1,2],[92.99,1,159],[94,2,5],[60.99,1,63]]){
    seek(time,1)
    assert.deepEqual([game.player.level,game.player.xp],[level,amount])
  }
})

test('XP replay stores a new rate when the leader changes and seeks in both directions',()=>{
  const g=recording(166),p=g.player,leader=g.heroes[8]
  at(g,29)
  tick(g,60)
  leader.level=2
  at(g,31)
  tick(g,30)
  leader.level=3
  at(g,32)
  tick(g,30)
  const {game,seek,track}=replay(g)
  const xp=track.actors.find(a=>a.kind==='hero').changes.replayXP
  assert.equal(xp.length,6)
  assert.deepEqual([xp[1].xpBonus,xp[3].xpBonus,xp[5].xpBonus],[0,10,40])
  for(const [time,expected] of [[33,9],[31.5,4],[29.999,0],[30,2],[30.5,2],[32.5,6.2],[33,p.xp]]){
    seek(time,1)
    assert.ok(Math.abs(game.player.xp-expected)<1e-7)
  }
  // Original recordings have no multiplier.
  delete track.incomeTicks
  delete xp[1].xpBonus
  const old=fieldPlayback(g,track)
  old.seek(30.5,1)
  assert.ok(Math.abs(old.game.player.xp-.95)<1e-7)
})

test('a pit alert keeps the first attack time after seeking across its exit',()=>{
  const g=recording(166),b=g.bosses[0],a=g.heroes[1]
  Object.assign(g.player,b.spawn)
  Object.assign(b,{hp:b.max,aggro:a,alertAt:241})
  at(g,241.1)
  at(g,241.4)
  b.aggro=g.player
  at(g,242)
  const {game,seek}=replay(g)
  for(const [time,icon,start] of [[242,'Battle_MonsterIcon',242],[241.4],[241.2,'Battle_EnemyInGrass',241]]){
    seek(time,1)
    const boss=game.bosses[0]
    assert.equal(threatIcon(boss,game.player,time),icon)
    assert.equal(boss.replayThreat?.start,start)
  }
})

test('ally Smite replays keep the live threshold through a penalty, control, cooldown and rewind',()=>{
  const g=recording(166),b=g.bosses[0],j=g.heroes.find(u=>!u.team&&u.common==='smite')
  Object.assign(b,{hp:1601})
  Object.assign(j,{x:b.x-5,y:b.y,level:1,jungle:true})
  at(g,241)
  b.hp=1600
  at(g,241.1)
  at(g,241.2)
  j.primalUntil=331
  at(g,242)
  j.stun=243
  at(g,242.5)
  at(g,243)
  j.commonReady=273
  at(g,244)
  const {game,seek,track}=replay(g)
  const rows=track.actors.find(a=>a.slot===g.units.indexOf(b)).changes.replaySmite
  assert.deepEqual(rows.filter((_,i)=>!(i%2)),[241,241.1,242,242.5,243,244])
  for(const [t,damage,lethal] of [[244],[241.1,1600,true],[241,1600,false],[242.5],[243,640,false],[242,640,false],[0]]){
    seek(t,5)
    assert.deepEqual(monsterSmite(game,game.bosses[0]),damage?{ally:true,damage,lethal}:null)
  }
})

test('personal Smite never invents a replay marker outside the original team sight or while on cooldown',()=>{
  const g=recording(538),p=g.player,c=g.camps[0]
  Object.assign(c,{hp:1300,max:6000})
  at(g,32)
  Object.assign(p,{x:c.x+10,y:c.y})
  at(g,33)
  p.x=c.x+4
  at(g,34)
  p.commonReady=65
  at(g,35)
  const {game,seek}=replay(g)
  for(const [t,lethal] of [[34,true],[33,false],[32],[35],[34,true]]){
    seek(t,1)
    assert.deepEqual(monsterSmite(game,game.camps[0]),lethal==null?null:{ally:false,damage:1500,lethal})
  }
})

test('Souleater keeps the live shield without duplicating future conversions in replay recovery',()=>{
  const g=recording(123),p=g.player
  p.hp=800
  assert.ok(g.cast(p,1,{x:1,y:0}))
  const samples=[]
  for(const n of [6,30,30,30,30,30]){
    tick(g,n)
    const {general,pending}=healthSegments(p,g.time)
    assert.equal(pending,0)
    samples.push([g.time,general])
  }
  assert.ok(samples[0][1]>samples[1][1]&&samples.at(-1)[1]===0)
  const {game,seek}=replay(g)
  for(const [time,shield] of samples.reverse()){
    seek(time,0)
    const {general,pending}=healthSegments(game.player,time)
    assert.equal(general,shield)
    assert.equal(pending,0)
  }
})
