import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {clearLine,open,routeLength} from '../web/nav.js'
import {groundRoute,crossesRing,approachLength} from '../web/ground-route.js'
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

test('a retreat at the Farm Lane bank routes around the tower instead of pinning the bot to its rim',async()=>{
  const {retreatPoint}=await import('../web/bot-combat.js')
  const g=new Match(heroes[0]),u=g.heroes.find(h=>h.team===0&&h.hero.lane==='Roaming')
  const tower=team=>g.defenses.find(t=>t.team===team&&t.lane===2&&t.tier===3)
  const enemy=tower(1),goal=tower(0)
  Object.assign(u,{x:86.4,y:72.6})
  const start={x:u.x,y:u.y}
  const ordinary=groundRoute(u,goal)
  const first=retreatPoint(g,u,goal)
  assert.ok(u.retreatPath&&first!==goal)
  const path=u.retreatPath.path.slice()
  let from=start
  for(const p of path.reverse()){
    assert.ok(clearLine(from,p))
    assert.ok(!crossesRing(from,p,enemy))
    from=p
  }
  assert.equal(dist(from,goal),0)
  for(let i=0;i<360&&dist(u,goal)>.01;i++){
    g.time+=1/30
    g.walkTo(u,retreatPoint(g,u,goal),1/30,true)
    assert.ok(dist(u,enemy)>enemy.range)
  }
  assert.ok(dist(u,goal)<.01)
  // The detour never changes a manual order through the same stretch.
  assert.deepEqual(groundRoute(start,goal),ordinary)
})

test('changes to tower cover and retreat orders discard a cached detour immediately',async()=>{
  const {retreatPoint}=await import('../web/bot-combat.js')
  for(const mode of ['destroyed','stunned','covered','new goal']){
    const g=new Match(heroes[0]),u=g.player
    const tower=team=>g.defenses.find(t=>t.team===team&&t.lane===2&&t.tier===3)
    const d=tower(1),goal=tower(0)
    Object.assign(u,{x:86.4,y:72.6})
    assert.notEqual(retreatPoint(g,u,goal),goal)
    if(mode==='destroyed')d.hp=0
    if(mode==='stunned')d.stun=3
    if(mode==='covered')g.add(0,'minion',d,500,10,2)
    const to=mode==='new goal'?{x:85,y:72}:goal
    assert.equal(retreatPoint(g,u,to),to)
    assert.equal(u.retreatPath,null)
  }
})

test('pursuit stops on the near bank when an attack can already cross the wall',()=>{
  const g=new Match(heroes[0]),u=g.player
  Object.assign(u,{x:51,y:78})
  const enemy={x:58,y:80}
  assert.ok(!clearLine(u,enemy))
  const gap=dist(u,enemy)-4
  assert.ok(Math.abs(approachLength(u,enemy,4)-gap)<1e-7)
  assert.equal(approachLength(u,enemy,8),0)
  g.walkTo(u,enemy,2,true,4)
  assert.ok(Math.abs(dist(u,enemy)-4)<1e-6)
  assert.ok(Math.abs(dist(u,{x:51,y:78})-gap)<1e-6)
})

test('the approach estimate charges for bends and excludes the final attack reach',()=>{
  const a={x:53.509,y:78.379},b={x:79.159,y:85.342}
  const walk=approachLength(a,b,4)
  assert.ok(walk>27&&walk<29)
  assert.ok(walk<routeLength(a,b))
  assert.equal(approachLength({x:50,y:50},{x:57,y:50},.5),Infinity)
})
