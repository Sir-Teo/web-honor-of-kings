import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shroudThreat} from '../web/defensive-skills.js'
import {incomingFire} from '../web/team-aid.js'
import {tickRate} from '../web/match-clock.js'
import {blockSkill,staffShield,shroudGuard} from '../web/wukong.js'
import {barrageHits} from '../web/barrage-contacts.js'
import {wukongActions} from '../web/assets/wukong-actions.js'

const hero=id=>heroes.find(h=>h.id===id)
const dt=1/tickRate
function scene(id=109,slot=1,d=7.9){
  const g=new Match(hero(id),{auto:false},null,heroes,null,'Standard',null,hero(167))
  const [u,h]=g.heroes
  g.defend=()=>{}
  Object.assign(u,{x:45,y:50,revealed:5})
  Object.assign(h,{x:45+d,y:50,nextShop:100,common:'smite'})
  if(slot<0)g.attack(u,h)
  else{
    if(id===109&&slot===1)h.x=45+Math.min(d,7.5)
    assert.ok(g.cast(u,slot,{x:1,y:0,distance:d}))
    h.x=45+d
  }
  function step(n=1){for(let i=0;i<n;i++)g.tick(dt)}
  return {g,u,h,step}
}

for(const [id,slot,d] of [[109,1,7.9],[117,1,2.5],[106,1,7],[152,1,7],[169,1,7],[142,0,7],[184,1,7]]){
  test(hero(id).skills[slot][0]+' can be blocked on the last tick of the cue',()=>{
    const {g,u,h,step}=scene(id,slot,d)
    for(let i=0;i<25&&!shroudThreat(g,h);i++)step()
    const hit=shroudThreat(g,h)
    assert.equal(hit.slot,slot)
    assert.ok(hit.u===u)
    assert.equal(hit.at,incomingFire(g,h).last)
    step(Math.round((hit.at-g.time)*tickRate)-1)
    const hp=h.hp
    assert.equal(shroudThreat(g,h).at,hit.at)
    assert.ok(g.cast(h,0))
    assert.equal(shroudThreat(g,h),undefined)
    assert.ok(Math.abs(h.shroud-g.time-wukongActions.shroud.block/1000)<1e-8)
    step()
    assert.equal(g.time,hit.at)
    assert.equal(h.hp,hp)
    assert.ok(!h.stun&&!h.shroud)
    assert.equal(h.shield,staffShield(h))
    assert.equal(h.invulnerable,Math.round((g.time+shroudGuard)*tickRate)/tickRate)
    assert.ok(Math.abs(h.shieldUntil-g.time-wukongActions.shroud.shield/1000)<1e-8)
  })
}

test('Shroud triggered on tick 3 lets tick 9 damage reach the shield',()=>{
  const {g,u,h,step}=scene()
  assert.ok(g.cast(h,0))
  step(3)
  assert.equal(g.time,.1)
  assert.ok(blockSkill(g,h))
  const shield=h.shield
  step(5)
  g.hurt(u,h,10,false,true)
  assert.equal(h.shield,shield)
  step()
  assert.equal(g.time,.3)
  g.hurt(u,h,10,false,true)
  assert.equal(h.shield,shield-10)
  assert.equal(h.invulnerable,g.time)
})

test('the barrage forecast counts a hit on the exact tick Shroud immunity expires',()=>{
  const target={shroud:1}
  assert.deepEqual(barrageHits(target,[.1,8/tickRate,.3]),{first:.3,count:1,blocked:true})
  assert.equal(target.shroud,1)
})

test('Lu Bu’s landing consumes Shroud without forecasting damage from his movable sweep',()=>{
  const {g,h,step}=scene(123,2,7)
  step(17)
  assert.equal(shroudThreat(g,h),undefined)
  step()
  const hit=shroudThreat(g,h)
  assert.equal(hit.at,1.5)
  assert.equal(hit.power,0)
  assert.equal(incomingFire(g,h).damage,0)
  assert.ok(g.cast(h,0))
  assert.equal(incomingFire(g,h).remaining,h.hp+staffShield(h))
  step(27)
  assert.equal(h.shield,staffShield(h))
  assert.ok(!h.stun&&!h.shroud&&!h.taken)
})

