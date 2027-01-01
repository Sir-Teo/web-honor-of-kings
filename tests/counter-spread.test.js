import {linearFlight} from './flight-fixture.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {purchase,indexOf} from '../web/equipment.js'
import {rideNimbus} from '../web/wukong.js'
import {startCountersiege} from '../web/countersiege.js'
import {counterRisk,counterWarning,unsafeCounter,unsafeDaybreak} from '../web/counter-risk.js'
import {useActive} from '../web/active-items.js'
import {targetMarker} from '../web/target-rings.js'
import {attackContacts,weaponContact} from '../web/attack-contacts.js'

const hero=id=>heroes.find(h=>h.id===id)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
function setup(id=169,item=1156){
  const g=new Match(hero(id),{autoAttack:false}),u=g.player,[v,a,b]=g.heroes.slice(5)
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:50,y:50,gold:50000,roamClock:1200})
  for(const [i,e] of [v,a,b].entries())
    Object.assign(e,{hero:hero(109),x:55+i,y:50+2*i,hp:6000,max:6000,revealed:10,shield:0})
  if(item){
    assert.ok(purchase(u,indexOf(item)))
    assert.ok(useActive(g,u))
  }
  return {g,u,v,a,b}
}

// Accumulate actual reflected HP separately from level-up health, drains
// and other recovery. Let the real projectiles, hooks and queue all run.
function fire(g,u,v,tap=false){
  const hurt=g.hurt.bind(g)
  let returned=0
  g.hurt=(actor,target,...args)=>{
    const health=target.hp
    const value=hurt(actor,target,...args)
    if(args[4]==='Countersiege'&&target===u)returned+=health-u.hp
    return value
  }
  g.sample=()=>false
  if(tap){
    g.lockTarget(v)
    Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'basic'})
    g.tick(1/30)
    Object.assign(g.input,{attack:false,attackPressed:false,attackMode:null})
  }else g.attack(u,v)
  for(let n=0;n<40;n++)g.tick(1/30)
  return returned
}

test('an indirect KO pauses automatic fire and attack-move but leaves a manual attack available',()=>{
  const {g,u,v,a,b}=setup()
  b.hp=0
  startCountersiege(g,a)
  g.lockHero(v)
  u.hp=3
  g.settings.autoAttack=true
  assert.equal(counterWarning(g,v),'Reflect · Self KO · Sunpool')
  assert.equal(g.attackTarget(g.attackReach(),true),null)
  assert.equal(g.attackMoveScan().target,null)
  g.playerActions(1/30)
  assert.equal(u.attackAt,undefined)
  assert.ok(g.attackTarget()===v)
  g.input.attack=true
  g.playerActions(1/30)
  g.input.attack=false
  assert.equal(u.attackAt,0)
  for(let i=0;i<20;i++)g.tick(1/30)
  assert.equal(u.hp,0)
})

test('a minion last hit can reflect through a nearby enemy and drain can save the attacker',()=>{
  for(const drain of [0,.2]){
    const {g,u,v,a}=setup()
    v.x=70
    const m=g.add(1,'minion',{x:55,y:52},150,1,1)
    m.stun=5
    startCountersiege(g,a)
    u.hp=3
    u.drain=drain
    const risk=counterRisk(g,u,m)
    assert.equal(risk.source,'Sunpool')
    assert.equal(risk.lethal,!drain)
    near(risk.loss,fire(g,u,m))
    assert.equal(!u.hp,!drain)
  }
})

test('one shield is spent across all returning hits, including two Spikemail wearers',()=>{
  const {g,u,v,a}=setup()
  startCountersiege(g,v)
  const primary=counterRisk(g,u,v).loss
  startCountersiege(g,a)
  u.shield=primary+2
  u.shieldUntil=3
  const expected=counterRisk(g,u,v).loss
  assert.ok(expected>0&&expected<primary)
  near(expected,fire(g,u,v))
})

