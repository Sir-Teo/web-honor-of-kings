import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {healthRegen} from '../web/progression.js'
import {fieldContact,remainingPulses} from '../web/pulse-fields.js'
import {fieldWarning,evadeField} from '../web/field-danger.js'
import {spellLanding} from '../web/ground-danger.js'
import {incomingHits,incomingFire} from '../web/team-aid.js'
import {shroudThreat} from '../web/defensive-skills.js'
import {indexOf,purchase,sell} from '../web/equipment.js'
import {useActive} from '../web/active-items.js'
import {statusList} from '../web/status-list.js'
import {bloodFury,phantomRadius,startImpact} from '../web/defensive-actives.js'
import {phantomFrame} from '../web/phantom-art.js'
import {startEnemyCast} from '../web/practice-cast.js'
import {changePracticeHero} from '../web/practice.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const hero=id=>heroes.find(h=>h.id===id)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' vs '+b)
const dt=1/30
function scene(full=false){
  const g=new Match(hero(167),{auto:false},null,heroes,null,'Standard',null,full?null:hero(109))
  const p=g.player,u=g.heroes[full?5:1]
  Object.assign(p,{x:50,y:50,revealed:30,gold:10000,roamClock:1200})
  Object.assign(u,{x:47,y:50,revealed:30,shield:0,gold:10000,roamClock:1200})
  g.defend=g.bot=()=>{}
  g.wave=Infinity
  const step=(n=1)=>{while(n-->0)g.tick(dt)}
  return {g,p,u,step}
}

test('Phantom strikes on cast then agrees with the incoming damage forecast on all 120 repeat ticks',()=>{
  const {g,p,u,step}=scene()
  assert.ok(purchase(u,indexOf(1350)))
  assert.ok(useActive(g,u))
  const f=g.pulseFields[0]
  assert.equal(f.radius,6)
  assert.equal(u.phantomUntil,4.8)
  assert.ok(p.hp<p.max)
  for(let i=0;i<120;i++){
    const next=30-i%30
    const warning=fieldWarning(g)
    assert.equal(warning.fields[0],f)
    assert.equal(remainingPulses(p,f),4-Math.floor(i/30))
    const hits=incomingHits(g,p)??[]
    assert.equal(hits.length,next<=27?1:0)
    if(hits.length){
      const [hit]=hits
      assert.equal(hit.at,(i+next)/30)
      assert.ok(hit.magic&&hit.secondary&&!hit.spell&&hit.source===f)
      assert.equal(hit.item,'Blood Fury')
      near(hit.power,.04*u.max)
    }
    const before=p.hp,forecast=incomingFire(g,p)
    step()
    near(before-p.hp,next===1?forecast.hpLoss:0)
    if(next===1)assert.ok(forecast.hpLoss>0)
  }
  assert.equal(g.pulseFields.length,1)
  assert.equal(fieldWarning(g),undefined)
  assert.equal(incomingHits(g,p),undefined)
  step(24)
  assert.equal(g.pulseFields.length,0)
})

test('entering the six-unit rim starts an independent repeat clock that survives re-entry',()=>{
  const {g,p,u,step}=scene(true)
  const ally=g.heroes[1]
  Object.assign(ally,{x:u.x+6.001,y:u.y,revealed:30})
  const full=ally.hp
  bloodFury(g,u,true)
  const field=u.phantomField
  step(8)
  assert.equal(ally.hp,full)
  assert.ok(!incomingHits(g,ally))
  ally.x=u.x+6
  const projected=incomingFire(g,ally)
  assert.equal(projected.last,9/30)
  step()
  near(full-ally.hp,projected.hpLoss)
  assert.ok(projected.hpLoss>0)
  assert.equal(fieldContact(p,field),1)
  assert.equal(fieldContact(ally,field),1.3)
  const after=ally.hp
  ally.x+=.01
  step(12)
  ally.x-=.01
  step(17)
  assert.equal(ally.hp,after)
  step()
  near(after-ally.hp,projected.hpLoss)
  assert.equal(fieldContact(ally,field),2.3)
})

