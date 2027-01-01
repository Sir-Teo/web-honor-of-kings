import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,purchase} from '../web/equipment.js'
import {tickRate} from '../web/match-clock.js'
import {lanes} from '../web/lane-routes.js'
import {firstWave,waveInterval,deployWave} from '../web/waves.js'

// An isolated lane at the same clock boundaries in each run. Position
// the full formation at the river after 20 seconds so the comparison
// measures only payments, XP thresholds and equipment sharing.
function opening(lane,finish='player',falcon){
  const g=new Match(heroes[0]),p=g.player,r=g.heroes[1],center=lanes[lane][4]
  const tower=g.defenses.find(d=>!d.team&&d.kind==='tower'&&d.lane===lane)
  g.bot=g.playerActions=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(p,center)
  if(falcon){
    Object.assign(r,center)
    assert.ok(purchase(r,indexOf(1701)))
  }
  let wave,level4,side
  const gold=[]
  for(let frame=1;frame<=220*tickRate;frame++){
    const t=frame/tickRate
    if(t>=firstWave&&t<=firstWave+2*waveInterval&&(t-firstWave)%waveInterval===0){
      const start=g.units.length
      deployWave(g,1,lane)
      wave=g.units.slice(start)
    }
    if(wave&&t>=30&&(t-30)%waveInterval===0){
      const before=p.gold
      for(const m of wave){
        Object.assign(m,center)
        g.hurt(finish==='player'?p:tower,m,1e5)
      }
      gold.push(p.gold-before)
      wave=null
    }
    if(t===50&&falcon){
      const f=g.falcon
      Object.assign(r,f.spawn)
      Object.assign(p,{x:f.x+(falcon==='near'?10:10.25),y:f.y})
      const before=p.gold,xp=p.xp
      g.hurt(r,f,1e5)
      side=[p.gold-before,p.xp-xp]
      Object.assign(p,center)
      Object.assign(r,center)
    }
    g.tick(1/tickRate)
    if(p.level>=4){level4=frame;break}
  }
  return {gold,level4,side}
}

test('the opening three waves separate solo gold from nearby XP and passive leveling',()=>{
  for(const [lane,gold,shared,level4,towerLevel4] of [
    [0,[165,165,165],[111,111,111],105*tickRate,145*tickRate],
    [1,[187,187,191],[125,125,128],148*tickRate,180*tickRate],
    [2,[207,207,211],[139,139,141],187*tickRate,213*tickRate]
  ]){
    assert.deepEqual(opening(lane),{gold,level4,side:undefined})
    assert.deepEqual(opening(lane,'tower'),{gold:shared,level4:towerLevel4,side:undefined})
  }
})

test('a Knowledge Gem ally finishing the Falcon changes the level four clock only inside personal range',()=>{
  const near=opening(2,'player','near'),far=opening(2,'player','far')
  assert.deepEqual(near.gold,far.gold)
  assert.deepEqual(far.side,[20,0])
  assert.deepEqual(near.side,[74,86])
  assert.equal(near.level4,158*tickRate)
  assert.equal(far.level4-near.level4,29*tickRate)
})

test('the opening Mid reward belongs to the formation that spawned, even after a breach',()=>{
  const g=new Match(heroes[0]),u=g.player
  const spawn=()=>{
    const start=g.units.length
    deployWave(g,1,1)
    return g.units.slice(start)
  }
  g.time=10
  const ordinary=spawn()
  g.defenses.find(d=>d.team===0&&d.tier===1&&d.lane===1).hp=0
  g.time=43
  const promoted=spawn()
  g.time=241
  const payout=m=>{
    const before=u.gold
    g.hurt(u,m,1e5)
    return u.gold-before
  }
  assert.deepEqual(ordinary.map(payout),[61,63,63])
  assert.deepEqual(promoted.map(payout),[108,61,52])
})
