import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {purchase,indexOf,sell} from '../web/equipment.js'
import {selectActive,useActive} from '../web/active-items.js'
import {canMoonguard} from '../web/moonguard.js'
import {moonThreat} from '../web/defensive-skills.js'
import {controlLock} from '../web/control.js'
import {disable} from '../web/rewards.js'
import {practiceCommand} from '../web/practice.js'
import {startEnemyCast} from '../web/practice-cast.js'

const hero=id=>heroes.find(h=>h.id===id)
const dt=1/30
// Start within cast range, then retreat before release to test the
// original eight-unit flight and the final defensive input tick.
function launchCharm(g,u){
  const h=g.heroes[1]
  h.x=49.5
  assert.ok(g.cast(u,1))
  h.x=50
}

function scene(id=109,level='Standard'){
  const g=new Match(hero(id),{auto:false},null,heroes,null,level,null,hero(169))
  const [u,h]=g.heroes
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:42,y:50,magic:1600,revealed:30})
  Object.assign(h,{x:50,y:50,gold:10000,nextShop:30,hp:2100})
  assert.ok(purchase(h,indexOf(1239)))
  const step=(n=1)=>{while(n-->0)g.tick(dt)}
  const plan=()=>moonThreat(g,h)
  return {g,u,h,step,plan}
}

function combo(level,ai=false){
  const duel=scene(109,level)
  const {g,u,step}=duel
  g.practice.ai=ai
  launchCharm(g,u)
  step(12)
  assert.ok(g.cast(u,2))
  return duel
}

test('the last legal tick before Charm blocks both the stun and the projected lethal heart',()=>{
  for(const guard of [true,false]){
    const {g,h,plan,step}=combo()
    step(2)
    assert.equal(plan(),undefined,'no prediction from an unreleased heart')
    step()
    const seed=g.seed,first=plan()
    assert.equal(first.control.slot,1)
    assert.equal(first.at,25/30)
    assert.equal(first.hit.slot,2)
    assert.equal(first.hit.at,33/30)
    assert.equal(first.outcome,'KO')
    assert.deepEqual(plan(),first)
    assert.equal(g.seed,seed)
    assert.ok(g.dajiShots.every(p=>!p.struck.size))
    step(9)
    assert.equal(plan().at,first.at)
    if(guard)assert.ok(useActive(g,h))
    step()
    assert.equal(g.time,first.at)
    assert.equal(!!h.stun,!guard)
    assert.equal(plan(),undefined)
    assert.ok(!useActive(g,h))
    step(7)
    assert.ok(h.hp)
    step()
    assert.equal(g.time,first.hit.at)
    assert.equal(h.hp,guard?2100:0)
  }
})

test('Shroud, immunity, shields and Mana Shield change the deadline without spending live effects',()=>{
  const {g,h,plan,step}=combo()
  step(3)
  h.shroud=1
  assert.equal(plan(),undefined)
  assert.equal(h.shroud,1)
  h.shroud=0
  h.indomitable=1
  assert.equal(plan().at,33/30)
  h.indomitable=0
  h.shield=1000
  h.shieldUntil=2
  assert.equal(plan(),undefined)
  h.shieldUntil=.7
  assert.equal(plan().at,25/30)
  assert.equal(h.shield,1000)
  h.shield=0
  assert.ok(purchase(h,indexOf(1227)))
  const cue=plan()
  assert.ok(!cue?.control)
  step(5)
  assert.equal(plan().at,plan().hit.at)
  assert.ok(!h.manaShield)
  step(5)
  assert.ok(h.manaShield)
  assert.ok(!h.stun)
  assert.ok(useActive(g,h))
})

test('Moonguard warns and accepts the press on the tick its control lock clears',()=>{
  for(const key of ['stun','silence']){
    const {g,u,h,plan,step}=scene()
    // 14/30 + 1 rounds just above tick 44. A lethal volley is in flight.
    step(14)
    disable(g,u,h,g.time+1,key)
    step(12)
    launchCharm(g,u)
    step(12)
    assert.ok(g.cast(u,2))
    step(5)
    assert.ok(controlLock(h,g.time,'item'))
    assert.equal(plan(),undefined)
    assert.ok(!useActive(g,h))
    step()
    assert.equal(g.time,44/30)
    assert.equal(controlLock(h,g.time,'item'),'')
    assert.equal(plan()?.outcome,'KO',key)
    assert.ok(useActive(g,h),key)
    step(16)
    assert.equal(h.hp,2100)
  }
})

