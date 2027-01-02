import {utilityDetails} from '../web/utility-details.js'
import {channelRisk,recallReadout} from '../web/recall-hud.js'
import {recallProgress} from '../web/recall.js'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'

function arena(id=142){
  const cues=[]
  const g=new Match(heroes.find(h=>h.id===id),{},key=>cues.push(key))
  g.wave=Infinity;g.defend=()=>{};g.bot=()=>{}
  const p=g.player,e=g.heroes[5]
  Object.assign(p,{x:50,y:50,hp:1500,mana:0})
  const step=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,p,e,cues,step}
}

test('Recall returns to the fountain on the last channel tick across a clock boundary',()=>{
  const {g,p,step}=arena()
  g.time=15155/30
  assert.ok(g.toggleRecall(p))
  step(209)
  assert.equal(p.x,50)
  step(1)
  assert.equal(p.returnedAt,15365/30)
  assert.equal(dist(p,p.spawn),0)
})

test('Recall clears movement orders, channels for seven seconds and returns to a healing fountain',()=>{
  const {g,p,step}=arena()
  g.order({x:60,y:50})
  assert.ok(g.toggleRecall(p))
  assert.equal(g.input.order,null)
  assert.equal(p.recall,7)
  step(105)
  assert.ok(Math.abs(recallProgress(p,g.time)-.5)<1e-6)
  step(104)
  assert.equal(p.x,50)
  step(2)
  assert.equal(p.recall,0)
  assert.equal(dist(p,p.spawn),0)
  assert.ok(g.time-p.returnedAt<.04)
  assert.equal(recallProgress(p,g.time),0)
  assert.ok(p.hp>1500)
})

test('movement, incoming hits, attacking, casting and toggling again cancel Recall',()=>{
  for(const act of [
    (g,p)=>g.toggleRecall(p),
    (g,p,e)=>g.hurt(e,p,5),
    g=>g.input.move.x=1,
    g=>g.input.attack=true,
    (g,p)=>g.cast(p,0),
    g=>g.order({x:60,y:50}),
    (g,p)=>g.recover(p)
  ]){
    const {g,p,e,step}=arena()
    p.mana=300
    assert.ok(g.toggleRecall(p))
    act(g,p,e)
    step(1)
    assert.equal(p.recall,0)
    assert.equal(p.returnedAt,undefined)
  }
})

test('Recovery has five pulses, separate cooldown and respects reduced healing',()=>{
  const {g,p,step,cues}=arena()
  p.wounded=6;p.commonReady=30
  assert.ok(g.recover(p))
  assert.equal(p.recoverUntil,5)
  assert.equal(p.recoveryReady,60)
  assert.equal(p.commonReady,30)
  assert.equal(g.recover(p),false)
  step(151)
  assert.ok(Math.abs(p.hp-(1500+p.max*.015+p.hero.regen*.1))<.01)
  assert.ok(Math.abs(p.mana-p.maxMana*(.15+.005*g.time))<.01)
  assert.deepEqual(cues,['recovery'])
  g.time=60
  assert.ok(g.recover(p))
})

test('Recovery restores HP and mana on all five pulses at every tick phase across a clock boundary',()=>{
  for(let phase=0;phase<30;phase++){
    const {g,p,step}=arena()
    const tick=60*30+phase
    g.time=tick/30
    const pulses=[]
    const pulse=g.healingPulse.bind(g)
    g.healingPulse=(u,source,...args)=>{
      if(u===p&&source==='recovery')pulses.push(g.time)
      pulse(u,source,...args)
    }
    assert.ok(g.recover(p))
    assert.equal(p.recoveryReady,(tick+1800)/30)
    assert.equal(p.recoverUntil,(tick+150)/30)
    step(120)
    assert.deepEqual(pulses,[1,30,60,90,120].map(dt=>(tick+dt)/30))
    assert.ok(Math.abs(p.hp-1500-p.max*.15)<.01)
    assert.ok(Math.abs(p.mana-p.maxMana*(.15+.005*4))<.01)
  }
})

test('an incoming hit interrupts Recovery even through a shield without refunding it',()=>{
  const {g,p,e,step}=arena()
  p.shield=400;p.shieldUntil=10
  g.recover(p)
  step(10)
  const hp=p.hp
  g.hurt(e,p,100)
  assert.equal(p.recoverUntil,0)
  step(150)
  assert.equal(p.hp,hp+p.hero.regen)
  assert.equal(p.recoveryReady,60)
})

