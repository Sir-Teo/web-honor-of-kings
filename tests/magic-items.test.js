import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {purchase,sell,indexOf,items,refreshGear} from '../web/equipment.js'
import {magicItems,purgePierce,augurTick} from '../web/magic-items.js'
import {clearSlows} from '../web/traits.js'
import {weaponRoll,weaponHit,armSword,bladeSpeed} from '../web/weapons.js'
import {lastHitDamage} from '../web/strikes.js'
import {fieldWarning,pulseCaption} from '../web/field-danger.js'
import {spellLanding} from '../web/ground-danger.js'
import {incomingHits} from '../web/team-aid.js'
import {huntContacts} from '../web/hunt-fields.js'
import {laneSpellContacts} from '../web/lane-spells.js'
import {awakenCamp} from '../web/jungle.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {echoFrame} from '../web/reverberation-art.js'
import {restore,shieldTotal} from '../web/kits.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
function duel(...gear){
  const g=new Match(heroes.find(h=>h.name==='Daji')),p=g.player,[e,b]=g.heroes.slice(5)
  g.bot=g.defend=()=>{};g.wave=Infinity
  Object.assign(p,{x:50,y:50,gold:50000})
  for(const v of [e,b])Object.assign(v,{x:v===e?52:53,y:50,hp:20000,max:20000,hero:p.hero,shield:0,bonus:{},invulnerable:0})
  for(const i of gear)assert.ok(purchase(p,indexOf(i)))
  const skill=(v=e)=>g.hurt(p,v,100,true,false,false,p.hero.skills[0][0])
  return {g,p,e,b,skill}
}

test('magic gear stays outside Roam and all recipes have creditable components',()=>{
  for(const [id] of [...magicItems,[1227],[1236],[1243],[1728]]){
    const item=items[indexOf(id)]
    assert.equal(item.category,'Magic')
    assert.equal(item.roam,null)
    assert.ok(item.recipe.reduce((sum,key)=>sum+items[indexOf(key)].price,0)<item.price)
  }
})
test('Echo splashes from the skill target only once during its cooldown',()=>{
  const {g,p,e,b,skill}=duel(1233)
  g.hurt(p,e,100)
  assert.equal(p.echoReady,undefined)
  skill();skill()
  g.tick(.02)
  near(e.hp,19700-140-.28*p.magic)
  near(b.hp,20000-140-.28*p.magic)
  assert.equal(p.echoReady,5)
})
test('Torment burns two targets independently without duplicating a burn on repeated hits',()=>{
  const {g,e,b,skill}=duel(1235)
  skill();skill();skill(b)
  for(let i=0;i<4;i++){
    g.time=i;g.tick(.02)
    near(e.hp,19800*.97**(i+1))
    near(b.hp,19900*.97**(i+1))
  }
})
test('Torment caps each monster tick and cannot follow a respawn',()=>{
  const {g,b,skill}=duel(1235)
  const e=g.units.find(v=>v.buff&&!v.boss)
  e.max=e.hp=20000
  Object.assign(g.player,e.spawn)
  skill(e);skill(b)
  b.life++
  g.tick(.02)
  near(e.hp,19700)
  near(b.hp,19900)
})
test('Frozen Breath stacks twice, can be cleansed and shares its bonus across targets',()=>{
  const {g,p,e,b,skill}=duel(1234)
  g.hurt(p,e,100);skill();skill();skill(b)
  near(e.freezeRate,.1)
  near(b.freezeRate,.05)
  clearSlows(e)
  assert.equal(e.freezeSlow,0)
  g.tick(.02)
  near(e.hp,19700-75-.15*p.magic)
  near(b.hp,19900)
})
test('Venomous Staff cuts recovery for 2.5 seconds',()=>{
  const {g,e,skill}=duel(12211)
  skill()
  near(restore(g,e,100),65)
  g.time=2.5
  near(restore(g,e,100),35)
})
test('Purge pierces on subsequent hits, caps at six and clears on sale',()=>{
  const {p,e,skill}=duel(1727)
  e.bonus.resist=120
  near(skill(),100*600/720)
  near(skill(),100*600/700)
  for(let i=0;i<8;i++)skill()
  near(purgePierce(p,0),120)
  near(purgePierce(p,4),0)
  sell(p,0)
  near(purgePierce(p,0),0)
})
test('Breakthrough and Augury include bonus health and amplified power after leveling',()=>{
  const {p}=duel(1244,1237,1232)
  p.level=15;refreshGear(p)
  near(p.magic,(130+140+210+40+36)*1.3)
  near(p.bonus.magicPierce,114)
  near(p.bonus.resist,Math.round(100+.1*p.magic))
  near(p.bonus.armor,p.bonus.resist)
})
test('Augur restores both resources on level up and repeats at level 15',()=>{
  const {g,p}=duel(1237)
  p.level=15;refreshGear(p)
  p.hp=p.max/2;p.mana=0
  augurTick(g,p,3,true)
  near(p.hp,p.max*.7)
  near(p.mana,p.maxMana*.2)
  g.time=45
  augurTick(g,p,3)
  near(p.hp,p.max*.9)
  near(p.mana,p.maxMana*.4)
})
test('Tomes convert lifesteal and power once and leave true damage intact',()=>{
  const {g,p,e}=duel(1240,1238)
  near(p.haste,.78)
  near(p.enlightenment,.025)
  near(g.hurt(p,e,100),102.5)
  near(g.hurt(e,p,100),97.5)
  near(g.hurt(e,p,100,false,true),100)
})

