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
      close(p.height,z+rise*s.speed*dt/(distance-(s.hitRadius||0)))
      close(p.travel,d+s.speed*dt)
      assert.deepEqual([s.x,s.y,s.height,s.travel,v.hp],[x,y,z,d,hp])
    }
    step()
    close(s.travel,d+s.speed*tick)
    close(s.x,x+(v.x-x)*s.speed*tick/distance)
    close(s.height,z+rise*s.speed*tick/(distance-(s.hitRadius||0)))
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
        const remaining=distance-Math.min(distance-s.hitRadius,s.speed*tick)*j*30/rate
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

test('Burning Sun Arrow and Shark Cannon can cross the camera boundary but only slow before a visible impact',()=>{
  for(const [id,key,slot,front] of [[169,'sunArrows',2,1.75],[112,'rockets',1,2.5]]){
    const {g,u,hidden,step,draw,view}=scene(id)
    const enemy=g.heroes[5]
    Object.assign(u,{ranks:[1,1,1]})
    Object.assign(enemy,{x:75,y:50,hp:10000,max:10000})
    assert.ok(g.cast(u,slot,{x:1,y:0}))
    const drawTicks=id===169?9:6
    for(let i=0;i<drawTicks;i++){
      step()
      draw(.5)
      assert.equal(view.flight[key].length,i===drawTicks-1?1:0)
    }
    step()
    const s=g[key][0],x=s.x
    draw(.5,true,()=>false)
    const p=view.flight[key][0]
    const free=id===169?17.5/60:(20+25/30)/60+12.5/60**2
    close(p.x,x+free)
    close(p.travel,s.travel+free)
    enemy.x=x+front+.4
    draw(.5)
    close(view.flight[key][0].x,x+.2)
    hidden.add(enemy)
    draw(.5)
    close(view.flight[key][0].x,x+free)
    assert.equal(s.x,x)
    assert.equal(enemy.hp,10000)
    step()
    draw(.25)
    assert.equal(g[key].length,0)
    assert.equal(view.flight[key].length,0)
    assert.ok(enemy.hp<10000)
  }
})
