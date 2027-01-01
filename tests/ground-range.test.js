import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {shape,areaLanding} from '../web/aim.js'
import {castAreas} from '../web/ground-aim.js'
import {skillRing} from '../web/skill-indicators.js'
import {botCastRange,inPosition} from '../web/bot-combat.js'
import {halberdPosition} from '../web/lu-bu.js'
import {skillPath} from '../web/movement-preview.js'
import {dist} from '../web/kits.js'

const hero=id=>heroes.find(h=>h.id===id)
function duel(id){
  const g=new Match(hero(id),{autoAttack:false,groupAim:false,leadAim:false},null,heroes,null,'Standard',null,hero(166))
  const [u,v]=g.heroes
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:44,y:48,level:4,ranks:[1,1,1]})
  Object.assign(v,{x:50,y:48,hp:10000,max:10000,revealed:10})
  return {g,u,v}
}

for(const [id,i,reach,radius] of [
  [105,2,5,5],[106,1,8,2.4],[110,0,9,3],[112,0,9,2.5],[123,2,12,5.3],
  [152,0,8.5,3],[152,1,8.5,2.5],[152,2,8.5,5],[169,1,10,3]
]){
  test(hero(id).skills[i][0]+' uses the APK placement range independently of its hit radius',()=>{
    const {g,u,v}=duel(id)
    const spec=shape(u.hero,i)
    assert.equal(spec.reach,reach)
    assert.equal(spec.width,radius)
    assert.ok(u.hero.skills[i][2].includes(reach+' units'))
    for(const input of [{fraction:.5},{fraction:1},{distance:30}]){
      const aim={x:1,y:0,...input}
      Object.assign(g.input,{shape:spec,preview:aim})
      const distance=(input.fraction??1)*reach
      assert.equal(skillRing(g).radius,reach)
      const center=areaLanding(u,spec,aim)
      assert.equal(dist(center,u),distance)
      const zones=castAreas(g)
      assert.ok(zones.some(z=>z.radius===radius&&dist(z.point,center)===0))
      assert.equal(g.resolveCast(u,i,aim).range,distance)
      if(spec.snap)assert.equal(dist(skillPath(g).end,center),0)
    }
    const rim=reach+radius
    v.x=u.x+rim-.001
    assert.equal(g.resolveCast(u,i).target,v)
    assert.equal(g.resolveCast(u,i).range,reach)
    assert.ok(inPosition(u,v,rim,i))
    v.x=u.x+rim+.001
    assert.ok(!g.resolveCast(u,i).target)
    assert.ok(!inPosition(u,v,rim+.001,i))
  })
}

test('a distant Afterglow edge can deal damage without starting a bot engagement',()=>{
  const {g,u,v}=duel(169)
  v.x=u.x+12.5
  assert.ok(inPosition(u,v,12.5,1))
  assert.ok(!botCastRange(u,v,12.5,1))
  assert.ok(g.cast(u,1,{x:1,y:0,distance:12.5}))
  for(let n=0;n<23;n++)g.tick(1/30)
  assert.ok(v.hp<v.max)
})

test('a full-range Lu Bu leap reaches the marked point before descent and stays there through landing',()=>{
  const {g,u,v}=duel(123)
  v.x=u.x+12
  assert.ok(g.canReachWithSkill(u,v))
  assert.ok(botCastRange(u,v,12,2))
  assert.ok(!botCastRange(u,v,12,0))
  assert.ok(!inPosition(u,v,12,0))
  assert.ok(g.cast(u,2,{x:1,y:0,distance:18}))
  assert.equal(dist(u,u.halberd.to),12)
  for(const [t,d] of [[.6,0],[.795,6],[.99,12],[1.499,12]])
    assert.ok(Math.abs(dist(u,halberdPosition(u,t))-d)<1e-7)
  for(let n=0;n<45;n++)g.tick(1/30)
  assert.equal(dist(u,v),0)
  assert.ok(v.launchedUntil>g.time)
})
