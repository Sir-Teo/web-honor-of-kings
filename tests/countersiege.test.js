import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {observeMovement} from '../web/bot-combat.js'
import {counterRisk,counterWarning,unsafeCounter} from '../web/counter-risk.js'
import {startCountersiege,reflectedDamage} from '../web/countersiege.js'
import {status,protectionProgress} from '../web/health.js'
import {statusList} from '../web/status-list.js'
import {indexOf,purchase} from '../web/equipment.js'
import {useActive} from '../web/active-items.js'
import {laneContacts} from '../web/lane-impact.js'
import {startEnemyCast} from '../web/practice-cast.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const dt=1/30
const hero=id=>heroes.find(h=>h.id===id)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
function scene(id=169,full=false){
  const g=new Match(hero(id),{auto:false},null,heroes,null,'Standard',null,full?null:hero(109))
  const u=g.player,v=g.heroes[full?5:1]
  Object.assign(u,{x:50,y:50,revealed:10,gold:10000,roamClock:1200})
  Object.assign(v,{x:50+Math.min(6,u.range-.1),y:50,revealed:10,gold:10000,roamClock:1200})
  g.defend=g.bot=()=>{}
  g.wave=Infinity
  const step=(n=1)=>{while(n-->0)g.tick(dt)}
  return {g,u,v,step}
}

for(const {id,name} of heroes)test(name+' basic attack forecast matches actual HP returned by Spikemail',()=>{
  const {g,u,v,step}=scene(id)
  assert.ok(purchase(v,indexOf(1327)))
  assert.ok(useActive(g,v))
  assert.equal(v.counterReady,75)
  const before=u.hp
  const state=()=>[g.seed,g.time,u.hp,v.hp,u.next,u.critCharge,u.nextBolt,u.shield,v.shield,g.fx.length]
  const initial=state()
  const sample=g.sample
  g.sample=()=>assert.fail('forecast rolled a passive')
  const risk=counterRisk(g,u,v)
  assert.deepEqual(counterRisk(g,u,v),risk)
  assert.deepEqual(state(),initial)
  g.sample=id===174?()=>true:sample
  g.attack(u,v)
  step(40)
  near(before-u.hp,risk?.maxLoss??risk?.loss??0)
  assert.ok(v.hp<initial[3])
})

const enhanced={
  123:{enchant:5},174:{nextBolt:5},166:{charge:5},105:{ramHits:2},193:{empowered:5,armorUntil:5},
  169:{multi:5,chastise:3,chastiseUntil:5},129:{empowered:5,rage:3,rageEnd:5},
  167:{empowered:5,critCharge:98},152:{hits:2},114:{slam:5},117:{hammer:5},
  537:{thunderHit:5},112:{barrage:true},538:{stacks:3,willUntil:5}
}
for(const {id,name} of heroes)if(enhanced[id])test(name+' enhanced strike uses the contact distance and hero damage',()=>{
  const {g,u,v,step}=scene(id)
  Object.assign(u,enhanced[id])
  v.x=u.x+Math.min(g.attackReach(u)-.1,6)
  assert.ok(purchase(v,indexOf(1327)))
  assert.ok(useActive(g,v))
  const hp=u.hp,target=v.hp,loss=counterRisk(g,u,v)?.loss||0
  g.attack(u,v)
  step(40)
  assert.ok(v.hp<target)
  near(hp-u.hp,loss)
})

test('the random bolt presents both outcomes and does not hold a possible KO',()=>{
  const {g,u,v,step}=scene(174)
  startCountersiege(g,v)
  const {loss,maxLoss}=counterRisk(g,u,v)
  assert.ok(loss>0&&maxLoss>loss)
  assert.equal(counterWarning(g,v),'Reflect · ~'+Math.round(loss)+'–'+Math.round(maxLoss)+' HP')
  u.hp=(loss+maxLoss)/2
  assert.equal(counterWarning(g,v),'Reflect · KO risk')
  assert.equal(unsafeCounter(g,u,v),false)
  g.sample=()=>false
  const before=u.hp
  g.attack(u,v)
  step(30)
  near(before-u.hp,loss)
})

test('only contacts before the exact deadline reflect, including the first of two bolts',()=>{
  for(const id of [169,174]){
    const {g,u,v,step}=scene(id)
    if(id===174)u.nextBolt=8
    startCountersiege(g,v)
    const {at}=laneContacts(g,u,v,6)
    const full=counterRisk(g,u,v).loss
    v.counterUntil=at[0]/30
    assert.equal(counterRisk(g,u,v),undefined)
    if(id===174)v.counterUntil=at[1]/30
    const before=u.hp,expected=counterRisk(g,u,v)?.loss||0
    if(id===174)assert.ok(expected>0&&expected<full)
    g.attack(u,v)
    step(30)
    near(before-u.hp,expected)
  }
})

