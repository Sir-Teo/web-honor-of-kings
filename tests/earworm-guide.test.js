import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {earwormChain,earwormTarget} from '../web/cai-yan.js'
import {noteGuide} from '../web/note-guide.js'
import {bounceLimit,bounceRadius,chainLifetime,repeatLimit} from '../web/song-timing.js'
import {combatAim} from '../web/bot-combat.js'
import {requestSkill,advanceSkill} from '../web/skill-buffer.js'

const east={x:1,y:0}
function setup(){
  const g=new Match(heroes.find(h=>h.id===184),{target:'absolute',groupAim:true,portraits:true})
  g.bot=g.defend=()=>{}
  g.time=50
  g.wave=Infinity
  const p=Object.assign(g.player,{x:41,y:50,ranks:[1,1,1],level:4})
  const a=Object.assign(g.heroes[5],{x:51,y:50,hp:6000,max:10000,exposed:100})
  const b=Object.assign(g.heroes[6],{x:48,y:54,hp:9000,max:10000,exposed:100})
  const add=(x,y=50)=>g.add(1,'minion',{x,y},6000,0,0)
  const front=add(44),back=add(45)
  const trace=(aim=east)=>earwormChain(g,p,aim)
  const tap=()=>g.resolveCast(p,1).v
  function fire(aim){
    const contacts=[],effect=g.effect.bind(g)
    g.effect=(kind,u,...args)=>{
      const fx=effect(kind,u,...args)
      if(kind==='earworm')contacts.push({target:u,fx})
      return fx
    }
    const start=g.time
    assert.ok(g.cast(p,1,aim))
    for(let i=0;i<185;i++)g.tick(1/30)
    return contacts.map(({target,fx})=>({target,at:fx.start-start}))
  }
  return {g,p,a,b,front,back,add,trace,tap,fire}
}

test('the six preview visits match stationary impacts and exact contact times, including repeat pairs',()=>{
  const {a,b,front,back,trace,fire}=setup()
  const path=trace()
  assert.equal(path.length,bounceLimit)
  const order=[front,back,front,back,b,a]
  const {links,marks}=noteGuide(path)
  assert.equal(links.length,3)
  assert.deepEqual(marks.map(m=>m.steps),[[1,3],[2,4],[5],[6]])
  assert.ok(marks.every(m=>m.steps.length<=repeatLimit))
  const actual=fire(east)
  assert.equal(actual.length,bounceLimit)
  for(const [i,entry] of path.entries()){
    assert.equal(entry.target,order[i])
    assert.equal(actual[i].target,entry.target)
    assert.ok(Math.abs(actual[i].at-entry.at)<1e-6)
  }
})

test('group aim reaches the same priority hero earlier through a different first target',()=>{
  const {g,p,a,b,trace,tap,fire}=setup()
  const aim=tap()
  assert.equal(g.resolveCast(p,1).target,a)
  assert.equal(earwormTarget(g,p,aim),b)
  assert.ok(trace(aim)[1].at<trace()[5].at)
  const actual=fire()
  assert.equal(actual[0].target,b)
  assert.equal(actual[1].target,a)
})

test('manual drags, portrait choices, target locks, nearest minion and disabled assistance stay exact',()=>{
  const {g,p,a,front,tap}=setup()
  g.settings.groupAim=false
  assert.equal(tap().y,0)
  g.settings.groupAim=true
  assert.equal(g.resolveCast(p,1,east).v,east)
  assert.equal(g.resolveCast(p,1,null,a).v.y,0)
  g.lockHero(a)
  assert.equal(tap().y,0)
  g.input.lock=null
  g.settings.target='near'
  assert.equal(g.resolveCast(p,1).target,front)
  assert.equal(tap().y,0)
  assert.equal(g.notes.length,0)
})

test('a clear shot stays centered, and a partial obstruction can be cleared inside the real contact box',()=>{
  const {g,p,a,b,front,back,tap,trace,fire}=setup()
  b.hp=front.hp=0
  back.y=53
  assert.equal(tap().y,0)
  back.y=51.1
  assert.equal(trace()[0].target,back)
  const aim=tap()
  assert.ok(aim.y<0)
  assert.equal(earwormTarget(g,p,aim),a)
  assert.equal(fire()[0].target,a)
})

