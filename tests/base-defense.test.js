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

function guardRace(){
  const scene=setup()
  const {g,allies}=scene
  const archer=allies.find(h=>h.hero.lane==='Farm Lane')
  const guard=allies.find(h=>h.hero.lane==='Roaming')
  for(const h of allies)if(h!==g.player&&h!==archer&&h!==guard)
    Object.assign(h,{hp:0,deadUntil:g.time+60})
  Object.assign(archer,{x:34,y:94,step:4})
  return {...scene,archer,guard}
}

test('a ranged responder beats the respawned guard as home speed fades',()=>{
  const {g,archer,guard,m}=guardRace()
  const start=g.time
  g.respawn(guard)
  // Isolate the first basic attack against a stationary visible soldier.
  g.wave=Infinity
  g.defend=()=>{}
  m.stun=start+10
  for(const u of [archer,guard])Object.assign(u,{cd:[600,600,600],nextShop:600,commonReady:600})
  const act=g.bot.bind(g)
  g.bot=(u,dt)=>{if(u===archer||u===guard)act(u,dt)}
  for(let i=0;i<120&&m.hp===m.max;i++){
    g.tick(1/30)
    assert.ok(defenseOrder(g,archer))
    assert.equal(defenseOrder(g,guard),undefined)
  }
  assert.ok(archer.attackAt>start&&archer.attackAt<=start+3.4)
  assert.ok(m.hp<m.max)
})

test('post-Recall travel only benefits from the part of Sprint left at the fountain',()=>{
  for(const seconds of [2,5]){
    const {g,archer,guard}=guardRace()
    Object.assign(archer,{x:50,y:50,recall:g.time+2,sprintUntil:g.time+seconds})
    organizeDefense(g)
    assert.deepEqual([...g.defenders.keys()],[seconds===2?guard:archer])
  }
})

test('only a safe Recall can beat a defender already walking to the gate',()=>{
  for(const risk of ['combat','shot','pursuer','hidden']){
    const {g,archer,guard,enemy}=guardRace()
    Object.assign(archer,{x:70,y:30})
    Object.assign(guard,{x:54,y:46})
    if(risk==='combat')archer.lastFight=g.time
    if(risk==='shot')g.shots.push({u:enemy,v:archer,life:archer.life})
    if(risk==='pursuer'||risk==='hidden')
      Object.assign(enemy,{x:76,y:24,hiddenUntil:risk==='hidden'?g.time+5:0})
    organizeDefense(g)
    const safe=risk==='hidden'
    const chosen=safe?archer:guard
    assert.deepEqual([...g.defenders.keys()],[chosen],risk)
    assert.equal(g.defenders.get(chosen).recall,safe,risk)
  }
})

