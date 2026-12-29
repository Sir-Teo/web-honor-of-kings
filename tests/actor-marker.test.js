import test from 'node:test'
import assert from 'node:assert/strict'
import {portraitPointer} from '../web/aim-marker.js'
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

test('only an allied loading icon can move beside a player standing over its center',()=>{
  const player={left:360.21,right:381.1,top:121.55,bottom:149.41}
  const home={x:370,y:141.67,r:12.33}
  const project=(blocks,check)=>soldierMarker(home.x,home.y,home.r,[player,...blocks],740,320,check,player)
  const a=project([])
  assert.ok(a.x+a.r<player.left&&home.x-a.x<=2*home.r)
  const hud={left:301,right:359,top:113,bottom:200}
  const b=project([hud])
  assert.ok(b.x-b.r>player.right&&b.x-home.x<=2*home.r)
  assert.deepEqual(project([hud,{...hud,left:382,right:450}]),home)
  assert.deepEqual(project([],()=>true),home)
  assert.deepEqual(soldierMarker(home.x,home.y,home.r,[player],740,320),home)
})

test('a covered Sweep contact points back at the hidden impact without taking a portrait or Cancel slot',()=>{
  const face={left:281,right:314,top:209,bottom:242,enemyPortrait:true}
  const cancel={left:197,right:257,top:238,bottom:298}
  const taken=[face,cancel],before=structuredClone(taken)
  const x=306,y=227,p=portraitPointer(x,y,320,568,taken)
  assert.ok(p.right<face.left&&p.left>cancel.right)
  const cx=(p.left+p.right)/2,cy=(p.top+p.bottom)/2
  assert.equal(p.angle,Math.atan2(y-cy,x-cx))
  assert.deepEqual(taken,before)
  const blocked=[...taken,p,{left:254,right:320,top:147,bottom:205}]
  const next=portraitPointer(x,y,320,568,blocked)
  assert.ok(next.top>face.bottom)
  assert.ok(next.left>cancel.right)
  assert.equal(portraitPointer(x,y,320,568,[face,{left:0,right:320,top:0,bottom:568}]),undefined)
})

test('clear contacts, a hidden portrait or an ordinary HUD panel need no extra pointer',()=>{
  const face={left:281,right:314,top:209,bottom:242,enemyPortrait:true}
  assert.equal(portraitPointer(218,231,320,568,[face]),undefined)
  assert.equal(portraitPointer(497,165,844,390,[face]),undefined)
  assert.equal(portraitPointer(298,226,320,568,[]),undefined)
  assert.equal(portraitPointer(298,226,320,568,[{...face,enemyPortrait:false}]),undefined)
})