test('a selected and usable Splendor or Moon Goddess is required for a live warning',()=>{
  const {g,h,plan,step}=combo()
  step(4)
  for(const key of ['stun','silence','moonReady','beam','teleport','windup','leap','flight','rising','staffDash','excalibur']){
    const before=h[key]
    h[key]=2
    assert.ok(!canMoonguard(g,h),key)
    assert.ok(!plan(),key)
    h[key]=before
  }
  assert.ok(plan())
  h.roamClock=1200
  assert.ok(purchase(h,indexOf(1242)))
  assert.ok(plan())
  assert.ok(purchase(h,indexOf(11311)))
  assert.ok(selectActive(h,11311))
  assert.ok(!plan())
  h.stun=2
  assert.ok(!canMoonguard(g,h),'Moonguard cannot inherit Dispel’s control exemption')
  h.stun=0
  assert.ok(selectActive(h,1242))
  assert.ok(plan())
  sell(h,0)
  assert.ok(!plan())
})

test('shielding in Practice, fog, an earlier Recall and a new life clear the warning immediately',()=>{
  const {g,u,h,plan,step}=combo()
  step(4)
  assert.ok(plan())
  g.practice.guard.add(h)
  assert.ok(!plan())
  g.practice.guard.clear()
  u.revealed=0
  u.hiddenUntil=3
  assert.ok(!plan())
  u.hiddenUntil=0
  h.recall=.8
  assert.ok(!plan())
  h.recall=25/30
  assert.ok(plan())
  h.recall=0
  g.settings.shotWarnings=false
  assert.ok(!plan())
  g.settings.shotWarnings=true
  g.replay=true
  assert.ok(!plan())
  g.replay=false
  assert.ok(plan())
  h.life++
  assert.ok(!plan())
})

test('a lethal tower hit can be guarded before Destiny or Sanctuary would be consumed',()=>{
  const {g,u,h,plan,step}=scene()
  g.time=20
  Object.assign(u,{x:15,y:20,revealed:0})
  const tower=g.defenses.find(d=>!d.team&&d.kind==='tower')
  Object.assign(tower,{x:44,y:50,atk:5000})
  g.attack(tower,h)
  const hit=plan()
  assert.equal(hit.hit.u,tower)
  assert.equal(hit.outcome,'KO')
  assert.ok(purchase(h,indexOf(1337)))
  assert.equal(plan().outcome,'Revive')
  assert.ok(purchase(h,indexOf(1127)))
  assert.equal(plan().outcome,'Destiny')
  const before=h.hp
  step(Math.round((hit.at-g.time)*30)-1)
  assert.ok(useActive(g,h))
  step()
  assert.equal(g.time,hit.at)
  assert.ok(!h.curtainReady&&!h.revives)
  assert.equal(h.hp,before)
})

test('a lethal beam forecast updates when the caster turns and matches the exact final damage tick',()=>{
  const g=new Match(hero(169),{},null,heroes,null,'Standard',null,hero(142))
  const [h,u]=g.heroes
  practiceCommand(g,u,'max')
  practiceCommand(g,h,'gold')
  assert.ok(purchase(h,indexOf(1239)))
  startEnemyCast(g,2)
  const step=n=>{while(n-->0)g.tick(dt)}
  step(94)
  assert.ok(!moonThreat(g,h))
  step(1)
  const cue=moonThreat(g,h)
  assert.equal(cue.at,122/30)
  assert.equal(cue.hit.u,u)
  const face=u.face
  u.face={x:-face.x,y:-face.y}
  assert.ok(!moonThreat(g,h))
  u.face=face
  step(26)
  assert.ok(h.hp>0)
  assert.equal(moonThreat(g,h).at,cue.at)
  step(1)
  assert.equal(h.hp,0)
})

test('bots wait for their reaction and guard a visible combo above 25% HP even with player hints off',()=>{
  for(const [level,tick] of [['Standard',20],['Hard',19],['Easy',null]]){
    const {g,h,step}=combo(level,true)
    g.settings.shotWarnings=false
    step((tick||25)-13)
    assert.ok(!h.moonReady)
    assert.ok(h.hp>h.max*.25)
    step()
    if(tick){
      assert.equal(h.moonUntil,g.time+1.5)
      step(23)
      assert.equal(h.hp,2100)
    }else{
      assert.ok(h.stun>g.time)
      step(8)
      assert.equal(h.hp,0,'too little time between seeing the lethal heart and the stun')
    }
  }
})

test('a break in vision restarts the bot reaction and idle Practice targets never spend the item',()=>{
  for(const ai of [false,true]){
    const {g,u,h,step}=combo('Standard',ai)
    step(7)
    if(ai){
      u.revealed=0
      u.hiddenUntil=5
      step()
      u.hiddenUntil=0
      step(5)
    }else{
      h.hp=800
      h.heroCombat=g.time
      step(6)
    }
    assert.ok(!h.moonUntil)
  }
})