test('secondary vision and witnessed deadlines never disclose hidden Countersiege',()=>{
  const {g,u,v,a,b}=setup()
  b.hp=0
  startCountersiege(g,a)
  a.counterUntil=attackContacts(g,u,v,5)[0].at[0]
  assert.equal(counterWarning(g,v),undefined)
  a.counterSeenAt=null
  assert.match(counterWarning(g,v),/Sunpool/)
  const deadline=a.counterUntil
  a.counterUntil=1/30
  assert.match(counterWarning(g,v),/Sunpool/)
  a.counterUntil=deadline
  a.revealed=0
  a.hiddenUntil=1/30
  assert.equal(counterWarning(g,v),undefined)
  a.hiddenUntil=2
  assert.equal(counterWarning(g,v),undefined)
  assert.equal(unsafeCounter(g,u,v),false)
  near(fire(g,u,v),0)
})

test('a bot checks both targets before spending Sunpool to shoot from extended range',()=>{
  for(const reflected of [false,true]){
    const {g,u,v,a,b}=setup(169,null)
    g.player=v
    g.time=80
    assert.ok(purchase(u,indexOf(1156)))
    Object.assign(u,{hp:4,max:4,gold:0})
    u.cd.fill(100)
    Object.assign(v,{x:59.4,y:50,revealed:100})
    Object.assign(a,{x:60.5,y:50,revealed:100})
    b.hp=0
    if(reflected)startCountersiege(g,a)
    assert.equal(unsafeDaybreak(g,u,v),reflected)
    assert.equal(u.daybreakUntil,undefined)
    Match.prototype.bot.call(g,u,1/30)
    assert.equal(u.bowReady>80,!reflected)
    assert.equal(u.attackAt===80,!reflected)
  }
})

for(const id of [110,112])test(hero(id).name+' spends one weapon hit at the first pierced unit',()=>{
  const {g,u,v,a,b}=setup(id)
  if(id===112)u.barrage=true
  Object.assign(v,{x:57,y:50})
  Object.assign(a,{x:52,y:50})
  Object.assign(b,{x:52,y:52})
  g.input.hover=v
  startCountersiege(g,b)
  const hits=attackContacts(g,u,v,7)
  assert.ok(weaponContact(g,u,hits).target===a)
  assert.ok(targetMarker(g).sunpool===b)
  const risk=counterRisk(g,u,v)
  assert.ok(risk.loss>0)
  near(risk.loss,fire(g,u,v))
  assert.ok(b.hp<b.max)
})

test('the first Volley arrow can return before a distant primary grants Firstlight',()=>{
  for(const x of [52,54]){
    const {g,u,v,a}=setup()
    assert.ok(purchase(u,indexOf(1353)))
    Object.assign(u,{chastise:3,chastiseUntil:3,multi:3,ranks:[1,1,1]})
    a.x=x
    startCountersiege(g,a)
    const loss=counterRisk(g,u,v)?.loss??0
    assert.equal(loss>0,x===52)
    near(loss,fire(g,u,v))
  }
})

for(const {id,name} of heroes.filter(h=>h.ranged)){
  test(name+' matches live reflected HP across spread, shields, charge order and overkill',()=>{
    for(let i=0;i<48;i++){
      const {g,u,v,a,b}=setup(id)
      if(i%2===0)startCountersiege(g,v)
      startCountersiege(g,a)
      if(i%5===0)startCountersiege(g,b)
      if(i%4===0)Object.assign(u,{shield:50,shieldUntil:3})
      if(i%7===0)Object.assign(a,{shield:35,shieldUntil:3})
      if(i%3===0)a.hp=25
      if(i%6===0)v.hp=35
      const gear=[null,1135,13310,1353,1159][i%5]
      if(gear)assert.ok(purchase(u,indexOf(gear)))
      if(gear===1135)u.sparks=2
      if(gear===13310)u.master={until:2,scar:true}
      if(id===169)Object.assign(u,{chastise:3,chastiseUntil:3,multi:3,ranks:[1,1,1]})
      if(id===112||id===110){a.y=50;b.y=50.15;u.barrage=id===112}
      if(id===152)u.hits=2
      if(id===537&&i%3===0)u.thunderHit=5
      if(id===174)u.nextBolt=3
      a.x=52+i%7
      const state=()=>[g.seed,g.time,u.hp,u.shield,u.sparks,u.critCharge,u.master,v.hp,a.hp,b.hp,a.shield,g.fx.length]
      const before=state(),risk=counterRisk(g,u,v)
      assert.deepEqual(state(),before)
      const actual=fire(g,u,v),loss=risk?.loss??0
      assert.ok(Math.abs(actual-loss)<1e-6,'trial '+i+' expected '+loss+' got '+actual)
    }
  })
}