test('dead or stunned heroes cannot start either action and full heroes preserve Recovery',()=>{
  const {g,p}=arena()
  p.hp=0
  assert.equal(g.recover(p),false)
  assert.equal(g.toggleRecall(p),false)
  p.hp=2000;p.stun=1
  assert.equal(g.recover(p),false)
  assert.equal(g.toggleRecall(p),false)
  p.stun=0;p.hp=p.max;p.mana=p.maxMana
  assert.equal(g.recover(p),false)
  assert.equal(p.recoveryReady,0)
})

test('APK recall meshes have valid UVs, triangles and animation frames through completion',()=>{
  const {models,effects}=JSON.parse(readFileSync('web/assets/recall.json'))
  for(const {position,uv,index} of Object.values(models)){
    assert.equal(position.length/3,uv.length/2)
    assert.ok(index.length>0&&index.length%3===0)
    assert.ok(index.every(i=>i>=0&&i<position.length/3))
  }
  for(const [key,{parts,rate}] of Object.entries(effects)){
    assert.ok(parts.column)
    for(const [name,part] of Object.entries(parts)){
      assert.ok(models[name])
      assert.ok(part.frames.length>(key==='channel'?7:1)*rate)
      assert.ok(part.frames.every(row=>row.every(Number.isFinite)))
    }
  }
  assert.equal(effects.channel.parts.column.frames[0][3],0)
  assert.ok(effects.channel.parts.lift.frames[208][4]<0)
  assert.equal(effects.arrival.parts.column.frames.at(-1)[3],0)
})

test('healing visuals respect vision, interruptions and recipient lives',async()=>{
  const {pulseVisible}=await import('../web/healing-effects.js')
  const {g,p,step}=arena()
  p.common='heal'
  assert.ok(g.recover(p))
  step(1)
  assert.ok(g.useCommon(p))
  const visible=new Set(),hidden=new Set([p])
  const pulse=source=>g.fx.find(f=>f.kind==='healing'&&f.source===source&&f.target===p)
  const recovery=pulse('recovery'),heal=pulse('heal')
  for(const f of [recovery,heal]){
    assert.ok(pulseVisible(f,visible))
    assert.equal(pulseVisible(f,hidden),false)
  }
  g.hurt(g.heroes[5],p,10)
  assert.equal(pulseVisible(recovery,visible),false)
  assert.ok(pulseVisible(heal,visible))
  p.life++
  assert.equal(pulseVisible(heal,visible),false)
})

test('natural recovery pays once per five seconds regardless of simulation step size',()=>{
  for(const [id,value] of [[142,47],[169,41],[174,36],[112,42],[105,78]]){
    const {g,p,step,cues}=arena(id)
    p.combatUntil=40
    step(149)
    assert.equal(p.hp,1500)
    step(1)
    assert.equal(p.hp,1500+value)
    step(1)
    assert.equal(p.hp,1500+value)
    g.tick(10)
    assert.equal(p.hp,1500+3*value)
    assert.equal(p.healing,0)
    assert.deepEqual(cues,[])
  }
})

test('natural recovery combines with Arcana before anti-heal and cannot revive or overheal',()=>{
  const {g,p,step}=arena()
  p.bonus.regen=50
  p.imperil=6
  step(150)
  assert.ok(Math.abs(p.hp-(1500+97*.65))<1e-8)
  p.hp=p.max-1
  g.tick(5)
  assert.equal(p.hp,p.max)
  p.hp=0
  p.deadUntil=20
  g.tick(5)
  assert.equal(p.hp,0)
})

