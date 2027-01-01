import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,purchase} from '../web/equipment.js'
import {useActive} from '../web/active-items.js'
import {statusList} from '../web/status-list.js'
import {impactFrame} from '../web/impact-art.js'
import {impactInner} from '../web/defensive-actives.js'
import {flashLanding} from '../web/common.js'
import {groundWarning,spellLanding,flashZones} from '../web/ground-danger.js'
import {evadeSpell} from '../web/bot-combat.js'
import {incomingFire,incomingHits,projectSequence} from '../web/team-aid.js'
import {shroudThreat,moonThreat,windsThreat} from '../web/defensive-skills.js'
import {dispelPlan} from '../web/dispel.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const hero=id=>heroes.find(h=>h.id===id)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
const dt=1/30
function setup(item=1341,gap=3.5,attacker=166,target=169){
  const g=new Match(hero(target),{auto:false},null,heroes,null,'Standard',null,hero(attacker))
  const [u,a]=g.heroes
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50,gold:50000,common:'flash'})
  Object.assign(a,{x:50-gap,y:50,gold:50000,revealed:30,roamClock:1200,common:'flash'})
  assert.ok(purchase(a,indexOf(item)))
  assert.ok(useActive(g,a))
  const step=(n=1)=>{while(n-->0)g.tick(dt)}
  return {g,u,a,step}
}

test('Impact slows only on cast and the inner and outer circles share one freeze hit',()=>{
  for(const [item,radius,inner] of [[1341,4.5,2.25],[1351,6,3]]){
    assert.equal(impactInner(item===1351),inner)
    const {g,u,a,step}=setup(item,radius+.001)
    assert.ok(!u.impactSlow)
    u.x=a.x+inner
    step(12)
    assert.ok(!u.impactSlow)
    const hit=incomingFire(g,u)
    const before=u.hp
    assert.ok(hit.hpLoss>0)
    step(11)
    assert.ok(!u.impactSlow)
    assert.equal(u.frozen,g.time+.75)
    near(before-u.hp,hit.hpLoss)
  }
})

test('the warning and damage track Impact until the freeze, including a blink on the final legal tick',()=>{
  for(const [item,r] of [[1341,4.5],[1351,6]]){
    const {g,u,a,step}=setup(item,r+.2)
    assert.ok(!groundWarning(g)&&!incomingHits(g,u))
    const [{zone,at}]=flashZones(g,u)
    assert.equal(zone.radius,r)
    assert.equal(at,23/30)
    step(22)
    assert.ok(g.useCommon(a,{x:1,y:0}))
    assert.equal(groundWarning(g).zone,zone)
    assert.equal(zone.x,a.x)
    assert.equal(zone.y,a.y)
    const before=u.hp,fire=incomingFire(g,u)
    assert.equal(fire.last,at)
    step()
    assert.equal(g.time,at)
    near(u.hp,before-fire.hpLoss)
    assert.equal(u.frozen,at+.75)
    assert.equal(g.warnings.length,0)
    assert.ok(!groundWarning(g)&&!incomingHits(g,u))
    const burst=g.fx.find(f=>f.kind==='impactBurst')
    assert.equal(burst.p.x,a.x)
    a.x+=2
    assert.notEqual(burst.p.x,a.x)
  }
})

test('the Flash preview predicts both leaving and entering Impact on the last frame',()=>{
  for(const east of [false,true]){
    const {g,u,step}=setup()
    step(22)
    const v={x:east?1:-1,y:0}
    assert.deepEqual(spellLanding(g,flashLanding(u,v)),{clear:east,label:east?'Clears Impact':'In Impact'})
    assert.ok(g.useCommon(u,v))
    step()
    assert.equal(!!u.frozen,!east)
  }
})

test('a mobile field cannot track the position of a concealed or defeated owner',()=>{
  const {g,u,a,step}=setup()
  assert.ok(groundWarning(g))
  evadeSpell(g,u,dt)
  const field=a.impactField
  assert.ok(field.zone.seen.has(u))
  a.hiddenUntil=2
  a.revealed=0
  assert.ok(g.concealed(a,u.team))
  assert.ok(!groundWarning(g)&&!incomingHits(g,u)&&!evadeSpell(g,u,dt))
  assert.equal(flashZones(g,u).length,0)
  assert.equal(field.zone.seen.size,0)
  a.hiddenUntil=0
  assert.ok(groundWarning(g))
  g.hurt(u,a,1e6,false,true)
  assert.ok(!groundWarning(g)&&!incomingHits(g,u))
  assert.equal(field.warning.duration,0)
  step()
  assert.ok(!g.fx.some(f=>f.kind==='impact'))
  assert.equal(g.warnings.length,0)
  step(22)
  assert.ok(!u.frozen)
})