test('Holy Grail restores more health at full mana and Void Staff pierces 45%',()=>{
  const {g,p,e,skill}=duel(1226,1231)
  p.hp=p.max/2;p.mana=0
  g.tick(.02)
  near(p.mana,p.maxMana*.02*.02)
  const before=p.hp
  p.mana=p.maxMana
  g.tick(.02)
  near(p.hp-before,before-p.max/2+p.max*.005*.02)
  e.bonus.resist=600
  near(skill(),100/1.55)
})

test('Ardent Dominion clears control after a surviving hit and preserves other shields',()=>{
  const {g,p,e}=duel(1227,1243)
  Object.assign(p,{hp:.3*p.max+10,slow:5,stun:8,fearUntil:4,silence:3,frozen:9})
  g.hurt(e,p,10,false,true)
  assert.equal(shieldTotal(p,0),0)
  g.hurt(e,p,10,false,true)
  assert.deepEqual([p.stun,p.slow,p.frozen,p.fearUntil,p.silence],[0,0,0,0,0])
  const shield=500+210+.075*450,hp=p.hp
  near(shieldTotal(p,0),shield)
  p.shield=100
  g.hurt(e,p,200,false,true)
  near(shieldTotal(p,0),shield-100)
  near(p.hp,hp)
  near(shieldTotal(p,4),100)
  g.time=5
  g.hurt(e,p,110,false,true)
  near(p.hp,hp-10)
  assert.equal(shieldTotal(p,5),0)
  sell(p,0)
  purchase(p,indexOf(1227))
  g.hurt(e,p,1,false,true)
  assert.equal(shieldTotal(p,5),0)
  g.time=90
  g.hurt(e,p,1,false,true)
  near(shieldTotal(p,90),shield)
})

test('a lethal blow cannot activate Mana Shield',()=>{
  const {g,p,e}=duel(1227)
  g.hurt(e,p,p.max,false,true)
  assert.equal(p.hp,0)
  assert.ok(!p.manaShieldReady)
})

test('Staves charge on successful skill use and never buff an earlier projectile',()=>{
  const {g,p,e}=duel(1236)
  const earlier=weaponRoll(p,0)
  p.mana=0
  assert.equal(g.cast(p,0),false)
  assert.ok(!p.master)
  p.mana=500
  assert.ok(g.cast(p,0))
  near(p.masterReady,2.5)
  weaponHit(g,p,e,earlier)
  near(e.hp,e.max)
  const roll=weaponRoll(p,0)
  weaponHit(g,p,e,roll);weaponHit(g,p,e,roll)
  near(e.max-e.hp,180+.4*180)
  assert.equal(p.master,null)
  armSword(p,2.49)
  assert.equal(p.master,null)
  armSword(p,2.5)
  assert.ok(p.master)
  sell(p,0)
  assert.equal(p.master,null)
})

test('Golden Blade stacks once per basic hit and last-hit previews leave all charges intact',()=>{
  const {g,p,e}=duel(1728,1236,1135)
  const hit=()=>{
    const roll=weaponRoll(p,g.time)
    weaponHit(g,p,e,roll)
    weaponHit(g,p,e,roll)
  }
  hit()
  near(bladeSpeed(p,0),.1)
  near(e.max-e.hp,60+40)
  g.time=1
  hit()
  near(bladeSpeed(p,1),.2)
  near(e.max-e.hp,2*(60+40))
  armSword(p,1)
  const minion={kind:'minion',hp:5000,max:5000,team:e.team}
  const expected=60+40+160+180+.7*p.magic
  for(let i=0;i<2;i++)near(lastHitDamage(g,minion),p.atk+expected)
  const before=e.hp
  hit()
  near(before-e.hp,expected)
  near(p.excaliburReady,1.2)
  assert.equal(p.sparks,0)
  near(bladeSpeed(p,6),0)
  sell(p,0)
  near(bladeSpeed(p,1),0)
})

