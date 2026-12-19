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
