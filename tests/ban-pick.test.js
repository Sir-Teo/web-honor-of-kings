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

test('previewing a trade never commits a pick or changes a pre-picked lane',()=>{
  const d=new BanPick({pick:heroes[0],fixedLane:'Mid Lane',pool:heroes,opposition:heroes})
  assert.equal(d.tradePreview(1,'lanes'),undefined)
  d.start()
  d.ban()
  d.advance(true)
  assert.equal(d.exchange(1,'lanes'),false)
  d.pick(d.suggestion())
  d.advance(true)
  const before=structuredClone(d.picks)
  for(const slot of [-1,0,1,2,3,4,5,'1',null]){
    const pair=d.tradePreview(slot,'lanes')
    if(!Number.isInteger(slot)||slot<0||slot===d.seat||slot>4){
      assert.equal(pair,undefined)
      assert.equal(d.exchange(slot,'lanes'),false)
    }else{
      assert.equal(pair[0].lane,before[0][slot].lane)
      assert.equal(pair[0].id,d.player.id)
      assert.equal(pair[1].lane,'Mid Lane')
      assert.equal(pair[1].id,before[0][slot].id)
      assert.equal(d.tradePreview(slot)[0].id,pair[1].id)
      assert.equal(d.exchange(slot,'unknown'),false)
    }
    assert.equal(d.lane,'Mid Lane')
    assert.deepEqual(d.picks,before)
  }
})

test('consecutive hero and lane swaps maintain all ten assignments in the actual battle',()=>{
  for(const [lane] of positions)for(const first of [0,1])for(let seat=0;seat<5;seat++){
    const d=new BanPick({pick:heroes[0],fixedLane:lane,pool:heroes,opposition:heroes})
    d.plan(heroes[0],seat,first)
    d.start()
    d.ban()
    while(d.phase==='pick')d.pick(d.suggestion())
    const enemy=d.picks[1].slice(),initial=d.player
    const other=(seat+2)%5,third=(seat+3)%5,ally=d.picks[0][other]
    for(const [slot,kind] of [[other,'lanes'],[third,'heroes'],[third,'heroes'],[other,'lanes']]){
      const preview=d.tradePreview(slot,kind)
      assert.ok(d.exchange(slot,kind))
      assert.deepEqual([d.player,d.picks[0][slot]],preview)
      assert.deepEqual(d.lanes[0],d.picks[0].map(h=>h.lane))
      assert.equal(d.lane,d.player.lane)
      assert.equal(d.seat,seat)
      assert.equal(d.fixedLane,lane)
      assert.deepEqual(d.picks[1],enemy)
      check(d)
      const setup=d.lineup(),game=new Match(setup.pick,{},null,setup.pool)
      assert.equal(game.player.hero,d.player)
      assert.deepEqual(sorted(game.heroes.map(u=>u.hero)),sorted(setup.pool))
      assert.equal(game.heroes.filter(u=>u.team===0&&u.common==='smite').length,1)
    }
    assert.deepEqual(d.player,initial)
    assert.deepEqual(d.picks[0][other],ally)
  }
})

test('Help Pick requires an earlier allied rotation and preserves the requested lane in both orders',()=>{
  const h=heroes.find(h=>h.id===153)
  for(const first of [0,1])for(let seat=0;seat<5;seat++){
    const d=new BanPick({pick:h,pool:heroes,opposition:heroes,fixedLane:'Mid Lane'})
    d.plan(h,seat,first)
    const lanes=d.lanes[0].slice()
    assert.equal(d.requestHelp(heroes[2]),false)
    const allowed=seat>(first?1:0)
    assert.equal(d.requestHelp(h),allowed)
    d.start()
    assert.equal(d.requestHelp(h),false)
    d.ban(heroes[2])
    if(first)d.advance()
    if(!allowed){
      assert.equal(d.requestHelp(h),false)
      continue
    }
    d.advance()
    assert.equal(d.seat,0)
    assert.equal(d.lane,'Mid Lane')
    assert.equal(d.player.id,h.id)
    assert.equal(d.player.lane,d.lane)
    assert.equal(d.lanes[0][seat],lanes[0])
    assert.equal(d.requested,null)
    assert.equal(d.requestHelp(heroes[5]),false)
    d.advance(true)
    check(d)
    assert.equal(d.lineup().pick,d.player)
    assert.equal(d.exchange(4,'lanes'),true)
    check(d)
  }
})

