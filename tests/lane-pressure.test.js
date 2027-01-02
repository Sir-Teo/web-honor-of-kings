import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {approach,lanePressure,nextDefense,scoutPressure,troopBadge,alliedAdvances,scoutSiege} from '../web/lane-pressure.js'
import {marchTarget} from '../web/lane-routes.js'
import {marchSpeed} from '../web/waves.js'
import {sendSignal} from '../web/signals.js'

test('forecast matches unopposed marches through each defense on both sides of both speed changes',()=>{
  for(const time of [10,595,1072,1200])for(const team of [0,1])for(const vanguard of [true,false]){
    const g=new Match(heroes[0])
    g.time=time
    g.vanguards[1-team]=vanguard?1:0
    g.spawnWave()
    if(team)g.player=g.heroes[5]
    for(const m of g.units.filter(m=>m.kind==='minion'&&m.team!==team)){
      g.time=time
      for(let tier=3;tier>=0;tier--){
        const d=nextDefense(g,m.lane),start=g.time
        assert.equal(d.tier||0,tier)
        const before={...m}
        const {seconds,points}=approach(m,d,start)
        assert.deepEqual({...m},before)
        const end=points.at(-1)
        assert.ok(Math.abs(Math.hypot(end.x-d.x,end.y-d.y)-d.range)<1e-7)
        while(Math.hypot(m.x-d.x,m.y-d.y)>d.range&&g.time<start+60){
          g.time+=1/30
          if(m.squad)m.speed=marchSpeed(m.lane,g.time)
          g.walkTo(m,marchTarget(m),1/30)
        }
        assert.ok(Math.abs(g.time-start-seconds)<.04)
        assert.equal(approach(m,d,g.time).seconds,0)
        d.hp=0
      }
      for(const d of g.defenses)d.hp=d.max
    }
  }
})

function waves(){
  const g=new Match(heroes[0])
  g.time=640
  g.spawnWave()
  g.spawnWave()
  const [a,b,c,later]=g.units.filter(m=>m.kind==='minion'&&m.team===1&&m.lane===1)
  const d=nextDefense(g,1)
  for(const m of [a,b,c,later])Object.assign(m,{x:50,y:50,step:4})
  const seen=new Set([a,b,later])
  g.concealed=u=>!seen.has(u)
  return {g,a,b,c,later,d,seen}
}

test('only the earliest visible deployment supplies the count, badge and signal',()=>{
  const {g,a,b,c,later,d,seen}=waves()
  Object.assign(a,{x:d.x,y:d.y})
  Object.assign(c,{x:d.x,y:d.y})
  const row=lanePressure(g)[1]
  assert.deepEqual(row.squad,[a,b])
  assert.equal(g.units[row.index],a)
  assert.equal(row.seconds,0)
  assert.deepEqual(troopBadge(row.squad),['troop-red','Minions'])
  seen.add(c)
  assert.deepEqual(troopBadge(lanePressure(g)[1].squad),['cannon-red','Cannon'])
  a.hp=b.hp=0
  c.flight={}
  assert.deepEqual(lanePressure(g)[1].squad,[later])
  seen.clear()
  assert.deepEqual(lanePressure(g),[])
})

test('scouting requires a visible near-term threat, the same defense and no live clear call',()=>{
  const {g,a,b,d,seen}=waves()
  assert.equal(scoutPressure(g,{x:30,y:20}),undefined)
  Object.assign(a,{x:d.x,y:d.y})
  const run=scoutPressure(g,a)
  assert.equal(run.m,a)
  assert.equal(run.seconds,0)
  seen.delete(a)
  assert.equal(scoutPressure(g,null,run),undefined)
  seen.add(a)
  d.hp=0
  assert.equal(scoutPressure(g,null,run),undefined)
  d.hp=1
  assert.ok(sendSignal(g,'wave',a))
  Object.assign(b,{x:d.x,y:d.y})
  assert.equal(scoutPressure(g,b),undefined)
  g.time+=8
  assert.ok(scoutPressure(g,b))
  g.practice={}
  assert.equal(scoutPressure(g,b),undefined)
  g.practice=null
  g.winner=1
  assert.equal(scoutPressure(g,b),undefined)
})

test('scouting a friendly march previews the same exposed tower from either end and stops with the lead troop',()=>{
  const {g,a,d}=waves()
  g.player=g.heroes[5]
  const troop=g.units.filter(m=>m.kind==='minion'&&m.team===a.team&&m.lane===a.lane)
  for(const other of troop)if(a!==other)other.hp=0
  assert.equal(scoutSiege(g,d),undefined)
  a.moving=true
  const first=scoutSiege(g,d)
  assert.equal(first.m,a)
  assert.ok(first.seconds>0&&first.seconds<=4)
  assert.deepEqual(first,scoutSiege(g,a))
  assert.deepEqual(first,scoutSiege(g,null,first))
  assert.equal(scoutSiege(g,{x:88,y:7}),undefined)
  a.flight={}
  assert.equal(scoutSiege(g,null,first),undefined)
  a.flight=null
  a.moving=false
  Object.assign(a,{x:d.x+1,y:d.y})
  assert.equal(scoutSiege(g,d).seconds,0)
  assert.ok(sendSignal(g,'objective',d))
  assert.equal(scoutSiege(g,d),undefined)
  g.time+=8
  d.hp=0
  assert.equal(scoutSiege(g,null,first),undefined)
  assert.equal(alliedAdvances(g).has(d),false)
})

test('two open lanes share one crystal forecast and the first friendly arrival wins',()=>{
  const g=new Match(heroes[0])
  g.time=300
  g.spawnWave()
  for(const d of g.defenses)if(d.team&&[0,1].includes(d.lane))d.hp=0
  const base=g.bases[1]
  const a=g.units.find(m=>m.kind==='minion'&&!m.team&&m.lane===0)
  const b=g.units.find(m=>m.kind==='minion'&&!m.team&&m.lane===1)
  Object.assign(a,{x:base.x-13,y:base.y,step:8,moving:true})
  Object.assign(b,{x:base.x-8,y:base.y+4,step:8})
  const first=scoutSiege(g,base)
  assert.equal(first.m,b)
  assert.equal(first.seconds,0)
  assert.equal(alliedAdvances(g).size,2)
  b.hp=0
  assert.equal(scoutSiege(g,null,first),undefined)
  assert.equal(scoutSiege(g,base).m,a)
})
