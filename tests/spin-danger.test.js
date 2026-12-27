import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {dist} from '../web/kits.js'
import {hammerLanding,hurricaneHammer} from '../web/wuyan.js'
import {spinFrames,spinPower} from '../web/spin-contacts.js'
import {evadeSpin,spinDanger} from '../web/spin-danger.js'
import {incomingHits,incomingFire,teamAid} from '../web/team-aid.js'
import {windsThreat,shroudThreat} from '../web/defensive-skills.js'
import {changePracticeHero} from '../web/practice.js'

const hero=id=>heroes.find(h=>h.id===id)
function scene(id,target=167,d=3.25){
  const g=new Match(hero(target),{auto:false},null,heroes,null,'Standard',null,hero(id))
  const [h,u]=g.heroes
  g.defend=()=>{}
  g.sample=()=>false
  Object.assign(u,{x:50,y:50,revealed:20})
  Object.assign(h,{x:50+d,y:50,hp:9000,max:9000})
  assert.ok(g.cast(u,2,{x:1,y:0}))
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  return {g,h,u,step}
}
const casts=[
  {id:117,name:'Hurricane Hammer',ticks:[12,24,36,48,60,72,84,96],radius:3.5},
  {id:114,name:'Take It for a Spin',ticks:[18,33,48,63,78,93],radius:4}
]
for(const {id,name,ticks,radius} of casts){
  test(name+' matches every impact and drops the guide before recovery finishes',()=>{
    const {g,h,u,step}=scene(id)
    const source=u.hurricane||u.mechSpin
    for(let i=0;i<=106;i++){
      const left=ticks.filter(n=>n>i)
      const hits=incomingHits(g,h)??[]
      assert.deepEqual(hits.map(hit=>hit.at),left.filter(n=>n<=i+27).map(n=>n/30))
      assert.ok(hits.every(hit=>hit.source===source&&hit.slot===2&&hit.spell&&!hit.magic))
      const danger=spinDanger(g,h)
      assert.equal(danger?.count??0,left.length)
      if(danger)assert.equal(danger.edge,id===117)
      const hp=h.hp
      step()
      assert.equal(h.hp<hp,ticks.includes(i+1),'impact at tick '+(i+1))
    }
  })

  test(name+' uses the live center, exact boundary and original cast strength',()=>{
    const {g,h,u,step}=scene(id,174,radius)
    const damage=incomingFire(g,h).hpLoss
    assert.ok(damage>0)
    u.ranks[2]=3
    u.bonus={attack:1000}
    u.x-=.001
    assert.equal(incomingHits(g,h),undefined)
    assert.equal(spinDanger(g,h),undefined)
    u.x+=.001
    const hp=h.hp
    assert.equal(windsThreat(g,h).saved,damage)
    step(27)
    assert.equal(hp-h.hp,damage)
  })

  test(name+' honors Shroud, its new shield, and Protecting Winds across repeated hits',()=>{
    const {g,h,step}=scene(id)
    step(ticks[0]-6)
    assert.equal(shroudThreat(g,h).at,ticks[0]/30)
    assert.ok(g.cast(h,0))
    const hp=h.hp,forecast=incomingFire(g,h)
    step(6)
    const shield=h.shield
    assert.ok(shield>0)
    assert.equal(h.hp,hp)
    step(21)
    assert.equal(hp-h.hp,forecast.hpLoss)
    assert.equal(shield-h.shield+forecast.hpLoss,forecast.damage)
    const yu=scene(id,174)
    assert.ok(yu.g.cast(yu.h,1))
    yu.step(30)
    assert.equal(incomingFire(yu.g,yu.h).damage,0)
    yu.step(29)
    assert.equal(yu.h.hp,yu.h.max)
    assert.ok(incomingFire(yu.g,yu.h).hpLoss>0)
  })

  test(name+' checks sight, Recall, immunity, defeated casters and Practice replacement',()=>{
    const {g,h,u,step}=scene(id)
    const concealed=g.concealed
    g.concealed=()=>true
    assert.equal(spinDanger(g,h),undefined)
    assert.equal(incomingHits(g,h),undefined)
    g.concealed=concealed
    h.recall=ticks[0]/30
    assert.ok(incomingHits(g,h))
    h.recall-=.001
    assert.equal(incomingHits(g,h),undefined)
    assert.equal(spinDanger(g,h),undefined)
    h.recall=0
    for(const [obj,key,value] of [[g,'replay',true],[h,'immune',10],[h,'invulnerable',10],
      [h,'untargetableUntil',10],[u,'hp',0],[g,'winner',1],[g.settings,'shotWarnings',false]]){
      const saved=obj[key]
      obj[key]=value
      assert.equal(spinDanger(g,h),undefined,key)
      obj[key]=saved
    }
    g.practice.guard.add(h)
    assert.equal(spinDanger(g,h),undefined)
    g.practice.guard.clear()
    assert.ok(changePracticeHero(g,hero(166),'heal',1))
    assert.equal(incomingHits(g,h),undefined)
    step(110)
    assert.equal(h.hp,h.max)
  })

  test(name+' prompts Time Flux and respects the bot’s own reaction delay',()=>{
    const {g,h,step}=scene(id,118)
    if(id===114){
      // One mech hit is below the 8% solo threshold. The second enters
      // the 0.9 s forecast after six ticks.
      assert.equal(teamAid(g,h),undefined)
      step(6)
    }
    assert.equal(teamAid(g,h).skill,'Time Flux')
    for(let i=0;i<5;i++){
      assert.equal(evadeSpin(g,h,1/30),false)
      step()
    }
    assert.ok(evadeSpin(g,h,1/30))
    const old=h.x
    for(let i=0;i<20;i++){
      step()
      evadeSpin(g,h,1/30)
    }
    assert.ok(h.x>old)
    assert.equal(spinDanger(g,h),undefined)
    assert.ok(h.hp>h.max-500)
    const fighter=scene(id,166)
    for(let i=0;i<9;i++){
      assert.equal(evadeSpin(fighter.g,fighter.h,1/30),false)
      fighter.step()
    }
  })

  test(name+' does not suggest a walk under a tower, during stun or a tick before impact',()=>{
    const {g,h,u,step}=scene(id)
    g.defenses=[]
    assert.ok(spinDanger(g,h).exit)
    g.defenses.push({team:u.team,hp:1,range:6,x:u.x,y:u.y})
    assert.ok(!spinDanger(g,h).exit)
    g.defenses=[]
    h.stun=.1
    assert.ok(!spinDanger(g,h).exit)
    step(ticks.at(-1)-1)
    assert.ok(!spinDanger(g,h).exit)
  })
}

