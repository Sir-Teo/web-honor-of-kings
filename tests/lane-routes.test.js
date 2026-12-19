import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,lanes} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {routes} from '../web/assets/terrain/routes.js'
import {open,clearLine} from '../web/nav.js'

test('PVP_16 crystals, towers and flowers occupy the scene coordinates on both sides',()=>{
  const g=new Match(heroes[0])
  assert.deepEqual(g.bases.map(b=>[b.x,b.y]),[[9.7297,90.2703],[90.2703,9.7297]])
  assert.deepEqual(g.dew.map(({tower})=>[tower.x,tower.y]),[
    [3.3333,30.9189],[39.3255,58.1218],[73.4234,95.3333],
    [30.9189,3.3333],[60.6745,41.8782],[95.3333,73.4234]
  ])
  for(const t of g.defenses){
    assert.ok(open(t.x,t.y))
    if(t.kind!=='tower')continue
    const p=routes[t.team].lanes[t.lane].towers[t.tier-1]
    assert.equal(p,lanes[t.lane][t.team?8-t.tier:t.tier])
    assert.deepEqual({x:t.x,y:t.y,yaw:t.yaw},p)
    assert.ok(Number.isFinite(t.yaw))
  }
  for(const flower of g.dew)assert.ok(clearLine(flower,flower.tower))
})

test('all 18 ordered routes cross the river once, with no blocked legs',()=>{
  for(const [team,side] of routes.entries())for(const [lane,road] of side.lanes.entries()){
    const {spawn,soldiers,bots}=road
    assert.equal(soldiers.length,lane===1?13:11)
    assert.equal(bots.length,2)
    assert.notDeepEqual(...bots)
    assert.ok(open(spawn.x,spawn.y)&&clearLine(spawn,soldiers[0]))
    for(const points of [soldiers,...bots]){
      assert.equal(points.filter((p,i)=>i&&(p.x-p.y)*(points[i-1].x-points[i-1].y)<0).length,1)
      for(const [i,p] of points.entries()){
        assert.ok(open(p.x,p.y))
        assert.ok(clearLine(p,points[i+1]||routes[1-team].crystal))
      }
    }
  }
})

import {waveStart,marchTarget,lanePoint} from '../web/lane-routes.js'
import {laneAction,marchSpeed} from '../web/waves.js'

const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)

test('both teams deploy at SoldierArea with each rank trailing toward its own crystal',()=>{
  const g=new Match(heroes[0])
  g.spawnWave()
  for(const [team,side] of routes.entries())for(const [lane,r] of side.lanes.entries()){
    const wave=g.units.filter(u=>u.squad&&u.team===team&&u.lane===lane)
    assert.equal(wave.length,3)
    for(const [i,m] of wave.entries()){
      assert.ok(open(m.x,m.y)&&clearLine(m,r.soldiers[0]))
      assert.ok(Math.abs(dist(m,r.spawn)-1.65*i)<1e-8)
      assert.ok(Math.abs(dist(m,side.crystal)+1.65*i-dist(r.spawn,side.crystal))<1e-8)
    }
  }
})

test('unopposed marches follow every APK bend and reach the opposing crystal on open ground',()=>{
  const g=new Match(heroes[0])
  for(const [team,side] of routes.entries())for(const [lane,r] of side.lanes.entries()){
    for(const [k,path] of [r.soldiers,...r.bots].entries()){
      const start=k?side.crystal:waveStart(team,lane)
      const u=g.add(team,k?'hero':'minion',start,100,90,1)
      Object.assign(u,{lane,speed:k?7.4:marchSpeed(lane,0)})
      if(k)u.hero={lane:k===1?'Farm Lane':'Roaming'}
      const end=routes[1-team].crystal
      let next=0,river
      for(let i=0;i<45*30&&dist(u,end)>.25;i++){
        if(path[next]&&dist(u,path[next])<(k?1.15:.4))next++
        g.walkTo(u,marchTarget(u),1/30)
        assert.ok(open(u.x,u.y))
        if(!river&&u.step===(team?3:5))river=i/30
      }
      assert.equal(next,path.length)
      assert.ok(dist(u,end)<=.25)
      if(!k)assert.ok(Math.abs(river-(lane===1?15:20))<1)
    }
  }
})