test('overkill, distance and shields on either hero limit the reflected HP loss',()=>{
  assert.equal(reflectedDamage(100,0),35)
  assert.equal(reflectedDamage(100,10),17.5)
  assert.equal(reflectedDamage(100,20),17.5)
  const {g,u,v,step}=scene()
  startCountersiege(g,v)
  startCountersiege(g,u)
  v.shieldUntil=u.shieldUntil=4
  v.shield=500
  assert.equal(counterRisk(g,u,v),undefined)
  v.shield=20
  v.hp=50
  u.shield=100
  assert.equal(counterRisk(g,u,v),undefined)
  u.shield=5
  const before=u.hp,expected=reflectedDamage(50,6)-5
  near(counterRisk(g,u,v).loss,expected)
  g.attack(u,v)
  step(30)
  near(before-u.hp,expected)
  assert.equal(v.hp,0)
})

test('Firstlight uses the live wearer and six-unit search in both attack forecasts',()=>{
  for(const distance of [6,6.001]){
    const {g,u,v,step}=scene(169,true)
    const ally=g.heroes[1]
    Object.assign(ally,{hero:u.hero,x:u.x,y:u.y+distance})
    assert.ok(purchase(u,indexOf(1353)))
    startCountersiege(g,v)
    u.atk=2400
    const before=u.hp,risk=counterRisk(g,u,v)
    near(counterRisk(g,u,v,true)?.loss??0,risk?.loss??0)
    assert.equal(ally.lightSource,undefined)
    g.attack(u,v)
    step(30)
    assert.equal(ally.lightSource===u,distance===6)
    near(before-u.hp,risk?.loss??0)
    assert.equal(u.hp<before,distance===6)
  }
})

test('a stronger Firstlight at contact prevents replacement even if it expires on the return tick',()=>{
  const {g,u,v,step}=scene()
  assert.ok(purchase(u,indexOf(1353)))
  Object.assign(u,{lightShield:999,lightUntil:14/30})
  startCountersiege(g,v)
  const before=u.hp,risk=counterRisk(g,u,v)
  g.attack(u,v)
  step(13)
  assert.ok(u.lightReady>g.time)
  assert.equal(u.lightUntil,14/30)
  step()
  assert.ok(before>u.hp)
  near(risk.loss,before-u.hp)
})

test('Firstlight procs before the queued return and no reflection chain can start',()=>{
  const {g,u,v,step}=scene()
  assert.ok(purchase(u,indexOf(1353)))
  startCountersiege(g,u)
  startCountersiege(g,v)
  const before=u.hp
  assert.equal(counterRisk(g,u,v),undefined)
  g.attack(u,v)
  step(30)
  assert.ok(u.lightShield>0)
  assert.equal(before,u.hp)
  assert.equal(g.practice.recentHits.filter(h=>h.cause==='Countersiege').length,1)
})

for(const [item,label] of [[null,'Self KO'],[1127,'Uses Destiny'],[1337,'Uses Revive']]){
  test('automatic attacks hold and a direct command can commit to '+label,()=>{
    const {g,u,v,step}=scene()
    if(item)assert.ok(purchase(u,indexOf(item)))
    startCountersiege(g,v)
    g.settings.autoAttack=true
    u.hp=2
    assert.equal(counterWarning(g,v),'Reflect · '+label)
    g.settings.shotWarnings=false
    assert.equal(counterWarning(g,v),undefined)
    assert.equal(g.attackTarget(g.attackReach(),true),null)
    assert.equal(g.canAutoAttack(u,v),false)
    assert.equal(g.attackTarget(),v)
    g.input.attack=true
    g.playerActions(dt,true)
    g.input.attack=false
    assert.equal(u.attackAt,g.time)
    step(20)
    if(item===1127)assert.ok(u.curtainUntil>g.time&&u.hp===1)
    else if(item===1337)assert.ok(u.sanctuary)
    else assert.equal(u.hp,0)
  })
}

test('breaking vision removes the deadline even after reacquiring the wearer',()=>{
  const {g,u,v}=scene()
  startCountersiege(g,v)
  g.time=2.9
  assert.ok(protectionProgress(v,g.time,u.team)>0)
  assert.equal(counterRisk(g,u,v),undefined)
  const concealed=g.concealed
  g.concealed=h=>h===v
  observeMovement(g,dt)
  assert.equal(counterRisk(g,u,v),undefined)
  g.concealed=concealed
  observeMovement(g,dt)
  assert.equal(protectionProgress(v,g.time,u.team),0)
  near(protectionProgress(v,g.time,v.team),.1/3)
  assert.deepEqual(status(v,g.time),['counter','Reflect'])
  assert.ok(counterRisk(g,u,v)?.loss>0)
  g.time=3
  assert.equal(counterRisk(g,u,v),undefined)
  assert.equal(status(v,g.time),undefined)
})

