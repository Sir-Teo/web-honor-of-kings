import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {fountains} from '../web/assets/terrain/fountain.js'
import {onSpeedPlatform} from '../web/fountain.js'
import {flashLanding} from '../web/common.js'
import {areaLanding,shape} from '../web/aim.js'
import {dashLanding,open,flightRange} from '../web/nav.js'
import {globalImpact} from '../web/global-aim.js'
import {mapHeroPoint} from '../web/minimap.js'
import {timePreview,timeRelease} from '../web/sun-bin.js'

const diagonal=team=>({x:(team?-1:1)*Math.SQRT1_2,y:(team?1:-1)*Math.SQRT1_2})

test('unassisted opening walk uses the forward platform, speed exit and full Mid distance across the roster',()=>{
  const mid={x:50,y:50}
  for(const hero of heroes){
    const g=new Match(hero),p=g.player
    g.bot=g.defend=()=>{}
    g.wave=Infinity
    assert.ok(Math.abs(dist(p,mid)-68.7)<.02)
    g.order(mid)
    let exit
    for(let i=0;i<600&&dist(p,mid)>.1;i++){
      g.tick(1/30)
      if(!onSpeedPlatform(p))exit??=g.time
    }
    assert.ok(exit>=.65&&exit<=.75,hero.name)
    assert.ok(dist(p,mid)<=.1,hero.name)
    assert.ok(g.time>17&&g.time<19,hero.name)
    if(hero.id===169)assert.equal(g.time,547/30)
  }
})

test('all ten platform slots keep their heading and distance through area casts, dashes and Flash',()=>{
  for(const [team,{slots}] of fountains.entries())for(const p of slots){
    const v=diagonal(team)
    const area=areaLanding(p,{kind:'area',reach:9},v,0)
    assert.deepEqual(area,p)
    for(const [end,d] of [[dashLanding(p,v,.2),.2],[flashLanding(p,v),4]]){
      assert.ok(open(end.x,end.y))
      assert.ok(Math.abs(end.x-p.x-v.x*d)<1e-6)
      assert.ok(Math.abs(end.y-p.y-v.y*d)<1e-6)
    }
  }
})

test('the replay and live map keep platform portraits inside the map and leave the lanes unchanged',()=>{
  for(const size of [240,360]){
    for(const f of fountains){
      const slots=f.slots.map(u=>mapHeroPoint(u,size))
      assert.equal(new Set(slots.map(p=>p.x+','+p.y)).size,5)
      for(const p of slots)assert.ok(Math.min(p.x,p.y,100-p.x,100-p.y)*size/100>=13)
    }
    assert.deepEqual(mapHeroPoint({x:2,y:50},size),{x:2,y:50})
  }
})

test('Time Lapse preview and flight from either overflow platform end together at the terrain edge',()=>{
  for(const [team,f] of fountains.entries())for(const direction of [team,1-team]){
    const g=new Match(heroes.find(h=>h.id===118))
    g.wave=Infinity;g.bot=g.defend=()=>{}
    const p=Object.assign(g.player,f.slots[1],{ranks:[1,1,1],team})
    for(const u of g.heroes)if(u!==p)Object.assign(u,{x:50,y:50})
    const aim=diagonal(direction),spec=shape(p.hero,2)
    const range=flightRange(p,aim.x,aim.y,spec.reach)
    assert.ok(range>0)
    if(team===direction)assert.equal(range,spec.reach)
    else assert.ok(range<5)
    const {center}=timePreview(g,p,aim,spec)
    assert.ok(g.cast(p,2,aim))
    g.tick(timeRelease(2))
    for(let i=0;i<30&&!g.timeFields.length;i++)g.tick(1/30)
    assert.ok(dist(center,g.timeFields[0])<1e-6)
  }
})

for(const id of [112,169])test(id+' global preview and live shot cross the full distance between the two back slots',()=>{
  const g=new Match(heroes.find(h=>h.id===id))
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  const p=Object.assign(g.player,fountains[0].slots[1],{ranks:[1,1,1]})
  const e=Object.assign(g.heroes[5],fountains[1].slots[1])
  for(const u of g.heroes.slice(6))Object.assign(u,{x:25,y:25})
  const d=dist(p,e),slot=id===169?2:1
  assert.ok(d>142)
  const v={x:(e.x-p.x)/d,y:(e.y-p.y)/d}
  Object.assign(g.input,{shape:shape(p.hero,slot),preview:v})
  assert.equal(globalImpact(g,new Set()).target,e)
  assert.ok(g.cast(p,slot,v))
  for(let i=0;i<300&&e.hp===e.max;i++)g.tick(1/30)
  assert.ok(e.hp<e.max)
})
