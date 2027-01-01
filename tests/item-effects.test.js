import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {shieldTotal} from '../web/kits.js'
import {items,quote,purchase,sell,indexOf} from '../web/equipment.js'
import {useActive} from '../web/active-items.js'
import {weaponHit,weaponRoll,armSword} from '../web/weapons.js'
import {tempestBonus} from '../web/item-effects.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {lastHitDamage} from '../web/strikes.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
function duel(id,...gear){
  const g=new Match(heroes.find(h=>h.id===id)),p=g.player,[a,b]=g.heroes.slice(5)
  g.bot=g.defend=()=>{};g.wave=Infinity
  Object.assign(p,{x:50,y:50,gold:50000})
  for(const e of [a,b])Object.assign(e,{x:e===a?52:53,y:50,hp:20000,max:20000,hero:p.hero,shield:0,bonus:{},invulnerable:0})
  for(const i of gear)assert.ok(purchase(p,indexOf(i)))
  return {g,p,a,b}
}

test('all additional components have upgrade paths and Dragon’s Rage allows non-junglers',()=>{
  for(const id of [1129,1154,1158,11211,1317,13211,13212,1345]){
    const {p}=duel(109,id)
    const upgrade=items.findIndex(item=>item.recipe.includes(id))
    assert.ok(upgrade>=0)
    near(quote(p,upgrade).cost,items[upgrade].price-items[indexOf(id)].price)
  }
  const {p}=duel(109,1534)
  assert.equal(items[p.bag[0]].category,'Defense')
  assert.ok(!p.jungle)
})

test('Deepfrost and Frozen Breath share one stacking slow and one Frostbite cooldown',()=>{
  const {g,p,a}=duel(109,1128,1234)
  g.hurt(p,a,100)
  near(a.freezeRate,.05)
  g.hurt(p,a,100,true,false,false,p.hero.skills[0][0])
  near(a.freezeRate,.1)
  g.tick(.01)
  near(a.max-a.hp,200+135+.45*70)
  near(p.frostbiteReady,3)
})

test('Tempest caps at five direct hits, excludes equipment damage and expires on sale',()=>{
  const {g,p,a}=duel(109,1159)
  for(let n=0;n<7;n++)g.hurt(p,a,10)
  near(tempestBonus(p,0),.1)
  const before=a.hp
  g.hurt(p,a,100,false,false,true)
  near(before-a.hp,110)
  near(tempestBonus(p,2.5),0)
  g.time=3
  g.hurt(p,a,10)
  near(tempestBonus(p,3),.02)
  sell(p,0)
  near(tempestBonus(p,3),0)
})

test('Shadow Dart snapshots recent loss and breaks half a second after a successful cast',()=>{
  const {g,p,a}=duel(109,1161)
  g.hurt(a,p,500,false,true)
  g.time=4
  g.hurt(a,p,200,false,true)
  assert.ok(useActive(g,p))
  assert.ok(g.concealed(p,1))
  const start=p.hp
  g.tick(.25)
  near(p.hp-start,.25*(130+12))
  assert.ok(g.cast(p,0))
  g.tick(.49)
  assert.ok(g.concealed(p,1))
  g.tick(.1)
  assert.ok(!g.concealed(p,1))
  near(p.hp-start,.75*(130+12))
  assert.ok(!useActive(g,p))
  const melee=duel(166,1161)
  useActive(melee.g,melee.p)
  near(melee.p.traceUntil,1.25)
})

test('Countersiege falls off with distance and cannot bounce between two wearers',()=>{
  const {g,p,a}=duel(109,1327)
  a.gold=5000;purchase(a,indexOf(1327))
  assert.ok(useActive(g,p)&&useActive(g,a))
  const hp=p.hp,enemy=a.hp
  g.hurt(a,p,100,false,true)
  g.tick(.05);g.tick(.05)
  near(hp-p.hp,100)
  near(enemy-a.hp,31.5)
  a.x=63
  g.hurt(a,p,100,false,true)
  g.tick(.05)
  near(enemy-a.hp,49)
})

