import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {dist} from '../web/kits.js'
import {sendSignal,activeCall,signalTarget} from '../web/signals.js'
import {defenseOrder,organizeDefense,guardWave} from '../web/base-defense.js'
import {recallDuration} from '../web/recall.js'

function setup(team=0){
  const g=new Match(heroes[0])
  g.time=330
  const base=g.bases[team]
  const [high,inner,outer]=g.defenses.filter(d=>d.team===team&&d.lane===1)
  inner.hp=outer.hp=0
  const allies=g.heroes.filter(h=>h.team===team)
  const u=allies.find(h=>h.hero.lane==='Jungle')
  const enemy=g.heroes.find(h=>h.team!==team)
  const m=Object.assign(g.add(1-team,'minion',high,2000,80,2),{lane:1})
  const advance=()=>{g.time+=.4;organizeDefense(g)}
  return {g,base,high,inner,allies,u,m,enemy,advance}
}

test('a locked gate or an unseen wave cannot summon defenders',()=>{
  const {g,high,inner,allies,m,advance}=setup()
  inner.hp=inner.max
  advance()
  assert.equal(g.defenders.size,0)
  inner.hp=0
  m.x=high.x+14
  assert.equal(g.concealed(m,0),true)
  advance()
  assert.equal(g.defenders.size,0)
  g.scouts=[{team:0,x:m.x,y:m.y,range:4,until:g.time+1}]
  advance()
  assert.equal(allies.filter(h=>h!==g.player&&defenseOrder(g,h)).length,1)
  const responder=allies.find(h=>h!==g.player&&defenseOrder(g,h))
  assert.equal(defenseOrder(g,responder).objective,high)
  responder.life++
  assert.equal(defenseOrder(g,responder),undefined)
  g.scouts=[]
  advance()
  assert.equal(g.defenders.size,0)
})

test('both teams leave camps and take a real Recall when it saves travel time',()=>{
  for(const team of [0,1]){
    const {g,high,u,allies,advance}=setup(team)
    for(const h of allies)if(h!==u)h.hp=0
    const side=g.defenses.find(d=>d.team===team&&d.tier===3&&d.lane===2)
    Object.assign(u,{x:side.x,y:side.y,camp:g.camps[0]})
    advance()
    assert.equal(defenseOrder(g,u).objective,high)
    const before=[u.x,u.y]
    g.bot(u,1/30)
    assert.equal(u.camp,null)
    assert.equal(u.recall,g.time+recallDuration)
    assert.deepEqual([u.x,u.y],before)
    g.hurt(g.heroes.find(h=>h.team!==team),u,100)
    assert.equal(u.recall,0)
    g.bot(u,1/30)
    assert.equal(u.recall,0)
    assert.ok(dist(u,high)<dist({x:before[0],y:before[1]},high))
  }
})

test('an imminent shot or visible pursuer prevents a defensive Recall',()=>{
  for(const mode of ['bolt','enemy']){
    const {g,u,allies,enemy,advance}=setup()
    for(const h of allies)if(h!==u)h.hp=0
    Object.assign(u,{x:86,y:25})
    if(mode==='bolt')g.shots.push({u:enemy,v:u,life:u.life})
    else Object.assign(enemy,{x:83,y:25})
    advance()
    assert.ok(defenseOrder(g,u))
    g.bot(u,1/30)
    assert.equal(u.recall,0)
  }
})

test('a tower loss rallies the team across the vision gap without revealing a hidden attacker',()=>{
  const {g,high,m,base,u,advance}=setup()
  advance()
  high.hp=0;high.destroyedAt=g.time
  m.hp=0
  advance()
  assert.equal(defenseOrder(g,u).objective,base)
  g.time=high.destroyedAt+8
  organizeDefense(g)
  assert.equal(defenseOrder(g,u),undefined)
  base.underAttackUntil=g.time+1
  advance()
  assert.equal(defenseOrder(g,u).objective,base)
  assert.equal(signalTarget(g,u,defenseOrder(g,u)),null)
})