test('a shield saves HP but cannot finish Recall on the tick of a tower hit',()=>{
  for(const ticksLeft of [20,21,22]){
    const {g,p,step}=arena()
    g.time=90
    Object.assign(p,{hp:p.max,shield:1200,shieldUntil:100})
    const tower=g.defenses.find(d=>d.team!==p.team&&d.kind==='tower')
    Object.assign(tower,{x:56,y:50,atk:300})
    assert.ok(g.toggleRecall(p))
    step(210-ticksLeft)
    g.attack(tower,p)
    const danger=ticksLeft>=21
    const at=channelRisk(g)?.recall
    assert.equal(at,danger?90+(210-ticksLeft+21)/30:undefined)
    assert.equal(recallReadout(g,'Recalling').state,danger?'danger':'active')
    assert.equal(p.shield,1200)
    step(20)
    if(danger){
      assert.ok(p.recall)
      assert.match(recallReadout(g,'Recalling').text,/Hit in 0.1s/)
      step(1)
      assert.equal(p.recall,0)
      assert.equal(p.hp,p.max)
      assert.equal(p.shield,900)
      assert.equal(p.returnedAt,undefined)
      assert.equal(recallReadout(g).text,'Recall interrupted · Hit')
    }else{
      assert.equal(dist(p,p.spawn),0)
      assert.equal(p.returnedAt,97)
      assert.equal(recallReadout(g),undefined)
    }
  }
})

test('Recall forecast uses visible contacts, respects immunity and does not mutate the projectile',()=>{
  const {g,p,e}=arena()
  Object.assign(e,{x:54,y:50,revealed:1})
  const shot={u:e,v:p,life:p.life,x:54,y:50,handX:0,speed:20,damage:250}
  g.shots.push(shot)
  assert.ok(g.toggleRecall(p))
  const seed=g.seed
  assert.equal(channelRisk(g)?.recall,.2)
  p.immune=.3
  assert.equal(channelRisk(g)?.recall,undefined)
  shot.ice=true
  assert.equal(channelRisk(g)?.recall,.2)
  p.invulnerable=.3
  assert.equal(channelRisk(g)?.recall,undefined)
  g.hurt(e,p,10,true)
  assert.ok(p.recall)
  p.invulnerable=0
  e.revealed=0;e.hiddenUntil=1
  assert.equal(channelRisk(g)?.recall,undefined)
  e.revealed=1
  g.settings.shotWarnings=false
  assert.equal(channelRisk(g)?.recall,undefined)
  assert.equal(g.seed,seed)
  assert.equal(g.shots[0],shot)
  assert.equal(shot.x,54)
  assert.equal(p.recall,7)
})

test('only an interrupted player gets a reason, and a new Recall clears it immediately',()=>{
  for(const effect of ['stun','silence']){
    const {g,p,e,step}=arena()
    g.toggleRecall(e)
    g.hurt(p,e,5)
    assert.equal(recallReadout(g),undefined)
    g.toggleRecall(p)
    p[effect]=.2
    step(1)
    const text=effect==='stun'?'Stunned':'Silenced'
    assert.equal(recallReadout(g).text,'Recall interrupted · '+text)
    step(6)
    assert.ok(g.toggleRecall(p))
    assert.equal(recallReadout(g,'Recalling').state,'active')
    g.toggleRecall(p)
    assert.equal(recallReadout(g),undefined)
    g.toggleRecall(p)
    g.input.move.x=1
    step(1)
    assert.equal(recallReadout(g),undefined)
  }
})

test('a bolt arriving during boarding warns even after the player switches to flight',()=>{
  const {g,p,e,step}=arena(167)
  Object.assign(e,{x:54,y:50,revealed:1})
  g.shots.push({u:e,v:p,life:p.life,x:54,y:50,handX:0,speed:20,damage:250})
  g.toggleRecall(p)
  assert.equal(channelRisk(g)?.recall,.2)
  g.toggleRecall(p)
  assert.ok(p.nimbus)
  assert.equal(channelRisk(g)?.recall,8/30)
  assert.match(recallReadout(g,'Flight').text,/Hit in 0.3s/)
  assert.ok(recallReadout(g,'Flight').progress<1e-6)
  g.hurt(e,p,5)
  assert.equal(recallReadout(g).text,'Flight interrupted · Hit')
  step(39)
  assert.equal(recallReadout(g),undefined)
})

