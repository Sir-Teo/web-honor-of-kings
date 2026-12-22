import test from 'node:test'
import assert from 'node:assert/strict'
import {firstBuild} from '../web/popular-loadouts.js'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {items,indexOf,wealth,autoBuy,purchase,preorder,buildFor,quickStatus,recommend,nextBuildItem,advancePurchase} from '../web/equipment.js'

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
      assert.equal(quickStatus(player,ids).target,indexOf(ids[jungle?1:0]))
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
  assert.equal(quickStatus(p,ids).target,indexOf(1422))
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

test('Kaizer finishes resistance boots and Meteor on the lane route, keeping Smite and saved builds separate',()=>{
  const h=heroes.find(h=>h.id===193)
  const plan=buildFor(h,null,'flash')
  assert.deepEqual(plan,[1422,1137,1327,1134,11311,1125])
  assert.equal(buildFor(h,null,'smite')[0],1533)
  const saved=[1421,1131,11311,1132,1325,1323]
  assert.deepEqual(buildFor(h,{193:saved},'flash'),saved)
  const p=new Match(h).player
  for(const [income,id,cost] of [[0,1411,250],[400,1422,450],[275,1111,275],[300,1218,300],[185,1124,185]]){
    p.gold+=income
    assert.deepEqual(recommend(p,plan),{i:indexOf(id),cost})
    assert.ok(purchase(p,indexOf(id)))
  }
  assert.deepEqual(p.bag.map(i=>items[i].id),[1422,1124])
})

test('recommended player and bot builds spend the same opening income across the entire roster',()=>{
  for(const h of heroes){
    const a=new Match(h).player,b=new Match(h).player
    const plan=buildFor(h,null,a.common)
    for(let total=300;total<=3000;total+=25){
      const offer=recommend(a,plan)
      if(offer)assert.ok(purchase(a,offer.i))
      autoBuy(b)
      const label=h.name+' at '+total
      assert.deepEqual(a.bag,b.bag,label)
      assert.equal(a.speed,b.speed,label)
      assert.equal(a.gold,b.gold,label)
      a.gold+=25;b.gold+=25
    }
  }
})

test('the recommended six slots match Popular in the original role, including Kaizer with Smite',()=>{
  for(const h of heroes){
    const spell=h.lane==='Jungle'||h.id===193?'smite':'flash'
    assert.deepEqual(buildFor(h,null,spell),firstBuild(h.id),h.name)
  }
})

test('Ying keeps lane income separate until 4:00 while building defenses and pierce on tier two',()=>{
  const g=new Match(heroes.find(h=>h.id===538),{arcana:{}})
  const [p,laner]=g.heroes
  const ids=buildFor(p.hero,null,p.common)
  const buy=(gold,id)=>{
    p.gold+=gold
    const status=quickStatus(p,ids)
    assert.equal(items[status.target].id,id)
    assert.ok(purchase(p,status.offers[0].i))
    assert.equal(p.gold,id===1511?50:0)
  }
  buy(0,1511)
  // The first purchase leaves 50 of the starting 300.
  buy(400,1523)
  buy(250,1411)
  buy(450,1422)
  assert.ok(Math.abs(p.speed-4.73)<1e-8)
  buy(2040,1534)
  assert.equal(wealth(p),3440)
  assert.equal(p.jungle.tier,2)
  for(const u of [p,laner])Object.assign(u,{x:50,y:50})
  const finish=()=>{
    const m=g.add(1,'minion',laner,1,1,1)
    m.reward={gold:100,xp:100}
    g.hurt(laner,m,10000)
  }
  g.time=240-1/30
  finish()
  assert.deepEqual([p.gold,laner.gold],[0,450])
  g.time=240
  finish()
  assert.deepEqual([p.gold,laner.gold],[80,580])
  buy(2010,1137)
  assert.equal(wealth(p),5530)
  assert.equal(p.jungle.tier,2)
  buy(1460,1533)
  assert.equal(wealth(p),6990)
  assert.equal(p.jungle.tier,3)
})

test('editing a later build slot in place gives the current offer a new countdown',()=>{
  const {player,ids}=pair(heroes[0],'Jungle')
  player.gold=300
  advancePurchase(player,ids,0)
  assert.equal(player.autoOrder.at,5)
  ids[5]=ids[5]===1111?1311:1111
  advancePurchase(player,ids,5)
  assert.deepEqual(player.bag,[])
  assert.equal(player.autoOrder.at,10)
})