test('a blocked primary attack can still reflect a copied arrow, with no weapon proc',()=>{
  const {g,u,v,a}=setup()
  Object.assign(u,{chastise:3,chastiseUntil:3,multi:3,ranks:[1,1,1]})
  v.invulnerable=10
  startCountersiege(g,a)
  const risk=counterRisk(g,u,v)
  assert.equal(risk.source,'Volley')
  near(risk.loss,fire(g,u,v))
  assert.equal(v.hp,v.max)
})

test('Spark warns only if reflection lasts through the next impact',()=>{
  for(const until of [14/30,20/30]){
    const {g,u,v,a,b}=setup(169,null)
    assert.ok(purchase(u,indexOf(1135)))
    u.sparks=2
    b.hp=0
    Object.assign(a,{x:v.x+5,y:v.y})
    startCountersiege(g,a)
    a.counterUntil=until
    const risk=counterRisk(g,u,v)
    assert.equal(!!risk,until===20/30)
    near(risk?.loss??0,fire(g,u,v))
  }
})

for(const [item,name] of [[1135,'Spark'],[13310,'Frostscar']]){
  test(name+' warns only while the area or chain can reach the visible wearer',()=>{
    const {g,u,v,a,b}=setup(169,null)
    assert.ok(purchase(u,indexOf(item)))
    if(item===1135)u.sparks=2
    else u.master={scar:true,until:5}
    startCountersiege(g,a)
    b.hp=0
    const radius=item===1135?5:3
    a.x=v.x+radius+.01
    a.y=v.y
    assert.equal(counterWarning(g,v),undefined)
    a.x=v.x+radius
    a.hiddenUntil=1
    a.revealed=0
    assert.equal(counterWarning(g,v),undefined)
    a.revealed=1
    const risk=counterRisk(g,u,v)
    assert.equal(risk.source,name)
    assert.ok(counterWarning(g,v).endsWith(' · '+name))
    near(risk.loss,fire(g,u,v))
  })
}

test('Countersiege only reflects the Suppressive Fire rounds that steering allows',()=>{
  for(const direction of [-1,0,1]){
    const {g,u,v}=setup(112,null)
    u.barrage=true
    g.input.move.x=direction
    startCountersiege(g,v)
    const contacts=attackContacts(g,u,v,5).find(hit=>hit.target===v)
    assert.equal(contacts.at.length,direction?1:3)
    const risk=counterRisk(g,u,v)
    near(risk.loss,fire(g,u,v))
  }
})

for(const id of [112,152])test(hero(id).name+' warns about Sunpool on the first unblocked round',()=>{
  for(const round of [1,2,3]){
    const {g,u,v,a,b}=setup(id)
    if(id===112)u.barrage=true
    else Object.assign(u,{hits:2,shield:0,combatUntil:10})
    b.hp=0
    const times=attackContacts(g,u,v,5)[0].at
    v.invulnerable=times[round]??times[2]+.01
    startCountersiege(g,a)
    const risk=counterRisk(g,u,v)
    assert.equal(risk?.source,round<3?'Sunpool':undefined)
    near(risk?.loss??0,fire(g,u,v))
  }
})

