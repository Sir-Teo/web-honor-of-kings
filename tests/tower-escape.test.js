import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {open,clearLine} from '../web/nav.js'
import {crossesRing} from '../web/ground-route.js'
import {enemyRanges} from '../web/tower-route.js'
import {retreatPoint} from '../web/bot-combat.js'
import {evadeDefense,retreatRoute} from '../web/tower-escape.js'

const dt=1/30
function setup(team){
  const g=new Match(heroes[0])
  const u=g.heroes.find(h=>h.team===team&&h.hero.lane==='Clash Lane')
  g.player=g.heroes.find(h=>h!==u&&h.team===team)
  for(const h of g.heroes)if(h!==u)h.hp=0
  g.time=300
  Object.assign(u,{cd:[500,500,500],gold:0,commonReady:500,lastFight:g.time})
  return {g,u,rings:enemyRanges(g,u)}
}
function point(d,i,depth){
  const a=i*Math.PI/18,r=d.range-depth
  return {x:d.x+Math.cos(a)*r,y:d.y+Math.sin(a)*r}
}

test('a clear exit beats the next shot on both sides of the map, even during a retreat',()=>{
  for(const team of [0,1])for(const retreat of [true,false]){
    const {g,u,rings}=setup(team)
    let count=0
    for(const d of rings){
      if(d.kind==='fountain')continue
      for(let i=0;i<36;i++){
        const start=point(d,i,.7),end=point(d,i,-.35)
        if(!clearLine(start,end)||rings.some(o=>o!==d&&crossesRing(start,end,o)))continue
        Object.assign(u,start,{life:u.life+1,retreat,hp:u.max*(retreat?.21:1),lastFight:g.time})
        Object.assign(d,{focus:u,chain:1,next:g.time+.5})
        const before=dist(u,d)
        for(let n=0;n<15&&d.focus;n++){
          g.time+=dt
          g.bot(u,dt)
          g.defend(d)
          assert.ok(dist(u,d)>before)
          assert.ok(open(u.x,u.y))
        }
        assert.ok(rings.every(o=>dist(u,o)>o.range))
        assert.equal(d.focus,null)
        assert.equal(d.chain,0)
        assert.equal(g.shots.length,0)
        count++
      }
    }
    assert.ok(count>100)
  }
})

test('terrain and overlapping rings never force an escape back through a cleared firing circle',()=>{
  for(const team of [0,1]){
    const {g,u,rings}=setup(team)
    let count=0,overlaps=0
    for(const d of rings){
      if(d.kind==='fountain')continue
      for(const depth of [.7,3,6])for(let i=0;i<48;i++){
        const start=point(d,i*36/48,depth)
        if(!open(start.x,start.y)||dist(start,rings.at(-1))<=rings.at(-1).range)continue
        Object.assign(u,start,{life:u.life+1,route:null,retreatPath:null,repathAt:null,skirt:null})
        if(rings.filter(o=>dist(u,o)<=o.range).length>1)overlaps++
        let cleared=false
        for(let n=0;n<180;n++){
          g.time+=dt
          const from={x:u.x,y:u.y}
          if(!evadeDefense(g,u,dt)){
            assert.ok(cleared)
            g.walkTo(u,retreatPoint(g,u,u.spawn),dt,true)
          }
          assert.ok(open(u.x,u.y))
          for(const o of rings){
            if(dist(from,o)>o.range)assert.ok(!crossesRing(from,u,o))
          }
          if(rings.every(o=>dist(u,o)>o.range))cleared=true
        }
        assert.ok(cleared)
        count++
      }
    }
    assert.ok(count>1000&&overlaps>120)
  }
})

for(const team of [0,1])test('team '+team+' recalls when cut off behind the crystal instead of walking into a tower',()=>{
  const {g,u,rings}=setup(team)
  const base=g.bases[1-team]
  Object.assign(u,point(base,team?22:4,.7))
  for(let n=0;n<120&&!u.recall;n++){
    g.time+=dt
    g.bot(u,dt)
  }
  assert.ok(u.recall>g.time)
  assert.ok(rings.every(d=>dist(u,d)>d.range))
  assert.ok(!retreatRoute(g,u,u.spawn))
  for(const d of g.defenses)if(d.team!==team&&d.tier===1)d.hp=0
  assert.ok(retreatRoute(g,u,u.spawn)?.length)
})

test('a Recall due before the next attack can finish, while a later channel yields to an exit',()=>{
  const {g,u,rings}=setup(0)
  const tower=rings.find(d=>d.tier===3&&d.lane===1)
  Object.assign(u,point(tower,14,.5),{recall:g.time+.25})
  Object.assign(tower,{focus:u,next:g.time+.5})
  assert.equal(evadeDefense(g,u,dt),false)
  assert.equal(u.recall,g.time+.25)
  u.recall=g.time+2
  assert.equal(evadeDefense(g,u,dt),true)
  assert.equal(u.recall,0)
})