test('clear the covering wave before dueling a diver on either side of the map',()=>{
  for(const team of [0,1]){
    const {g,high,u,m,enemy,advance}=setup(team)
    Object.assign(u,{x:high.x,y:high.y+1})
    Object.assign(enemy,{x:high.x,y:high.y+2})
    m.x+=3
    advance()
    assert.equal(signalTarget(g,u,defenseOrder(g,u)),m)
    m.invulnerable=g.time+1
    assert.equal(signalTarget(g,u,defenseOrder(g,u)),enemy)
    m.invulnerable=0
    m.x=high.x+high.range+1
    assert.equal(signalTarget(g,u,defenseOrder(g,u)),enemy)
    enemy.hp=0
    m.hp=0
    assert.equal(signalTarget(g,u,defenseOrder(g,u)),null)
  }
})

test('local orders override defense and automated rotations leave the player controls alone',()=>{
  const {g,high,u,advance}=setup()
  Object.assign(u,{x:high.x,y:high.y})
  advance()
  assert.ok(defenseOrder(g,u))
  const before=[g.player.x,g.player.y]
  g.playerActions(1/30)
  assert.deepEqual([g.player.x,g.player.y],before)
  assert.equal(g.player.recall,0)
  assert.equal(g.call,undefined)
  assert.ok(sendSignal(g,'retreat',u))
  assert.ok(activeCall(g,u))
  assert.equal(defenseOrder(g,u),undefined)
  advance()
  assert.equal(defenseOrder(g,u),undefined)
})

test('a hero finishing the opposing crystal with a wave stays in a simultaneous push',()=>{
  const {g,u,high,advance}=setup()
  const enemy=g.bases[1]
  for(const d of g.defenses)if(d.team&&d.lane===1)d.hp=0
  high.hp=0;high.destroyedAt=g.time
  Object.assign(u,{x:enemy.x,y:enemy.y})
  const cover=g.add(0,'minion',enemy,3000,1,1)
  advance()
  assert.equal(defenseOrder(g,u),undefined)
  cover.hp=0
  advance()
  assert.equal(defenseOrder(g,u).objective,g.bases[0])
})

test('gather markers follow the breach in replays without spending the player radio',async()=>{
  const {signalRecorder,signalsAt}=await import('../web/signal-recording.js')
  const {g,high,base,u,advance}=setup()
  const track=signalRecorder(g)
  Object.assign(u,{x:high.x,y:high.y})
  advance();track.capture()
  const start=g.time
  assert.equal(g.teamMessages[0].sender,u.hero.name)
  assert.equal(g.teamMessages[0].image,'assets/signal-gather.png')
  advance();track.capture()
  assert.equal(g.teamMessages.length,1)
  high.hp=0;high.destroyedAt=g.time
  advance();track.capture()
  const breach=g.time
  assert.equal(g.teamMessages.length,2)
  assert.equal(g.teamMessages[1].text,'Defend crystal')
  advance();track.capture()
  assert.ok(sendSignal(g,'retreat',u))
  const data=structuredClone(track.finish())
  const at=t=>signalsAt(data,t,g.heroes).map(c=>[c.icon,c.x,c.y])
  assert.deepEqual(at(start),[['gather',high.x,high.y]])
  assert.deepEqual(at(breach),[['gather',base.x,base.y]])
  assert.deepEqual(at(g.time),[['retreat',u.x,u.y]])
  assert.equal(data.events.length,3)
  assert.deepEqual(data.gestures,[])
})

test('opposing rallies stay private, and Practice and Easy opponents skip automatic rotations',()=>{
  for(const mode of ['Standard','Easy','Practice']){
    const {g,advance,allies}=setup(1)
    if(mode==='Practice')g.practice={}
    else g.difficulty=mode
    advance()
    assert.equal(allies.some(h=>defenseOrder(g,h)),mode==='Standard')
    assert.ok(!g.defenseSignal)
    assert.equal(g.teamMessages?.length||0,0)
  }
})

test('an intact lane at the crystal does not divert defenders from the gate taking fire',()=>{
  const {g,high,u,m,advance}=setup()
  const other=g.defenses.filter(d=>d.team===0&&d.lane===0)
  for(const d of other)d.hp=0
  Object.assign(u,{x:high.x,y:high.y})
  high.underAttackUntil=g.time+2
  assert.ok(dist(m,g.bases[0])>g.bases[0].range)
  advance()
  assert.equal(defenseOrder(g,u).objective,high)
})