test('fog removes every predicted leg through that unit without changing real collisions',()=>{
  const {g,p,a,b,trace,tap,fire}=setup()
  b.hiddenUntil=100
  assert.equal(tap().y,0)
  const path=trace()
  assert.ok(!path.some(c=>c.target===b))
  assert.equal(path[4].target,a)
  assert.equal(g.notes.length,0)
  assert.equal(p.cd[1],0)
  const actual=fire(east)
  assert.equal(actual[4].target,b)
})

test('the guide stops at an active shroud and never consumes the block or starts a throw',()=>{
  const {g,front,trace,fire}=setup()
  front.shroud=55
  front.ranks=[1,1,1]
  const path=trace()
  assert.equal(path.length,1)
  assert.equal(path[0].blocked,true)
  assert.equal(front.shroud,55)
  assert.equal(g.notes.length,0)
  assert.equal(fire(east).length,0)
  assert.equal(front.shroud,0)
})

test('six-unit boundary, time limit and ties use the same rules as live notes',()=>{
  const {g,p,a,b,front,back,add,trace}=setup()
  a.hp=b.hp=back.hp=0
  const one=add(front.x+bounceRadius),two=add(one.x,one.y+bounceRadius)
  add(front.x,front.y+bounceRadius)
  const far=add(front.x-bounceRadius-.01)
  g.concealed=()=>false
  const path=trace()
  assert.equal(path[1].target,one)
  assert.equal(path[4].target,two)
  assert.ok(path.at(-1).at-path[0].at<=chainLifetime)
  assert.equal(path.length,5)
  assert.ok(!path.some(c=>c.target===far))
  assert.deepEqual(earwormChain(g,p,{x:0,y:-1}),[])
})

test('buffered taps recheck visibility on release, while bot aim preserves moving leads and Easy difficulty',()=>{
  const {g,p,a,b}=setup()
  assert.ok(combatAim(g,p,a,1,10).y>0)
  a.observed={at:g.time,life:a.life,x:a.x,y:a.y,dx:0,dy:-1,speed:2}
  assert.ok(combatAim(g,p,a,1,10).y<0)
  a.observed=null
  g.player=a
  g.difficulty='Easy'
  assert.equal(combatAim(g,p,a,1,10).y,0)
  g.player=p
  p.stun=g.time+.1
  assert.ok(requestSkill(g,1))
  b.hiddenUntil=100
  g.time+=.11
  advanceSkill(g)
  assert.equal(g.notes[0].dy,0)
})

test('a lethal opener still bounces but cannot return to the defeated minion',()=>{
  const {front,back,trace,fire}=setup()
  front.hp=270
  const predicted=trace()
  assert.equal(front.hp,270)
  assert.equal(predicted[0].target,front)
  assert.equal(predicted[1].target,back)
  assert.equal(predicted.filter(c=>c.target===front).length,1)
  const actual=fire(east)
  assert.equal(front.hp,0)
  assert.equal(actual.length,predicted.length)
  for(const [i,hit] of actual.entries())assert.equal(hit.target,predicted[i].target)
})

test('a minion surviving the opener can be hit twice even with one HP left',()=>{
  const {front,trace,fire}=setup()
  front.hp=271
  assert.equal(trace().filter(c=>c.target===front).length,2)
  assert.equal(fire(east).filter(c=>c.target===front).length,2)
})

test('a visible minion can carry the note to a distant hero without extending the launch box',()=>{
  const {g,p,a,b,front,back,tap,trace,fire}=setup()
  front.hp=b.hp=0
  Object.assign(a,{x:54,revealed:100})
  Object.assign(back,{x:50,y:52})
  assert.equal(earwormTarget(g,p,east),undefined)
  assert.equal(g.resolveCast(p,1).target,a)
  assert.ok(tap().y>0)
  const aim=combatAim(g,p,a,1,13)
  assert.equal(trace(aim)[0].target,back)
  assert.equal(trace(aim)[1].target,a)
  assert.equal(fire()[1].target,a)
})

test('an out-of-range bot holds the cooldown when its only bridge is hidden or beyond jump range',()=>{
  const {g,p,a,b,front,back}=setup()
  front.hp=0
  Object.assign(a,{x:54,revealed:100})
  Object.assign(b,{x:50,y:53.5,hiddenUntil:100})
  assert.equal(g.resolveCast(p,1).target,back)
  assert.equal(combatAim(g,p,a,1,13),null)
  b.hiddenUntil=0
  assert.ok(combatAim(g,p,a,1,13))
  g.settings.groupAim=false
  assert.equal(g.resolveCast(p,1).target,b)
  g.player=a
  g.difficulty='Easy'
  assert.equal(combatAim(g,p,a,1,13),null)
})

