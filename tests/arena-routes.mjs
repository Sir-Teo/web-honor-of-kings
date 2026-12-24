import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {open} from '../web/nav.js'
import {planStops,travelSeconds,routeDefenses} from '../web/map-route.js'
import {enemyRanges} from '../web/tower-route.js'
import {crossesRing} from '../web/ground-route.js'

// Walk real map orders at the browser cadence and two other step sizes.
// Include both directions because corner entry and exit are asymmetric.
const g=new Match(heroes[0]),p=g.player
const stops=[...g.camps,...g.defenses,...g.bosses,g.sprite,g.falcon]
if(process.argv.includes('--avoid')){
  for(const team of [0,1])checkDetours(team)
}else for(const hz of [30,60,20]){
  let routes=0,elapsed=0
  for(const a of stops)for(const b of stops){
    if(a===b)continue
    Object.assign(p,{x:a.x,y:a.y,route:null})
    const start=p.runDistance||0
    g.order(b)
    assert.ok(g.input.order)
    for(let tick=0;g.input.order&&tick<hz*30;tick++){
      g.followOrder(1/hz)
      assert.ok(open(p.x,p.y))
      elapsed++
    }
    assert.ok(!g.input.order&&dist(p,b)<=1e-7,
      `${hz} Hz from (${a.x},${a.y}) to (${b.x},${b.y}) stopped at (${p.x},${p.y})`)
    const walked=p.runDistance-start
    // A pursuit of a stationary point should cover the same ground as
    // the order, with every tick except arrival spent at full speed.
    Object.assign(p,{x:a.x,y:a.y,route:null,runDistance:0})
    const stride=g.walkSpeed(p)/hz
    for(let tick=0;dist(p,b)>1e-7&&tick<hz*30;tick++){
      const before=p.runDistance
      g.walkTo(p,b,1/hz)
      assert.ok(open(p.x,p.y))
      if(dist(p,b)>1e-7)assert.ok(Math.abs(p.runDistance-before-stride)<1e-7)
      else assert.ok(p.runDistance-before<=stride+1e-7)
    }
    assert.ok(dist(p,b)<=1e-7)
    assert.ok(Math.abs(p.runDistance-walked)<1e-7)
    routes++
  }
  console.log(hz,'Hz',routes,'arrivals, mean travel time',(elapsed/hz/routes).toFixed(3),'s')
}

function checkDetours(team){
  const g=new Match(heroes[0]),p=g.player
  p.team=team
  const rings=enemyRanges(g)
  const outside=stops.filter(s=>rings.every(d=>dist(s,d)>d.range))
  // One tick can contain more than one segment. Check each actual step,
  // including the last few millimeters on either side of a corner.
  const walk=g.walk.bind(g)
  g.walk=(u,...args)=>{
    const from={x:u.x,y:u.y},left=walk(u,...args)
    assert.ok(open(u.x,u.y))
    for(const d of rings)assert.ok(!crossesRing(from,u,d))
    return left
  }
  let routes=0,detours=0
  for(const a of outside)for(const b of outside){
    if(a===b)continue
    Object.assign(p,{x:a.x,y:a.y})
    if(routeDefenses(g,planStops(g,[b],false,false)).length)detours++
    const plan=planStops(g,[b],false,false,true)
    assert.ok(plan,`Missing route from (${a.x},${a.y}) to (${b.x},${b.y})`)
    assert.deepEqual(routeDefenses(g,plan),[])
    const estimate=travelSeconds(g,plan,false)
    for(const hz of [20,30,60]){
      Object.assign(p,{x:a.x,y:a.y})
      g.orderStops(structuredClone(plan.stops),false)
      let tick=0
      while(g.input.order&&tick<60*hz){
        g.followOrder(1/hz)
        tick++
      }
      assert.ok(!g.input.order&&dist(p,b)<=1e-7)
      assert.ok(Math.abs(tick/hz-estimate)<=1/hz+1e-7)
      routes++
    }
  }
  assert.ok(detours>0)
  console.log('Team',team,routes,'arrivals outside enemy range including',detours,'detours at each step size')
}