test('Strafe avoids a lethal reflection on a later burst unless steering cuts it short',()=>{
  const {g,u,v,a,b}=setup(112)
  b.hp=0
  Object.assign(u,{hp:3,barrage:true})
  v.immune=.4
  startCountersiege(g,a)
  assert.equal(counterWarning(g,v),'Reflect · Self KO · Sunpool')
  assert.ok(unsafeCounter(g,u,v))
  g.input.move.x=1
  assert.equal(unsafeCounter(g,u,v),false)
  near(fire(g,u,v),0)
})

test('the first unprotected enemy in a Strafe lane can spend the roll before a closer one',()=>{
  const {g,u,v,a,b}=setup(112)
  u.barrage=true
  Object.assign(v,{x:52,y:50,immune:.4})
  Object.assign(a,{x:58,y:50})
  Object.assign(b,{x:58,y:52})
  startCountersiege(g,b)
  assert.equal(weaponContact(g,u,attackContacts(g,u,v,2)).target,a)
  const risk=counterRisk(g,u,v)
  assert.equal(risk.source,'Sunpool')
  near(risk.loss,fire(g,u,v))
})

test('icicles count a late direct reflection and respect the expiry tick of Countersiege',()=>{
  for(const active of [false,true]){
    const {g,u,v,a,b}=setup(152)
    Object.assign(u,{hits:2,shield:0,combatUntil:10})
    a.hp=b.hp=0
    startCountersiege(g,v)
    const [,second]=attackContacts(g,u,v,5)[0].at
    v.invulnerable=second
    v.counterUntil=second+(active?1/30:0)
    const risk=counterRisk(g,u,v)
    assert.equal(!!risk,active)
    near(risk?.loss??0,fire(g,u,v))
  }
})

function crossing(id,y=55,dir=-1){
  const {g,u,v,a,b}=setup(id,null)
  a.hp=b.hp=0
  g.settings.leadAim=true
  Object.assign(u,{x:46,y:50,nextShop:Infinity,baseSpeed:0,combatUntil:10,shield:0})
  Object.assign(v,{hero:hero(167),x:52,y,nextShop:Infinity})
  v.observed={x:v.x,y,life:v.life,at:0,dx:0,dy:dir,speed:4.5}
  g.walkSpeed=()=>4.5
  g.bot=e=>{if(e===v)g.walk(v,{x:0,y:dir},1/30)}
  const m=g.add(1,'minion',{x:52,y:50},2000,1,1)
  Object.assign(m,{speed:0,stun:6})
  startCountersiege(g,v)
  return {g,u,v,m}
}

test('a visible runner entering Sunpool can stop automatic last hits even with warnings off',()=>{
  const {g,u,v,m}=crossing(109)
  Object.assign(u,{sunpool:true,daybreakUntil:5,hp:3})
  g.settings.leadAim=false
  assert.equal(counterWarning(g,m),undefined)
  g.settings.leadAim=true
  assert.equal(counterWarning(g,m),'Reflect · Self KO · Sunpool')
  v.revealed=0
  v.hiddenUntil=3
  assert.equal(counterWarning(g,m),undefined)
  v.hiddenUntil=0
  v.revealed=10
  g.settings.shotWarnings=false
  assert.equal(counterWarning(g,m),undefined)
  assert.ok(unsafeCounter(g,u,m))
  assert.equal(fire(g,u,m,true),3)
})

test('a runner leaving Sunpool clears a stale reflection warning before launch',()=>{
  const {g,u,m}=crossing(109,53,1)
  Object.assign(u,{sunpool:true,daybreakUntil:5})
  g.settings.leadAim=false
  assert.match(counterWarning(g,m),/Sunpool/)
  g.settings.leadAim=true
  assert.equal(counterWarning(g,m),undefined)
  assert.equal(fire(g,u,m,true),0)
})

