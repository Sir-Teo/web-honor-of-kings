import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {advanceThunderAttack} from '../web/devara.js'
import {releaseRanged,launches,rangedPoint} from '../web/ranged.js'

function attack(id,properties){
  const g=new Match(heroes.find(h=>h.id===id)),u=g.player
  Object.assign(u,{x:50,y:50},properties)
  g.sample=()=>false
  const enemy=(x,y)=>g.add(1,'minion',{x,y},20000,1,1)
  const v=enemy(53,54)
  if(id===169){enemy(55,49);enemy(49,55)}
  g.attack(u,v)
  Object.assign(u,{x:51,y:49,face:{x:-1,y:0}})
  Object.assign(v,{x:45,y:50})
  return {g,u,v}
}

function check(point,u,[,,forward,side,height]){
  assert.ok(Math.abs(point.x-u.x-.6*forward-.8*side)<1e-8)
  assert.ok(Math.abs(point.y-u.y-.8*forward+.6*side)<1e-8)
  assert.equal(point.height,height+.08)
}

test('a moving caster releases every shot along the held pose before tracking moving targets',()=>{
  for(const [id,props,n] of [[169,{multi:5,chastise:3,chastiseUntil:5},3],
                              [174,{nextBolt:2},2],[152,{hits:2},3],[112,{},1]]){
    const {g,u}=attack(id,props)
    assert.equal(g.shots.length,n)
    for(const shot of g.shots){
      if(id===174&&!shot.dryad||id===152&&shot.offset===-1){
        assert.equal(shot.launch,null)
        check({...rangedPoint(shot),height:shot.height},{x:50,y:50},id===174?launches[174][3]:launches[152][2])
        continue
      }
      const {origin,at}=shot.launch
      assert.equal(releaseRanged(shot,at,1/30),0)
      check({...rangedPoint(shot),height:shot.height},u,origin)
      assert.equal(shot.distance,Math.hypot(shot.v.x-shot.x,shot.v.y-shot.y))
    }
  }
})

test('both Devara stances anchor projectile attacks at the posed hand and track the far endpoint',()=>{
  for(const legacyUntil of [0,2]){
    const {g,u,v}=attack(537,{legacyUntil,thunderHit:legacyUntil})
    const {at,hand}=u.thunderWindup
    g.time=at
    advanceThunderAttack(g,u)
    const bolt=g.shots.find(s=>s.thunder)
    check({...rangedPoint(bolt),height:bolt.height},u,hand)
    assert.equal(bolt.v,v)
  }
})
