import test from 'node:test'
import assert from 'node:assert/strict'
import {edgeSlots,edgeEnemies,edgeIntro} from '../web/enemy-edge.js'

test('the 22-frame entrance follows each portrait across HUD moves and pauses',()=>{
  const intro=edgeIntro(),a={},b={}
  const frames=(time,units,reduced=false)=>intro(units.map(u=>({u})),time,reduced).map(s=>s.frame)
  assert.deepEqual(frames(50,[a]),[0])
  assert.deepEqual(frames(50.2,[b,a]),[0,12])
  assert.deepEqual(frames(50.2,[a,b]),[12,0])
  assert.deepEqual(frames(50.35,[a,b]),[21,9])
  assert.deepEqual(frames(50+22/60,[a,b]),[-1,10])
  assert.deepEqual(frames(50.4,[a]),[-1])
  assert.deepEqual(frames(50.5,[a,b]),[-1,0])
  assert.deepEqual(frames(50.6,[a,b],true),[-1,-1])
  assert.deepEqual(frames(49,[a,b]),[0,0])
  assert.deepEqual(frames(49.2,[]),[])
  assert.deepEqual(frames(49.3,[a]),[0])
})

test('clustered enemies share a screen edge without covering controls or one another',()=>{
  const group=Array.from({length:5},(_,u)=>({x:360,y:280,u}))
  const slots=edgeSlots(group,320,568,19,[{left:240,right:320,top:220,bottom:300}])
  assert.equal(slots.length,5)
  for(const a of slots){
    assert.ok(a.x<=301&&a.x>=19&&a.y>=19&&a.y<=549)
    assert.ok(a.y<=201||a.y>=319)
    assert.ok(Math.sin(a.angle)>0)
    for(const b of slots)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=38)
  }
})

test('only nearby visible enemies outside the camera qualify, nearest first',()=>{
  const player={x:0,y:0,hp:1,team:0}
  const [near,far,hidden,on,distant]=[12,21,15,6,24].map(x=>({x,y:0,team:1}))
  const game={player,heroes:[player,far,hidden,distant,near,on,{...near,team:0}],input:{},settings:{}}
  const find=()=>edgeEnemies(game,new Set([hidden]),u=>[u.x*10,50],100,100).map(p=>p.u)
  assert.deepEqual(find(),[near,far])
  game.input.camera={x:10,y:20}
  assert.deepEqual(find(),[])
  game.input.camera=null
  game.settings.edgeAlerts=false
  assert.deepEqual(find(),[])
  game.settings.edgeAlerts=true
  player.hp=0
  assert.deepEqual(find(),[])
})

test('a visible lock gets the first edge slot and clears immediately on loss of vision',()=>{
  const player={x:0,y:0,hp:1,team:0}
  const [near,far,lock]=[10,12,15].map(x=>({x,y:0,team:1}))
  const game={player,heroes:[player,far,near,lock],input:{},settings:{}}
  const find=(hidden,selected)=>edgeEnemies(game,new Set(hidden),()=>[400,105],320,210,selected)
  const points=find([],lock)
  assert.deepEqual(points.map(p=>p.u),[lock,near,far])
  const [slot]=edgeSlots(points,320,210,19,[])
  assert.equal(slot.u,lock)
  assert.equal(slot.locked,true)
  assert.deepEqual(find([lock],lock).map(p=>p.u),[near,far])
  assert.ok(find([],null).every(p=>!p.locked))
})

test('asymmetric cutouts leave each edge arrow inside the safe area and pointing to its enemy',()=>{
  const points=[[-25,142],[620,156],[312,-50],[323,410]].map(([x,y],u)=>({x,y,u}))
  const hud={left:502,top:116,right:540,bottom:198}
  for(const left of [0,48]){
    const safe={left,top:16,right:520+left,bottom:296}
    const slots=edgeSlots(points,568,320,19,[hud],safe)
    assert.equal(slots.length,4)
    for(const {x,y,u,r,angle} of slots){
      assert.ok(x-r>=safe.left&&x+r<=safe.right&&y-r>=safe.top&&y+r<=safe.bottom)
      assert.ok(x+r<=hud.left||x-r>=hud.right||y+r<=hud.top||y-r>=hud.bottom)
      assert.equal(angle,Math.atan2(points[u].x-x,y-points[u].y))
    }
  }
})