test('Frostscar consumes one charge for the whole area and halves the ranged slow',()=>{
  const {g,p,a,b}=duel(109,13310)
  armSword(p,0)
  assert.equal(p.master.start,0)
  near(p.masterReady,1.2)
  const roll=weaponRoll(p,0)
  weaponHit(g,p,a,roll);weaponHit(g,p,b,roll)
  const bursts=g.fx.filter(f=>f.frostItem==='scar')
  assert.equal(bursts.length,1)
  assert.equal(bursts[0].r,3)
  assert.deepEqual(bursts[0].p,{x:a.x,y:a.y})
  for(const v of [a,b]){
    near(v.max-v.hp,210)
    near(v.scarRate,.075)
    near(v.scarSlow,.5)
  }
  assert.equal(p.master,null)
})

test('Frostscar checks protection and the three-unit edge once at contact',()=>{
  for(const protection of ['outside','edge','teleport','practice','indomitable','invulnerable']){
    const {g,p,a,b}=duel(109,13310)
    b.x=a.x+(protection==='outside'?3.001:3)
    if(protection==='teleport')b.teleportGuards=1
    if(protection==='practice')g.practice={guard:new Set([b]),recentHits:[]}
    if(protection==='indomitable')b.indomitable=4
    if(protection==='invulnerable')b.invulnerable=4
    armSword(p,0)
    const roll=weaponRoll(p,0)
    g.time=2.5
    weaponHit(g,p,a,roll)
    const field=g.fx.find(f=>f.frostItem==='scar')
    assert.equal(field.team,p.team)
    assert.equal(field.duration,3)
    near(a.max-a.hp,210)
    const damage=protection==='edge'||protection==='indomitable'?210:0
    near(b.max-b.hp,damage)
    assert.equal(b.scarSlow>g.time,protection==='edge',protection)
    if(protection==='outside'){
      b.x=a.x
      a.x+=3
      for(let i=0;i<91;i++)g.tick(1/30)
      assert.equal(field.p.x,52)
      assert.equal(b.hp,b.max)
      assert.ok(!b.scarSlow)
      assert.ok(!g.fx.includes(field))
    }
  }
})

test('Frostscar replay keeps a fixed hostile mark after the burst and rewinds to charged hands',()=>{
  const g=new Match(heroes[0],{autoAttack:false},null,heroes)
  const p=g.player,u=g.heroes[5]
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(p,{x:50,y:50})
  Object.assign(u,{x:52,y:50,gold:5000,revealed:6})
  assert.ok(purchase(u,indexOf(13310)))
  beginRecording(g)
  armSword(u,0)
  for(let i=0;i<120;i++){
    if(i===15)weaponHit(g,u,p,weaponRoll(u,g.time))
    if(i===20)p.x=51
    g.tick(1/30)
    captureFrame(g,true)
  }
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const t of [3.7,.7,2.8,.2,1.5]){
    seek(t,0)
    const field=game.fx.find(f=>f.frostItem==='scar')
    assert.equal(!!field,t>=.5&&t<3.5)
    if(field){
      near(field.start,.5)
      assert.equal(field.team,u.team)
      assert.deepEqual(field.p,{x:50,y:50})
    }
    assert.equal(!!game.heroes[5].master?.scar,t===.2)
  }
})

test('Dawnlight shields the lowest-health ally and gives a stronger solo shield',()=>{
  const {g,p,a}=duel(109,1353)
  const [x,y]=g.heroes.slice(1)
  Object.assign(x,{x:52,y:50,hp:x.max*.8})
  Object.assign(y,{x:55,y:50,hp:y.max*.1})
  g.hurt(p,a,100)
  const amount=250+.04*p.max
  near(shieldTotal(p,0),amount)
  near(y.lightShield,amount)
  assert.ok(!x.lightShield)
  g.hurt(a,y,100,false,true)
  near(y.lightShield,amount-100)
  near(p.lightReady,12.5)
  x.x=y.x=10;g.time=13
  g.hurt(p,a,100)
  near(shieldTotal(p,13),1.5*amount)
})

