import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {purchase,sell,indexOf,items,refreshGear} from '../web/equipment.js'
import {basicHit,weaponTick,weaponDamage,weapons,armSword} from '../web/weapons.js'
import {strike,lastHitDamage} from '../web/strikes.js'
import {restore} from '../web/kits.js'
import {incomingHits} from '../web/team-aid.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
function duel(id,...gear){
  const g=new Match(heroes.find(h=>h.id===id)),p=g.player,e=g.heroes[5]
  g.bot=g.defend=()=>{};g.wave=Infinity
  Object.assign(p,{x:50,y:50,gold:50000,ranks:[1,1,1]})
  Object.assign(e,{x:52,y:50,hp:20000,max:20000,hero:heroes[0],shield:0,bonus:{},invulnerable:0})
  for(const i of gear)assert.ok(purchase(p,indexOf(i)))
  return {g,p,e}
}

test('advanced weapons retain the physical shop category and disjoint catalogue slots',()=>{
  assert.equal(new Set(items.map(i=>i.id)).size,items.length)
  for(const [id] of weapons)assert.equal(items[indexOf(id)].category,'Physical')
})

test('Eternity Blade scales from critical rate once, including Wukong’s passive',()=>{
  const {g,p,e}=duel(166,1133)
  p.critCharge=80
  near(strike(g,p,e,100).power,215)
  purchase(p,indexOf(1133));purchase(p,indexOf(1133))
  near(strike(g,p,e,100).power,235)
  refreshGear(p)
  assert.equal(p.bonus.critDamage,50)
  const w=duel(167,1133)
  w.p.critCharge=60
  near(strike(w.g,w.p,w.e,100).power,190)
})

test('Axe and Daybreaker apply flat pierce before percent, with ranged and melee values',()=>{
  for(const id of [166,169]){
    const {g,p,e}=duel(id,1137,1155)
    e.bonus.armor=390
    const rate=id===166?.15:.3
    near(g.hurt(p,e,600),360000/(600+300*(1-rate)))
    assert.equal(weaponDamage(p,e,0).physical,id===166?25:50)
    p.level=15;refreshGear(p)
    assert.equal(p.bonus.physicalPierce,180)
  }
})

test('Demonsbane converts attack before Mist Veil and Siege Breaker checks current HP',()=>{
  const {g,p,e}=duel(166,1125,1335,1138)
  const bonus=Math.min(250,Math.floor(p.atk/2))
  near(p.bonus.resist,450+bonus)
  near(p.bonus.armor,Math.round((450+bonus)*.15))
  e.hp=e.max/2
  near(g.hurt(p,e,100),100)
  near(g.hurt(p,e,100),130)
  near(g.hurt(p,e,100,true),130)
  near(g.hurt(p,e,100,false,true),100)
})

test('Doomsday uses bonus HP and Master Sword cannot empower an arrow already flying',()=>{
  const {g,p,e}=duel(169,1126,1134)
  e.bonus.health=1000
  const base=p.atk
  g.attack(p,e)
  armSword(p,0)
  g.tick(.4)
  near(e.max-e.hp,base+150)
  assert.ok(p.master)
  g.time=1
  g.attack(p,e)
  g.tick(.4)
  near(e.max-e.hp,2*base+300+.8*base)
  assert.equal(p.master,null)
  armSword(p,2)
  assert.equal(p.master,null)
})

test('Spark hits once per volley, chains on the third and never chains twice into one target',()=>{
  const {g,p,e}=duel(169,1135)
  const other=g.add(1,'minion',{x:53,y:50},5000,0,0)
  p.multi=10;p.chastiseUntil=10;p.chastise=3
  for(let i=0;i<3;i++){
    const hp=e.hp,second=other.hp
    g.attack(p,e)
    const [main,side]=g.shots
    g.tick(.4)
    near(hp-e.hp,main.damage+40+(i===2?160:0))
    near(second-other.hp,side.damage)
    if(i===2){
      assert.equal(g.shots.filter(s=>s.spark).length,1)
      g.tick(1/30)
      near(second-other.hp,side.damage+160)
    }
    assert.equal(p.sparks,(i+1)%3)
    g.time=p.next
  }
})

