import assert from 'node:assert/strict'
import test from 'node:test'
import {heroes,draftPool,matchTeams,swapBotLanes,replaceBot} from '../web/heroes.js'
import {positions,assigned,swapPlayerLane} from '../web/lanes.js'
import {Match} from '../web/game.js'
import {snapshot,restoreReport,draftFromReport} from '../web/history.js'

const slots=(player,pool)=>matchTeams(player,pool).flat().map(h=>[h.id,h.lane])
const counts=pool=>pool.map(h=>h.lane).sort()

test('player swaps change two lanes without replacing heroes, allies or spawn slots',()=>{
  let seed=105
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
  for(const pick of heroes)for(const [from] of positions){
    const player=assigned(pick,from)
    let pool=draftPool(random)
    const [,a,b]=matchTeams(player,pool)[0]
    pool=swapBotLanes(player,pool,0,a.lane,b.lane)
    pool=swapBotLanes(player,pool,1,'Mid Lane','Farm Lane')
    const initial=slots(player,pool)
    assert.equal(swapPlayerLane(player,pool,from),undefined)
    assert.equal(swapPlayerLane(player,pool,'Bench'),undefined)
    for(let i=1;i<=4;i++){
      const [id,to]=initial[i]
      const swap=swapPlayerLane(player,pool,to)
      assert.equal(swap.ally.id,id)
      const expected=initial.slice()
      expected[0]=[pick.id,to]
      expected[i]=[id,from]
      assert.deepEqual(slots(swap.player,swap.pool),expected)
      assert.deepEqual(slots(player,pool),initial)
      assert.deepEqual(counts(swap.pool),counts(heroes))
      assert.equal(new Set(swap.pool.map(h=>h.id)).size,heroes.length)
      const undo=swapPlayerLane(swap.player,swap.pool,from)
      assert.deepEqual(slots(undo.player,undo.pool),initial)
      for(const h of heroes){
        const after=slots(assigned(h,to),swap.pool)
        assert.equal(new Set(after.map(([id])=>id)).size,10)
      }
    }
  }
})

test('a player swap survives bot edits and a saved rematch with both common skills',()=>{
  const before=swapPlayerLane(heroes[0],heroes,'Jungle')
  const {player,ally}=before
  const pool=replaceBot(player,before.pool,1,'Farm Lane',112)
  const botSpells={[ally.id]:'stun'}
  const g=new Match(player,{},null,pool,botSpells)
  g.winner=0
  const setup=draftFromReport(restoreReport(snapshot(g)))
  const next=new Match(setup.assignment,{},null,setup.pool,setup.botSpells)
  assert.equal(next.player.common,'smite')
  assert.equal(next.heroes.find(u=>u.hero.id===ally.id).common,'stun')
  const seats=m=>m.heroes.map(u=>[u.hero.id,u.hero.lane,u.team,u.spawn,u.common])
  assert.deepEqual(seats(next),seats(g))
})
