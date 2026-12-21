import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {clearLine,open,routeLength} from '../web/nav.js'
import {groundRoute} from '../web/ground-route.js'
import {turns} from '../web/assets/terrain/turns.js'

test('every cached corner link on PVP_16 is traversable in both directions',()=>{
  const points=turns.map(([x,y])=>({x,y}))
  for(const [i,row] of turns.entries()){
    const a=points[i]
    assert.ok(open(a.x,a.y))
    for(const index of row.slice(2)){
      const b=points[index]
      assert.ok(index<i&&clearLine(a,b)&&clearLine(b,a))
    }
  }
})

test('ground orders can use the far end of a wall instead of following a long jungle detour',()=>{
  const g=new Match(heroes[0]),u=g.player
  const lizard=g.camps.find(c=>c.buff==='lizard'&&c.x>80)
  const high=g.defenses.find(t=>t.lane===2&&t.tier===1&&t.team===0)
  for(const [from,to] of [[lizard,high],[high,lizard]]){
    Object.assign(u,{x:from.x,y:from.y,runDistance:0})
    g.order(to)
    assert.ok(routeLength(from,to)>90)
    for(let i=0;g.input.order&&i<600;i++)g.followOrder(1/30)
    assert.equal(g.input.order,null)
    assert.ok(dist(to,u)<1e-7)
    assert.ok(u.runDistance>=dist(from,to)&&u.runDistance<73)
  }
})

test('the chosen path never exceeds the original corridor and keeps visible legs',()=>{
  const g=new Match(heroes[0])
  for(const a of g.camps)for(const b of g.defenses){
    const path=groundRoute(a,b)
    let last=a,d=0
    for(const p of path.reverse()){
      assert.ok(clearLine(last,p))
      d+=dist(last,p)
      last=p
    }
    assert.equal(dist(last,b),0)
    assert.ok(d<=routeLength(a,b)+1e-7)
  }
  assert.deepEqual(groundRoute({x:50,y:50},{x:57,y:50}),[])
})