test('moving bystanders reflect from the actual splash, copy or piercing impact',()=>{
  for(const [id,source,load] of [
    [109,'Spark',{weapons:new Set([1135]),sparks:2}],
    [109,'Frostscar',{weapons:new Set([13310]),master:{scar:true,until:5}}],
    [169,'Volley',{multi:5,chastise:3,chastiseUntil:5}],
    [110,'Feathers',{}],
    [112,'Strafe',{barrage:true}]
  ])for(const tap of [false,true]){
    const {g,u,m}=crossing(id,id===110?53:55)
    Object.assign(u,load)
    const risk=counterRisk(g,u,m,tap)
    assert.equal(risk?.source,source)
    near(risk.loss,fire(g,u,m,tap))
  }
})

test('a grounded Nimbus rider reflects later bolts from the landing even with lead off',()=>{
  for(const tap of [false,true])for(const shield of [0,100]){
    const {g,u,v}=crossing(174,52)
    g.bot=()=>{}
    g.settings.leadAim=false
    u.nextBolt=3
    Object.assign(v,{x:49,recall:6,shield,shieldUntil:5})
    rideNimbus(v,-.5)
    const flight=structuredClone(v.nimbus)
    const risk=counterRisk(g,u,v,tap)
    assert.ok(risk.loss>0)
    assert.deepEqual(v.nimbus,flight)
    near(risk.loss,fire(g,u,v,tap))
    assert.equal(v.nimbus,null)
  }
})

test('icicles and double shots measure distance again on each hit against a runner',()=>{
  for(const id of [152,174]){
    const {g,u,v}=crossing(id,52)
    if(id===152)u.hits=2
    else u.nextBolt=3
    const risk=counterRisk(g,u,v)
    assert.ok(risk.loss>0)
    near(risk.loss,fire(g,u,v))
  }
})

test('a tap accounts for the first steering step and the walk after release without moving the live hero',()=>{
  for(const id of [109,110,112,169,174])for(const [x,y] of [[1,0],[-1,0],[0,1]]){
    const {g,u,v}=crossing(id,52)
    if(id===112)u.barrage=true
    if(id===174)u.nextBolt=3
    Object.assign(g.input.move,{x,y})
    const risk=counterRisk(g,u,v,true)
    assert.deepEqual([u.x,u.y],[46,50])
    near(risk?.loss??0,fire(g,u,v,true))
  }
})

test('the next input tick counts an incoming third stack without consuming it in the HUD',()=>{
  for(const [distance,ready] of [[7.2,true],[7.21,false]]){
    const {g,u,v,m}=crossing(169,52)
    g.bot=()=>{}
    v.observed=null
    Object.assign(u,{baseSpeed:200,multi:5,chastise:2,chastiseUntil:5,next:0})
    m.x=u.x+distance
    g.attack(u,m)
    for(let i=0;i<10;i++)g.tick(1/30)
    const risk=counterRisk(g,u,m,true)
    assert.equal(risk?.source,ready?'Volley':undefined)
    assert.equal(u.chastise,2)
    near(risk?.loss??0,fire(g,u,m,true))
  }
})

test('Devara follows runners entering a punch, wave or Legacy bounce on the actual contact tick',()=>{
  for(const [source,x,y,load] of [
    ['Punch',48,52,{}],['Wave',52,53,{thunderHit:5}],['Echo',52,55,{legacyUntil:5}]
  ])for(const tap of [false,true]){
    const {g,u,v,m}=crossing(537,y)
    m.x=v.x=v.observed.x=x
    Object.assign(u,load)
    const risk=counterRisk(g,u,m,tap)
    assert.equal(risk?.source,source)
    near(risk.loss,fire(g,u,m,tap))
  }
})

test('Devara holds automatic fire when a runner can reflect a lethal punch',()=>{
  const {g,u,v,m}=crossing(537,52)
  m.x=v.x=v.observed.x=48
  u.hp=3
  g.settings.leadAim=false
  assert.equal(counterWarning(g,m),undefined)
  g.settings.leadAim=true
  assert.equal(counterWarning(g,m),'Reflect · Self KO · Punch')
  assert.ok(unsafeCounter(g,u,m))
  v.observed.at=-2
  assert.equal(counterWarning(g,m),undefined)
  assert.equal(unsafeCounter(g,u,m),false)
  v.observed.at=0
  near(fire(g,u,m,true),3)
})

