import {assigned,positions} from '../web/lanes.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes,draftPool,teamFor,matchTeams,replaceBot,swapBotLanes} from '../web/heroes.js'
import {Match} from '../web/game.js'

test('draft retains its allies, covers each role twice and never duplicates a hero',()=>{
  let seed=42
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
  const bots=new Set()
  for(const pick of heroes){
    const pool=draftPool(random)
    const g=new Match(pick,{},null,pool)
    assert.deepEqual(g.heroes.slice(0,5).map(u=>u.hero),teamFor(pick,pool))
    assert.equal(g.player.hero,pick)
    assert.equal(new Set(g.heroes.map(u=>u.hero)).size,10)
    for(const team of [0,1]){
      const side=g.heroes.filter(u=>u.team===team)
      assert.equal(new Set(side.map(u=>u.hero.lane)).size,5)
      assert.equal(new Set(side.map(u=>u.lane)).size,3)
    }
    for(const u of g.heroes.slice(1))bots.add(u.hero)
  }
  assert.equal(bots.size,heroes.length)
})

test('editing either team swaps only the requested lane for every player assignment',()=>{
  for(const h of heroes)for(const [lane] of positions){
    const pick=assigned(h,lane),pool=draftPool(),teams=matchTeams(pick,pool)
    for(const team of [0,1])for(const slot of teams[team]){
      for(const next of heroes.filter(n=>n.lane===slot.lane)){
        const changed=replaceBot(pick,pool,team,slot.lane,next.id)
        if(slot.id===pick.id||next.id===pick.id){assert.equal(changed,pool);continue}
        const actual=matchTeams(pick,changed)
        assert.equal(new Set(changed).size,heroes.length)
        assert.equal(new Set(actual.flat().map(v=>v.id)).size,10)
        for(const side of [0,1])teams[side].forEach((v,i)=>{
          assert.equal(actual[side][i],v===slot?next:v===next?slot:v)
        })
      }
    }
  }
})

test('swapping two bots preserves every other slot and works for every player lane',()=>{
  const pool=draftPool(()=>.36)
  for(const [name] of positions){
    const pick=assigned(heroes[0],name),teams=matchTeams(pick,pool)
    for(const [side,team] of teams.entries())for(const a of team)for(const b of team){
      const next=swapBotLanes(pick,pool,side,a.lane,b.lane)
      if(a===pick||b===pick||a===b){assert.equal(next,pool);continue}
      const actual=matchTeams(pick,next).flat()
      teams.flat().forEach((h,i)=>{
        assert.equal(actual[i].id,h===a?b.id:h===b?a.id:h.id)
        assert.equal(actual[i].lane,h.lane)
      })
      assert.deepEqual(swapBotLanes(pick,next,side,a.lane,b.lane),pool)
    }
  }
})

test('any non-player hero can fill any bot slot without changing lane counts or unrelated slots',()=>{
  for(const h of heroes)for(const [lane] of positions){
    const pick=assigned(h,lane),pool=heroes,teams=matchTeams(pick,pool)
    for(const side of [0,1])for(const slot of teams[side])for(const next of heroes){
      const changed=replaceBot(pick,pool,side,slot.lane,next.id)
      if(slot===pick||next.id===pick.id){assert.equal(changed,pool);continue}
      const actual=matchTeams(pick,changed)
      for(const t of [0,1])teams[t].forEach((v,i)=>{
        assert.equal(actual[t][i].id,v===slot?next.id:v===next?slot.id:v.id)
        assert.equal(actual[t][i].lane,v.lane)
      })
      assert.deepEqual(changed.map(h=>h.lane),pool.map(h=>h.lane))
      assert.equal(new Set(changed.map(h=>h.id)).size,heroes.length)
      const restored=replaceBot(pick,changed,side,slot.lane,slot.id)
      assert.ok(restored.every((h,i)=>h===pool[i]))
    }
  }
})
