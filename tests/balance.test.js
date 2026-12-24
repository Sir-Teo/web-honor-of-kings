import test from 'node:test'
import assert from 'node:assert/strict'
import {pairedDraft,play,summarize} from '../tools/balance.mjs'
import {organizeRiver,riverOrder} from '../web/river-team.js'
import {organizeDefense,defenseOrder} from '../web/base-defense.js'
import {purchase,indexOf} from '../web/equipment.js'

test('a paired draft swaps intact rosters, keeping roles, loadouts and the combat seed',()=>{
  const ids=new Set()
  for(let seed=12345;seed<12357;seed++){
    const [g,rev]=pairedDraft(seed)
    assert.equal(g.seed,rev.seed)
    assert.equal(g.heroes.length,10)
    assert.equal(new Set(g.heroes.map(u=>u.hero.id)).size,10)
    for(const [i,u] of g.heroes.entries()){
      const v=rev.heroes[(5+i)%10]
      ids.add(u.hero.id)
      assert.equal(v.hero.id,u.hero.id)
      assert.notEqual(v.team,u.team)
      assert.deepEqual(v.spawn,g.heroes[(5+i)%10].spawn)
      assert.deepEqual(v.skillOrder,u.skillOrder)
      assert.deepEqual(v.arcana,u.arcana)
      assert.equal(v.common,u.common)
      assert.notEqual(v,u)
    }
  }
  assert.ok(ids.size>=20)
})

test('the observed hero uses bot skill timing, equipment and actions without player input',()=>{
  for(const bot of [false,true]){
    const [g]=pairedDraft(12345)
    const p=g.player
    g.botPlayer=bot
    g.settings.auto=false
    p.gold=10000
    assert.ok(purchase(p,indexOf(1141)))
    p.heroCombat=g.time
    p.xp=140
    const called=new Set()
    g.heroBot=u=>called.add(u)
    g.tick(1/30)
    assert.equal(called.size,bot?10:9)
    assert.equal(called.has(p),bot)
    assert.equal(p.level,2)
    assert.equal(p.points,bot?0:1)
    assert.equal(p.daybreakUntil>g.time,bot)
    assert.ok(g.player===g.heroes[0])
  }
})

test('a bot in the first slot ignores unrelated camps and takes river and defense assignments',()=>{
  const [g]=pairedDraft(12346)
  const u=g.player,b=g.bosses[0],camp=g.camps[0]
  g.time=360
  Object.assign(u,{x:camp.x,y:camp.y})
  camp.hp=camp.max
  g.botPlayer=false
  assert.ok(g.target(u,1)===camp)
  g.botPlayer=true
  assert.ok(!g.target(u,1))
  u.camp=camp
  assert.ok(g.target(u,1)===camp)
  u.camp=null
  const j=g.heroes.find(h=>!h.team&&h.hero.lane==='Jungle')
  Object.assign(j,{x:b.x,y:b.y,camp:b})
  Object.assign(u,{x:b.x+1,y:b.y})
  b.hp=b.max
  organizeRiver(g)
  assert.ok(riverOrder(g,u)?.objective===b)
  const [high,inner,outer]=g.defenses.filter(d=>!d.team&&d.lane===1)
  high.hp=inner.hp=outer.hp=0
  const base=g.bases[0]
  Object.assign(u,{x:base.x,y:base.y})
  g.add(1,'minion',base,3000,100,2).lane=1
  organizeDefense(g)
  assert.ok(defenseOrder(g,u)?.objective===base)
  assert.equal(g.defenders.size,1)
})

test('the paired report separates side wins, lineup wins and unfinished games without inflating samples',()=>{
  const [g]=pairedDraft(7,false)
  assert.ok(!g.player.arcana)
  const live=play(g,1)
  assert.deepEqual(live,{side:null,time:1,lead:undefined})
  assert.deepEqual(summarize([
    [{side:0,lead:150},{side:1,lead:-120}],
    [{side:1,lead:-100},{side:1,lead:-50}],
    [live,{side:0,lead:0}]
  ]),{blue:2,red:3,live:1,sameSideWinsBoth:1,sameLineupWinsBoth:1,blueGoldLeadAt4:-24,openings:5})
})
