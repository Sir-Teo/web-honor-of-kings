import {linearFlight} from './flight-fixture.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {vaultWarning} from '../web/vault-danger.js'
import {incomingHits,utilityThreats} from '../web/team-aid.js'
import {shroudThreat,windsThreat} from '../web/defensive-skills.js'
import {purifyForecast} from '../web/purify-forecast.js'
import {flashThreat,landingGuide} from '../web/flash-danger.js'
import {flashLanding} from '../web/common.js'

const hero=id=>heroes.find(h=>h.id===id)
function scene(tier=0,id=167,y=50){
  const g=new Match(hero(id),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(174))
  const [h,u]=g.heroes
  Object.assign(h,{x:49.5,y,hp:5000,max:5000,nextShop:100,ranks:[1,1,1],common:'flash'})
  Object.assign(u,{x:42,y,revealed:10,ranks:[1,1,1],nextShop:100})
  u.bonus.speed=tier*40
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  function step(n=1){while(n-->0)g.tick(1/30)}
  assert.ok(g.cast(u,2))
  h.x=50 // Move out of cast range while the archer is already airborne.
  return {g,h,u,step}
}

for(let count=1;count<=6;count++){
  test('Vaulting Shot tracks the first remaining arrival for '+count+' bolt(s) without double counting releases',()=>{
    const {g,h,u,step}=scene(count-1)
    const landed=[],land=g.landShot
    g.landShot=function(s){
      if(s.yuBolt)landed.push(this.time)
      return land.call(this,s)
    }
    const {seed}=g
    for(let i=0;i<9;i++){
      assert.deepEqual(vaultWarning(g),{name:'Vaulting Shot',at:.3})
      assert.equal(shroudThreat(g,h).source,u.vault)
      assert.deepEqual(utilityThreats(g,h),{recall:.3})
      assert.equal(g.seed,seed)
      step()
    }
    assert.equal(h.stun,.8)
    assert.equal(h.vaultSlow,2.3)
    assert.equal(h.taken,0)
    const frames=[]
    while(g.time<2){
      const warning=vaultWarning(g)
      assert.equal(shroudThreat(g,h),undefined)
      const hits=incomingHits(g,h)??[]
      assert.equal(hits.length,g.shots.filter(s=>s.yuBolt).length)
      assert.ok(hits.every(hit=>hit.source.yuBolt&&!hit.spell))
      frames.push([warning,landed.length])
      step()
    }
    assert.equal(landed.length,count)
    for(const [warning,n] of frames){
      if(n===count)assert.equal(warning,undefined)
      else{
        assert.equal(warning.at,landed[n])
        assert.equal(warning.count,count-n)
      }
    }
  })
}

test('Shroud on the last tick prevents all six shots, but Shroud after contact does not block bolts',()=>{
  const {g,h,u,step}=scene(5)
  step(8)
  assert.equal(shroudThreat(g,h).at,.3)
  assert.ok(g.cast(h,0))
  assert.ok(!vaultWarning(g)&&!utilityThreats(g,h))
  step()
  assert.ok(u.vault.blocked&&!h.stun&&!h.vaultSlow)
  step(40)
  assert.equal(h.taken,0)
  const second=scene()
  second.step(24)
  assert.ok(second.g.cast(second.h,0))
  assert.equal(vaultWarning(second.g).count,1)
  second.step(20)
  assert.ok(second.h.taken>0)
})

test('physical immunity does not block the initial stun, while Winds can prevent both at the right time',()=>{
  const {g,h,step}=scene(2,174)
  assert.ok(!windsThreat(g,h))
  step(2)
  assert.ok(windsThreat(g,h).control)
  assert.ok(g.cast(h,1))
  step(7)
  assert.ok(!h.stun&&!h.vaultSlow&&!vaultWarning(g))
  step(40)
  assert.equal(h.taken,0)
  const other=scene()
  other.h.immune=5
  assert.equal(vaultWarning(other.g).at,.3)
  other.step(9)
  assert.ok(other.h.stun&&!vaultWarning(other.g))
})

test('Purify prevents the control without erasing the incoming physical volley',()=>{
  const {g,h,step}=scene()
  h.common='cleanse'
  assert.deepEqual(purifyForecast(g),{kind:'stun',at:.3})
  assert.ok(g.useCommon(h))
  assert.ok(!purifyForecast(g)&&!utilityThreats(g,h))
  step(9)
  assert.ok(!h.stun&&!h.vaultSlow)
  assert.equal(vaultWarning(g).count,1)
  step(35)
  assert.ok(h.taken>0)
})