test('after chasing past the river, minions resume at the next defense in either direction',()=>{
  for(const team of [0,1]){
    const u={team,lane:1,step:4}
    const target=routes[team].lanes[1].soldiers[8]
    Object.assign(u,{x:(target.x+50)/2,y:(target.y+50)/2})
    assert.equal(marchTarget(u),target)
    assert.equal(u.step,team?3:5)
    u.lane=0;u.step=team?7:1
    assert.equal(lanePoint(u),routes[team].lanes[0].soldiers[0])
  }
})

test('the opening archers engage around 0:24 in Mid and 0:29 on both side lanes',()=>{
  const g=new Match(heroes[0])
  const first=new Map()
  g.bot=function(u,dt){
    if(u.hero)return
    Match.prototype.bot.call(this,u,dt)
    if(u.attackAt!=null&&!first.has(u))first.set(u,u.attackAt)
  }
  for(let i=0;i<30*30;i++)g.tick(1/30)
  for(const team of [0,1])for(const lane of [0,1,2]){
    const m=g.units.find(m=>m.lane===lane&&m.skin==='archer'+team)
    assert.ok(Math.abs(first.get(m)-(lane===1?24:29))<.6)
  }
})

test('speed ramps from 10 to 18 minutes on active squads and preserves Vanguard speed',()=>{
  const g=new Match(heroes[0])
  g.vanguards[1]=1
  g.time=590;g.spawnWave();g.wave=Infinity
  g.bot=g.defend=()=>{}
  for(const [time,mid,side] of [[600,3.5,3.85],[840,4,4.4],[1080,4.5,4.95],[1200,4.5,4.95]]){
    g.time=time-.01;g.tick(.01)
    for(const m of g.units.filter(m=>m.kind==='minion')){
      assert.equal(m.speed,m.vanguard?5:m.lane===1?mid:side)
      if(m.squad){
        m.moving=true
        assert.equal(laneAction(m,time,{Run2:true}),time>600?'Run2':'Run')
      }
    }
  }
})

import {riverArrival} from '../web/waves.js'
import {waveReport} from '../web/match-ui.js'

test('estimated river times match unopposed marches across the acceleration boundaries',()=>{
  for(const start of [10,590,604,840,1070,1099])for(const vanguard of [false,true]){
    const g=new Match(heroes[0])
    g.time=start
    if(vanguard)g.vanguards=[2,2]
    g.spawnWave()
    const leaders=g.units.filter(u=>u.skin?.startsWith('warrior')||u.vanguard)
    assert.equal(leaders.length,6)
    for(const u of leaders){
      const eta=riverArrival(u.team,u.lane,start,vanguard)
      for(g.time=start;g.time<start+22;g.time+=1/30){
        if(u.team?u.x<=u.y:u.x>=u.y)break
        if(!vanguard)u.speed=marchSpeed(u.lane,g.time)
        g.walkTo(u,marchTarget(u),1/30)
      }
      assert.ok(Math.abs(g.time-eta)<.25,`${start} team ${u.team} lane ${u.lane} at ${g.time}, expected ${eta}`)
    }
  }
})

test('the next wave report uses the public schedule, towers and boss rewards only',()=>{
  const g=new Match(heroes[0])
  g.units=null
  assert.match(waveReport(g),/map-troop-blue.png/)
  assert.match(waveReport(g),/~00:25/)
  g.wave=241
  assert.match(waveReport(g),/Ballista/)
  g.vanguards[0]=2
  assert.match(waveReport(g),/map-vanguard.png/)
  for(const d of g.defenses)if(d.team===0&&d.tier===1)d.hp=0
  assert.match(waveReport(g),/Double super/)
  assert.match(waveReport(g),/map-siege-red.png/)
  g.wave=Infinity
  assert.equal(waveReport(g),'')
  g.wave=300;g.winner=1
  assert.equal(waveReport(g),'')
})