test('a guard in reach of the visible wave keeps the post through a brief lock',()=>{
  const {g,archer,guard,m,high,advance}=guardRace()
  Object.assign(m,{x:high.x+8,y:high.y})
  Object.assign(guard,{x:high.x,y:high.y})
  Object.assign(archer,{x:high.x+15,y:high.y})
  advance()
  assert.ok(defenseOrder(g,archer))
  assert.equal(signalTarget(g,archer,defenseOrder(g,archer)),m)
  // With both heroes in range, keep the assigned guard for a short stun.
  guard.x=m.x
  archer.stun=g.time+1
  advance()
  assert.ok(defenseOrder(g,archer))
  archer.stun=g.time+2
  advance()
  assert.deepEqual([...g.defenders.keys()],[guard])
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

function defensiveReturn(team=0,lane='Farm Lane'){
  const scene=setup(team)
  const {g,allies,advance}=scene
  const u=allies.find(h=>h.hero.lane===lane)
  for(const h of allies)if(h!==u)h.hp=0
  const side=g.defenses.find(d=>d.team!==team&&d.tier===3&&d.lane===2)
  // Keep the return channel clear of the enemy outer tower.
  Object.assign(u,{x:team?85:side.x,y:team?side.y:85,nextShop:Infinity})
  advance()
  assert.ok(defenseOrder(g,u))
  g.bot(u,1/30)
  assert.equal(u.recall,g.time+recallDuration)
  return {...scene,u}
}

test('a defender first escapes an active enemy tower before attempting a defensive Recall',()=>{
  const {g,allies,advance}=setup()
  const u=allies.find(h=>h.hero.lane==='Farm Lane')
  for(const h of allies)if(h!==u)h.hp=0
  const side=g.defenses.find(d=>d.team!==u.team&&d.tier===3&&d.lane===2)
  Object.assign(u,{x:side.x,y:side.y,nextShop:Infinity})
  advance()
  assert.ok(defenseOrder(g,u))
  g.bot(u,1/30)
  assert.ok(!u.recall)
  assert.ok(dist(u,side)>0)
})

test('healthy defenders keep their position when a teammate clears the wave during Recall',()=>{
  for(const team of [0,1]){
    const {u,m,advance}=defensiveReturn(team)
    const position=[u.x,u.y]
    const until=u.recall
    m.hp=0
    advance()
    advance()
    advance()
    assert.equal(u.recall,until)
    advance()
    assert.equal(u.recall,0)
    assert.deepEqual([u.x,u.y],position)
  }
})

test('a renewed defense or a fresh breach resets the time without an assignment',()=>{
  for(const breach of [true,false]){
    const {g,u,m,advance,high,base}=defensiveReturn()
    const until=u.recall
    m.hp=0
    advance()
    advance()
    if(breach){
      high.hp=0
      high.destroyedAt=g.time
    }else m.hp=m.max
    advance()
    advance()
    assert.equal(defenseOrder(g,u).objective,breach?base:high)
    assert.equal(u.recall,until)
    high.destroyedAt=0
    m.hp=0
    advance()
    advance()
    assert.equal(u.recall,until)
    advance()
    advance()
    assert.equal(u.recall,0)
  }
})

test('retreat, healing, mana, new channels and Nimbus flights can still return home',()=>{
  for(const reason of ['retreat','hurt','mana','new','nimbus']){
    const {g,u,m,advance}=reason==='nimbus'?defensiveReturn(1,'Jungle'):defensiveReturn()
    m.hp=0
    if(reason==='retreat')u.retreat=true
    if(reason==='hurt')u.hp=u.max*.6
    if(reason==='mana')u.mana=u.maxMana*.25
    if(reason==='new'){
      assert.equal(g.toggleRecall(u),false)
      g.time+=.1
      assert.ok(g.toggleRecall(u))
    }
    if(reason==='nimbus'){
      assert.ok(g.toggleRecall(u))
      assert.ok(u.nimbus)
    }
    const until=u.recall
    for(let i=0;i<5;i++)advance()
    assert.equal(u.recall,until,reason)
  }
})

test('a canceled defensive Recall ends on its actual replay tick without a jump to the fountain',async()=>{
  const {beginRecording,captureFrame,finishRecording,frameAt}=await import('../web/map-recording.js')
  const {g,u,m}=defensiveReturn()
  const index=g.heroes.indexOf(u)
  const origin={x:u.x,y:u.y}
  beginRecording(g)
  m.hp=0
  // Isolate the channel change from the bot’s next movement decision.
  g.bot=g.defend=g.playerActions=()=>{}
  g.wave=Infinity
  for(let n=0;n<70&&u.recall;n++){
    g.tick(1/30)
    captureFrame(g)
  }
  assert.equal(u.recall,0)
  const stopped=g.time
  g.tick(1/30)
  const track=structuredClone(finishRecording(g))
  assert.equal(frameAt(track,stopped-1/30).heroes[index].recall,true)
  const h=frameAt(track,stopped).heroes[index]
  assert.equal(h.recall,false)
  assert.ok(dist(origin,h)<.01)
})

function splitPush(team=0){
  const g=new Match(heroes[0])
  g.time=600
  const allies=g.heroes.filter(h=>h.team===team)
  const [a,b]=allies.slice(1)
  for(const u of allies)Object.assign(u,{x:50,y:50})
  const posts=[0,2].map((lane,i)=>{
    const [high,inner,outer]=g.defenses.filter(d=>d.team===team&&d.lane===lane)
    inner.hp=outer.hp=0
    Object.assign([a,b][i],{x:high.x,y:high.y})
    const troop=Object.assign(g.add(1-team,'minion',high,1600,100,2),{lane})
    return {high,troop}
  })
  const advance=()=>{g.time+=.4;organizeDefense(g)}
  const guards=at=>allies.filter(u=>u!==g.player&&defenseOrder(g,u)?.objective===at)
  return {g,allies,a,b,posts,advance,guards}
}

test('both teams split unescorted waves between exposed gates and release only the cleared post',()=>{
  for(const team of [0,1]){
    const {g,a,b,posts:[left,right],advance,guards}=splitPush(team)
    advance()
    assert.deepEqual(guards(left.high),[a])
    assert.deepEqual(guards(right.high),[b])
    if(!team)assert.equal(g.teamMessages.length,1)
    left.troop.hp=0
    advance()
    assert.deepEqual(guards(right.high),[b])
    assert.equal(defenseOrder(g,a),undefined)
    right.high.underAttackUntil=g.time+2
    advance()
    assert.equal(guards(right.high).length,2)
  }
})

test('a fresh breach recalls both posts, then spare defenders can cover a second lane',()=>{
  for(const team of [0,1]){
    const {g,a,b,allies,posts:[left,right],advance,guards}=splitPush(team)
    const base=g.bases[team]
    left.high.hp=0
    left.high.destroyedAt=g.time
    Object.assign(left.troop,{x:base.x,y:base.y})
    Object.assign(a,{x:base.x,y:base.y})
    advance()
    assert.equal(guards(base).length,allies.filter(u=>u!==g.player).length)
    g.time+=8
    advance()
    assert.deepEqual(guards(base),[a])
    assert.deepEqual(guards(right.high),[b])
    base.hp=base.max/2
    advance()
    assert.equal(guards(base).length,allies.filter(u=>u!==g.player).length)
  }
})

test('a local clear leaves the other gate staffed and avoids sending an extra guard to the same wave',()=>{
  const {g,a,b,posts:[left,right],advance,guards}=splitPush()
  advance()
  assert.ok(dist(b,left.troop)<34)
  assert.ok(sendSignal(g,'wave',left.troop))
  assert.deepEqual([...g.call.responders.keys()],[a])
  advance()
  assert.deepEqual(guards(left.high),[])
  assert.deepEqual(guards(right.high),[b])
  a.retreat=true
  advance()
  assert.equal(guards(left.high).length,1)
  assert.deepEqual(guards(right.high),[b])
})

test('with one defender the attacked gate wins, then a fresh breach takes precedence',()=>{
  for(const team of [0,1]){
    const {g,a,allies,posts:[left,right],advance}=splitPush(team)
    for(const u of allies)if(u!==a)u.hp=0
    right.high.underAttackUntil=g.time+2
    advance()
    assert.equal(defenseOrder(g,a).objective,right.high)
    left.high.hp=0
    left.high.destroyedAt=g.time
    advance()
    assert.equal(defenseOrder(g,a).objective,g.bases[team])
  }
})

test('a displaced ally under fire cannot erase the other reachable assignment',()=>{
  const {g,a,b,allies,posts:[left],advance}=splitPush()
  for(const u of allies)if(u!==a&&u!==b)u.hp=0
  Object.assign(b,{x:29,y:24,lastFight:g.time})
  left.high.underAttackUntil=g.time+2
  advance()
  assert.equal(defenseOrder(g,a)?.objective,left.high)
  assert.equal(defenseOrder(g,b),undefined)
})