test('the enemy drill borrows only the cast and the equipped wearer has a live status clock',()=>{
  const {g,u,v,step}=scene()
  v.counterReady=60
  const state=()=>[v.hp,v.max,v.atk,v.activeItem,v.counterReady,...v.bag]
  const before=state()
  assert.ok(startEnemyCast(g,1327))
  step(29)
  assert.ok(!(v.counterUntil>g.time))
  step()
  assert.equal(v.counterUntil,4)
  assert.deepEqual(state(),before)
  assert.ok(purchase(u,indexOf(1327)))
  assert.ok(useActive(g,u))
  step(12)
  const effect=statusList(g).find(e=>e.key==='counterUntil')
  assert.equal(effect.label,'Countersiege · 2.6s')
  assert.equal(effect.icon,'assets/items/1327.png')
  step(78)
  assert.ok(!statusList(g).some(e=>e.key==='counterUntil'))
})

test('multiple returns on one tick share a single recorded burst through reverse seeks',()=>{
  const {g,u,v,step}=scene(169,true)
  beginRecording(g)
  startCountersiege(g,v)
  for(let i=0;i<105;i++){
    if(i===10)for(let j=0;j<3;j++)g.hurt(u,v,60,false,true,true,'Basic attack')
    step()
    captureFrame(g)
  }
  const track=structuredClone(finishRecording(g).field)
  const hits=track.events.filter(f=>f.kind==='counterHit')
  assert.equal(hits.length,1)
  const {game,seek}=fieldPlayback(g,track)
  for(const t of [3.2,.5,1,.5,.2]){
    seek(t,0)
    assert.equal(game.fx.some(f=>f.kind==='counterHit'),t===.5)
    assert.equal(game.heroes[5].counterUntil,3)
    assert.equal(game.heroes[5].counterSeenAt,0)
    assert.equal(protectionProgress(game.heroes[5],t,0)>0,t<3)
  }
})

test('melee and ranged bots make space on a dangerous swing and resume when safe',()=>{
  for(const id of [169,166]){
    const g=new Match(hero(id)),u=g.player,v=g.heroes[5]
    g.player=v
    g.time=80
    // A small full health pool isolates the attack decision from the
    // separate low-health retreat and fountain logic.
    Object.assign(u,{x:50,y:50,max:30,hp:30,gold:0,ranks:[1,1,1],cd:[120,120,120]})
    Object.assign(v,{x:52,y:50,hp:30000,max:30000,hero:hero(166)})
    startCountersiege(g,v)
    assert.ok(unsafeCounter(g,u,v))
    g.bot(u,dt)
    assert.equal(u.attackAt,undefined)
    assert.ok(u.x<50)
    g.time=v.counterUntil
    g.bot(u,dt)
    assert.equal(u.attackAt,g.time)
  }
})

test('Sling pays its heal and triggers Ice Armor before Spikemail returns damage',()=>{
  for(const armor of [false,true]){
    const {g,u,v,step}=scene(153)
    startCountersiege(g,v)
    u.hp=1
    v.iceArmor=armor
    v.dagger={owner:u,life:u.life,until:3,heal:250,base:140,rate:.12}
    const mark=v.dagger
    for(const tap of [false,true]){
      mark.triggered=true
      assert.ok(counterRisk(g,u,v,tap)?.lethal)
      mark.triggered=false
      const risk=counterRisk(g,u,v,tap)
      if(armor)assert.equal(risk,undefined)
      else assert.ok(risk&&!risk.lethal)
      assert.equal(mark.triggered,false)
      assert.equal(u.hp,1)
    }
    const reflected=counterRisk(g,u,v)?.loss??0
    g.attack(u,v)
    step(23)
    assert.ok(mark.triggered)
    near(u.hp,251-reflected)
  }
})

test('Lightning Recovery and lifesteal can change the outcome of a low-health swing',()=>{
  for(const boots of [true,false]){
    const {g,u,v,step}=scene()
    startCountersiege(g,v)
    u.hp=26
    assert.ok(unsafeCounter(g,u,v))
    if(boots)u.boots=1425
    else u.drain=.2
    assert.ok(!unsafeCounter(g,u,v))
    g.attack(u,v)
    step(30)
    assert.ok(u.hp>0)
  }
})
