import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {incomingFire,incomingHits,utilityThreats} from '../web/team-aid.js'
import {dashDanger,dashStrips} from '../web/dash-danger.js'
import {purifyForecast} from '../web/purify-forecast.js'
import {flashThreat} from '../web/flash-danger.js'
import {flashLanding} from '../web/common.js'
import {shroudThreat,windsThreat} from '../web/defensive-skills.js'
import {evadeProjectile} from '../web/bot-combat.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},south={x:0,y:1},north={x:0,y:-1}
function scene(d=6,target=167,x=50){
  const g=new Match(hero(target),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(153))
  const [h,u]=g.heroes
  Object.assign(h,{x:x+d,y:50,hp:5000,max:5000,nextShop:100,ranks:[1,1,1],common:'flash'})
  Object.assign(u,{x,y:50,revealed:10,ranks:[1,1,1],nextShop:100})
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  assert.ok(g.cast(u,2,east))
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  return {g,h,u,step,warning:()=>dashDanger(g,h),flash:v=>flashThreat(g,flashLanding(h,v))}
}

test('Strike forecasts the first swept contact without consuming movement or damage',()=>{
  for(const [distance,tick] of [[1,14],[5,15],[6,16],[8.25,17]]){
    const {g,h,u,step,warning}=scene(distance)
    const source=u.strike,damage=incomingFire(g,h).damage
    assert.ok(damage>0)
    u.ranks[2]++
    for(let i=0;i<tick;i++){
      const {x,y,left}=source
      const {hits}=warning()
      assert.equal(hits.length,1)
      assert.equal(hits[0].path.source,source)
      assert.equal(hits[0].at,tick/30)
      assert.equal(dashStrips(hits[0].path.frames).length,1)
      assert.equal(incomingHits(g,h)[0].at,tick/30)
      assert.equal(utilityThreats(g,h).recall,tick/30)
      assert.equal(incomingFire(g,h).damage,damage)
      assert.deepEqual([source.x,source.y,source.left],[x,y,left])
      assert.ok(!source.seen.has(h))
      assert.equal(h.taken,0)
      step()
    }
    assert.ok(source.seen.has(h))
    assert.equal(h.taken,damage)
    assert.ok(!warning()&&!incomingHits(g,h))
    step(8)
    assert.equal(h.taken,damage)
  }
})

test('Strike keeps the last box fixed through tick 20, including after stun or displacement',()=>{
  for(const tick of [18,20,21]){
    const {g,h,u,step,warning}=scene()
    const source=u.strike
    h.y=53
    assert.ok(!warning())
    step(tick-1)
    assert.ok(!u.strike)
    u.x=51
    u.stun=2
    h.y=52.5
    const hit=warning()?.hits[0]
    if(tick<21){
      assert.equal(hit.path.source,source)
      assert.equal(hit.at,tick/30)
      assert.equal(hit.frame.origin.x,55)
      assert.equal(shroudThreat(g,h).at,hit.at)
    }else assert.ok(!hit)
    step()
    assert.equal(h.taken>0,tick<21)
    assert.ok(!warning())
  }
})

test('Strike respects terrain, visibility, cancellation and the warning setting',()=>{
  const clipped=scene(7.25,167,52)
  assert.equal(clipped.u.strike.end.x,55.875)
  assert.ok(!clipped.warning())
  clipped.step(21)
  assert.equal(clipped.h.taken,0)
  for(const delay of [0,17]){
    const {g,h,u,step,warning,flash}=scene()
    h.y=53
    step(delay)
    h.y=50
    assert.ok(warning())
    u.revealed=0
    u.hiddenUntil=2
    assert.ok(!warning()&&!flash(south)&&!incomingHits(g,h))
    u.hiddenUntil=0
    u.revealed=10
    g.settings.shotWarnings=false
    assert.ok(!warning()&&!flash(south)&&incomingHits(g,h))
    g.settings.shotWarnings=true
    if(delay)u.life++
    else u.stun=1
    assert.ok(!warning()&&!incomingHits(g,h))
    step(21)
    assert.equal(h.taken,0)
  }
})

test('untargetability postpones Strike while immunity, Winds or Shroud spends its one hit',()=>{
  const delayed=scene()
  delayed.h.untargetableUntil=20/30
  assert.equal(delayed.warning().hits[0].at,20/30)
  delayed.step(19)
  assert.equal(delayed.h.taken,0)
  delayed.step()
  assert.ok(delayed.h.taken>0)
  for(const guard of ['immune','invulnerable','winds','shroud']){
    const {g,h,u,step,warning}=scene(6,guard==='winds'?174:167)
    const source=u.strike
    if(guard==='winds'){
      assert.equal(windsThreat(g,h).hit.at,16/30)
      assert.ok(g.cast(h,1))
    }else if(guard==='shroud'){
      assert.equal(shroudThreat(g,h).at,16/30)
      assert.ok(g.cast(h,0))
    }else h[guard]=17/30
    assert.ok(!warning())
    step(21)
    assert.ok(source.seen.has(h))
    assert.equal(h.taken,0)
    if(guard==='shroud')assert.ok(h.shield>0)
  }
})