test('Devara measures range on each moving bolt without spending Wish or Legacy',()=>{
  for(const load of [{},{thunderHit:5},{legacyUntil:5},{thunderHit:5,legacyUntil:5}]){
    const {g,u,v}=crossing(537,52)
    Object.assign(u,{x:46.5},load)
    g.input.move.x=1
    const before=[u.x,u.y,u.thunderHit,u.legacyUntil,u.thunderWindup,g.queue.length]
    const risk=counterRisk(g,u,v,true)
    assert.ok(risk.loss>0)
    assert.deepEqual([u.x,u.y,u.thunderHit,u.legacyUntil,u.thunderWindup,g.queue.length],before)
    near(risk.loss,fire(g,u,v,true))
  }
})

test('a Legacy bounce grounds Nimbus before the next wave slice, even with walking lead off',()=>{
  for(const lead of [false,true])for(const [y,elapsed,label] of [
    [53,.25,2],[52,.4,2],[55,.4,'2 · Wave']
  ]){
    const {g,u,v,m}=crossing(537,y)
    g.bot=()=>{}
    g.settings.leadAim=lead
    Object.assign(u,{x:52,thunderHit:5,legacyUntil:5})
    m.x=v.x=57
    v.recall=6
    linearFlight(v,.65-elapsed)
    g.lockTarget(m)
    g.input.move.y=-1
    const before=structuredClone(v.nimbus)
    const guide=targetMarker(g,m).sweep
    assert.equal(guide.chain[1]?.target,v)
    assert.equal(guide.chain[1].step,label)
    const hidden=targetMarker(g,m,null,new Set([v])).sweep
    assert.ok(!hidden.targets.includes(v)&&!hidden.trails.some(e=>e.target===v))
    const risk=counterRisk(g,u,m,true)
    assert.deepEqual(v.nimbus,before)
    assert.ok(risk.loss>0)
    near(risk.loss,fire(g,u,m,true))
    assert.equal(v.nimbus,null)
  }
})

test('Reign checks the queued tick for reflection, the triggering primary for cooldown and only visible links',()=>{
  for(const mode of ['ready','cooldown','expired','hidden','ends','immune','pass']){
    const {g,u,v,a,b}=setup(169,null)
    Object.assign(u,{reign:mode==='expired'?12/30:10,boltReady:mode==='cooldown'?12/30:11/30})
    Object.assign(a,{x:v.x+4,y:v.y})
    if(mode==='pass')Object.assign(b,{x:v.x+8,y:v.y})
    else b.hp=0
    const wearer=mode==='pass'?b:a
    startCountersiege(g,wearer)
    if(mode==='ends')a.counterUntil=12/30
    if(mode==='hidden')Object.assign(a,{hiddenUntil:2,revealed:0})
    if(mode==='immune')a.immune=1
    const before=[g.seed,g.time,u.boltReady,u.hp,v.hp,a.hp,g.queue.length]
    const risk=counterRisk(g,u,v)
    const ready=['ready','immune','pass'].includes(mode)
    assert.equal(risk?.source,ready?'Reign':undefined,mode)
    assert.deepEqual([g.seed,g.time,u.boltReady,u.hp,v.hp,a.hp,g.queue.length],before)
    if(mode!=='hidden')near(risk?.loss??0,fire(g,u,v))
  }
})

test('a direct Reign strike and Spark can both reflect without charging a second lightning proc',()=>{
  const {g,u,v,a,b}=setup(169,null)
  assert.ok(purchase(u,indexOf(1135)))
  Object.assign(u,{sparks:2,reign:5,darkReign:true,boltReady:0})
  b.hp=0
  startCountersiege(g,v)
  startCountersiege(g,a)
  const risk=counterRisk(g,u,v)
  assert.ok(risk?.loss>0)
  near(risk.loss,fire(g,u,v))
  assert.ok(u.boltReady>3)
})
