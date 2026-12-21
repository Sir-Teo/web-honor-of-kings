import test from 'node:test'
import assert from 'node:assert/strict'
import {open,travel,route,routeLength,nearGround,clearLine,waypoint} from '../web/nav.js'
import {triangles,vertices} from '../web/assets/terrain/walk.js'
import {brush} from '../web/vision.js'

test('every playable APK triangle has a route to mid with no blocked segments',()=>{
  assert.equal(vertices.length,980)
  assert.equal(triangles.length,1131)
  const mid={x:50,y:50}
  let count=0
  for(const t of triangles){
    const x=50+t.reduce((s,v)=>s+vertices[v][0],0)/3330
    const y=50-t.reduce((s,v)=>s+vertices[v][1],0)/3330
    if(x<0||y<0||x>=100||y>=100||x+y<12.4)continue
    const start={x,y}
    assert.ok(open(x,y))
    const path=route(start,mid)
    assert.deepEqual(path[0],mid)
    let p=start,walked=0
    for(const q of path.reverse()){
      assert.ok(clearLine(p,q))
      assert.ok(clearLine(q,p))
      walked+=Math.hypot(q.x-p.x,q.y-p.y)
      p=q
    }
    assert.equal(routeLength(start,mid),walked)
    count++
  }
  assert.ok(count>1090)
})

test('all 36 brush patches can be entered from the ground mesh',()=>{
  const reachable=new Set()
  for(let row=0;row<200;row++)for(let col=0;col<200;col++){
    const p={x:(col+.5)/2,y:(row+.5)/2}
    const id=brush(p)
    if(id&&!reachable.has(id)&&open(p.x,p.y)&&route({x:50,y:50},p).length)reachable.add(id)
  }
  assert.equal(reachable.size,36)
})

test('1,000 seeded walks reach direct and wall-adjacent destinations without crossing cliffs',()=>{
  let seed=1001
  const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*100
  const point=()=>{
    let x,y
    do{x=next();y=next()}while(!open(x,y))
    return {x,y}
  }
  for(let run=0;run<1000;run++){
    const u=point(),goal=run%2?point():nearGround(next(),next(),100)
    assert.ok(open(goal.x,goal.y))
    for(let i=0;i<1300;i++){
      const p=waypoint(u,goal),x=u.x,y=u.y
      const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy)
      assert.ok(d>0)
      travel(u,{x:dx/d,y:dy/d},Math.min(.2,d))
      assert.ok(open(u.x,u.y))
      assert.ok(Math.hypot(u.x-x,u.y-y)<=.200001)
      if(Math.hypot(goal.x-u.x,goal.y-u.y)<.001)break
    }
    assert.ok(Math.hypot(goal.x-u.x,goal.y-u.y)<.001,'walk '+run)
  }
})
