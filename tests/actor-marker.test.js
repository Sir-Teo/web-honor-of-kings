import test from 'node:test'
import assert from 'node:assert/strict'
import {soldierMarker,soldierObstacles} from '../web/actor-marker.js'
import {unitBar,placeUnitBars} from '../web/unit-bars.js'

test('temporary warrior icons clear the real HP tracks without moving their tap targets',()=>{
  const game={player:{team:0},time:60,settings:{}},x=394.67,r=12.33
  const bounds={left:304.13,right:412.88,top:92.67,bottom:124.67}
  const hero={x:370,y:102.67,primary:true,clearResource:true,heroScale:82.22/186,bounds,
    body:{left:360.21,right:381.11,top:121.55,bottom:149.41}}
  const units=[[x,91.93,1],[x,63.51,0],[419.33,117.97,1]].map(([px,y,team])=>
    unitBar(game,{kind:'minion',team,hp:600,max:600,x:51,y:46},px,y,82.22/186,82.22))
  const occupied=[bounds]
  placeUnitBars(units,occupied,740,320)
  const before=structuredClone(occupied)
  const fixed=soldierObstacles([hero],units,occupied,[])
  const ally=soldierMarker(x,87.2,r,fixed,740,320)
  assert.ok(ally.y-ally.r>67&&ally.y+ally.r<92)
  const enemy=soldierMarker(x,115.62,r,fixed,740,320,()=>true)
  assert.ok(enemy.y-enemy.r>116)
  assert.ok(Math.hypot(x-enemy.x,115.62-enemy.y)<=r)
  const lifted={left:403.86,right:434.80,top:79.5,bottom:84}
  const tucked=soldierMarker(x,87.75,r,[...fixed,lifted],740,320)
  assert.ok(tucked.y-tucked.r>67&&tucked.y+tucked.r<92&&tucked.x+tucked.r<lifted.left)
  assert.deepEqual(occupied,before)
})

test('an icon stays anchored if another body would win the tap or the HUD blocks both exits',()=>{
  const home={x:100,y:100,r:12}
  const place=(boxes,accept)=>soldierMarker(100,100,12,boxes,740,320,accept)
  const bar={left:70,right:130,top:78,bottom:99}
  assert.deepEqual(place([]),home)
  assert.deepEqual(place([bar],()=>false),home)
  assert.deepEqual(place([bar,{...bar,top:110,bottom:130}]),home)
  assert.ok(place([bar]).y>100)
})
