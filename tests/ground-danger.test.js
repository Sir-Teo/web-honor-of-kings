import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {dist} from '../web/kits.js'
import {clearLine} from '../web/nav.js'
import {groundWarning} from '../web/ground-danger.js'
import {evadeSpell} from '../web/bot-combat.js'

const hero=id=>heroes.find(h=>h.id===id)
function scene(id=152,slot=1){
  const g=new Match(hero(166),{auto:false},null,heroes,null,'Standard',null,hero(id))
  const [u,a]=g.heroes
  const distance=id===117?2.5:6
  Object.assign(a,{x:50-distance,y:50,revealed:30})
  Object.assign(u,{x:50,y:50})
  g.bot=g.defend=()=>{}
  if(slot>=0)assert.ok(g.cast(a,slot,{x:1,y:0,distance}))
  function step(n=1){while(n-->0)g.tick(1/30)}
  return {g,u,a,step}
}

// First visible tick and first contact tick, starting from the cast.
// Time Lapse hits immediately on creation. Only its delayed blast remains.
for(const [id,slot,kind,start,end] of [
  [152,1,'prison',9,36],[106,1,'breeze',2,17],[117,1,'slam',0,22],
  [169,1,'afterglow',8,23],[112,0,'grenade',3,18],[112,2,'air',1,22],
  [123,2,'landing',0,45],[537,1,'judgment',7,15],[118,2,'timeLapse',17,167]
]){
  test(kind+' counts down from the ground tell to the real impact',()=>{
    const {g,u,step}=scene(id,slot)
    for(let i=0;i<start;i++){
      assert.equal(groundWarning(g),undefined)
      step()
    }
    const taken=u.taken
    for(let i=start;i<end;i++){
      const seed=g.seed
      const warning=groundWarning(g)
      assert.equal(warning.zone.kind,kind)
      assert.equal(warning.at,end/30)
      assert.equal(warning.zone.seen.size,0)
      assert.equal(g.seed,seed)
      assert.equal(u.taken,taken)
      if(i===end-1||kind==='timeLapse'&&i===start)assert.ok(!warning.exit)
      step()
    }
    if(kind==='landing')assert.ok(u.stun>g.time)
    else assert.ok(u.taken>taken)
    assert.equal(groundWarning(g),undefined)
  })
}

test('walking along the guide clears a freeze and a delayed blast, even after the opening slow',()=>{
  for(const [id,slot,wait] of [[152,1,9],[118,2,117],[112,2,1],[537,1,7],[123,2,0]]){
    const {g,u,step}=scene(id,slot)
    step(wait)
    const {exit,at,zone}=groundWarning(g)
    assert.ok(exit&&!exit.partial,id)
    const taken=u.taken
    g.input.move=exit
    step(Math.round((at-g.time)*30))
    assert.ok(dist(u,zone)>zone.radius,id)
    assert.equal(u.taken,taken,id)
    assert.ok(!(u.stun>at))
  }
})

test('a partial exit actually reduces center damage and disappears at the bonus boundary',()=>{
  for(const [id,start,end,factor] of [[169,8,23,.5],[117,0,22,1/1.5]]){
    const stationary=scene(id)
    stationary.step(end)
    const {g,u,step}=scene(id)
    step(start)
    const {exit,zone}=groundWarning(g)
    assert.ok(exit.partial)
    assert.equal(zone.inner,1.5)
    g.input.move=exit
    step(end-start-1)
    assert.ok(dist(u,zone)>zone.inner&&dist(u,zone)<zone.radius)
    assert.ok(!groundWarning(g).exit)
    step()
    assert.ok(Math.abs(u.taken-stationary.u.taken*factor)<1e-6)
  }
})

test('the impact tick cannot be used to escape, and a swing, stun or expiring speed boost changes reach',()=>{
  const {g,u,step}=scene()
  step(9)
  const {at,zone}=groundWarning(g)
  u.speed=zone.radius/(at-g.time-.02)
  assert.ok(!groundWarning(g).exit)
  u.sprintUntil=at
  assert.ok(groundWarning(g).exit)
  u.sprintUntil=g.time+.02
  assert.ok(!groundWarning(g).exit)
  u.speed=4
  u.stun=g.time+.45
  assert.ok(!groundWarning(g).exit)
  u.stun=0
  u.swingMotion={start:u.attackAt,action:u.action,melee:true,contact:at-.3}
  assert.ok(!groundWarning(g).exit)
  u.swingMotion=null
  assert.ok(groundWarning(g).exit)
  u.teleport={}
  assert.ok(!groundWarning(g).exit)
})

test('visible ground is enough for a route, independently of caster visibility and bot reaction memory',()=>{
  const {g,u,a,step}=scene()
  step(9)
  a.revealed=0
  a.hiddenUntil=10
  assert.ok(g.concealed(a,u.team))
  const {at,zone}=groundWarning(g)
  assert.equal(zone.seen.size,0)
  u.recall=at
  assert.ok(groundWarning(g))
  u.recall=at-.01
  assert.equal(groundWarning(g),undefined)
  u.recall=0
  for(const key of ['invulnerable','untargetableUntil']){
    u[key]=at+.01
    assert.equal(groundWarning(g),undefined)
    u[key]=0
  }
  g.practice.guard.add(u)
  assert.equal(groundWarning(g),undefined)
  g.practice.guard.delete(u)
  g.settings.shotWarnings=false
  assert.equal(groundWarning(g),undefined)
  g.settings.shotWarnings=true
  g.replay=true
  assert.equal(groundWarning(g),undefined)
  g.replay=false
  zone.team=u.team
  assert.equal(groundWarning(g),undefined)
})

test('a cancelled prison stops warning, while detached Afterglow survives its caster',()=>{
  for(const id of [152,169]){
    const {g,u,a,step}=scene(id)
    step(9)
    assert.ok(groundWarning(g))
    g.hurt(u,a,1e6,false,true)
    assert.ok(!a.hp)
    step()
    assert.equal(!!groundWarning(g),id===169)
    assert.equal(g.warnings.length,id===169?1:0)
    assert.ok(!g.fx.some(f=>f.kind==='prison'))
    step(26)
    assert.equal(u.taken>0,id===169)
  }
})

test('the route does not cut through another impact or an enemy tower to reach clear ground',()=>{
  const {g,u,a,step}=scene()
  step(9)
  const first=groundWarning(g).exit
  const point={x:u.x+first.x*1.4,y:u.y+first.y*1.4}
  const hazard=g.warn(a,point,.6,1,'air')
  for(const obstruction of [hazard,{...point,range:.6,team:a.team,hp:1}]){
    if(obstruction!==hazard){
      g.warnings.pop()
      g.defenses.push(obstruction)
    }
    const {exit}=groundWarning(g)
    assert.ok(exit)
    const end={x:u.x+exit.x*exit.d,y:u.y+exit.y*exit.d}
    assert.ok(clearLine(u,end))
    assert.ok(exit.x*first.x+exit.y*first.y<.91)
  }
})

test('after reacting, a bot can leave Afterglow’s center without running back before the strike',()=>{
  const {g,u,step}=scene(169)
  step(8)
  u.x+=.8
  u.speed=4
  const zone=g.warnings[0]
  for(let i=8;i<23;i++){
    assert.equal(evadeSpell(g,u,1/30),i>=13)
    step()
  }
  assert.ok(dist(u,zone)>zone.inner&&dist(u,zone)<zone.radius)
  const stationary=scene(169)
  stationary.step(23)
  assert.equal(u.taken,stationary.u.taken/2)
})