test('Spark picks each new lock on arrival, follows movement and caps at four distinct victims',()=>{
  const {g,p,e}=duel(169,1135)
  const add=x=>g.add(1,'minion',{x,y:50},5000,0,0)
  const a=add(57),b=add(62),c=add(64),d=add(66),other=add(59)
  Object.assign(g.heroes[1],{x:62,y:50})
  p.sparks=2
  basicHit(g,p,e,{life:p.life},1,false,true)
  assert.equal(g.shots[0].v,a)
  near(g.shots[0].speed,30)
  const step=n=>{while(n-->0)g.tick(1/30)}
  a.x=58
  step(5)
  near(a.hp,5000)
  near(g.shots[0].x,57)
  // A fresh nearest-target search sees the late arrival and a spawn-order tie.
  b.x=other.x=60
  step(1)
  near(a.hp,4840)
  assert.equal(g.shots[0].v,b)
  other.x=66
  step(2)
  near(b.hp,4840)
  assert.equal(g.shots[0].v,c)
  step(4)
  near(c.hp,4840)
  assert.equal(g.shots.length,0)
  near(other.hp,5000)
  near(d.hp,5000)
  assert.equal(p.sparks,0)
})

test('Spark loses a replaced or untargetable lock and never selects a concealed or out-of-range unit',()=>{
  for(const cancel of ['hidden','outside','life','untargetable']){
    const {g,p,e}=duel(109,1135)
    const a=g.heroes[6]
    Object.assign(a,{x:57,y:50,revealed:0})
    if(cancel==='hidden')a.hiddenUntil=3
    if(cancel==='outside')a.x+=.001
    p.sparks=2
    basicHit(g,p,e,{life:p.life},1,false,true)
    if(cancel==='life'||cancel==='untargetable'){
      assert.equal(g.shots[0].v,a)
      if(cancel==='life')a.life++
      else a.untargetableUntil=1
      g.tick(1/30)
    }
    assert.equal(g.shots.length,0,cancel)
  }
})

test('a released Spark shows as incoming magic and rewinds from the impact to the same flight',()=>{
  const g=new Match(heroes[0],{autoAttack:false},null,heroes)
  const [p,a,,,,u]=g.heroes
  g.wave=Infinity;g.defend=g.bot=()=>{}
  Object.assign(u,{x:55,y:50,gold:5000,revealed:10})
  Object.assign(a,{x:54,y:50,revealed:10})
  Object.assign(p,{x:50,y:50,immune:2,shield:0})
  assert.ok(purchase(u,indexOf(1135)))
  u.sparks=2
  beginRecording(g)
  basicHit(g,u,a,{life:u.life},1,false,true)
  captureFrame(g,true)
  const hit=incomingHits(g,p).find(h=>h.source?.spark)
  assert.ok(hit.magic&&hit.secondary)
  near(hit.at,4/30)
  const hp=p.hp
  for(let i=1;i<=23;i++){
    g.tick(1/30)
    if(i<=4)assert.equal(p.hp<hp,i===4)
    captureFrame(g,true)
  }
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const t of [6/30,2/30,.7,2/30]){
    seek(t,0)
    const shot=game.shots.find(s=>s.spark)
    assert.equal(!!shot,t<4/30)
    if(shot){
      near(shot.x,52)
      near(shot.boltX,54)
      assert.equal(shot.v,game.player)
    }
    assert.equal(game.fx.some(f=>f.kind==='bolt'&&f.spark&&f.end.x===50),t===6/30)
  }
})

test('multi-hit hero attacks count as one basic attack for Spark',()=>{
  for(const id of [538,114,110,112,537,152]){
    const {g,p,e}=duel(id,1135)
    if(id===538){p.willUntil=4;p.stacks=1}
    if(id===114)p.slam=4
    if(id===112)p.barrage=true
    if(id===152)p.hits=2
    g.attack(p,e)
    for(let i=0;i<35;i++)g.tick(1/30)
    assert.equal(p.sparks,1,p.hero.name)
  }
})

