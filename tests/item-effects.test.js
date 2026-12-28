import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {shieldTotal} from '../web/kits.js'
import {items,quote,purchase,sell,indexOf} from '../web/equipment.js'
import {useActive} from '../web/active-items.js'
import {weaponHit,weaponRoll,armSword} from '../web/weapons.js'
import {tempestBonus} from '../web/item-effects.js'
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
