import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes,matchTeams,draftPool} from '../web/heroes.js'
import {BanPick} from '../web/ban-pick.js'
import {positions} from '../web/lanes.js'
import {Match} from '../web/game.js'

const sorted=side=>side.map(h=>[h.id,h.lane]).sort(([a],[b])=>a-b)
function check(d){
  const {pick,pool}=d.lineup()
  assert.equal(pick,d.player)
  assert.equal(new Set([...d.bans.flat(),...pool].map(h=>h.id)).size,16)
  assert.equal(d.remaining.length,5)
  const sides=matchTeams(pick,pool)
  for(const team of [0,1]){
    assert.deepEqual(sorted(sides[team]),sorted(d.picks[team]))
    assert.deepEqual(new Set(sides[team].map(h=>h.lane)),new Set(positions.map(([lane])=>lane)))
  }
}

test('both starting sides, every seat and hero retain their actual locked lanes with six bans',()=>{
  let seed=42
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
  for(const preferred of heroes)for(let seat=0;seat<5;seat++)for(const first of [0,1]){
    const d=new BanPick({pick:preferred,pool:draftPool(random),opposition:draftPool(random)})
    assert.ok(d.plan(preferred,seat,first))
    assert.ok(d.start())
    assert.equal(d.seconds,20)
    assert.ok(!d.ban(preferred))
    assert.ok(d.ban(heroes.find(h=>h!==preferred)))
    assert.deepEqual(d.bans.map(a=>a.length),[3,3])
    assert.ok(!d.bans[0].includes(preferred))
    for(const [lane] of positions)assert.ok(d.remaining.filter(h=>h.lane===lane).length>=2)
    const turns=[]
    while(d.phase==='pick'){
      turns.push(d.team^first)
      assert.equal(d.seconds,d.mine?30:0)
      if(d.mine){
        assert.ok(!d.advance(true))
        if(d.remaining.includes(preferred))assert.equal(d.suggestion(),preferred)
        assert.ok(d.pick(d.suggestion()))
        assert.equal(d.player.lane,preferred.lane)
      }else assert.ok(d.advance())
    }
    assert.deepEqual(turns,[0,1,1,0,0,1,1,0,0,1])
    check(d)
  }
})

test('bot bans respect a teammate’s intent but an enemy ban can force a different pick',()=>{
  const d=new BanPick({pick:heroes[0],pool:heroes,opposition:heroes})
  d.start()
  d.ban(heroes[2])
  assert.ok(d.bans[1].includes(heroes[0]))
  assert.ok(!d.ban(heroes[3])&&!d.start()&&!d.plan(heroes[1]))
  assert.equal(d.lineup(),undefined)
  d.advance(true)
  assert.ok(d.mine)
  for(const h of [...d.bans.flat(),...d.picks.flat()])assert.ok(!d.pick(h))
  assert.ok(!d.pick(undefined))
  const other=d.suggestion()
  assert.equal(other.lane,d.lane)
  d.pick(other)
  d.advance(true)
  assert.equal(d.player,other)
  check(d)
  assert.ok(!d.advance(true)&&!d.pick(d.remaining[0]))
})

test('off-lane choices, hero trades and lane pre-picks survive match creation',()=>{
  for(const [lane] of positions){
    const d=new BanPick({pick:heroes[0],fixedLane:lane,pool:heroes,opposition:heroes})
    d.plan(heroes[3],0,0)
    d.start()
    assert.ok(!d.exchange(1))
    assert.ok(d.ban())
    const pick=d.remaining.find(h=>h.lane!==lane&&d.remaining.filter(a=>a.lane===h.lane).length===2)
    assert.ok(d.pick(pick))
    d.advance(true)
    check(d)
    const ally=d.picks[0][2]
    assert.ok(!d.exchange(0))
    assert.ok(d.exchange(2))
    assert.equal(d.player.id,ally.id)
    assert.equal(d.player.lane,lane)
    assert.equal(d.picks[0][2].id,pick.id)
    assert.equal(d.picks[0][2].lane,ally.lane)
    check(d)
    const setup=d.lineup(),g=new Match(setup.pick,{},null,setup.pool)
    assert.equal(g.player.hero,d.player)
    for(const team of [0,1])assert.deepEqual(sorted(g.heroes.filter(u=>u.team===team).map(u=>u.hero)),sorted(d.picks[team]))
  }
})