test('pressing Defend keeps teammates on the covering minion even with a closer enemy hero',()=>{
  const {g,high,u,enemy,m,advance}=setup()
  Object.assign(u,{x:high.x,y:high.y+1})
  Object.assign(enemy,{x:high.x,y:high.y+.5})
  m.x+=4
  advance()
  assert.equal(signalTarget(g,u,defenseOrder(g,u)),m)
  assert.ok(sendSignal(g,'objective',high))
  assert.equal(activeCall(g,u),g.call)
  assert.equal(signalTarget(g,u,g.call),m)
  m.hp=0
  assert.equal(signalTarget(g,u,g.call),enemy)
  enemy.hp=0
  assert.equal(signalTarget(g,u,g.call),null)
})

test('one bot covers an unescorted wave until the crystal needs reinforcements',()=>{
  for(const team of [0,1]){
    const {g,high,base,m,allies,enemy,advance}=setup(team)
    const count=()=>allies.filter(u=>u!==g.player&&defenseOrder(g,u)).length
    high.hp=0
    Object.assign(m,{x:base.x,y:base.y})
    advance()
    assert.equal(count(),1)
    base.underAttackUntil=g.time+3
    advance()
    assert.equal(count(),2)
    base.hp=base.max/2
    advance()
    assert.equal(count(),team?5:4)
    base.hp=base.max
    Object.assign(enemy,{x:base.x+1,y:base.y})
    advance()
    assert.equal(count(),team?5:4)
    enemy.hp=0
    high.destroyedAt=g.time
    advance()
    assert.equal(count(),team?5:4)
  }
})

function stalledWave(team){
  const g=new Match(heroes[0])
  g.time=390
  g.wave=Infinity
  const u=g.heroes.find(h=>h.team===team&&h.hero.lane==='Farm Lane')
  const [high,inner,outer]=g.defenses.filter(d=>d.team===team&&d.lane===2)
  inner.hp=outer.hp=0
  Object.assign(u,{x:high.x,y:high.y,nextShop:Infinity,heroCombat:380})
  const at={x:high.x+(team?0:12),y:high.y+(team?12:0)}
  const m=Object.assign(g.add(1-team,'minion',at,100,80,2),{lane:2,reward:{gold:42,xp:65}})
  const ally=g.heroes.find(h=>h!==u&&h.team===team&&h.hero.lane==='Roaming')
  Object.assign(ally,{...at,roam:{tier:1}})
  const enemy=g.heroes.find(h=>h.team!==team)
  organizeDefense(g)
  return {g,u,high,m,ally,enemy}
}

test('an assigned marksman can collect a support finish without leaving tower cover',()=>{
  for(const team of [0,1]){
    const {g,u,high,m,ally}=stalledWave(team)
    const defense=defenseOrder(g,u)
    assert.equal(defense?.objective,high)
    assert.equal(signalTarget(g,u,defense),null)
    const gold=u.gold,xp=u.xp
    assert.ok(dist(u,m)>10)
    for(let i=0;i<55;i++){
      g.bot(u,1/30)
      g.time+=1/30
      assert.ok(dist(u,high)<=high.range)
      if(dist(u,m)<=g.attackReach(u))break
    }
    assert.ok(dist(u,m)<=g.attackReach(u))
    g.bot(u,1/30)
    assert.ok(g.shots.some(s=>s.u===u&&s.v===m))
    g.hurt(ally,m,500)
    assert.equal(u.gold-gold,63)
    assert.equal(u.xp-xp,65)
  }
})

test('defenders respect cover, vision and urgent threats while intercepting a stalled wave',()=>{
  for(const mode of ['healthy','hidden','escort','out of reach','low health','combat','stunned tower','immune','other lane','flying','dead']){
    const {g,u,high,m,enemy}=stalledWave(0)
    if(mode==='hidden')g.concealed=v=>v===m
    if(mode==='escort')Object.assign(enemy,{x:high.x+9,y:high.y})
    if(mode==='out of reach')m.x=high.x+high.range+g.attackReach(u)+.1
    if(mode==='low health')u.hp=u.max*.5
    if(mode==='combat')u.heroCombat=g.time-2
    if(mode==='stunned tower')high.stun=g.time+1
    if(mode==='immune')m.immune=g.time+1
    if(mode==='other lane')m.lane=0
    if(mode==='flying')m.flight={}
    if(mode==='dead')m.hp=0
    assert.equal(guardWave(g,u,high,1/30),mode==='healthy',mode)
  }
})