test('a return KO keeps both visit numbers, but a protected soldier remains available to bounce',()=>{
  for(const hp of [270,271,338]){
    const {front,trace,fire}=setup()
    front.hp=hp
    const path=trace(),mark=noteGuide(path).marks[0]
    assert.deepEqual(mark.steps,hp===270?[1]:[1,3])
    assert.equal(!!mark.ko,hp<338)
    assert.equal(front.hp,hp)
    const expected=path.filter(h=>h.target===front).at(-1)
    assert.equal(!!expected.ko,hp<338)
    fire(east)
    assert.equal(front.hp===0,!!mark.ko)
  }
  const {front,trace,fire}=setup()
  front.teleportGuards=1
  front.hp=1
  const path=trace(),mark=noteGuide(path).marks[0]
  assert.deepEqual(mark.steps,[1,3])
  assert.equal(mark.protection,'Immune')
  assert.ok(!mark.ko)
  assert.deepEqual(fire(east).map(h=>h.target),path.map(h=>h.target))
  assert.equal(front.hp,1)
})

test('Shroud expiring between the visual touch and the damage tick does not stop a bounce',()=>{
  const {g,front,trace,fire}=setup()
  const at=trace()[0].at
  assert.ok(at<10/30)
  front.shroud=g.time+at+.001
  assert.equal(trace()[0].blocked,false)
  assert.equal(fire(east)[0].target,front)
})

test('the stationary Earworm guide samples leap eligibility on each selection and arrival tick',()=>{
  for(const tick of [0,8,20,35,38,39]){
    const {g,p,a,b,front,back,trace,fire}=setup()
    b.hp=back.hp=0
    Object.assign(a,g.makeHero(heroes.find(h=>h.id===123),1,1),
      {x:p.x+6,y:51,hp:6000,max:6000,ranks:[1,1,1],revealed:60,nextShop:100})
    assert.ok(g.cast(a,2,{x:-1,y:0,distance:1}))
    for(let i=0;i<tick;i++)g.tick(1/30)
    const path=trace()
    assert.deepEqual(path.map(h=>h.target),tick<35?[front]:tick<39?[front,a,front,a]:[])
    const hidden=earwormChain(g,p,east,e=>e===a)
    assert.deepEqual(hidden.map(h=>h.target),[front])
    const actual=fire(east)
    assert.equal(actual.length,path.length)
    for(const [i,h] of path.entries()){
      assert.equal(actual[i].target,h.target)
      assert.ok(Math.abs(actual[i].at-h.at)<1e-6)
    }
  }
})

test('Earworm with Lead off still respects a visible Blade Tempest crossing the throw',()=>{
  for(const y of [50,54])for(const tick of [0,6,12]){
    const {g,p,a,b,front,back,trace,fire}=setup()
    g.settings.leadAim=false
    p.x=44
    b.hp=front.hp=back.hp=0
    Object.assign(a,g.makeHero(heroes.find(h=>h.id===193),1,1),
      {x:51,y,hp:6000,max:6000,ranks:[1,1,1],revealed:60,nextShop:100})
    assert.ok(g.cast(a,1,{x:0,y:y===50?1:-1}))
    for(let i=0;i<tick;i++)g.tick(1/30)
    const path=trace(),actual=fire(east)
    assert.equal(actual.length,y===54?1:0)
    assert.equal(path.length,actual.length)
    if(actual.length){
      assert.equal(path[0].target,a)
      assert.ok(Math.abs(path[0].at-actual[0].at)<1e-6)
    }
  }
})

test('a lethal Earworm can leave the first hero but only a survivor can receive a return',()=>{
  for(const [hp,shield,visits] of [[80,0,2],[80,500,4],[800,0,4]]){
    const {g,p,a,b,front,back,trace,fire}=setup()
    g.settings.leadAim=false
    p.x=44
    b.hp=back.hp=0
    front.x=51
    Object.assign(a,g.makeHero(heroes.find(h=>h.id===166),1,1),
      {x:48,y:50,hp,max:6000,shield,shieldUntil:55,revealed:60,nextShop:100})
    const path=trace()
    assert.deepEqual([a.hp,a.shield],[hp,shield])
    const actual=fire(east)
    assert.equal(actual.length,visits)
    assert.equal(path.length,visits)
    for(const [i,h] of path.entries()){
      assert.equal(h.target,actual[i].target)
      assert.ok(Math.abs(h.at-actual[i].at)<1e-6)
    }
  }
})
