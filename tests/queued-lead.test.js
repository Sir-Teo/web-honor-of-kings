import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {requestSkill} from '../web/skill-buffer.js'
import {stridePositions} from '../web/stride.js'
import {cinderAim,cinderFrames,cinderHits} from '../web/cinder-contacts.js'
import {flameMotion} from '../web/flame-motion.js'
import {dist} from '../web/kits.js'

const hero=id=>heroes.find(h=>h.id===id)

function lane(id,distance,degrees){
  const g=new Match(hero(id),{autoAttack:false,leadAim:true,groupAim:false,portraits:true,arcana:{}},
    null,heroes,null,'Standard',null,hero(166))
  const [u,target]=g.heroes
  const angle=degrees*Math.PI/180,dir={x:Math.cos(angle),y:Math.sin(angle)}
  Object.assign(u,{x:44,y:50,face:{x:1,y:0},ranks:[1,1,1],level:4})
  Object.assign(target,{x:44+distance,y:50,revealed:10,hp:5000,max:5000})
  g.wave=Infinity
  g.practice.ai=true
  g.defend=()=>{}
  g.bot=(e,dt)=>{if(e===target)g.walk(e,dir,dt)}
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  step(4)
  assert.ok(target.observed.speed>0&&g.lockHero(target))
  u.silence=g.time+1/30
  return {g,u,target,step}
}

// The final held frame and the queued cast see the same hero position.
// One tick of travel after release separates a hit from a miss here.
for(const [id,slot,distance,degrees] of [
  [109,0,7,0],[174,0,4,157.5],[153,1,6,67.5],[193,0,6,75],
  [112,1,6,75],[169,2,4,90],[106,0,6,90],[142,1,7.5,45]
]){
  test(hero(id).skills[slot][0]+' keeps the last visible lead when a queued tap fires before walking',()=>{
    const {g,u,target,step}=lane(id,distance,degrees)
    const held=g.resolveCast(u,slot)
    assert.ok(held.target===target)
    assert.ok(requestSkill(g,slot))
    assert.equal(g.input.bufferedSkill.i,slot)
    step()
    assert.ok(!g.input.bufferedSkill&&u.cd[slot]>g.time)
    assert.ok(dist(u.face,held.v)<1e-7)
    step(40)
    assert.ok(target.hp<5000)
  })
}

test('projectile samples advance only runners whose walk is still pending',()=>{
  const {g,u,target}=lane(153,6,90)
  const index=g.units.indexOf(target),at=g.time+1/30
  assert.ok(index>0)
  for(const phase of [null,0,index,index+1]){
    g.nextWalker=phase
    const p=stridePositions(g,u)(target,at)
    const expected=phase===0||phase===index?target.observed.speed/30:0
    assert.ok(Math.abs(dist(p,target)-expected)<1e-7)
  }
})

test('Chaos Cinders catches an escaping runner with the opening vortex without promising a direct stun',()=>{
  const {g,u,target,step}=lane(142,8.5,67.5)
  const hidden=e=>g.concealed(e,u.team),motion=flameMotion(g,u,1,hidden)
  const {v}=g.resolveCast(u,1)
  const plan=cinderAim(g,u,v,hidden,motion)
  const hit=cinderHits(cinderFrames(g,plan),target,plan)
  assert.ok(hit&&!hit.stun&&!plan.first)
  const manual={x:1,y:0}
  assert.deepEqual(g.resolveCast(u,1,manual).v,manual)
  assert.ok(requestSkill(g,1))
  step(Math.round((hit.first.at-g.time)*30)-1)
  assert.equal(target.hp,5000)
  step()
  assert.ok(target.hp<5000&&!(target.stun>g.time))
  assert.ok(dist(plan.origin,g.cinders[0].origin)<1e-7)
})