test('utility previews show danger before committing, respect warning settings and track interruptions',()=>{
  const {g,p,e,step}=arena()
  Object.assign(e,{x:54,y:50,revealed:1})
  g.shots.push({u:e,v:p,life:p.life,x:54,y:50,handX:0,speed:20,damage:250})
  const detail=slot=>utilityDetails(g,slot).summary
  for(const slot of ['recovery','recall']){
    assert.match(detail(slot),/Hit in 0.2s/)
    g.settings.shotWarnings=false
    assert.doesNotMatch(detail(slot),/Hit in/)
    g.settings.shotWarnings=true
  }
  assert.equal(p.recall,0)
  assert.equal(p.recoveryReady,0)
  assert.match(detail('recovery'),/At risk/)
  const expected=Math.round(p.max*.03)+' HP · '+Math.round(p.maxMana*.03)+' MP'
  assert.ok(utilityDetails(g,'recovery').description.includes(expected+' expected before impact.'))
  g.settings.shotWarnings=false
  assert.match(detail('recovery'),/Est\. \d+ HP · \d+ MP/)
  g.settings.shotWarnings=true
  g.recover(p)
  step(1)
  assert.match(detail('recovery'),/60s left · Hit in/)
  assert.match(utilityDetails(g,'recovery').description,/No pulse before impact/)
  g.settings.shotWarnings=false
  assert.match(utilityDetails(g,'recovery').description,/Next pulse in 1.0s/)
  g.settings.shotWarnings=true
  step(6)
  assert.equal(detail('recovery'),'60s cooldown · 60s left')
})

test('utility details follow control locks, full resources and the Recall action during flight',()=>{
  const {g,p}=arena(167)
  const detail=slot=>utilityDetails(g,slot).summary
  Object.assign(p,{hp:p.max,mana:p.maxMana,stun:2})
  for(const slot of ['recall','recovery'])assert.match(detail(slot),/Stunned · Locked 2.0s/)
  p.stun=0
  assert.match(detail('recovery'),/full/)
  assert.ok(g.toggleRecall(p))
  assert.match(detail('recall'),/Ride Nimbus Cloud/)
  assert.ok(g.toggleRecall(p))
  assert.match(detail('recall'),/Cancel flight/)
})

test('an airborne rider sees only homing shots that can interrupt the flight',()=>{
  for(const toward of [true,false]){
    const {g,p,e,step}=arena(167)
    g.toggleRecall(p)
    g.toggleRecall(p)
    step(21)
    const v=toward?6:-6,d=dist(p,p.spawn)
    const x=p.x+(p.spawn.x-p.x)*v/d,y=p.y+(p.spawn.y-p.y)*v/d
    Object.assign(e,{x,y,revealed:10})
    const s={u:e,v:p,life:p.life,x,y,handX:x,speed:toward?18:6,hitRadius:.3,damage:250}
    g.shots.push(s)
    const before=JSON.stringify(p.nimbus)
    const at=channelRisk(g)?.recall
    assert.equal(JSON.stringify(p.nimbus),before)
    assert.deepEqual([s.x,s.y],[x,y])
    if(toward){
      assert.equal(at,29/30)
      g.settings.shotWarnings=false
      assert.equal(channelRisk(g)?.recall,undefined)
      g.settings.shotWarnings=true
      p.immune=at+.1
      assert.equal(channelRisk(g)?.recall,undefined)
      p.immune=0
      s.expires=at-.01
      assert.equal(channelRisk(g)?.recall,undefined)
      delete s.expires
      step(7)
      assert.equal(channelRisk(g)?.recall,at)
      step(1)
      assert.equal(recallReadout(g).text,'Flight interrupted · Hit')
    }else{
      assert.equal(at,undefined)
      while(p.nimbus)step(1)
      assert.equal(p.landedAt,g.time)
      assert.ok(g.shots.includes(s))
    }
  }
})

test('returning between ticks allows a last projectile to hit before landing',()=>{
  for(const late of [false,true]){
    const {g,p,e,step}=arena(167)
    g.toggleRecall(p)
    g.toggleRecall(p)
    step(Math.floor(p.recall*30))
    assert.ok(p.recall>g.time&&p.recall<g.time+1/30)
    Object.assign(e,{x:p.x+1,y:p.y,revealed:g.time+1})
    g.shots.push({u:e,v:p,life:p.life,x:p.x+(late?.7:.5),y:p.y,handX:p.x,speed:18,damage:250})
    const at=channelRisk(g)?.recall
    step(1)
    assert.equal(at,late?undefined:g.time)
    assert.equal(p.landedAt===g.time,late)
  }
})