test('Golden Blade grants attack speed on actual impacts including shield hits',()=>{
  const {g,p,e}=duel(1728)
  e.manaShieldUntil=4;e.manaShield=1000
  g.attack(p,e)
  near(bladeSpeed(p,0),0)
  g.tick(.4)
  near(bladeSpeed(p,.4),.1)
  near(e.manaShield,1000-p.atk-60)
  near(e.hp,e.max)
  g.time=1
  g.attack(p,e)
  near(p.next-1,1/(1/p.interval+.1))
})

test('Echo and Frostbite apply again on the exact cooldown tick, including splash damage',()=>{
  for(const [item,start,ticks] of [[1233,26,150],[1234,13,90]]){
    const {g,p,e,b,skill}=duel(item)
    const hit=n=>{g.time=n/30;skill();g.tick(1/30)}
    const bonus=item===1233?140+.28*p.magic:75+.15*p.magic
    hit(start)
    hit(start+ticks-1)
    near(e.max-e.hp,200+bonus)
    hit(start+ticks)
    near(e.max-e.hp,300+bonus*2)
    near(b.max-b.hp,item===1233?2*bonus:0)
  }
})

test('Savagery refreshes on each variant’s cooldown and expires before contact on the last tick',()=>{
  for(const [item,start,ticks] of [[1134,13,90],[1236,13,75],[13310,23,36]]){
    const {p}=duel(item)
    armSword(p,start/30)
    const first=p.master
    armSword(p,(start+ticks-1)/30)
    assert.equal(p.master,first)
    armSword(p,(start+ticks)/30)
    assert.notEqual(p.master,first)
    armSword(p,200/30)
    assert.ok(weaponRoll(p,349/30).master)
    assert.equal(weaponRoll(p,350/30).master,null)
  }
})

test('Golden Blade can trigger again six ticks after its previous hit',()=>{
  const {g,p,e}=duel(1728)
  const hit=n=>{
    g.time=n/30
    const hp=e.hp
    weaponHit(g,p,e,weaponRoll(p,g.time))
    return hp-e.hp
  }
  hit(1);hit(2)
  near(hit(3),60+.3*p.magic)
  near(hit(8),60)
  near(hit(9),60+.3*p.magic)
})

test('Torment can renew as its previous four-hit burn reaches the last pulse',()=>{
  const {g,p,e,skill}=duel(1235)
  g.time=13/30
  skill()
  const first=p.torment.get(e)
  g.time=102/30
  skill()
  assert.equal(p.torment.get(e),first)
  g.time=103/30
  skill()
  assert.notEqual(p.torment.get(e),first)
})

test('Echo stays on the original point, includes its rim and catches a late entrant only once',()=>{
  const {g,p,e,b,skill}=duel(1233)
  b.x=e.x+4.001
  skill()
  const [field]=g.pulseFields
  assert.equal(field.item,'Echo')
  assert.equal(field.radius,4)
  assert.equal(field.times.at(-1),14/30)
  const step=n=>{while(n-->0)g.tick(1/30)}
  step(1)
  near(b.hp,b.max)
  const hp=e.hp
  e.y+=5
  step(1)
  e.y-=5
  step(11)
  near(e.hp,hp)
  near(b.hp,b.max)
  b.x=56
  step(1)
  near(b.max-b.hp,140+.28*p.magic)
  assert.equal(g.pulseFields.length,0)
  assert.equal(g.fx.find(f=>f.kind==='reverberation').r,4)
  const newcomer=g.heroes[7]
  Object.assign(newcomer,{x:52,y:50,shield:0})
  const untouched=newcomer.hp
  step(2)
  near(newcomer.hp,untouched)
})

