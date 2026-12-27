import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {dashContact,dashPath} from '../web/dash-contacts.js'
import {dashDanger,dashStrips} from '../web/dash-danger.js'
import {incomingFire,incomingHits,utilityThreats} from '../web/team-aid.js'
import {shroudThreat,windsThreat} from '../web/defensive-skills.js'
import {landingGuide} from '../web/flash-danger.js'
import {flashLanding} from '../web/common.js'
import {evadeProjectile} from '../web/bot-combat.js'
import {drillLanding,startEnemyCast} from '../web/practice-cast.js'
import {changePracticeHero} from '../web/practice.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},south={x:0,y:1},dt=1/30
function scene(x=5,y=0,id=167,origin={x:44,y:50}){
  const g=new Match(hero(id),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(167))
  const [h,u]=g.heroes
  Object.assign(h,{x:origin.x+x,y:origin.y+y,revealed:10,nextShop:100,common:'flash',ranks:[1,1,1]})
  Object.assign(u,origin,{revealed:10,nextShop:100,ranks:[1,1,1]})
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  const step=(n=1)=>{while(n-->0)g.tick(dt)}
  const warn=()=>dashDanger(g,h)
  const cast=()=>{assert.ok(g.cast(u,1,east));return u.sweepDash}
  const minion=(d,offset=0)=>g.add(h.team,'minion',{x:origin.x+d,y:origin.y+offset},5000,0,1)
  return {g,h,u,step,warn,cast,minion}
}

test('Furious Advance predicts the first hit, landing and damage to the inclusive front and side edges',()=>{
  for(const [x,y,n] of [[0,0,2],[1.9,0,2],[2,0,3],[4,0,6],[5,1.25,7],[5.9,-1.25,8],
    [5.901,0,null],[5.9,1.251,null],[-.01,0,null]]){
    const {g,h,u,step,cast,warn}=scene(x,y)
    const source=cast(),damage=incomingFire(g,h).damage
    u.ranks[1]++
    let point
    for(let i=0;i<(n??8);i++){
      const {seed}=g,{covered}=source,at=n?n/30:undefined
      const hit=warn()?.hits[0],threat=incomingHits(g,h)?.[0]
      assert.equal(hit?.at,at,x+' on tick '+i)
      assert.equal(threat?.at,at)
      assert.equal(utilityThreats(g,h)?.recall,at)
      assert.equal(shroudThreat(g,h)?.at,at)
      if(n){
        assert.equal(hit.path.source,source)
        assert.equal(threat.source,source)
        assert.ok(threat.spell&&threat.secondary&&!threat.magic&&!threat.stun)
        assert.equal(threat.power,source.power)
        assert.equal(incomingFire(g,h).damage,damage)
        point=threat.attackPoint
      }
      assert.equal(g.seed,seed)
      assert.equal(source.covered,covered)
      assert.equal(u.sweepDash,source)
      assert.ok(!u.leap&&!u.double&&!h.taken)
      step()
    }
    assert.equal(h.taken,damage)
    assert.equal(!!u.leap,!!n)
    if(n)assert.deepEqual({x:u.double.x,y:u.double.y},point)
    assert.ok(!u.sweepDash&&!warn()&&!incomingHits(g,h))
  }
})

test('a visible interception clips the strip and Flash can put the defender first instead',()=>{
  for(const ahead of [true,false]){
    const {g,h,u,minion,step,warn,cast}=scene(5,ahead?-4:0)
    const blocker=minion(ahead?5.5:4)
    cast()
    const path=dashPath(g,u,h)
    assert.ok(path)
    assert.equal(dashStrips(path.frames)[0].hi,blocker.x-44)
    assert.ok(!warn())
    const point=flashLanding(h,south)
    if(ahead){
      assert.equal(dashContact(path,h,point).at,7/30)
      assert.deepEqual(landingGuide(g,point).labels,['In Furious Advance · 0.23s'])
      assert.ok(g.useCommon(h,south))
    }else{
      assert.ok(!landingGuide(g,point))
      assert.equal(dashContact(path,h,{x:47.99,y:50}).at,6/30)
      assert.ok(!dashContact(path,h,{x:48.01,y:50}))
    }
    step(8)
    assert.equal(h.taken>0,ahead)
    assert.equal(blocker.hp<5000,!ahead)
    assert.ok(u.leap)
  }
})

test('exact depth ties use spawn order and a hidden interceptor cannot alter the guide',()=>{
  for(const first of [false,true]){
    const {g,h,u,minion,step,warn,cast}=scene()
    const m=minion(5,1)
    if(first){
      g.units.splice(g.units.indexOf(m),1)
      g.units.unshift(m)
    }
    cast()
    assert.equal(!!warn(),!first)
    const visible=g.concealed.bind(g)
    g.concealed=(e,...args)=>e===m||visible(e,...args)
    assert.ok(warn())
    assert.equal(dashStrips(dashPath(g,u,h).frames)[0].hi,5.9)
    step(7)
    assert.equal(h.taken>0,!first)
    assert.equal(m.hp<5000,first)
  }
})

test('the sweep omits spent ground and keeps a late entry ahead of its cursor',()=>{
  for(const [d,tick] of [[1,null],[2.1,6],[5.9,8]]){
    const {g,h,step,warn,cast}=scene(2,1.26)
    const sweep=cast()
    step(5)
    assert.ok(sweep.covered>2&&!warn())
    h.x=44+d
    h.y=50
    assert.equal(warn()?.hits[0].at,tick?tick/30:undefined)
    assert.equal(incomingHits(g,h)?.[0].at,tick?tick/30:undefined)
    step(3)
    assert.equal(h.taken>0,!!tick)
  }
})

