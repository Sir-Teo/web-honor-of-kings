import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {tickRate} from '../web/match-clock.js'
import {windsThreat} from '../web/defensive-skills.js'
import {incomingFire,incomingHits} from '../web/team-aid.js'
import {interruptBarrage} from '../web/luban.js'

const hero=id=>heroes.find(h=>h.id===id)
const dt=1/tickRate
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)
function scene(id=109,slot=1){
  const g=new Match(hero(id),{auto:false},null,heroes,null,'Standard',null,hero(174))
  const [u,h]=g.heroes
  g.defend=()=>{}
  Object.assign(u,{x:id===174?42.5:42,y:50,revealed:30,ranks:[1,1,1]})
  Object.assign(h,{x:50,y:50,hp:2200,nextShop:30})
  if(id===109&&slot===1)h.x=49.5
  if(slot!=null)assert.ok(g.cast(u,slot,{x:1,y:0,distance:8}))
  h.x=50
  const step=(n=1)=>{for(let i=0;i<n;i++)g.tick(dt)}
  return {g,u,h,step}
}

for(const [id,slot,contact] of [[109,1,25],[152,1,36],[169,2,20],[184,1,18],[118,2,22]]){
  test(hero(id).skills[slot][0]+' respects the brief control window even during longer physical immunity',()=>{
    for(const early of [true,false]){
      const {g,h,step}=scene(id,slot)
      const physical=id===169
      step(contact-8)
      const outside=windsThreat(g,h)
      assert.equal(!!outside,physical)
      if(physical)assert.equal(outside.control,false)
      if(!early){
        step()
        const inside=windsThreat(g,h)
        assert.ok(inside.control)
        assert.equal(inside.hit.at,contact/tickRate)
        assert.equal(inside.loss,physical?0:incomingFire(g,h).hpLoss)
      }
      const hp=h.hp
      assert.ok(g.cast(h,1))
      assert.equal(windsThreat(g,h),undefined)
      const forecast=incomingFire(g,h)
      step(early?8:7)
      assert.equal(g.time,contact/tickRate)
      assert.equal((id===118?h.silence:h.stun)>g.time,early)
      assert.equal(hp-h.hp,forecast.hpLoss)
      assert.equal(hp===h.hp,physical)
    }
  })
}

test('a retreating Yu survives a lethal committed tower shot with no visible hero to attack',()=>{
  for(const enabled of [false,true]){
    const {g,u,h,step}=scene(166,null)
    g.time=20
    g.practice.ai=true
    Object.assign(u,{x:15,y:20,revealed:0})
    Object.assign(h,{retreat:true,hp:650,lastFight:20,common:'sprint',commonReady:40})
    if(!enabled)h.cd[1]=35
    const tower=g.defenses.find(d=>!d.team&&d.kind==='tower')
    Object.assign(tower,{x:44,y:50,atk:800})
    g.attack(tower,h)
    assert.equal(incomingFire(g,h).damage,800)
    assert.equal(!!windsThreat(g,h),enabled)
    step(4)
    assert.ok(!h.winds)
    step(30)
    assert.equal(h.hp,enabled?650:0)
    assert.equal(!!h.winds,enabled)
    assert.equal(g.shots.length,0)
  }
})

test('a bot delays Winds until it can also prevent the incoming arrow stun',()=>{
  const {g,h,step}=scene(169,2)
  step(9)
  for(let i=0;i<5;i++){
    assert.ok(!windsThreat(g,h,dt))
    step()
  }
  assert.ok(windsThreat(g,h,dt).control)
  g.practice.ai=true
  step()
  assert.ok(h.winds>g.time)
  step(6)
  assert.ok(!h.stun&&!h.taken)
})

