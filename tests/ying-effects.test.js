import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {open} from '../web/nav.js'
import {useActive} from '../web/active-items.js'
import {statusList} from '../web/status-list.js'
import {adjustedDamage} from '../web/strikes.js'
import {steeringPath} from '../web/ground-steering.js'
import {clearSlows,slowed} from '../web/slow-status.js'
import {beginCharge,cloudReach} from '../web/ying.js'
import {spearStride} from '../web/ying-stats.js'
import {heroWalkSpeed} from '../web/movement.js'

const east={x:1,y:0}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)
const badge=(g,key)=>statusList(g).find(e=>e.key===key)
function scene(stacks){
  const hero=id=>heroes.find(h=>h.id===id)
  const g=new Match(hero(538),{autoAttack:false},null,heroes,null,'Standard',null,hero(129))
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  const [u,v]=g.heroes
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],stacks,willUntil:5,baseSpeed:0,nextShop:100})
  Object.assign(v,{x:52,y:50,hp:30000,max:30000,nextShop:100})
  return {g,u,v,step:n=>{while(n-->0)g.tick(1/30)}}
}

test('Peacemaker uses bonus HP, gives flat movement for one second and shields for two',()=>{
  for(const level of [1,8,15]){
    const {g,u,v,step}=scene(1)
    Object.assign(u,{level,atk:900,bonus:{health:1000}})
    const growth=1+(level-1)/14
    g.attack(u,v)
    near(u.shield,260*growth+45)
    assert.equal(u.shieldUntil,2)
    near(g.walkSpeed(u),heroWalkSpeed(u,25*growth,0,1))
    assert.ok(badge(g,'peaceUntil')&&badge(g,'shieldUntil'))
    step(30)
    assert.ok(!badge(g,'peaceUntil')&&badge(g,'shieldUntil'))
    step(30)
    assert.ok(!badge(g,'shieldUntil'))
    assert.equal(u.shield,0)
  }
})

test('Devastation samples health for each thrust and only the final hit slows',()=>{
  for(const boots of [0,1422]){
    const {g,u,v,step}=scene(2)
    Object.assign(u,{level:8,hp:2000,max:8000,bonus:{health:800}})
    v.boots=boots
    const normal=g.walkSpeed(v)
    g.attack(u,v)
    let before=2000
    for(const ticks of [3,9,12]){
      assert.equal(slowed(v,g.time),false)
      step(ticks)
      before+=(135+10)*(ticks===12?2:1)*(2-before/8000)
      near(u.hp,before)
    }
    near(v.thrustUntil,g.time+(boots?.375:.5))
    near(g.walkSpeed(v),heroWalkSpeed(v,0,0,.5))
    assert.equal(clearSlows(v,g.time),1)
    near(g.walkSpeed(v),normal)
  }
})

test('Wildfire crosses walls and lands on open ground even when interrupted over terrain',()=>{
  for(const stop of [false,true]){
    const {g,u,v,step}=scene(3)
    u.x=53;u.level=stop?15:1
    g.input.move.x=1
    const runner=Object.create(u)
    spearStride(runner,3,0)
    const path=steeringPath(g,runner)
    const damage=()=>adjustedDamage(g,v,u,100)
    const normal=damage()
    g.attack(u,null,east)
    assert.ok(badge(g,'wildUntil'))
    near(damage(),normal*(stop?.4996:.9))
    step(16)
    assert.ok(!open(u.x,u.y))
    near(u.x,path(17/30).x)
    const safe=u.wildLanding.x
    if(stop)u.stun=1
    step(8)
    assert.ok(open(u.x,u.y))
    if(stop)near(u.x,safe)
    else{
      assert.ok(u.x>58.7)
      near(u.x,path(25/30).x)
    }
    near(damage(),normal)
    assert.ok(!badge(g,'wildUntil')&&!u.wildLanding)
  }
})

test('Sky Dome and Wildfire share the last safe position during an overlapping crossing',()=>{
  for(const skyFirst of [false,true]){
    const {g,u,step}=scene(3)
    Object.assign(u,{x:55,activeItem:1157})
    if(skyFirst){
      assert.ok(useActive(g,u))
      step(81)
    }else g.attack(u,null,east)
    g.input.move.x=1
    step(7)
    assert.ok(!open(u.x,u.y))
    g.input.move.x=0
    if(skyFirst)g.attack(u,null,east)
    else assert.ok(useActive(g,u))
    step(18)
    assert.ok(!open(u.x,u.y))
    step(73)
    assert.ok(open(u.x,u.y)&&u.x<56)
    assert.ok(!u.wildLanding&&!u.skyLanding)
  }
})

test('Cloudchaser movement keeps building after reach and damage are fully charged',()=>{
  const {g,u,step}=scene(0)
  u.ranks[1]=6
  beginCharge(g,u)
  step(2)
  near(g.walkSpeed(u),heroWalkSpeed(u,0,0,1))
  step(1)
  near(g.walkSpeed(u),heroWalkSpeed(u,0,.025,1))
  step(42)
  const full=cloudReach(u,g.time)
  near(g.walkSpeed(u),heroWalkSpeed(u,0,.375,1))
  step(15)
  near(g.walkSpeed(u),heroWalkSpeed(u,0,.5,1))
  near(cloudReach(u,g.time),full)
  assert.match(badge(g,'chargeLevel').detail,/speed \+50%/)
})