test('last-hit preview includes charged weapons without consuming the charge',()=>{
  const {g,p}=duel(166,1135,1126,1134)
  const v=g.add(1,'minion',{x:52,y:50},5000,0,0)
  p.sparks=2
  armSword(p,0)
  const predicted=lastHitDamage(g,v)
  near(predicted,p.atk*1.8+80+40+160)
  assert.equal(p.sparks,2)
  assert.ok(p.master)
  g.attack(p,v);g.tick(.2)
  near(v.max-v.hp,predicted)
})

test('Destiny prevents lethal damage before Sanctuary, and selling cannot refresh its cooldown',()=>{
  const {g,p,e}=duel(169,1127,1337)
  weaponTick(g,p,250)
  g.hurt(e,p,1e6,false,true)
  assert.equal(p.hp,1)
  assert.equal(p.curtainUntil,1.25)
  assert.equal(p.curtainReady,120)
  assert.ok(!p.sanctuary)
  g.hurt(e,p,1e6,false,true)
  assert.equal(p.hp,1)
  sell(p,0);purchase(p,indexOf(1127))
  assert.equal(p.curtainAge,0)
  g.time=1.26
  g.hurt(e,p,1e6,false,true)
  assert.ok(p.sanctuary)
})

test('Mortal Punisher reduces healing and restores health over five seconds below 30%',()=>{
  const {g,p,e}=duel(166,11210)
  g.hurt(p,e,200)
  near(restore(g,e,100),65)
  g.hurt(e,p,p.max*.75,false,true)
  const start=p.hp
  for(let i=0;i<6;i++){g.time++;weaponTick(g,p,1)}
  near(p.hp-start,375)
  assert.equal(p.punisherReady,20)
  assert.equal(p.punisherHeal,null)
  near(restore(g,e,100),100)
})

test('Whirling Strike heals only from Recuperation, independently of attack lifesteal and Frenzy',()=>{
  for(const [gear,rate] of [[[1114],0],[[1132],.25],[[1132,1132,1114],.25]]){
    const {g,p,e}=duel(166,...gear)
    p.hp=1000
    p.rageUntil=7
    const before=e.hp
    assert.ok(g.cast(p,1))
    g.tick(.01)
    const damage=before-e.hp
    assert.ok(damage>0)
    near(p.hp,1000+damage*rate)
    const hp=p.hp
    const basic=g.hurt(p,e,100)
    near(p.hp,hp+basic*(p.drain+.2))
  }
})

test('named enhanced attacks retain ordinary lifesteal and a sold Bloodweeper loses its passive',()=>{
  const {g,p,e}=duel(112,1132,1114)
  p.hp=1000
  const hit=basicHit(g,p,e,null,100,false,false,false,'Strafe')
  near(p.hp,1000+hit*.33)
  const hp=p.hp
  p.imperil=2
  const skill=()=>g.hurt(p,e,100,false,false,false,p.hero.skills[0][0])
  const dealt=skill()
  near(p.hp,hp+dealt*.25*.65)
  const healed=p.hp
  assert.ok(sell(p,0))
  assert.ok(skill()>0)
  near(p.hp,healed)
  const normal=g.hurt(p,e,100)
  near(p.hp,healed+normal*.08*.65)
})

test('Recuperation only counts HP lost on primary physical skill hits',()=>{
  const {g,p,e}=duel(166,1132)
  p.hp=1000
  const ability=p.hero.skills[1][0]
  for(const args of [[true,false,false],[false,true,false],[false,false,true]]){
    assert.ok(g.hurt(p,e,100,...args,ability)>0)
    near(p.hp,1000)
  }
  e.shield=1000
  e.shieldUntil=1
  g.hurt(p,e,100,false,false,false,ability)
  near(p.hp,1000)
  e.shield=0
  e.hp=12
  g.hurt(p,e,500,false,false,false,ability)
  near(p.hp,1003)
})

test('Destiny earns its first duration bonus at 150 match ticks',()=>{
  for(const n of [149,150]){
    const {g,p,e}=duel(166,1127)
    for(let i=0;i<n;i++)weaponTick(g,p,1/30)
    g.time=n/30
    g.hurt(e,p,1e6,false,true)
    near(p.curtainUntil-g.time,n===150?1.01:1)
  }
})
