import test from 'node:test'
import assert from 'node:assert/strict'
import {frameMotion} from '../web/frame-motion.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {rangedRise} from '../web/ranged.js'

const tick=1/30
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
function scene(id=109){
  const g=new Match(heroes.find(h=>h.id===id)),u=g.player
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.sample=()=>false
  Object.assign(u,{x:50,y:50})
  const v=g.add(1,'minion',{x:58,y:50},20000,1,1)
  const hidden=new Set(),view=frameMotion(g,hidden)
  function step(){
    view.capture()
    g.tick(tick)
  }
  function draw(f,enabled=true,visible=()=>true){
    view.prepare(tick*f,enabled)
    view.project(visible)
    return view.flight.shots
  }
  return {g,u,v,view,step,draw,hidden}
}

test('all nine ranged heroes release on the combat clock and reach the next shot position in four equal substeps',()=>{
  for(const id of [142,169,174,106,109,152,112,184,118]){
    const {g,u,v,draw,step,view}=scene(id)
    g.attack(u,v)
    const s=g.shots[0]
    for(let i=0;i<30&&s.launch;i++){
      assert.equal(draw(.75).length,0)
      step()
    }
    assert.ok(!s.launch&&!s.done)
    const [x,y,z,d]=[s.x,s.y,s.height,s.travel],hp=v.hp
    const distance=Math.hypot(v.x-x,v.y-y)
    assert.ok(distance>s.speed*tick)
    const rise=rangedRise(s)
    for(let j=0;j<4;j++){
      const dt=j/120
      const [p]=draw(j/4)
      const f=s.speed*dt/distance
      close(view.flight.time,g.time+dt)
      close(p.x,x+(v.x-x)*f)
      close(p.y,y+(v.y-y)*f)
      close(p.height,z+rise*f)
      close(p.travel,d+s.speed*dt)
      assert.deepEqual([s.x,s.y,s.height,s.travel,v.hp],[x,y,z,d,hp])
    }
    step()
    close(s.travel,d+s.speed*tick)
    close(s.x,x+(v.x-x)*s.speed*tick/distance)
    close(s.height,z+rise*s.speed*tick/distance)
  }
})

test('a moving target receives the same hit and damage at 30, 60, 90 and 120 Hz',()=>{
  function replay(rate){
    const {g,u,v,draw,step}=scene(169)
    g.attack(u,v)
    const s=g.shots[0],trace=[]
    for(let i=0;i<35&&!s.done;i++){
      v.y+=i<8?.15:-.1
      step()
      const distance=Math.hypot(v.x-s.x,v.y-s.y)
      for(let j=0;j<rate/30;j++){
        const [p]=draw(j*30/rate)
        if(s.done||s.launch){assert.equal(p,undefined);continue}
        const remaining=distance-Math.min(distance,s.speed*tick)*j*30/rate
        close(Math.hypot(v.x-p.x,v.y-p.y),remaining)
        assert.ok(remaining>0)
      }
      trace.push([s.x,s.y,s.height,v.hp,s.done,g.time])
    }
    assert.ok(s.done&&v.hp<20000)
    return trace
  }
  const actual=replay(0)
  for(const hz of [30,60,90,120])assert.deepEqual(replay(hz),actual)
})

test('tower and lane bolts finish short flights on the damage tick and do not reappear',()=>{
  for(const kind of ['tower','minion','fountain']){
    const {g,v,step,draw}=scene()
    const u=g.add(0,kind,{x:56.75,y:50},2000,100,7)
    const s={u,v,life:v.life,x:u.x,y:u.y,speed:30,damage:100}
    if(kind==='minion')Object.assign(s,{laneType:'archer',release:0,flightDistance:1.25})
    g.shots.push(s)
    step()
    assert.equal(s.x,57.75)
    for(let i=0;i<4;i++){
      close(draw(i/4)[0].x,57.75+i/16)
      assert.equal(v.hp,20000)
    }
    step()
    assert.ok(v.hp<20000)
    assert.equal(draw(.25).length,0)
  }
})

test('windups, concealed targets, fog, low graphics and frozen clocks cannot reveal a future trajectory',()=>{
  const {g,u,v,hidden,step,draw,view}=scene()
  step()
  const s={u,v,life:v.life,x:51,y:50,speed:30,damage:100}
  g.shots.push(s)
  u.windup=s
  assert.equal(draw(.5).length,0)
  u.windup=null
  s.meleeAt=1
  assert.equal(draw(.5).length,0)
  delete s.meleeAt
  assert.equal(draw(.5,true,()=>false).length,0)
  hidden.add(v)
  assert.equal(draw(.5)[0],s)
  hidden.clear()
  assert.equal(draw(.5,false)[0],s)
  close(draw(.5)[0].x,51.5)
  s.x=110
  assert.equal(draw(.5).length,0)
  s.x=51
  view.capture()
  assert.equal(draw(.5)[0],s)
})
