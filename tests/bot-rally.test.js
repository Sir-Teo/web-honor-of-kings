import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {lanes} from '../web/lane-routes.js'
import {laneRally,regroup} from '../web/bot-lane.js'

function setup(team=0,lane=0){
  const g=new Match(heroes[1])
  g.time=55
  g.wave=76
  const role=['Clash Lane','Mid Lane','Farm Lane'][lane]
  const u=g.heroes.find(h=>h.team===team&&h.hero.lane===role)
  const v=g.heroes.find(h=>h.team!==team&&h.hero.lane===role)
  const center=lanes[lane][4]
  const point=d=>({x:center.x+(team?-d:d),y:center.y+(team?d:-d)})
  Object.assign(u,point(5),{commonReady:100,gold:0,cd:[100,100,100]})
  Object.assign(v,point(12))
  return {g,u,v,center,point}
}

test('a laner turns back from a long pursuit and waits on the river for the wave',()=>{
  for(const team of [0,1]){
    const {g,u,v,center,point}=setup(team)
    assert.equal(laneRally(g,u,v),center)
    Object.assign(u,point(2))
    assert.equal(laneRally(g,u,v),u)
    assert.equal(laneRally(g,u,null),u)
    Object.assign(u,point(-1))
    assert.equal(laneRally(g,u,v),undefined)
    Object.assign(u,point(5))
    const escort=g.add(team,'minion',point(1),1000,60,2)
    escort.lane=0
    assert.equal(laneRally(g,u,v),undefined)
    escort.lane=1
    assert.equal(laneRally(g,u,v),center)
    escort.lane=0
    escort.flight=true
    assert.equal(laneRally(g,u,v),center)
    escort.flight=false
    escort.hp=0
    assert.equal(laneRally(g,u,v),center)
  }
})

test('wave clearing, river contests, in-range trades and focus signals take priority over regrouping',()=>{
  const {g,u,v,point}=setup()
  assert.equal(laneRally(g,u,g.sprite),undefined)
  assert.equal(laneRally(g,u,{kind:'minion'}),undefined)
  Object.assign(v,point(6))
  assert.equal(laneRally(g,u,v),undefined)
  Object.assign(v,point(-1))
  assert.equal(laneRally(g,u,v),undefined)
  Object.assign(v,point(12))
  g.focusCall={target:v,life:v.life,until:60}
  assert.equal(laneRally(g,u,v),undefined)
  g.time=240
  assert.equal(laneRally(g,u,v),undefined)
})

test('a solo Clash laner breaks off a costly equal exchange while still able to recover',()=>{
  for(const team of [0,1]){
    const {g,u,v,point}=setup(team)
    Object.assign(u,point(0),{level:2,hp:u.max*.35})
    Object.assign(v,point(1),{hp:v.max*.36})
    const tower=g.defenses.find(d=>d.team===team&&d.tier===3&&d.lane===0)
    v.hp=v.max*.24
    assert.equal(regroup(g,u,v),undefined)
    v.hp=v.max*.36
    assert.equal(regroup(g,u,v),tower)
  }
})

test('the lane decision respects assignments, difficulty and disabled waves',()=>{
  for(const lane of [0,1,2]){
    const {g,u,v,center}=setup(1,lane)
    assert.equal(laneRally(g,u,v),center)
    g.difficulty='Easy'
    assert.equal(laneRally(g,u,v),undefined)
    g.difficulty='Hard'
    assert.equal(laneRally(g,u,v),center)
    g.practice=true
    assert.equal(laneRally(g,u,v),undefined)
    g.practice=false
    g.wave=Infinity
    assert.equal(laneRally(g,u,v),undefined)
    g.wave=76
    u.lane=(lane+1)%3
    assert.equal(laneRally(g,u,v),undefined)
  }
  const {g}=setup()
  for(const h of g.heroes.filter(h=>['Roaming','Jungle'].includes(h.hero.lane))){
    Object.assign(h,h.team?{x:30,y:50}:{x:50,y:30})
    assert.equal(laneRally(g,h,null),undefined)
  }
})

test('a bot returns toward the crossing, ignores unseen waves and follows a direct attack call',()=>{
  const {g,u,v,point,center}=setup()
  Object.assign(u,{x:24,y:18})
  Object.assign(v,{x:33,y:15,exposed:80})
  const m=g.add(1,'minion',point(3),1000,60,2)
  m.lane=0
  g.concealed=h=>h===m
  const walks=[]
  g.walkTo=(h,target)=>walks.push(target)
  g.bot(u,1/30)
  assert.equal(walks.pop(),center)
  g.call={type:'attack',heroTarget:v,life:v.life,until:70,responders:new Map([[u,u.life]])}
  g.bot(u,1/30)
  assert.equal(walks.pop(),v)
})