test('Echo warns a new entrant through Shroud and removes the warning on contact',()=>{
  const {g,p,e}=duel()
  const ally=g.heroes[1]
  Object.assign(ally,{x:50,y:50,shield:0,invulnerable:0})
  Object.assign(e,{magicItems:new Set([1233]),revealed:5})
  Object.assign(p,{x:45,shroud:2,common:'flash'})
  g.hurt(e,ally,100,true,false,false,e.hero.skills[0][0])
  g.tick(1/30)
  assert.equal(fieldWarning(g),undefined)
  assert.match(spellLanding(g,{x:49,y:50}).label,/^In Echo/)
  p.x=46
  const [hit]=incomingHits(g,p)
  assert.equal(hit.item,'Echo')
  assert.equal(hit.at,2/30)
  assert.ok(hit.secondary)
  assert.match(pulseCaption(fieldWarning(g).pulses[0],g.time),/^Echo · 0.03s$/)
  assert.equal(spellLanding(g,{x:42,y:50}).label,'Clears Echo')
  const hp=p.hp
  g.tick(1/30)
  assert.ok(p.hp<hp)
  assert.equal(p.shroud,2)
  assert.equal(fieldWarning(g),undefined)
  assert.equal(incomingHits(g,p),undefined)
})

test('a blocked Echo is spent, while untargetability skips a scan and buildings remain outside the effect',()=>{
  const {g,e,b,skill}=duel(1233)
  const tower=g.defenses.find(u=>u.kind==='tower'&&u.team===1)
  Object.assign(tower,{x:53,y:50})
  skill()
  const hp=tower.hp,after=e.hp
  e.invulnerable=b.untargetableUntil=2/30
  g.tick(1/30)
  near(e.hp,after)
  near(b.hp,b.max)
  g.tick(1/30)
  assert.ok(b.hp<b.max)
  near(e.hp,after)
  near(tower.hp,hp)
})

test('lane and jungle forecasts spend the same Echo visit as the match without consuming it early',()=>{
  const {g,p,e,skill}=duel(1233)
  const camp=g.camps.find(v=>v.buff==='azure')
  awakenCamp(camp,g.time)
  Object.assign(camp,{hp:camp.max,next:Infinity,aggro:p})
  Object.assign(e,camp.spawn)
  Object.assign(p,camp.spawn)
  const m=Object.assign(g.add(1,'minion',camp.spawn,5000,1,1),{speed:0,lane:p.lane,shroud:1})
  skill()
  const [field]=g.pulseFields
  const [hit]=laneSpellContacts(g,p.team,20).get(m)
  assert.equal(hit.tick,1)
  assert.equal(hit.power,field.power)
  assert.ok(hit.magic&&hit.secondary)
  assert.equal(huntContacts(g,p,camp,.01).length,0)
  const hits=huntContacts(g,p,camp,1)
  assert.equal(hits.length,1)
  assert.equal(hits[0].name,'Echo')
  assert.ok(hits[0].secondary)
  assert.equal(hits[0].at,1/30)
  assert.equal(field.visits.has(m)||field.visits.has(camp),false)
  g.tick(1/30)
  assert.ok(camp.hp<camp.max&&m.hp<m.max)
  assert.ok(m.shroud)
  assert.equal(laneSpellContacts(g,p.team,20).has(m),false)
  assert.equal(huntContacts(g,p,camp,1).length,0)
})

test('the Echo ring survives its owner and rewinds to the matching APK material frame',()=>{
  const g=new Match(heroes.find(h=>h.name==='Daji'))
  g.bot=g.defend=()=>{};g.wave=Infinity
  const [p,,,,,e,b]=g.heroes
  Object.assign(p,{x:50,y:50,gold:5000})
  Object.assign(e,{x:52,y:50,shield:0})
  Object.assign(b,{x:58,y:50,shield:0})
  assert.ok(purchase(p,indexOf(1233)))
  beginRecording(g)
  g.hurt(p,e,100,true,false,false,p.hero.skills[0][0])
  g.hurt(e,p,1e6,false,true)
  captureFrame(g,true)
  for(let i=1;i<=31;i++){
    if(i===6)b.x=55
    g.tick(1/30)
    captureFrame(g,true)
  }
  assert.ok(b.hp<b.max)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  const ring=()=>game.fx.find(f=>f.kind==='reverberation')
  seek(1.01,0)
  assert.equal(ring(),undefined)
  seek(.4,0)
  assert.deepEqual(ring().p,{x:52,y:50})
  assert.equal(ring().team,0)
  const late=echoFrame(game.time-ring().start)
  seek(.1,0)
  const early=echoFrame(game.time-ring().start)
  assert.ok(early.radius<late.radius&&early.alpha>late.alpha)
  assert.equal(early.alpha,.672)
  assert.ok(early.radius>.7&&early.radius<.76)
})