test('Flash is tracked up to the inclusive takeoff limit, and can break the lock beyond it',()=>{
  for(const extra of [0,.01]){
    const {g,h,u,step}=scene(0,167,48)
    step(6)
    h.x=49.5+extra
    const east={x:1,y:0},point=flashLanding(h,east)
    assert.equal(point.x,53.5+extra)
    const guide=landingGuide(g,point)
    assert.deepEqual(guide.labels,[extra?'Clears Vaulting Shot':'Still targeted'])
    assert.ok(g.useCommon(h,east))
    step(3)
    assert.equal(!!h.stun,!extra)
    if(extra)assert.ok(!u.vault&&!vaultWarning(g))
    else assert.equal(u.vault.impact.x,h.x)
  }
})

test('Flash changes in-flight arrival time, and the warning respects expiry and lost targets',()=>{
  const {g,h,step}=scene()
  step(24)
  const east={x:1,y:0},point=flashLanding(h,east),s=g.shots.find(s=>s.yuBolt)
  const now=vaultWarning(g).at,later=flashThreat(g,point)
  assert.ok(later.locked&&later.at>now)
  const {expires}=s
  s.expires=now
  assert.ok(flashThreat(g,point).clear)
  s.expires=expires
  h.untargetableUntil=g.time+.04
  assert.ok(!vaultWarning(g)&&!incomingHits(g,h))
  h.untargetableUntil=0
  assert.ok(g.useCommon(h,east))
  assert.equal(vaultWarning(g).at,later.at)
  while(g.time<later.at){assert.equal(h.taken,0);step()}
  assert.ok(h.taken>0&&!vaultWarning(g))
})

test('warnings respect sight, recall, hero life, control settings and practice guards',()=>{
  const {g,h,u,step}=scene()
  const point={x:52,y:50}
  h.recall=.29
  assert.ok(!vaultWarning(g)&&!shroudThreat(g,h))
  assert.ok(flashThreat(g,point).locked)
  h.recall=.3
  assert.ok(vaultWarning(g)&&shroudThreat(g,h))
  h.recall=0
  for(const key of ['replay','botPlayer']){
    g[key]=true
    assert.ok(!vaultWarning(g)&&!flashThreat(g,point))
    g[key]=false
  }
  g.settings.shotWarnings=false
  assert.ok(!vaultWarning(g)&&!flashThreat(g,point))
  assert.ok(flashThreat(g,point,h).locked)
  g.settings.shotWarnings=true
  g.practice={guard:new Set([h])}
  assert.ok(!vaultWarning(g)&&!flashThreat(g,point))
  g.practice=null
  h.invulnerable=.31
  assert.ok(!vaultWarning(g)&&!incomingHits(g,h))
  h.invulnerable=0
  h.untargetableUntil=.05
  assert.ok(!vaultWarning(g)&&!incomingHits(g,h))
  h.untargetableUntil=0
  // Keep true sight from the near mid tower out of this stealth check.
  g.defenses=[]
  for(const ticks of [0,9,11,4]){
    step(ticks)
    assert.ok(vaultWarning(g))
    u.revealed=0;u.hiddenUntil=5
    assert.ok(!vaultWarning(g)&&!flashThreat(g,point)&&!incomingHits(g,h))
    u.hiddenUntil=0;u.revealed=5
    h.life++
    assert.ok(!vaultWarning(g)&&!flashThreat(g,point)&&!incomingHits(g,h))
    h.life--
  }
})

test('Vault bolts track the pre-movement pose and can expire behind the cloud',()=>{
  for(const [age,count] of [[0,6],[.1,4],[.5,1],[.65,0]]){
    const {g,h,step}=scene(5)
    step(12)
    h.stun=0
    h.recall=g.time+5
    linearFlight(h,g.time+.65-age)
    // Isolate the full route. Damage from the first bolt would otherwise
    // interrupt the ride and change the path of every later one.
    const landed=[],frames=[]
    g.landShot=s=>{if(s.yuBolt)landed.push(g.time)}
    while(g.time<4){
      if(g.time<=.8)frames.push([vaultWarning(g),landed.length])
      step()
    }
    assert.equal(landed.length,count)
    for(const [warning,n] of frames){
      assert.equal(warning?.at,landed[n])
      assert.equal(warning?.count??0,count-n)
    }
  }
})