test('the shield ends at 4s while a first Phantom contact is possible until 4.8s',()=>{
  for(const last of [143,144]){
    const {g,p,u,step}=scene()
    u.x=p.x-6.001
    bloodFury(g,p,true)
    step(120)
    assert.equal(p.furyShield,0)
    assert.equal(p.bloodConversion,null)
    const status=()=>statusList(g).find(e=>e.key==='phantomUntil')
    assert.equal(status().timer,'0.8s')
    step(last-121)
    const hp=u.hp
    u.x=p.x-6
    step()
    assert.equal(u.hp<hp,last===143)
    if(last===143)step()
    assert.equal(status(),undefined)
    assert.equal(g.pulseFields.length,0)
  }
})

test('Phantom follows the caster, honors the exact rim and hides its path in stealth',()=>{
  const {g,u,p,step}=scene()
  bloodFury(g,u,true)
  step(22)
  u.x=p.x-phantomRadius
  assert.ok(fieldWarning(g).exit)
  assert.equal(spellLanding(g,{x:52,y:50}).label,'Clears Phantom')
  assert.equal(spellLanding(g,{x:49,y:50}).label,'In Phantom')
  u.x-=.001
  assert.equal(fieldWarning(g),undefined)
  assert.equal(incomingHits(g,p),undefined)
  u.x=49
  Object.assign(u,{revealed:0,hiddenUntil:3})
  assert.equal(fieldWarning(g),undefined)
  assert.equal(incomingHits(g,p),undefined)
  assert.equal(spellLanding(g,{x:52,y:50}),undefined)
  step(8)
  assert.ok(p.hp<p.max,'an unseen source can still deal damage')
  u.hiddenUntil=0
  assert.equal(remainingPulses(p,fieldWarning(g).fields[0]),3)
  g.hurt(p,u,30000,false,true)
  assert.equal(fieldWarning(g),undefined)
  step()
  assert.equal(g.pulseFields.length,0)
})

test('equipment bypasses Shroud and physical immunity, but respects invulnerability and untargetability',()=>{
  const {g,p,u,step}=scene()
  bloodFury(g,u,true)
  step(27)
  const f=g.pulseFields[0]
  assert.equal(shroudThreat(g,p),undefined)
  Object.assign(p,{shroud:3,immune:3})
  assert.equal(fieldContact(p,f,1.5),1)
  const damage=incomingFire(g,p).hpLoss
  assert.ok(damage>0)
  step(3)
  near(p.max-p.hp,2*damage)
  assert.equal(p.shroud,3)
  p.invulnerable=2.5
  assert.equal(fieldContact(p,f),2.5)
  step(30)
  p.untargetableUntil=3.5
  assert.equal(fieldContact(p,f),3.5)
  step(30)
  near(p.max-p.hp,2*damage)
  step(14)
  near(p.max-p.hp,2*damage)
  step()
  near(p.max-p.hp,3*damage)
})

test('a recast retires the old field, and an upgrade keeps the Blood Rage icon and actual shield',()=>{
  const {g,p,u,step}=scene()
  assert.ok(purchase(p,indexOf(1328)))
  assert.ok(useActive(g,p))
  assert.ok(purchase(p,indexOf(1350)))
  const effect=()=>statusList(g).find(e=>e.key==='bloodUntil')
  step(15)
  assert.equal(g.pulseFields.length,0)
  assert.equal(effect().icon,'assets/items/1328.png')
  assert.equal(effect().timer,'3.5s')
  g.hurt(u,p,100,false,true)
  assert.deepEqual(effect().label,['Blood Fury · 3.5s',Math.ceil(p.furyShield)+' shield'])
  assert.ok(effect().detail.includes('Up to '+Math.ceil(p.bloodConversion.hp*.875)+' HP left to spend.'))
  p.bloodReady=0
  assert.ok(useActive(g,p))
  assert.ok(sell(p,0))
  assert.equal(effect().icon,'assets/items/1350.png')
  step(15)
  const old=g.pulseFields[0]
  bloodFury(g,p,true)
  step()
  assert.equal(g.pulseFields.length,1)
  assert.notEqual(g.pulseFields[0],old)
  step(119)
  assert.equal(effect(),undefined)
})

