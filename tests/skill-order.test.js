import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {applyLoadout,loadoutPages} from '../web/loadouts.js'
import {completeOrder,defaultOrder,maxRank,nextSkill,skillOrder,xpNeeded} from '../web/skill-order.js'

test('the opening skill, upgrades and manual corrections stay within rank limits',()=>{
  for(const priority of [0,1]){
    const plan=completeOrder([],priority)
    assert.equal(plan[0],priority)
    for(let manual=1;manual<15;manual++){
      const ranks=[0,0,0]
      for(let level=1;level<=15;level++){
        const pick=nextSkill(ranks,level,plan)
        assert.ok(ranks[pick]<maxRank(level,pick))
        const alt=[1,0,2].find(i=>i!==pick&&ranks[i]<maxRank(level,i))
        ranks[level===manual&&alt!=null?alt:pick]++
      }
      assert.deepEqual(ranks,[6,6,3])
    }
  }
})

test('orders are isolated per hero and per loadout, with invalid saves ignored',()=>{
  const [hero,other]=heroes
  const settings={spells:{},builds:{},arcana:{}}
  const pages=loadoutPages(hero,settings)
  const order=completeOrder([1,0,1,0,2])
  pages[1].orders={[hero.id]:order}
  applyLoadout(hero,settings,pages,1)
  assert.deepEqual(skillOrder(hero,settings),order)
  assert.deepEqual(skillOrder(other,settings),defaultOrder)
  const restored=JSON.parse(JSON.stringify(settings))
  applyLoadout(hero,restored,loadoutPages(hero,restored),0)
  assert.deepEqual(skillOrder(hero,restored),defaultOrder)
  const reopened=loadoutPages(hero,restored)
  assert.deepEqual(reopened[1].orders[hero.id],order)
  restored.orders[hero.id]=[2,...order.slice(1)]
  assert.deepEqual(skillOrder(hero,restored),defaultOrder)
})

test('a large XP award resolves immediately and a delayed ultimate follows the plan',()=>{
  const h=heroes[1],order=completeOrder([1,0,1,0,2])
  const g=new Match(h,{orders:{[h.id]:order}}),p=g.player
  assert.deepEqual(p.ranks,[0,1,0])
  assert.equal(g.cast(p,0),false)
  assert.ok(g.cast(p,1))
  p.xp=xpNeeded(1)+xpNeeded(2)+xpNeeded(3)
  g.tick(.01)
  assert.equal(p.level,4)
  assert.equal(p.points,3)
  assert.equal(p.levelAt,g.time)
  g.time=p.autoAt
  g.tick(.01)
  assert.deepEqual(p.ranks,[2,2,0])
  p.xp=xpNeeded(4)
  g.tick(.01)
  assert.equal(g.suggestedSkill(p),2)
  assert.equal(g.upgrade(p,2),true)
})
