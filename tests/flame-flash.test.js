import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {placeTargets} from '../web/practice.js'
import {flashLine} from '../web/flash-combo.js'
import {flashLanding} from '../web/common.js'
import {flamePreview} from '../web/flame-preview.js'
import {cinderHits,cinderFrames} from '../web/cinder-contacts.js'
import {barrageForecast,cinderForecast} from '../web/shot-forecast.js'
import {dist} from '../web/kits.js'
import {clearLine} from '../web/nav.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},north={x:0,y:-1}
const tick=t=>Math.round(t*30)
function scene(slot,motion='strafe'){
  const g=new Match(hero(142),{leadAim:true,flashAim:'smart'},null,heroes,null,'Standard',null,hero(166))
  const [u,a]=g.heroes
  const step=n=>{while(n-->0)g.tick(1/30)}
  if(motion){
    assert.ok(placeTargets(g,'solo',motion))
    step(6)
  }
  const view=()=>flamePreview(g,flashLine(g),e=>g.concealed(e,u.team))
  const hold=v=>Object.assign(g.input,{shape:shape(u.hero,3,'flash'),preview:g.flashAim(u,v)})
  const lanes=()=>g.fireballs.map(p=>[p.x,p.y,p.axis,p.v,p.release,p.length,p.seen?.size,p.struck?.size])
  const contacts=({plan,draw})=>{
    const hits=slot&&cinderHits(cinderFrames(g,plan),a,plan)
    const times=slot?hits?.times:plan.contacts.get(a)
    if(!times)return []
    const hit=slot?cinderForecast(g,u,a,hits,draw):barrageForecast(g,u,a,times,draw)
    return [times.map(tick),Math.round(hit.hpLoss)]
  }
  const hurt=g.hurt.bind(g),actual=[[],0]
  g.hurt=(src,e,...args)=>{
    const hp=e.hp,result=hurt(src,e,...args)
    if(src===u&&e===a){
      actual[0].push(tick(g.time))
      actual[1]+=hp-e.hp
    }
    return result
  }
  function verify(expected){
    step(107)
    assert.deepEqual([actual[0],Math.round(actual[1])],expected)
  }
  return {g,u,a,step,view,hold,lanes,contacts,verify}
}

for(const slot of [0,1]){
  const name=hero(142).skills[slot][0]
  test(name+' keeps the original release, damage and focus through each tick of Smart Flash',()=>{
    for(let delay=0;delay<6;delay++){
      const {g,u,a,step,view,hold,lanes,contacts,verify}=scene(slot)
      assert.ok(g.lockHero(a))
      assert.ok(g.cast(u,slot,{...east,distance:3}))
      const release=g.fireballs[0].release
      step(delay)
      const before=structuredClone(lanes())
      assert.deepEqual(contacts(view()),[])
      g.settings.leadAim=false
      const straight=g.flashAim(u)
      assert.equal(view(),undefined)
      g.settings.leadAim=true
      hold()
      const blink=view(),expected=contacts(blink)
      assert.equal(expected[0].length,slot?4:5)
      if(!slot)assert.equal(blink.aim.distance,3)
      assert.equal(blink.draw.release,release)
      assert.ok(Math.abs(dist(blink.origin,u)-4)<1e-8)
      hold(straight)
      assert.deepEqual(g.input.preview,straight)
      if(delay<2)assert.deepEqual(contacts(view()),[])
      hold()
      g.input.cancel=true
      assert.deepEqual(contacts(view()),[])
      g.input.cancel=false
      assert.deepEqual(lanes(),before)
      assert.equal(u.commonReady,0)
      assert.ok(g.useCommon(u))
      g.input.preview=null
      assert.ok(dist(u,blink.origin)<1e-8)
      // A rank or equipment change after casting cannot increase the
      // power, burn or slow on the committed spell.
      u.ranks[slot]++
      u.magic+=300
      for(let i=delay;i<6;i++){
        assert.deepEqual(contacts(view()),expected)
        step(1)
      }
      assert.equal(view(),undefined)
      verify(expected)
    }
  })

  test(name+' retains its origin on a walk and ignores a late Flash',()=>{
    const {g,u,step,view,hold,contacts,lanes,verify}=scene(slot)
    assert.ok(g.cast(u,slot))
    const origin={x:u.x,y:u.y},expected=contacts(view())
    g.input.move=north
    step(5)
    if(slot)assert.equal(dist(u,origin),0)
    else assert.ok(dist(u,origin)>.1)
    assert.deepEqual(view().origin,origin)
    assert.deepEqual(contacts(view()),expected)
    step(1)
    const before=structuredClone(lanes())
    hold(east)
    assert.equal(view(),undefined)
    assert.ok(g.useCommon(u,east))
    assert.deepEqual(lanes(),before)
    verify(expected)
  })

  test(name+' only shows a static guide while holding Flash with lead disabled',()=>{
    const {g,u,a,view,hold,step,contacts}=scene(slot,'still')
    g.settings.leadAim=false
    assert.ok(g.cast(u,slot,north))
    step(4)
    assert.equal(view(),undefined)
    hold()
    assert.ok(contacts(view()).length)
    a.hiddenUntil=4
    assert.deepEqual(contacts(view()),[])
    g.input.cancel=true
    assert.equal(view(),undefined)
    g.input.cancel=false
    g.replay=true
    assert.equal(view(),undefined)
    g.replay=false
    u.life++
    assert.equal(view(),undefined)
  })
}

test('Smart Flash preserves the chosen side of a wall and never trades distance for a stun',()=>{
  for(const [x,y,dy,wall] of [[41.5,40,-1,false],[47,43,1,true]]){
    const {g,u,a,hold,view}=scene(1,null)
    Object.assign(u,{x,y,face:east})
    Object.assign(a,{x:x+7,y,revealed:5})
    a.observed={x:a.x,y,speed:3.85,at:g.time,dx:0,dy,life:a.life}
    assert.ok(g.cast(u,1,east))
    const straight=flashLanding(u,east)
    hold({x:7,y:dy*1.28})
    const {origin,plan}=view()
    assert.ok(plan.first===a)
    if(wall)assert.ok(!clearLine(straight,origin))
    else assert.ok(dist(u,origin)<dist(u,straight))
    hold()
    assert.deepEqual(g.input.preview,east)
    assert.ok(view().plan.first!==a)
  }
})

test('Flash turns only the Cinders cast while an earlier Barrage is starting to move',()=>{
  const {g,u,step,hold,view,lanes}=scene(1,'still')
  assert.ok(g.cast(u,0,{...east,distance:5}))
  step(2)
  assert.ok(g.cast(u,1,east))
  const before=structuredClone(lanes())
  assert.equal(before.length,6)
  hold(north)
  const guide=view()
  assert.equal(guide.slot,1)
  assert.equal(guide.draw.release,g.fireballs[5].release)
  assert.deepEqual(lanes(),before)
  assert.ok(g.useCommon(u,north))
  assert.deepEqual(lanes().slice(0,5),before.slice(0,5))
  const orb=g.fireballs[5]
  assert.equal(orb.axis.y,-1)
  assert.equal(orb.x,guide.origin.x)
  assert.equal(orb.y,guide.origin.y)
  step(4)
  assert.equal(orb.launched,undefined)
  assert.equal(g.fireballs.filter(p=>p.launched).length,5)
  step(2)
  assert.equal(orb.launched,true)
  assert.equal(orb.y,guide.origin.y)
})
