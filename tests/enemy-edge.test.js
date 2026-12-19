import test from 'node:test'
import assert from 'node:assert/strict'
import {edgeSlots,edgeEnemies} from '../web/enemy-edge.js'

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