test('Firstlight includes the six-unit boundary, skips defeated allies and preserves stronger shields',()=>{
  const {g,p,a}=duel(109,1353)
  const [edge,out,dead]=g.heroes.slice(1)
  Object.assign(edge,{x:56,y:50,hp:500})
  Object.assign(out,{x:50,y:56.001,hp:1})
  Object.assign(dead,{x:50,y:51,hp:0})
  g.hurt(p,a,100)
  const shared=250+.04*p.max
  near(edge.lightShield,shared)
  assert.ok(!out.lightShield&&!dead.lightShield)
  near(p.lightShield,shared)
  g.time=p.lightReady
  Object.assign(edge,{lightShield:shared+1,lightUntil:g.time+1,lightSource:out})
  g.hurt(p,a,100)
  assert.equal(edge.lightSource,out)
  near(edge.lightUntil,g.time+1)
  g.time=p.lightReady
  edge.x+=.001
  g.hurt(p,a,100)
  near(p.lightShield,1.5*shared)
  assert.equal(shieldTotal(edge,g.time),0)
})

test('Dragon’s Rage has separate farming and hero timers with accurate last-hit hints',()=>{
  const {g,p,a}=duel(166,1534)
  const v={kind:'minion',hp:5000,max:5000,x:51,y:50,team:1,life:1}
  const farm=.07*p.max
  near(lastHitDamage(g,v),p.atk+farm)
  p.hp-=1000
  const hp=p.hp
  g.hurt(p,v,10);g.hurt(p,a,10)
  near(lastHitDamage(g,v),p.atk)
  g.tick(.01)
  near(hp+farm*.5,p.hp)
  near(v.max-v.hp,10+farm)
  near(a.max-a.hp,10+farm*.5)
  near(p.blowReady,2)
  near(p.divinePowerReady,2)
})

test('Firstlight replay seeks restore each shield independently after one breaks',()=>{
  const g=new Match(heroes[0],{autoAttack:false},null,heroes)
  const [p,ally,,,,a]=g.heroes
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(p,{x:50,y:50,gold:5000})
  Object.assign(ally,{x:54,y:50})
  Object.assign(a,{x:52,y:50})
  assert.ok(purchase(p,indexOf(1353)))
  beginRecording(g)
  for(let i=0;i<120;i++){
    if(i===12)g.hurt(p,a,100,false,true)
    if(i===23)g.hurt(a,ally,600,false,true)
    g.tick(1/30)
    captureFrame(g)
  }
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const t of [3.6,.6,1.8,.2,.6]){
    seek(t,0)
    const [u,v]=game.heroes
    assert.equal(shieldTotal(u,t)>0,t>=.4&&t<3.4)
    assert.equal(shieldTotal(v,t)>0,t>=.4&&t<.8)
    if(t===.6)near(u.lightUntil,3.4)
  }
})

test('Firstlight expires on both heroes together and refreshes on the first eligible attack',()=>{
  for(const [id,frame,cooldown] of [[166,155,300],[109,400,375]]){
    const {g,p,a}=duel(id,1353),ally=g.heroes[1]
    Object.assign(ally,{x:51,y:50,hp:100})
    g.time=frame/30
    g.hurt(p,a,100)
    for(const v of [p,ally]){
      assert.ok(shieldTotal(v,(frame+89)/30)>0)
      assert.equal(shieldTotal(v,(frame+90)/30),0)
    }
    g.time=(frame+cooldown-1)/30
    g.hurt(p,a,100)
    assert.equal(shieldTotal(p,g.time),0)
    g.time=(frame+cooldown)/30
    g.hurt(p,a,100)
    assert.ok(shieldTotal(p,g.time)>0)
    assert.equal(ally.lightUntil,p.lightUntil)
  }
})

test('Deepfrost and both Dragon’s Rage bonuses refresh on their first eligible tick',()=>{
  const {g,p,a}=duel(123,1128,1534)
  const v={kind:'minion',hp:5000,max:5000,x:51,y:50,team:1,life:1}
  const hit=n=>{
    g.time=n/30
    g.hurt(p,v,10);g.hurt(p,a,10)
    g.tick(1/30)
  }
  hit(13)
  hit(72)
  near(a.max-a.hp,20+.035*p.max)
  hit(73)
  near(a.max-a.hp,30+.07*p.max)
  hit(102)
  const hp=v.hp
  hit(103)
  near(hp-v.hp,10+135+.45*p.bonus.attack)
})