test('the hammer edge is outside three units and ends at the APK radius',()=>{
  const {g,u}=scene(117)
  const [frame]=spinFrames(g,u)
  assert.equal(hurricaneHammer.reach,3.5)
  for(const [d,m] of [[3,1],[3.001,1.5],[3.5,1.5],[3.501,0]]){
    assert.equal(spinPower(frame,{x:u.x+d,y:u.y}),frame.spin.power*m)
  }
})

test('a dash preview uses the intermediate impact center and the later landing even on a wall slide',()=>{
  for(const wall of [false,true]){
    const {g,h,u,step}=scene(117)
    if(wall)Object.assign(u,{x:44,y:41})
    step(4)
    const aim={x:1,y:0},from={x:u.x,y:u.y}
    const [first,second]=spinFrames(g,u,Infinity,aim)
    assert.ok(dist(first.center,second.center)>.01)
    assert.ok(dist(second.center,hammerLanding(u,aim))<1e-7)
    assert.equal(dist(from,u),0)
    Object.assign(h,{x:first.center.x+3.25,y:first.center.y})
    assert.equal(incomingHits(g,h),undefined)
    assert.ok(g.cast(u,0,aim))
    const hp=h.hp,forecast=incomingFire(g,h)
    assert.equal(spinDanger(g,h).edge,true)
    step(8)
    assert.ok(dist(first.center,u)<1e-7)
    assert.equal(hp-h.hp,450)
    step(12)
    assert.ok(dist(second.center,u)<1e-7)
    assert.equal(hp-h.hp,forecast.hpLoss)
  }
})

test('simultaneous Robo Smash and spin resolve in order against Shroud',()=>{
  const {g,h,u,step}=scene(114)
  step(9)
  assert.ok(g.cast(u,1,{x:1,y:0}))
  const hits=incomingHits(g,h).filter(x=>x.at===.6)
  assert.deepEqual(hits.map(hit=>hit.slot),[1,2])
  assert.ok(g.cast(h,0))
  const hp=h.hp
  step(9)
  assert.equal(h.hp,hp)
  assert.ok(!h.stun)
  assert.ok(!h.mechSlow)
})

test('a stun that ends Storm and Stress leaves Hurricane Hammer at the interrupted position',()=>{
  const {g,u,h,step}=scene(117,167,3.25)
  assert.ok(g.cast(u,0,{x:-1,y:0}))
  assert.equal(spinDanger(g,h),undefined)
  u.stun=.2
  const danger=spinDanger(g,h)
  assert.equal(danger.first.center,u)
  assert.equal(danger.edge,true)
  const hp=h.hp
  step(12)
  assert.ok(h.hp<hp)
})
