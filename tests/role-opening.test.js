import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {items,indexOf,autoBuy,purchase,preorder,buildFor,quickStatus,recommend,nextBuildItem,advancePurchase} from '../web/equipment.js'

function pair(hero,lane){
  const g=new Match(hero)
  const [player,bot]=g.heroes
  const common=lane==='Jungle'?'smite':'flash'
  for(const u of [player,bot])Object.assign(u,{hero:{...hero,lane},common})
  return {player,bot,ids:buildFor(player.hero,null,common)}
}

for(const lane of ['Jungle','Roaming']){
  test(lane+' opens with the role upgrade and basic boots on every recommended hero build',()=>{
    const jungle=lane==='Jungle'
    for(const hero of heroes){
      const {player,bot,ids}=pair(hero,lane)
      const second=items[indexOf(ids[0])].recipe[0]
      const log=[]
      for(let income=300;income<=(jungle?950:1100);income+=25){
        const status=quickStatus(player,ids)
        const offer=status.offers[0]
        assert.deepEqual(nextBuildItem(player,ids)?.offer,offer??null)
        if(offer){
          assert.equal(status.offers.length,1)
          assert.ok(purchase(player,offer.i))
          log.push([income,items[offer.i].id])
        }
        autoBuy(bot)
        assert.equal(player.gold,bot.gold,hero.name+' at '+income)
        assert.deepEqual(player.bag,bot.bag)
        player.gold+=25;bot.gold+=25
      }
      assert.deepEqual(log,jungle?[[300,1511],[700,second],[950,1411]]:
        [[300,1701],[600,1311],[850,second],[1100,1411]])
      assert.equal(quickStatus(player,ids).target,indexOf(ids[0]))
      assert.equal(ids.length,6)
    }
  })
}

test('early jungle purchases respect manual preorders, custom recipes and full-price upgrades',()=>{
  const {player:p,ids}=pair(heroes.find(h=>h.name==='Ying'),'Jungle')
  assert.ok(purchase(p,indexOf(1511)))
  p.gold=275
  assert.equal(recommend(p,ids),null)
  const other=ids.slice()
  ;[other[2],other[3]]=[other[3],other[2]]
  assert.deepEqual(recommend(p,other),{i:indexOf(1111),cost:275})
  assert.ok(preorder(p,1533))
  assert.deepEqual(recommend(p,ids),{i:indexOf(1111),cost:275})
  p.gold=1910
  assert.ok(purchase(p,indexOf(1533)))
  p.gold=250
  assert.deepEqual(recommend(p,ids),{i:indexOf(1411),cost:250})
  assert.ok(purchase(p,indexOf(1411)))
  assert.equal(quickStatus(p,ids).target,indexOf(1425))
})

test('auto-buy saves for the same 450 gold knife upgrade, then the 250 gold boots',()=>{
  const {player:p,ids}=pair(heroes.find(h=>h.name==='Ying'),'Jungle')
  assert.ok(purchase(p,indexOf(1511)))
  for(const [time,gold] of [[30,275],[45,300],[60,449]]){
    p.gold=gold
    assert.equal(advancePurchase(p,ids,time),undefined)
    assert.ok(!p.autoOrder)
  }
  for(const [time,gold,id] of [[61,450,1523],[89,250,1411]]){
    p.gold=gold
    assert.equal(advancePurchase(p,ids,time),undefined)
    assert.equal(p.autoOrder.i,indexOf(id))
    assert.equal(advancePurchase(p,ids,time+5).id,id)
    assert.equal(p.gold,0)
  }
  assert.equal(p.jungle.tier,2)
  assert.equal(p.speed,4.1)
})

test('the recommended 950-gold loadout gives Ying her movement and camp bonuses',()=>{
  const g=new Match(heroes.find(h=>h.name==='Ying')),p=g.player,m=g.camps[0]
  const ids=buildFor(p.hero,null,p.common)
  for(let total=300;total<=950;total+=25){
    const offer=recommend(p,ids)
    if(offer)assert.ok(purchase(p,offer.i))
    if(total<950)p.gold+=25
  }
  assert.equal(p.gold,0)
  assert.equal(p.speed,4.1)
  Object.assign(p,m.spawn)
  Object.assign(m,{hp:m.max,next:99})
  g.hurt(p,m,1e5)
  assert.deepEqual([p.gold,p.xp,p.hunts],[122,156,1])
})
