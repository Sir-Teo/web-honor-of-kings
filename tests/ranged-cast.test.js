import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {castPose,rangedCast} from '../web/cast-motion.js'
import {runSeconds} from '../web/locomotion.js'

function cast(id,i,aim={x:1,y:0}){
  const g=new Match(heroes.find(h=>h.id===id))
  g.bot=()=>{}
  const u=g.player
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],level:4})
  Object.assign(g.heroes[5],{x:56,y:50})
  assert.ok(g.cast(u,i,aim),id+' slot '+i)
  const name=u.action
  const load=key=>JSON.parse(readFileSync(new URL('../web/assets/'+id+'-'+key.toLowerCase()+'.json',import.meta.url)))
  const clip=load(name)
  const m={clips:{Spell1:load('Spell1'),[name]:clip}}
  const pose=(t,reduced=false)=>castPose(u,m,t<u.busy?u.action:u.moving?'Run':'Idle',t,reduced)
  return {g,u,clip,pose}
}

test('all 24 ordinary or sustained casts sample the APK clock through recovery without extending busy',()=>{
  let count=0
  for(const {id} of heroes)for(let i=0;i<3;i++){
    if(!rangedCast(id,i))continue
    const {u,clip,pose}=cast(id,i)
    const length=(clip.rows.length-1)/clip.rate
    const duration=u.castMotion.duration||length
    assert.equal(u.busy,.65)
    assert.ok(duration>u.busy)
    assert.ok(u.castMotion.duration||length<=63/30)
    assert.equal(pose(.66).name,u.action)
    assert.ok(Math.abs(pose(duration/2).elapsed-length/2)<1e-6)
    assert.equal(pose(duration-.08).base,'Idle')
    assert.equal(pose(duration),undefined)
    count++
  }
  assert.equal(count,24)
})

test('walking during the fan throw preserves the release bearing then hands off to the current stride',()=>{
  const {u,g,pose}=cast(106,0)
  g.input.move={x:0,y:-1}
  for(let n=0;n<4;n++)g.tick(.1)
  assert.ok(u.y<50&&u.fan.dx===1&&u.fan.x!=null)
  assert.equal(pose(g.time).yaw,Math.PI/2)
  g.tick(.1);g.tick(.08)
  const midway=pose(g.time)
  assert.ok(Math.abs(midway.weight-.5)<1e-6)
  assert.ok(Math.abs(midway.yaw-3*Math.PI/4)<1e-6)
  assert.equal(midway.baseTime,runSeconds(u))
  assert.equal(pose(g.time,true).name,'Run')
  g.input.move={x:0,y:0}
  g.tick(.1)
  assert.equal(pose(g.time),undefined)
  assert.equal(u.castMotion,null)
})

test('songs keep playing while moving, storm yields to a step, combat can interrupt both',()=>{
  for(const [id,i,duration] of [[184,0,3],[184,2,5],[152,2,5]]){
    const {u,g,pose}=cast(id,i)
    assert.equal(u.castMotion.duration,duration)
    g.input.move={x:0,y:-1}
    for(let n=0;n<10;n++)g.tick(.1)
    assert.equal(!!pose(g.time),id===184)
    g.attack(u,g.heroes[5])
    assert.ok(u.action.startsWith('Atk'))
    assert.equal(pose(g.time),undefined)
  }
})

test('a new cast replaces a tail, and control or recall cannot replay an interrupted cast',()=>{
  for(const prop of ['stun','recall','moonUntil','hp']){
    const {u,g,pose}=cast(152,2)
    g.tick(.8)
    assert.equal(pose(g.time).name,'Spell3')
    assert.ok(g.cast(u,0))
    assert.equal(pose(g.time).name,'Spell1')
    u[prop]=prop==='hp'?0:2
    g.tick(.1)
    assert.equal(u.castMotion,null)
  }
})

test('charm faces its chosen hero and steerable abilities keep their own pose clocks',()=>{
  const {pose}=cast(109,1,{x:0,y:-1})
  assert.equal(pose(.05).yaw,Math.PI/2)
  for(const [id,i] of [[142,2],[153,2],[169,0]])assert.equal(cast(id,i).u.castMotion,null)
})
