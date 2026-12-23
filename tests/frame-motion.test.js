import test from 'node:test'
import assert from 'node:assert/strict'
import {frameMotion} from '../web/frame-motion.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {runSeconds,walkGround} from '../web/locomotion.js'
import {cameraRig} from '../web/camera.js'
import {laneStride} from '../web/waves.js'

const tick=1/30
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} vs ${b}`)
function scene(hidden){
  const g=new Match(heroes[0]),u=g.player
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:45,y:50})
  g.input.move={x:1,y:0}
  return {g,u,view:frameMotion(g,hidden)}
}

test('60, 90 and 120 Hz frame samples follow a real 30 Hz walk without changing its outcome',()=>{
  const states=[]
  for(const rate of [30,60,90,120]){
    const {g,u,view}=scene()
    const camera=cameraRig()
    const samples=[]
    for(let i=0;i<15;i++){
      view.capture()
      g.tick(tick)
      const saved={x:u.x,y:u.y,d:u.runDistance}
      for(let j=0;j<rate/30;j++){
        const stamp=view.prepare(j/rate)
        const p=view.point(u)
        close(stamp,i/30+j/rate)
        close(p.x,45+p.runDistance)
        close(camera.frame(u,g.input,{width:36,height:25},1/rate,false,null,view.point).x,p.x)
        close(runSeconds(u,p.runDistance),p.runDistance*100/u.hero.move)
        assert.equal(view.point(u),p)
        samples.push(p.x)
        assert.deepEqual({x:u.x,y:u.y,d:u.runDistance},saved)
      }
    }
    const stride=(samples.at(-1)-samples[0])/(samples.length-1)
    assert.ok(stride>0)
    for(let j=1;j<samples.length;j++)close(samples[j]-samples[j-1],stride)
    states.push([u.x,u.y,u.runDistance,u.runYaw,u.hp,u.next,g.time])
  }
  for(const state of states)assert.deepEqual(state,states[0])
})

test('a held teammate view follows each displayed stride and leaves manual camera points alone',()=>{
  for(const rate of [60,90,120]){
    const {g,u,view}=scene(),ally=g.heroes[1],rig=cameraRig()
    const viewport={width:36,height:25}
    Object.assign(ally,{x:50,y:55})
    const frame=camera=>rig.frame(u,{camera},viewport,1/rate,false,null,view.point)
    for(let i=0;i<5;i++){
      view.capture()
      g.time+=tick
      walkGround(ally,{x:1,y:0},.12)
      for(let j=0;j<rate/30;j++){
        view.prepare(j/rate)
        const point=frame(ally)
        close(point.x,50+.12*(i+j*30/rate))
        close(point.x,view.point(ally).x)
        close(ally.x,50+.12*(i+1))
        assert.deepEqual(frame({x:40,y:55}),{x:40,y:55})
      }
    }
    view.prepare(0,false)
    close(frame(ally).x,ally.x)
  }
})

test('lane units and spectator follow use the last step while manual camera coordinates stay fixed',()=>{
  const {g,u,view}=scene()
  const minion=g.add(0,'minion',{x:50,y:50},100,1,2)
  Object.assign(minion,{squad:true,lane:1,speed:6})
  const clips={Run:{rows:Array(31),rate:30}}
  for(let i=0;i<4;i++){
    view.capture()
    g.time+=tick
    walkGround(minion,{x:0,y:1},.2)
  }
  view.prepare(tick*.25)
  const p=view.point(minion)
  close(p.y,50.65)
  close(p.runDistance,.65)
  close(laneStride(minion,clips,p.runDistance).seconds,laneStride(minion,clips).seconds*.65/.8)
  const frame=inputs=>cameraRig().frame(u,inputs,{width:10,height:10},.016,false,null,view.point)
  u.hp=0
  close(frame({spectator:minion}).y,50.65)
  close(frame({camera:{x:50,y:40},spectator:minion}).y,40)
})

test('a unit newly revealed by vision does not trace its previously hidden path',()=>{
  const hidden=new Set()
  const {g,u,view}=scene(hidden)
  hidden.add(u)
  view.capture()
  g.tick(tick)
  hidden.clear()
  view.prepare(tick*.5)
  assert.equal(view.point(u),u)
})

test('no interpolation across a respawn, stops, discontinuous movement, missing frames or a frozen clock',()=>{
  for(const change of ['respawn','dead','stop','jump','new','frozen','gap','disabled']){
    const {g,u,view}=scene()
    if(change!=='new')view.capture()
    g.tick(tick)
    if(change==='respawn')u.life++
    if(change==='dead')u.hp=0
    if(change==='stop')u.moving=false
    if(change==='jump')u.x+=.25
    if(change==='frozen')view.capture()
    if(change==='gap')g.time+=tick
    view.prepare(tick*.5,change!=='disabled')
    assert.equal(view.point(u),u,change)
  }
})

test('walking through a target during Whirling Strike produces identical hits with or without extra frames',()=>{
  function run(samples){
    const {g,u,view}=scene(),enemy=g.heroes[5]
    Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
    Object.assign(enemy,{x:52,y:50,hp:5000,max:5000,shield:0,hero:heroes[1]})
    assert.ok(g.cast(u,1))
    const hits=[],trace=[]
    for(let i=0;i<155;i++){
      const hp=enemy.hp
      if(samples)view.capture()
      g.input.move.x=i%30<15?1:-1
      g.tick(tick)
      if(enemy.hp<hp)hits.push(i)
      for(let j=0;j<samples;j++){
        view.prepare(tick*j/samples)
        view.point(u)
        view.point(enemy)
      }
      trace.push([u.x,u.y,u.busy,u.whirlUntil,u.cd[1],enemy.hp])
    }
    assert.equal(hits.length,5)
    return {trace,hits}
  }
  const reference=run(0)
  for(const samples of [1,2,3,4])assert.deepEqual(run(samples),reference)
})

test('Tremor Smash samples the airborne movement between ticks without advancing the match',()=>{
  const g=new Match(heroes.find(h=>h.id===105)),u=g.player
  Object.assign(u,{x:50,y:48,ranks:[1,1,1]})
  g.wave=Infinity;g.bot=g.defend=()=>{}
  const view=frameMotion(g)
  g.cast(u,2,{x:1,y:0,distance:5})
  for(let i=0;i<6;i++){
    view.capture()
    g.tick(tick)
  }
  for(const fraction of [0,.25,.5,.75]){
    view.prepare(tick*fraction)
    close(view.point(u).x,50+tick*fraction*30.303)
    close(u.x,50)
  }
})

test('high-refresh frames hold position and stride until the post-cast part of the tick',()=>{
  const g=new Match(heroes.find(h=>h.id===169)),u=g.player
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.time=60
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],runDistance:3})
  const view=frameMotion(g),north={x:0,y:-1}
  assert.ok(g.cast(u,1,{x:1,y:0,distance:6}))
  g.input.move=north
  for(let i=0;i<7;i++)g.tick(tick)
  view.capture()
  g.tick(tick)
  const end=u.y,speed=g.walkSpeed(u,north)
  close(end,50-speed/60)
  for(const offset of [0,1/120,1/90,1/60,1/45,1/40,tick]){
    const at=view.prepare(offset),p=view.point(u)
    const walked=Math.max(0,at-60.25)*speed
    close(p.y,50-walked)
    close(p.runDistance,3+walked)
    assert.equal(u.y,end)
  }
})