test('bots wait to react, then walk clear before Phantom can hit again',()=>{
  const {g,p,u,step}=scene()
  u.x=45
  bloodFury(g,p,true)
  const hp=u.hp
  assert.ok(hp<u.max)
  g.defenses=[]
  for(let i=0;i<5;i++){
    assert.equal(evadeField(g,u,dt),false)
    step()
  }
  assert.ok(evadeField(g,u,dt))
  for(let i=5;i<30;i++){step();evadeField(g,u,dt)}
  assert.ok(Math.hypot(u.x-p.x,u.y-p.y)>phantomRadius)
  assert.equal(u.hp,hp)
})

test('practice borrows just the active, repeats after six seconds and retires its field on a hero swap',()=>{
  const {g,u,step}=scene()
  const bag=u.bag.slice(),max=u.max
  u.bloodReady=40
  assert.ok(startEnemyCast(g,1350,true))
  step(29)
  assert.equal(g.pulseFields.length,0)
  step()
  assert.equal(g.pulseFields.length,1)
  step(120)
  near(u.hp,max*.7+healthRegen(u))
  assert.equal(u.bloodConversion,null)
  assert.equal(g.pulseFields.length,1)
  step(24)
  assert.equal(g.pulseFields.length,0)
  step(36)
  assert.equal(g.pulseFields.length,1)
  assert.deepEqual(u.bag,bag)
  assert.equal(u.bloodReady,40)
  assert.ok(changePracticeHero(g,hero(166),'flash',1))
  assert.equal(g.pulseFields.length,0)
  assert.equal(g.practice.enemyCast,null)
})

test('Phantom replays each hit at its original contact point and seeks independently of the moving ring',()=>{
  const {g,p,u,step}=scene(true)
  beginRecording(g)
  bloodFury(g,u,true)
  captureFrame(g,true)
  for(let i=1;i<=135;i++){
    p.x=50-i/120
    step()
    captureFrame(g)
  }
  const track=structuredClone(finishRecording(g).field)
  const contacts=track.events.filter(f=>f.kind==='phantomHit')
  assert.deepEqual(contacts.map(f=>f.start),[0,1,2,3,4])
  const {game,seek}=fieldPlayback(g,track)
  for(const i of [4,2,0,1,3]){
    seek(i+.1,0)
    const f=game.fx.find(f=>f.kind==='phantomHit')
    near(f.p.x,50-i/4)
    assert.ok(game.heroes[5].phantom)
    assert.equal(game.heroes[5].bloodUntil,4)
    assert.equal(game.heroes[5].phantomUntil,4.8)
    seek(i+.4,0)
    assert.ok(!game.fx.some(f=>f.kind==='phantomHit'))
  }
  assert.equal(phantomFrame(.1).fade,1)
  near(phantomFrame(.2).fade,.6)
  assert.ok(!phantomFrame(.3).streak)
  assert.equal(phantomFrame(.35),undefined)
})

test('same-tick freeze and Phantom predictions follow the actual lineup order',()=>{
  const losses=[]
  for(const first of [true,false]){
    const {g,p,step}=scene(true)
    const a=g.heroes[first?5:6],b=g.heroes[first?6:5]
    Object.assign(a,{x:47,y:50,revealed:10,hero:hero(152),ranks:[1,1,1],magic:200,max:5000})
    Object.assign(b,{x:52,y:50,revealed:10,hero:hero(166),level:4})
    bloodFury(g,a,true)
    step(7)
    startImpact(g,b,false)
    step(22)
    const labels=incomingHits(g,p).map(h=>[h.at,h.item])
    const order=[[1,'Blood Fury'],[1,'Impact']]
    assert.deepEqual(labels,first?order:order.reverse())
    const hp=p.hp,projected=incomingFire(g,p)
    step()
    near(hp-p.hp,projected.hpLoss)
    losses.push(hp-p.hp)
  }
  assert.ok(losses[1]>losses[0],'Wang Zhaojun gains bonus damage only after the freeze')
})