test('Shark Cannon and Devara keep their magic hits through Winds in the right order',()=>{
  for(const id of [112,537]){
    const {g,u,h,step}=scene(id,id===112?1:null)
    if(id===537){
      u.thunderHit=1
      g.attack(u,h)
    }
    step(6)
    const seed=g.seed,before=h.hp
    const plan=windsThreat(g,h)
    assert.equal(plan.saved,id===112?450:209)
    assert.equal(plan.loss,id===112?81:103)
    assert.equal(plan.control,false)
    close(incomingFire(g,h).damage,id===112?531.1:209+85+85*(u.level-1)/14)
    assert.equal(g.seed,seed)
    assert.equal(h.hp,before)
    assert.ok(g.cast(h,1))
    const after=incomingFire(g,h)
    step(10)
    close(before-h.hp,after.hpLoss)
    assert.equal(plan.loss,Math.round(after.hpLoss))
  }
})

test('a released strafe round is independent of the channel, pierces and warns exactly once',()=>{
  const {g,h,u,step}=scene(112,null)
  u.barrage=true
  g.attack(u,h)
  step(2)
  assert.ok(!windsThreat(g,h))
  step()
  assert.equal(g.strafes.length,1)
  interruptBarrage(g,u)
  const round=g.strafes[0],hp=h.hp
  const forecast=incomingFire(g,h)
  assert.equal(forecast.last,.2)
  assert.equal(windsThreat(g,h).saved,257)
  h.y=51.01
  assert.equal(windsThreat(g,h),undefined)
  h.y=51
  assert.equal(windsThreat(g,h).hit.source,round)
  assert.equal(round.seen.size,0)
  step(3)
  close(hp-h.hp,forecast.hpLoss)
  assert.ok(round.seen.has(h))
  assert.ok(!windsThreat(g,h))
  step(34)
  close(hp-h.hp,forecast.hpLoss)
})

test('Vaulting Shot only counts airborne bolts during the return and respects the target life',()=>{
  const {g,h,u,step}=scene(174,2)
  step(19)
  assert.equal(incomingFire(g,h).damage,0)
  step()
  const first=incomingHits(g,h)[0]
  assert.ok(first.source.yuBolt&&!first.spell)
  assert.equal(incomingFire(g,h).damage,340)
  assert.equal(windsThreat(g,h),undefined,'still stunned')
  step(4)
  assert.equal(windsThreat(g,h).saved,340)
  u.revealed=0;u.hiddenUntil=2
  assert.equal(windsThreat(g,h),undefined)
  u.hiddenUntil=0;h.life++
  assert.equal(windsThreat(g,h),undefined)
  step()
  assert.ok(!h.taken)
})

test('Winds accounts for shield expiry, spell locks and immunity without consuming them',()=>{
  const {g,h,step}=scene(112,1)
  step(6)
  const {at}=windsThreat(g,h).hit
  Object.assign(h,{shield:700,shieldUntil:at+dt})
  assert.equal(windsThreat(g,h),undefined)
  h.shieldUntil=at
  assert.equal(windsThreat(g,h).saved,450)
  assert.equal(h.shield,700)
  for(const [o,key,value] of [[h,'immune',at+dt],[h,'mana',0],[h,'silence',1],[h,'hp',0],
    [h,'oak',{}],[h,'vault',{}],[h,'recall',at-dt],[h,'teleport',{}],[h.cd,1,1],[h.ranks,1,0],
    [g,'winner',1],[g,'replay',true],[g.portal,'channel',{u:h}]]){
    const old=o[key]
    o[key]=value
    assert.equal(windsThreat(g,h),undefined,key)
    o[key]=old
  }
})

test('do not spend Winds on pure magic damage or sacrifice a lifesaving Ice Armor proc',()=>{
  const spell=scene(109,0)
  spell.step(11)
  assert.ok(incomingFire(spell.g,spell.h).damage)
  assert.equal(windsThreat(spell.g,spell.h),undefined)
  const {g,h,step}=scene()
  step(18)
  Object.assign(h,{iceArmor:true,hp:100})
  assert.equal(incomingFire(g,h).hpLoss,0)
  assert.equal(windsThreat(g,h),undefined)
  step(7)
  assert.equal(h.hp,100)
  assert.ok(h.stun>g.time&&h.iceReady>g.time)
})