test('a banned, taken or replaced intent cannot be locked by a pending request',()=>{
  const h=heroes[0]
  const d=new BanPick({pick:h,pool:heroes,opposition:heroes})
  assert.ok(d.requestHelp(h))
  d.plan(heroes[1])
  assert.equal(d.requested,null)
  d.plan(h)
  assert.ok(d.requestHelp(h))
  d.plan(h,0)
  assert.equal(d.requested,null)
  d.plan(h,4,1)
  assert.ok(d.requestHelp(h))
  d.start()
  d.ban(heroes[2])
  assert.equal(d.requested,null)
  assert.ok(!d.requestHelp(h))
  const enemy=d.suggestion()
  assert.ok(d.requestHelp(enemy))
  d.advance()
  assert.equal(d.requested,null)
  assert.equal(d.seat,4)
  assert.equal(d.picks[1][0].id,enemy.id)
  assert.ok(!d.requestHelp(enemy))
  const backup=d.remaining.at(-1)
  assert.ok(d.requestHelp(backup))
  d.advance(true)
  assert.equal(d.player.id,backup.id)
  assert.equal(d.player.lane,h.lane)
  assert.equal(d.seat,0)
  check(d)
})

test('helping an ally trades pick order, never locks the bot hero for the player or consumes two turns',()=>{
  let seed=308
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32)
  for(const first of [0,1])for(let seat=0;seat<5;seat++)for(let j=0;j<20;j++){
    const h=heroes[j]
    const d=new BanPick({pick:h,pool:draftPool(rand),opposition:draftPool(rand)})
    d.plan(h,seat,first)
    assert.ok(!d.helpAlly(4,h))
    d.start()
    d.ban(heroes[(j+1)%heroes.length])
    d.advance(true)
    const selected=d.suggestion(),requests=d.helpRequests(selected)
    const lanes=d.lanes[0].slice(),turn=d.turn
    const rotations=first?[0,0,1,1,2]:[0,1,1,2,2]
    for(const slot of [-1,0,1,2,3,4,5,NaN,'4',null]){
      if(!Number.isInteger(slot)||!(rotations[slot]>rotations[seat])){
        assert.equal(d.helpAlly(slot,selected),false)
        assert.equal(d.turn,turn)
        assert.deepEqual(d.lanes[0],lanes)
      }
    }
    if(requests.size){
      const [slot,hero]=[...requests][j%requests.size]
      assert.notEqual(hero,selected)
      assert.equal(hero.lane,lanes[slot])
      assert.ok(d.helpAlly(slot,selected))
      assert.equal(d.turn,turn+1)
      assert.equal(d.seat,slot)
      assert.equal(d.lane,lanes[seat])
      assert.equal(d.picks[0][seat].id,hero.id)
      assert.equal(d.picks[0][seat].lane,lanes[slot])
      assert.equal(d.player,undefined)
      assert.equal(d.helpRequests(selected).size,0)
      d.advance(true)
      assert.ok(d.mine)
    }
    d.pick(d.suggestion())
    assert.equal(d.player.lane,lanes[seat])
    d.advance(true)
    check(d)
  }
})

test('ban requests are local to the ban phase and spare shown and wanted picks',()=>{
  const pick=heroes[0],wanted=heroes.slice(1,4)
  for(const first of [0,1])for(let seat=0;seat<5;seat++){
    const d=new BanPick({pick,pool:heroes,opposition:heroes.toReversed(),wanted})
    d.plan(pick,seat,first)
    assert.equal(d.banRequests.size,0)
    assert.ok(!d.suggestBan(heroes[5]))
    d.start()
    assert.ok(!d.helpBan(seat))
    assert.ok(!d.suggestBan(pick))
    assert.ok(!d.suggestBan({...pick}))
    const suggested=[...d.banRequests.values()][0]
    assert.ok(d.suggestBan(suggested))
    assert.equal(d.banRequests.size,2)
    for(const [slot,h] of d.banRequests){
      assert.notEqual(slot,seat)
      assert.equal(h.lane,d.lanes[0][slot])
      assert.ok(![pick,suggested,...wanted].includes(h))
    }
    const [slot,h]=d.banRequests.entries().next().value
    assert.ok(d.helpBan(slot))
    assert.equal(d.bans[0][0],h)
    assert.equal(d.suggestedBan,null)
    assert.equal(d.banRequests.size,0)
    assert.ok(!d.helpBan(slot))
    assert.ok(!d.suggestBan(suggested))
    d.advance(true)
    if(d.mine)d.pick(d.suggestion())
    d.advance(true)
    check(d)
  }
})

test('bot ban suggestions yield to manual bans, enemy bans and lane availability',()=>{
  const [arthur,angela,houyi,lianpo,ying,yu]=heroes
  for(const [request,choice,accepted] of [[ying,houyi,true],[houyi,houyi,false],
    [angela,lianpo,false],[yu,houyi,false],[null,houyi,false]]){
    const d=new BanPick({pick:arthur,pool:heroes.toReversed(),opposition:[angela,...heroes.filter(h=>h!==angela)]})
    d.start()
    d.suggestBan(ying)
    assert.ok(d.suggestBan(request))
    assert.ok(d.ban(choice))
    assert.equal(d.bans[0][0],choice)
    assert.equal(d.bans[0][1]===request,accepted)
    assert.equal(new Set(d.bans.flat()).size,6)
    for(const [lane] of positions)assert.ok(d.remaining.filter(h=>h.lane===lane).length>=2)
  }
})