test('Impact bypasses Shroud, applies Ice Armor first and grants Wang her freeze bonus on the same hit',()=>{
  for(const mode of ['base','immune','ice','mana']){
    const {g,u,a,step}=setup(1341,3,152,167)
    if(mode==='immune')u.indomitable=1
    if(mode==='ice')assert.ok(purchase(u,indexOf(1341)))
    if(mode==='mana'){
      assert.ok(purchase(u,indexOf(1227)))
      u.hp=.25*u.max
    }
    assert.ok(!shroudThreat(g,u))
    u.shroud=1
    const [event]=projectSequence(g,u,incomingHits(g,u))
    const fire=incomingFire(g,u)
    assert.ok(!event.blocked&&!event.hit.spell&&!u.frozen&&!u.iceBarrier)
    assert.equal(event.hit.u,a)
    near(event.hpLoss,fire.hpLoss)
    assert.equal(!!event.cleansed,mode==='mana')
    step(23)
    near(u.hp,event.hp)
    assert.equal(u.shroud,1)
    assert.equal(!!u.frozen,mode==='base'||mode==='ice')
    if(mode==='base')assert.ok(fire.hpLoss>250)
    if(mode==='immune')assert.ok(fire.hpLoss<150)
    if(mode==='ice')assert.ok(u.iceBarrier>0&&fire.hpLoss===0)
  }
})

test('Winds can resist the freeze while Dispel reduces the damage and Moonguard can prevent both',()=>{
  const {g,u,step}=setup(1341,3,166,174)
  assert.ok(!windsThreat(g,u))
  step(16)
  const winds=windsThreat(g,u)
  assert.ok(winds.control&&winds.saved===0)
  assert.ok(purchase(u,indexOf(11311)))
  u.hp=110
  const plan=dispelPlan(g,u)
  assert.equal(plan.prevent,'KO')
  assert.equal(plan.hit.item,'Impact')
  assert.ok(useActive(g,u))
  step(7)
  assert.equal(Math.round(110-u.hp),plan.loss)
  assert.ok(u.frozen)
  const other=setup()
  assert.ok(purchase(other.u,indexOf(1239)))
  other.u.hp=20
  assert.equal(moonThreat(other.g,other.u).hit.item,'Impact')
  assert.ok(useActive(other.g,other.u))
  other.step(23)
  assert.equal(other.u.hp,20)
  assert.ok(!other.u.frozen)
})

test('bot reactions use the slowed movement budget and reserve Flash for an urgent control break',()=>{
  for(const [item,gap,walk] of [[1341,3.6,true],[1351,3,false]]){
    const {g,u,step}=setup(item,gap)
    assert.equal(!!groundWarning(g).exit,walk)
    u.hp=.3*u.max
    u.shroud=1
    g.settings.shotWarnings=false
    const x=u.x
    for(let i=0;i<23;i++){
      evadeSpell(g,u,dt)
      if(i<5)assert.equal(u.x,x)
      if(i<18)assert.ok(!u.commonReady)
      step()
    }
    assert.ok(!u.frozen&&u.x!==x)
    assert.equal(!!u.commonReady,!walk)
  }
})

test('the mobile ring replays from the hero path and leaves a single stationary frost burst',()=>{
  const g=new Match(hero(166)),u=g.player
  Object.assign(u,{x:50,y:50,gold:3000})
  g.bot=g.defend=()=>{}
  assert.ok(purchase(u,indexOf(1341)))
  beginRecording(g)
  assert.ok(useActive(g,u))
  captureFrame(g,true)
  for(let i=1;i<=49;i++){
    u.x=50+i/8
    g.tick(dt)
    captureFrame(g)
  }
  const track=structuredClone(finishRecording(g).field)
  assert.equal(track.events.filter(f=>f.kind==='impact').length,1)
  const {game,seek}=fieldPlayback(g,track)
  for(const n of [12,35,48,15,23]){
    seek(n/30,0)
    const effect=game.fx.find(f=>f.kind.startsWith('impact'))
    if(n===48){assert.ok(!effect);continue}
    assert.equal(effect.kind,n<23?'impact':'impactBurst')
    if(n<23)assert.equal(effect.p,game.player)
    else assert.equal(effect.p.x,50+23/8)
  }
})

test('APK team tints animate through frame 22 and reduced motion keeps frost timing without rotation',()=>{
  const f=impactFrame(true,22/30)
  near(f.angle,2*Math.PI)
  assert.ok(f.rim>0&&f.snow>0)
  assert.notEqual(f.snow,impactFrame(false,22/30).snow)
  assert.deepEqual(impactFrame(true,22/30,true),{...f,angle:0})
  near(impactFrame(false,.05).angle,6.1875*Math.PI/180)
  assert.equal(impactFrame(true,.3).snow,0)
  assert.equal(impactFrame(false,1.5).snow,0)
})

test('the active slow keeps the correct equipment icon and countdown after the enemy leaves vision',()=>{
  for(const [item,percent] of [[1341,36],[1351,90]]){
    const {g,a,step}=setup(item)
    const status=()=>statusList(g).find(e=>e.key==='impactSlow')
    assert.equal(status().icon,'assets/items/'+item+'.png')
    a.hiddenUntil=3
    a.revealed=0
    step(18)
    assert.ok(!groundWarning(g))
    assert.equal(status().label,'Impact −'+percent+'% · 0.2s')
    step(5)
    assert.ok(!status())
  }
})
