import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {counterRisk} from '../web/counter-risk.js'
import {startCountersiege} from '../web/countersiege.js'
import {directAttackRisk} from '../web/attack-hints.js'
import {startDaybreak} from '../web/daybreak.js'
import {targetMarker} from '../web/target-rings.js'

const hero=id=>heroes.find(h=>h.id===id)
function scene(actor,enemy,gap,leadAim=false){
  const g=new Match(hero(actor),{autoAttack:false,arcana:{},leadAim,tapHealthBars:true},
    null,heroes,null,'Standard',null,hero(enemy))
  const [u,v]=g.heroes
  g.wave=Infinity
  g.sample=()=>false
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:43,y:44,indomitable:20,revealed:20,nextShop:100})
  Object.assign(v,{x:u.x+gap,y:u.y,hp:9000,max:9000,revealed:20,nextShop:100,ranks:[1,1,1]})
  const cover=g.add(0,'minion',{x:u.x,y:u.y+3},5000,1,1)
  const tower=g.add(1,'tower',{x:u.x+2,y:u.y+2},5000,1,1)
  Object.assign(tower,{range:8,focus:cover})
  g.defenses=[tower]
  startCountersiege(g,v)
  return {g,u,v,tower}
}

function verify({g,u,v,tower},lock=v){
  const risk=directAttackRisk(g,lock)
  const loss=counterRisk(g,u,lock,true)?.loss??0
  const hurt=g.hurt.bind(g)
  let returned=0
  g.hurt=(actor,target,...args)=>{
    const health=target.hp,result=hurt(actor,target,...args)
    if(args[4]==='Countersiege'&&target===u)returned+=health-u.hp
    return result
  }
  assert.ok(g.tapLock(lock,lock.hero?'bar':'precise'))
  for(let i=0;i<49;i++)g.tick(1/30)
  assert.equal(risk,tower.focus===u?'tower':undefined)
  assert.ok(Math.abs(loss-returned)<1e-6,loss+' predicted, '+returned+' returned')
  return loss
}

for(const [actor,boost] of [[109,{}],[169,{multi:4,chastise:3,chastiseUntil:4}],
  [152,{hits:2,shield:0,combatUntil:20}],[174,{nextBolt:4}],[110,{}],[112,{barrage:true}]]){
  test(hero(actor).name+' tracks Burst Ram through windup and each projectile hit',()=>{
    for(const dx of [1,-1]){
      const fight=scene(actor,105,3,dx<0),{g,u,v}=fight
      Object.assign(u,boost)
      g.add(0,'minion',{x:v.x+5*dx,y:v.y},5000,1,1)
      assert.ok(g.cast(v,0,{x:dx,y:0,distance:5}))
      const state=[v.x,v.spirit,v.sweepDash.covered,u.hits,u.nextBolt]
      const first=counterRisk(g,u,v,true)
      assert.deepEqual(counterRisk(g,u,v,true),first)
      assert.deepEqual([v.x,v.spirit,v.sweepDash.covered,u.hits,u.nextBolt],state)
      assert.ok(verify(fight)>0)
    }
  })
}

test('a vault clears tower range while a homing shot follows to the landing',()=>{
  const fight=scene(109,167,5.5),{g,u,v}=fight
  g.add(0,'minion',{x:v.x+3,y:v.y},5000,1,1)
  const before=counterRisk(g,u,v,true).loss
  assert.equal(directAttackRisk(g,v),'tower')
  assert.ok(g.cast(v,1,{x:1,y:0,distance:5}))
  assert.equal(directAttackRisk(g,v),undefined)
  const after=verify(fight)
  assert.ok(after>0&&after<before)
})

test('a shield refresh at windup can absorb both hands even when the tower switches',()=>{
  const fight=scene(174,117,3),{g,u,v,tower}=fight
  u.nextBolt=4
  assert.ok(g.cast(v,0,{x:-1,y:0,distance:5}))
  assert.equal(verify(fight),0)
  assert.equal(tower.focus,u)
  assert.ok(v.shield>0)
})

test('Volley selects a dashing secondary on the release tick, respecting fog',()=>{
  const fight=scene(169,117,3),{g,u,v}=fight
  Object.assign(u,{multi:4,chastise:3,chastiseUntil:4})
  const primary=g.add(1,'minion',{x:u.x+3,y:u.y},5000,0,0)
  primary.stun=10
  // The dash reaches the sector during windup.
  v.x=u.x+g.attackReach(u)+.2
  assert.ok(g.cast(v,0,{x:-1,y:0,distance:5}))
  const volley=hidden=>targetMarker(g,primary,null,hidden)?.bow
  assert.ok(!volley(new Set([v]))?.targets.includes(v))
  assert.ok(volley(new Set())?.targets.includes(v))
  assert.ok(g.tapLock(primary,'precise'))
  g.tick(1/30)
  assert.ok(!g.shots.some(s=>s.secondary&&s.v===v))
  assert.ok(volley(new Set())?.targets.includes(v))
  const at=g.shots.find(s=>s.u===u).launch.at
  while(g.time+1e-8<at)g.tick(1/30)
  assert.ok(g.shots.some(s=>s.secondary&&s.v===v&&!s.launch))
})

test('Sunpool tracks a sliding neighbor from outside the ring without exposing hidden heroes',()=>{
  const fight=scene(109,117,3),{g,u,v}=fight
  u.activeItem=1156
  startDaybreak(u,g.time)
  const primary=g.add(1,'minion',{x:v.x,y:u.y},5000,0,0)
  primary.stun=10
  Object.assign(v,{y:u.y+5,earth:10})
  assert.equal(targetMarker(g,primary).sunpool,undefined)
  assert.ok(g.cast(v,0,{x:0,y:-1,distance:5}))
  assert.equal(targetMarker(g,primary,null,new Set([v])).sunpool,undefined)
  const marker=targetMarker(g,primary)
  assert.ok(marker.sunpool===v)
  assert.ok(marker.sunpoolGuide.p.y<v.y)
  assert.ok(verify(fight,primary)>0)
})

test('Burst Ram dodges a locked punch and clears both warnings without walking Lead',()=>{
  const fight=scene(537,105,1.5),{g,u,v}=fight
  assert.equal(directAttackRisk(g,v),'tower')
  assert.ok(counterRisk(g,u,v,true).loss>0)
  assert.ok(g.cast(v,0,{x:1,y:0,distance:5}))
  const {sweep}=targetMarker(g,v)
  assert.equal(sweep.plan.kind,'punch')
  assert.ok(sweep.lost)
  assert.match(sweep.description,/dodges punch/)
  assert.ok(sweep.trails[0].p.x>v.x)
  assert.equal(directAttackRisk(g,v),undefined)
  assert.equal(verify(fight),0)
})

test('Devara selects the attack at windup and pays only for Spirit earned before the fist',()=>{
  for(const first of [true,false])for(const gap of [2.95,3.1,3.95,4.1,5.5]){
    const fight=scene(537,105,gap),{g,u,v}=fight
    if(!first)g.heroes.reverse()
    u.thunderHit=5
    g.add(0,'minion',{x:v.x-5,y:v.y},5000,1,1)
    assert.ok(g.cast(v,0,{x:-1,y:0,distance:5}))
    const {sweep}=targetMarker(g,v)
    assert.equal(sweep.plan.kind,gap>5?'thunder':'punch')
    assert.ok(verify(fight)>0)
  }
})