test('untargetability is checked on each scan and an invulnerable body still starts a vault',()=>{
  for(const [key,end,tick] of [['untargetableUntil',7/30,7],['untargetableUntil',8/30,null],['invulnerable',1,4]]){
    const {g,h,u,cast,step,warn,minion}=scene(5.8)
    const m=minion(3.2)
    m[key]=end
    cast()
    assert.equal(!!warn(),!tick)
    assert.equal(!!incomingHits(g,h),!tick)
    step((tick??8)-1)
    assert.ok(!u.leap)
    step()
    assert.ok(u.leap)
    assert.equal(h.taken>0,!tick)
    assert.equal(m.hp<5000,!!tick&&key!=='invulnerable')
  }
})

test('Shroud and Winds prevent the strike without denying the vault',()=>{
  for(const id of [167,174]){
    const {g,h,u,cast,warn,step}=scene(5,0,id)
    cast()
    if(id===167)assert.equal(shroudThreat(g,h).at,7/30)
    else{
      const {hit,saved,control}=windsThreat(g,h)
      assert.equal(hit.at,7/30)
      assert.equal(saved,Math.round(incomingFire(g,h).damage))
      assert.ok(!control)
    }
    assert.ok(g.cast(h,id===167?0:1))
    h.indomitable=0
    assert.ok(!warn()&&!landingGuide(g,h))
    assert.equal(incomingFire(g,h).damage,0)
    step(7)
    assert.ok(u.leap&&u.double&&!h.taken)
    if(id===167)assert.ok(h.shield&&!h.shroud)
  }
})

test('Recall must finish before contact and Flash cancels that protection',()=>{
  const {g,h,cast,warn,step}=scene()
  cast()
  h.recall=6/30
  assert.ok(!warn()&&!utilityThreats(g,h)&&!landingGuide(g,{x:49,y:54}))
  assert.deepEqual(landingGuide(g,h).labels,['In Furious Advance · 0.23s'])
  h.recall=7/30
  assert.ok(warn()&&incomingHits(g,h))
  step(7)
  assert.ok(h.taken&&!h.recall)
})

test('visibility, interruption and Practice resets clear stale previews',()=>{
  for(const state of [{retired:true},{action:''},{stun:1},{revealed:0,hiddenUntil:1}]){
    const {g,h,u,warn,cast}=scene()
    cast()
    assert.ok(warn())
    Object.assign(u,state)
    assert.ok(!warn()&&!incomingHits(g,h)&&!landingGuide(g,h),JSON.stringify(state))
  }
  const {g,h,warn,cast}=scene()
  cast()
  g.settings.shotWarnings=false
  assert.ok(!warn())
  g.settings.shotWarnings=true
  g.practice.guard.add(h)
  assert.ok(!warn()&&!landingGuide(g,h))
  g.practice.guard.delete(h)
  assert.ok(warn())
  changePracticeHero(g,hero(166),'heal',1)
  assert.ok(!warn()&&!incomingHits(g,h)&&!landingGuide(g,h))
})

test('a reachable sidestep clears the dash and bots wait for continuous sight',()=>{
  for(const bot of [true,false]){
    const {g,h,step,warn,cast}=scene(5,1.18,174)
    cast()
    const exit=warn().exit
    assert.ok(exit?.y>0&&exit.d>.07)
    if(bot){
      for(let i=0;i<5;i++){
        assert.ok(!evadeProjectile(g,h,dt))
        step()
      }
      assert.ok(evadeProjectile(g,h,dt))
    }else{
      g.input.move=exit
      step()
      g.input.move={x:0,y:0}
    }
    assert.ok(h.y>51.25&&!warn())
    step(8)
    assert.equal(h.taken,0)
  }
})

test('damage and attack position follow the grounded approach near terrain',()=>{
  for(const origin of [{x:46,y:61},{x:43.48,y:41}]){
    const {g,h,u,cast,step}=scene(5.7,.6,166,origin)
    cast()
    const {attackPoint}=incomingHits(g,h)[0]
    const {damage}=incomingFire(g,h)
    step(8)
    assert.equal(h.taken,damage)
    assert.deepEqual({x:u.double.x,y:u.double.y},attackPoint)
  }
})

test('Practice separates dash contact, interception and staff reach',()=>{
  for(const [x,blocker,result] of [[5,0,'0.23s'],[5,3,'blocked'],[6,0,'miss'],[8,3,'blocked'],[11.1,0,'miss']]){
    const {g,h,u,minion,step}=scene(x)
    if(blocker)minion(blocker)
    assert.equal(drillLanding(g,1,false).advance,result)
    const plan=drillLanding(g,1,true)
    assert.equal(plan.advance,result)
    assert.ok(startEnemyCast(g,1,false,false,true))
    for(let i=0;i<90&&g.practice.enemyCast;i++)step()
    assert.ok(!g.practice.enemyCast)
    assert.equal(h.taken>0,result==='0.23s')
    assert.equal(u.attackAt===g.time,plan.inRange)
    assert.ok(Math.abs(Math.hypot(h.x-u.x,h.y-u.y)-plan.gap)<1e-7)
  }
})