test('turning after Purify updates all six Vault arrivals from return through impact',()=>{
  for(const x of [1,-1]){
    const {g,h,u,step}=scene(5,167,48)
    h.common='cleanse'
    assert.ok(g.useCommon(h))
    step(9)
    const still=vaultWarning(g)
    assert.equal(still.count,6)
    const state=()=>[g.seed,g.time,h.x,h.y,u.vault.fired,g.shots.length]
    const initial=state()
    g.input.move.x=-1
    const toward=vaultWarning(g)
    g.input.move.x=1
    const away=vaultWarning(g)
    assert.ok(toward.at<still.at&&still.at<away.at)
    assert.deepEqual(state(),initial)
    g.input.move.x=x
    const frames=[],landed=new Map(),land=g.landShot
    g.landShot=function(s){
      if(s.yuBolt)landed.set(s,this.time)
      return land.call(this,s)
    }
    while(g.time<2){
      const hits=(incomingHits(g,h)??[]).filter(hit=>hit.source.yuBolt)
      frames.push({hits,warning:vaultWarning(g),n:landed.size})
      step()
    }
    const times=[...landed.values()]
    assert.equal(times.length,6)
    assert.ok(frames.some(f=>f.hits.length>=2))
    for(const {hits,warning,n} of frames){
      assert.equal(warning?.at,times[n])
      assert.equal(warning?.count??0,6-n)
      for(const hit of hits)assert.equal(hit.at,landed.get(hit.source))
    }
  }
})

test('a walk after Flash can break the vault lock before contact but not on the contact tick',()=>{
  for(const left of [1,2]){
    const {g,h,u,step}=scene(0,167,48)
    step(9-left)
    h.x=49.5
    assert.ok(g.useCommon(h,{x:1,y:0}))
    assert.equal(h.x,53.5)
    assert.ok(vaultWarning(g))
    g.input.move.x=1
    assert.equal(!!vaultWarning(g),left===1)
    assert.equal(!!shroudThreat(g,h),left===1)
    step(left)
    assert.equal(!!u.vault?.impact,left===1)
    assert.equal(!!h.stun,left===1)
  }
})

test('Sprint loses its extra speed on the first Vault hit even if the later bolt was listed first',()=>{
  for(const reverse of [false,true]){
    const {g,h,step}=scene(1,167,48)
    h.common='sprint'
    assert.ok(g.useCommon(h))
    g.input.move={x:Math.SQRT1_2,y:Math.SQRT1_2}
    step(24)
    if(reverse)g.shots.reverse()
    const before=[h.lastFight,h.x,h.y,h.sprintUntil]
    const hits=incomingHits(g,h).filter(hit=>hit.source.yuBolt)
    assert.equal(hits.length,2)
    assert.equal(hits[reverse?1:0].at,vaultWarning(g).at)
    assert.deepEqual([h.lastFight,h.x,h.y,h.sprintUntil],before)
    const actual=new Map(),land=g.landShot
    g.landShot=function(s){
      if(s.yuBolt)actual.set(s,this.time)
      return land.call(this,s)
    }
    step(18)
    for(const hit of hits)assert.equal(hit.at,actual.get(hit.source))
  }
})

test('the remaining Vault bolts track both Blade Tempest dashes on every contact tick',()=>{
  for(const follow of [false,true])for(const x of [-1,1]){
    const {g,h,step}=scene(5,193,48)
    step(27)
    if(follow){
      h.empowered=g.time+4
      g.attack(h,null,{x,y:0})
    }else assert.ok(g.cast(h,1,{x,y:0}))
    assert.ok(h.tempestDash)
    let hits=incomingHits(g,h).filter(a=>a.source.yuBolt)
    assert.equal(hits.length,2)
    for(let i=0;i<24&&hits.length;i++){
      const expected=Math.min(...hits.map(a=>a.at))
      const warning=vaultWarning(g)
      assert.equal(warning.count,hits.length)
      assert.equal(warning.at,expected)
      step()
      for(const hit of hits)assert.equal(!!hit.source.done,g.time===hit.at)
      hits=hits.filter(a=>!a.source.done)
    }
    assert.equal(hits.length,0)
    assert.equal(vaultWarning(g),undefined)
  }
})