test('a retreating Wukong blocks a homing charm even after he starts to Recall',()=>{
  const {g,h,step}=scene()
  Object.assign(h,{hp:500,retreat:true})
  // Let him start the channel before the charm becomes visible on tick 8.
  g.practice.ai=true
  step(7)
  assert.ok(h.recall>g.time)
  assert.equal(shroudThreat(g,h),undefined)
  step(5)
  assert.ok(h.recall>g.time&&h.nimbus)
  // Moving away on the cloud delays contact from tick 25 to tick 32.
  // The bot waits for the 0.4-second protection window before grounding.
  assert.equal(shroudThreat(g,h).at,32/30)
  step(7)
  assert.ok(h.nimbus&&!h.shroud)
  step()
  assert.ok(h.shroud>g.time&&!h.recall&&!h.nimbus)
  step(7)
  assert.ok(h.shield>0&&!h.stun&&!h.taken)
})

test('Wukong keeps retreating if the charm is already visible when he considers Recall',()=>{
  const {g,h,step}=scene()
  Object.assign(h,{hp:500,retreat:true})
  step(7)
  const x=h.x
  g.practice.ai=true
  step(5)
  assert.ok(h.x>x&&!h.recall&&!h.shroud)
  step()
  assert.ok(h.shroud>g.time&&!h.recall)
  step()
  assert.ok(h.recall>g.time)
  step(14)
  assert.ok(h.shield>0&&!h.stun&&!h.taken)
})

test('the reaction delay follows difficulty and resets after losing caster vision',()=>{
  for(const [level,ticks] of [['Hard',3],['Standard',5],['Easy',10]]){
    const {g,u,h,step}=scene(152,1)
    g.difficulty=level
    step(20)
    for(let i=0;i<3;i++){
      assert.ok(shroudThreat(g,h))
      assert.ok(!shroudThreat(g,h,dt))
      step()
    }
    u.revealed=0
    u.hiddenUntil=5
    assert.ok(!shroudThreat(g,h,dt))
    step()
    u.hiddenUntil=0
    for(let i=0;i<ticks;i++){
      assert.ok(!shroudThreat(g,h,dt))
      step()
    }
    assert.ok(shroudThreat(g,h,dt))
  }
})

test('the cue respects casting locks, immunity, recall timing, visibility and practice guard',()=>{
  const {g,h,u,step}=scene()
  step(8)
  const at=shroudThreat(g,h).at
  for(const [obj,key,value] of [[h,'stun',1],[h,'silence',1],[h,'mana',0],[h,'hp',0],[h,'teleport',{}],
    [h,'staffDash',{}],[h,'invulnerable',at+dt],[h,'untargetableUntil',at+dt],[h,'shroud',1],
    [h,'recall',at-dt],[h.cd,0,1],[h.ranks,0,0],[g,'replay',true],[g,'winner',0],[g.portal,'channel',{u:h}]]){
    const before=obj[key]
    obj[key]=value
    assert.equal(shroudThreat(g,h),undefined,key)
    obj[key]=before
  }
  g.practice.guard.add(h)
  assert.equal(shroudThreat(g,h),undefined)
  g.practice.guard.delete(h)
  h.recall=at
  assert.equal(shroudThreat(g,h).at,at)
  u.revealed=0
  u.hiddenUntil=2
  assert.equal(shroudThreat(g,h),undefined)
})

test('ordinary and piercing basic attacks never spend Shroud',()=>{
  for(const id of [169,110]){
    const {g,h,step}=scene(id,-1,6)
    let predicted=false
    for(let i=0;i<30;i++){
      step()
      if(incomingFire(g,h).damage)predicted=true
      assert.equal(shroudThreat(g,h),undefined)
    }
    assert.ok(predicted&&h.taken>0)
  }
})