test('Flash checks both sides of the last box and walking exits allow time to clear',()=>{
  for(const clear of [true,false]){
    const {g,h,step,flash}=scene()
    h.y=53
    step(17)
    if(clear)h.y=50
    const v=clear?south:north
    assert.deepEqual(flash(v),{clear,at:18/30,label:clear?'Clears Strike':'In Strike'})
    assert.ok(g.useCommon(h,v))
    step(4)
    assert.equal(h.taken>0,!clear)
  }
  const {g,h,step,warning}=scene()
  assert.ok(!warning().exit)
  h.y+=1.5
  const {exit}=warning()
  assert.ok(exit)
  g.input.move=exit
  step(16)
  g.input.move={x:0,y:0}
  step(5)
  assert.equal(h.taken,0)
})

test('bots wait for their reaction delay before sidestepping Strike',()=>{
  const {g,h,step}=scene()
  h.y+=1.5
  for(let i=0;i<5;i++){
    assert.ok(!evadeProjectile(g,h,1/30))
    step()
  }
  assert.ok(evadeProjectile(g,h,1/30))
  assert.ok(h.y>51.5)
})

test('Strike spends a live Sling mark before damage so Ice Armor absorbs the same hit',()=>{
  for(const state of ['live','expired','spent','previous life','resisted']){
    const {g,h,u,step}=scene(6,174)
    const mark=h.dagger={owner:u,life:u.life,until:2,heal:10,base:140,rate:.12}
    h.iceArmor=true
    if(state==='spent')mark.triggered=true
    if(state==='previous life')mark.life--
    if(state==='expired')mark.until=16/30
    if(state==='resisted')h.indomitable=2
    const hit=incomingHits(g,h).find(hit=>hit.slot===2)
    assert.equal(!!hit.stun,state==='live'||state==='resisted')
    const before=h.hp,forecast=incomingFire(g,h)
    assert.equal(!!mark.triggered,state==='spent')
    step(16)
    assert.equal(h.stun>g.time,state==='live')
    assert.ok(Math.abs(before-h.hp-forecast.hpLoss)<1e-6,state)
  }
})

test('Sling detonation scales with HP after Strike, bypasses Shroud and can be guarded by Winds',()=>{
  for(const guard of ['none','shroud','winds','untargetable']){
    const {g,h,u,step}=scene(6,guard==='winds'?174:167)
    const mark=h.dagger={owner:u,life:u.life,until:19/30,heal:10,base:140,rate:.12,triggered:true}
    const forecast=incomingFire(g,h)
    const start=h.hp
    step(16)
    const before=h.hp
    assert.ok(start>before)
    assert.equal(incomingHits(g,h)[0].source,mark)
    assert.equal(incomingHits(g,h)[0].at,19/30)
    if(guard==='winds'){
      assert.equal(windsThreat(g,h).hit.dagger,mark)
      assert.ok(g.cast(h,1))
    }else if(guard==='shroud'){
      assert.ok(!shroudThreat(g,h))
      assert.ok(g.cast(h,0))
    }else if(guard==='untargetable')h.untargetableUntil=1
    const burst=incomingFire(g,h)
    step(3)
    assert.equal(h.hp===before,guard==='winds')
    assert.ok(Math.abs(before-h.hp-burst.hpLoss)<1e-6)
    if(guard!=='winds')assert.ok(Math.abs(start-h.hp-forecast.hpLoss)<1e-6)
    if(guard==='shroud')assert.ok(h.shroud>g.time)
    assert.ok(!incomingHits(g,h))
  }
})

test('Purify removes the projected mark stun and a lethal detonation together',()=>{
  const {g,h,u,step}=scene()
  h.common='cleanse'
  h.hp=900
  h.dagger={owner:u,life:u.life,until:19/30,heal:10,base:140,rate:.12}
  assert.equal(incomingFire(g,h).health,0)
  assert.deepEqual(purifyForecast(g,h),{at:16/30,kind:'stun'})
  assert.ok(g.useCommon(h))
  assert.ok(!h.dagger)
  const remaining=incomingFire(g,h).health
  assert.ok(remaining>0)
  step(19)
  assert.equal(h.hp,remaining)
  assert.ok(!(h.stun>g.time))
})
