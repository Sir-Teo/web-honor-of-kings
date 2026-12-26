import test from 'node:test'
import assert from 'node:assert/strict'
import {popularLoadouts} from '../web/popular-loadouts.js'
import {readFileSync} from 'node:fs'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {items,indexOf,quote,purchase,sell,replaceGear,autoBuy,botUpgrade,buildFor,recommend,preorder,quickOffers,quickStatus,liveQuickStatus,advancePurchase} from '../web/equipment.js'

// A tier-two jungle item stays in the bag until boots and both core
// pieces are complete. Only then does it become the first advertised item.
function completed(plan){
  const [gear,boots,first,second,...rest]=plan
  return items[indexOf(gear)].jungle?[boots,first,second,gear,...rest]:plan
}

function shopper(h=heroes[0]){
  const p=new Match(h).player
  p.gold=50000
  return p
}

test('quick buy offers distinct components in recipe order and stops at an affordable upgrade',()=>{
  const p=shopper()
  const choices=(gold,...ids)=>{
    p.gold=gold
    const offers=quickOffers(p,ids)
    assert.deepEqual(offers[0]??null,recommend(p,ids))
    return offers.map(o=>[items[o.i].id,o.cost])
  }
  assert.deepEqual(choices(274,1124),[])
  assert.deepEqual(choices(299,1124),[[1111,275]])
  assert.deepEqual(choices(300,1124),[[1111,275],[1218,300]])
  assert.deepEqual(choices(300,1121),[[1111,275]])
  assert.deepEqual(choices(760,1124),[[1124,760]])
  assert.equal(preorder(p,1231),true)
  assert.deepEqual(choices(300,1124),[[1211,275],[1311,300]])
  assert.deepEqual(choices(820,1124),[[1221,820],[1311,300]])
  assert.equal(purchase(p,indexOf(1311)),true)
  assert.deepEqual(choices(820,1124),[[1221,820],[1218,300]])
  assert.deepEqual(choices(1740,1124),[[1231,1740]])
})

test('the full inventory warning only marks affordable targets blocked by space',()=>{
  const p=shopper()
  p.common='flash'
  const plan=[1421,1111,1111,1311,1311,1311]
  for(const id of plan)assert.ok(purchase(p,indexOf(id)))
  const check=ids=>quickStatus(p,ids).blocked
  assert.equal(check(plan),null)
  assert.equal(check([1422,1511,1349]),null)
  assert.equal(check([1111,1111,1111]),indexOf(1111))
  assert.equal(check([1221,1121]),null)
  assert.equal(check([1221]),indexOf(1221))
  p.gold=819
  assert.equal(check([1221]),null)
  p.gold++
  assert.ok(preorder(p,1121))
  assert.equal(check([1221]),null)
  assert.ok(purchase(p,indexOf(1121)))
  assert.equal(check([1221]),null)
})

test('every recipe uses cheaper components and an exported APK icon',()=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  for(const item of items){
    const file='items/'+item.id+'.png'
    assert.ok(sources[file].key)
    assert.equal(readFileSync('web/assets/'+file).readUInt32BE(16),64)
    assert.ok(item.recipe.reduce((n,id)=>n+items[indexOf(id)].price,0)<item.price)
  }
})
test('two swords combine at full inventory with exact credit and no double counting',()=>{
  const p=shopper()
  for(const i of [1,1,1,2,3,4])assert.ok(purchase(p,i))
  assert.equal(purchase(p,6),false)
  const sword=indexOf(1121)
  assert.equal(quote(p,sword).cost,300)
  p.gold=299
  assert.equal(purchase(p,sword),false)
  assert.deepEqual(p.bag,[1,1,1,2,3,4])
  p.gold++
  assert.ok(purchase(p,sword))
  assert.equal(p.gold,0)
  assert.equal(p.atk,p.hero.atk+95)
  assert.deepEqual(p.bag,[1,2,3,4,sword])
  assert.ok(sell(p,4))
  assert.equal(p.gold,510)
  assert.equal(p.atk,p.hero.atk+20)
  assert.equal(sell(p,4),false)
})
test('Bloodweeper credits both branches once and costs 2,000 gold even when built in stages',()=>{
  for(const [id,price] of [[1111,275],[1112,300],[1114,300]]){
    const p=shopper()
    p.gold=price-1
    assert.equal(purchase(p,indexOf(id)),false)
    p.gold++
    assert.ok(purchase(p,indexOf(id)))
    assert.equal(p.gold,0)
  }
  for(const staged of [true,false]){
    const p=shopper(),blood=indexOf(1132)
    p.gold=2000
    assert.equal(quote(p,blood).cost,2000)
    if(staged){
      for(const id of [1111,1111,1114,1311])assert.ok(purchase(p,indexOf(id)))
      assert.equal(quote(p,blood).cost,850)
      for(const [id,price] of [[1158,225],[1122,185]]){
        assert.equal(quote(p,indexOf(id)).cost,price)
        assert.ok(purchase(p,indexOf(id)))
      }
      assert.equal(quote(p,blood).cost,440)
    }
    assert.ok(purchase(p,blood))
    assert.equal(p.gold,0)
    assert.deepEqual(p.bag,[blood])
    assert.equal(p.atk,p.hero.atk+80)
    assert.equal(p.drain,.25)
    assert.ok(sell(p,0))
    assert.equal(p.gold,1200)
  }
})

test('boots upgrade in place and reject duplicates',()=>{
  const p=shopper()
  assert.ok(purchase(p,0))
  assert.equal(purchase(p,0),false)
  assert.equal(quote(p,indexOf(1423)).cost,450)
  assert.ok(purchase(p,indexOf(1423)))
  assert.equal(p.bag.length,1)
  assert.equal(p.haste,.85)
  assert.equal(purchase(p,indexOf(1422)),false)
  sell(p,0)
  assert.equal(p.haste,1)
  assert.equal(p.speed,3.85)
})
test('mana equipment survives a level and selling health does not revive',()=>{
  const g=new Match(heroes[1]),p=g.player
  p.gold=2000
  purchase(p,indexOf(1212))
  p.xp=140;g.tick(.01)
  assert.equal(p.maxMana,Math.round(640*15/14)+400)
  sell(p,0)
  assert.equal(p.maxMana,Math.round(640*15/14))
  p.hp=0
  purchase(p,2)
  assert.equal(p.hp,0)
  sell(p,0)
  assert.equal(p.hp,0)
})
test('armor and magic resistance reduce their respective damage types only',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  purchase(p,indexOf(1312))
  g.hurt(e,p,700);assert.equal(p.max-p.hp,600)
  g.hurt(e,p,700,true);assert.equal(p.max-p.hp,1300)
  p.gold=300;purchase(p,indexOf(1313))
  g.hurt(e,p,700,true);assert.equal(p.max-p.hp,1900)
  g.hurt(e,p,700,false,true);assert.equal(p.max-p.hp,2600)
})
test('every role can complete a six-slot build',()=>{
  for(const h of heroes){
    const p=shopper(h)
    for(let i=0;i<20;i++)autoBuy(p)
    assert.equal(p.bag.length,6,h.name)
    assert.ok(h.role!=='Mage'||p.magic>0)
  }
})

test('quick buy completes all role builds with incremental income',()=>{
  for(const h of heroes){
    const p=shopper(h),plan=buildFor(h)
    p.gold=0
    for(let tick=0;tick<200;tick++){
      p.gold+=100
      const offer=recommend(p,plan)
      if(!offer)continue
      const before=p.gold
      assert.ok(purchase(p,offer.i))
      assert.equal(before-p.gold,offer.cost)
    }
    assert.deepEqual(p.bag,completed(plan).map(indexOf),h.name)
    assert.equal(recommend(p,plan),null)
  }
})

test('quick buy combines partial recipes at capacity and respects repeated items',()=>{
  const p=shopper(),ids=[1232,1111,1111]
  p.bag=[1211,1211,1211,1111,1311,1112].map(indexOf)
  p.gold=270
  const offer=recommend(p,ids)
  assert.deepEqual(offer,{i:indexOf(1221),cost:270})
  purchase(p,offer.i)
  p.gold=275
  assert.deepEqual(recommend(p,ids),{i:indexOf(1211),cost:275})
  p.gold=5000
  purchase(p,indexOf(1232))
  assert.equal(recommend(p,ids).i,indexOf(1111))
})

test('player auto-buy keeps a manual Pearl upgrade and leaves room for the last planned item',()=>{
  const g=new Match(heroes.find(h=>h.id===123),{autoBuy:true})
  const u=g.player,plan=buildFor(u.hero)
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.time=u.roamClock=1200
  u.gold=20000
  for(const id of [1422,11311,1157])assert.ok(purchase(u,indexOf(id)))
  const original=u.gold
  g.tick(1/30)
  assert.equal(u.autoOrder.i,indexOf(1138))
  for(let i=0;i<150;i++)g.tick(1/30)
  assert.deepEqual(u.bag,[1422,1157,1138].map(indexOf))
  assert.equal(u.activeItem,1157)
  assert.equal(u.buildLog.at(-1).gold,-items[indexOf(1138)].price)
  assert.ok(u.gold>=original-items[indexOf(1138)].price)
  for(const id of plan.slice(3))assert.ok(purchase(u,indexOf(id)))
  assert.deepEqual(quickStatus(u,plan),{target:null,blocked:null,offers:[]})
  assert.equal(u.buildLog.filter(entry=>entry.item===indexOf(11311)).length,1)
})

test('a locked upgrade stages its usable active and rechecks component credit on the unlock tick',()=>{
  for(const [base,upgrade] of [[11311,1157],[1141,1156],[1328,1350],[1341,1351],[1239,1242]]){
    const u=shopper(),plan=[upgrade,1111]
    u.roamClock=1190
    advancePurchase(u,plan,1190)
    assert.equal(u.autoOrder.i,indexOf(base))
    assert.equal(advancePurchase(u,plan,1195).id,base)
    u.roamClock=1195
    advancePurchase(u,plan,1195)
    assert.equal(u.autoOrder.i,indexOf(1111))
    u.roamClock=1200
    assert.equal(advancePurchase(u,plan,1200),undefined)
    assert.equal(u.autoOrder.i,indexOf(upgrade))
    assert.equal(u.autoOrder.at,1205)
    const cost=items[indexOf(upgrade)].price-items[indexOf(base)].price
    assert.equal(u.autoOrder.cost,cost)
    const gold=u.gold
    assert.equal(advancePurchase(u,plan,1205).id,upgrade)
    assert.equal(u.gold,gold-cost)
    assert.equal(recommend(u,[base]),null)
    assert.equal(recommend(u,[base,upgrade]).i,indexOf(base))
    assert.ok(preorder(u,base))
    assert.equal(recommend(u,plan).i,indexOf(base))
  }
})

test('a spent Sanctuary cancels its automatic offer without preventing an explicit order',()=>{
  const u=shopper(),plan=[1337,1121]
  u.revives=1
  advancePurchase(u,plan,0)
  assert.equal(u.autoOrder.i,indexOf(1337))
  u.revives=2
  assert.equal(liveQuickStatus(u,plan).target,indexOf(1121))
  assert.equal(advancePurchase(u,plan,5),undefined)
  assert.equal(u.autoOrder.at,10)
  assert.equal(advancePurchase(u,plan,10).id,1121)
  assert.equal(liveQuickStatus(u,plan).target,null)
  assert.ok(preorder(u,1337))
  advancePurchase(u,plan,11)
  assert.equal(advancePurchase(u,plan,16).id,1337)
  assert.equal(u.revives,2)
  assert.equal(u.preorder,null)
})

test('invalid saved gear and duplicate boots fall back to the role build',()=>{
  const h=heroes[0]
  for(const ids of [null,[],[1411,1421,1111,1111,1111,1111],[0,1,2,3,4,5]]){
    assert.deepEqual(buildFor(h,{[h.id]:ids}),buildFor(h))
  }
})
test('Shadow Ripper credits both intermediate recipes and grants stats once',()=>{
  const u=shopper()
  for(const id of [11110,1112,1111,1113])assert.ok(purchase(u,indexOf(id)))
  assert.equal(quote(u,indexOf(1136)).cost,2040-300-300-275-300)
  assert.ok(purchase(u,indexOf(1123)))
  assert.ok(purchase(u,indexOf(1116)))
  assert.equal(quote(u,indexOf(1136)).cost,460)
  assert.ok(purchase(u,indexOf(1136)))
  assert.equal(u.bag.length,1)
  assert.equal(u.gold,50000-2040)
  assert.deepEqual(u.bonus,{attack:45,speed:35,crit:20,swift:7.5})
})

test('a preorder reserves Quick Buy for one item and then resumes the saved plan',()=>{
  const p=shopper(),plan=[1411]
  assert.ok(preorder(p,1121))
  for(const [gold,id,cost] of [[300,1111,275],[275,1111,275],[300,1121,300],[250,1411,250]]){
    p.gold=gold
    const offer=recommend(p,plan)
    assert.deepEqual(offer,{i:indexOf(id),cost})
    assert.ok(purchase(p,offer.i))
    if(id===1111){
      p.gold=274
      assert.equal(recommend(p,plan),null)
    }
  }
  assert.equal(p.preorder,null)
  assert.deepEqual(p.bag,[1121,1411].map(indexOf))
  assert.deepEqual(plan,[1411])
})

test('preorders support duplicate targets, cancellation and manual purchases',()=>{
  const p=shopper()
  purchase(p,indexOf(1111))
  assert.ok(preorder(p,1111))
  assert.equal(recommend(p,[]).i,indexOf(1111))
  assert.ok(preorder(p,1232))
  assert.equal(preorder(p,1533),false)
  assert.equal(p.preorder,1232)
  assert.ok(preorder(p,null))
  assert.equal(recommend(p,[]),null)
  preorder(p,1423)
  purchase(p,indexOf(1421))
  assert.equal(p.preorder,null)
  assert.equal(preorder(p,1423),false)
  assert.ok(preorder(p,1311))
  purchase(p,indexOf(1311))
  assert.equal(p.preorder,null)
})

test('recipe branches allocate owned copies once and match the final price',()=>{
  const p=shopper()
  p.bag=[1221,1211,1111,1311,1112,1113].map(indexOf)
  const {parts,cost}=quote(p,indexOf(1232))
  assert.equal(parts[0].owned,true)
  assert.equal(parts[0].parts.length,0)
  assert.deepEqual(parts[1].parts.map(n=>n.owned),[true,false])
  assert.equal(cost,2140-820-275)
  assert.ok(preorder(p,1232))
  p.gold=545
  assert.deepEqual(recommend(p,[]),{i:indexOf(1221),cost:545})
})

test('every catalogue item can be preordered with incremental income at full recipe credit',()=>{
  for(const item of items){
    const p=shopper()
    p.gold=0
    p.roamClock=1200 // Pearl of Origin becomes purchasable at 20:00.
    if(item.jungle)p.common='smite'
    assert.ok(preorder(p,item.id),item.name)
    for(let gold=25;gold<item.price+25;gold+=25){
      p.gold+=25
      const offer=recommend(p,[1411])
      if(!offer)continue
      assert.ok(purchase(p,offer.i),item.name)
      if(!p.preorder){
        assert.equal(gold-p.gold,item.price,item.name)
        break
      }
    }
    assert.equal(p.preorder,null,item.name)
    assert.deepEqual(p.bag,[indexOf(item.id)],item.name)
  }
})

test('bots finish the same six items as the shop across every lane and Smite override',()=>{
  for(const h of heroes)for(const lane of ['Clash Lane','Mid Lane','Jungle','Farm Lane','Roaming']){
    const hero={...h,lane}
    for(const common of ['flash','smite']){
      const u=shopper(hero)
      u.common=common
      u.gold=0
      const plan=buildFor(hero,null,common)
      const label=[hero.name,lane,common].join(' · ')
      for(let n=0;n<180;n++){
        u.gold+=100
        autoBuy(u)
      }
      assert.deepEqual(u.bag.map(i=>items[i].id),completed(plan),label)
      const purchases=u.buildLog.map(row=>items[row.item].id)
      assert.deepEqual(purchases.filter(id=>plan.includes(id)),completed(plan),label)
      assert.equal(u.gold,18000-plan.reduce((n,id)=>n+items[indexOf(id)].price,0),label)
      assert.equal(!!u.roam,lane==='Roaming'&&common!=='smite',label)
      const magic=hero.id===537||['Mage','Support'].includes(hero.role)
      if(common==='smite'){
        assert.equal(u.jungle.stat,magic?'magic':hero.role==='Tank'?'health':'attack',label)
        assert.equal(u.jungle.tier,3,label)
      }else assert.ok(!u.jungle,label)
      if(hero.id===537&&!u.roam&&!u.jungle){
        assert.ok(u.bonus.attack>0&&u.bonus.speed>0,label)
        assert.ok(u.weapons.has(1135)&&u.weapons.has(1159),label)
      }else if(magic)assert.ok(u.magic>0,label)
      else if(hero.role!=='Tank')assert.ok(u.bonus.attack>0,label)
    }
  }
})

test('bots buy affordable components in combat and combine them while retreating',()=>{
  const g=new Match(heroes[0])
  const u=g.heroes[5]
  // A Fighter without a dedicated non-Smite build uses the Sunglow opener.
  u.hero={...heroes.find(h=>h.id===129),lane:'Clash Lane'}
  u.common='flash'
  u.bag=[1111,1411].map(indexOf)
  u.buildStep=2
  u.gold=300
  g.time=12
  g.bot(u,1/30)
  assert.deepEqual(u.bag.map(i=>items[i].id),[1111,1411,1311])
  assert.equal(u.gold,0)
  assert.equal(u.buildStep,2)
  u.gold=185
  u.hp=1
  g.time+=.5
  g.bot(u,1/30)
  assert.equal(u.buildStep,3)
  assert.equal(u.gold,0)
  assert.deepEqual(u.bag.map(i=>items[i].id),[1411,1122])
  assert.deepEqual(u.buildLog.at(-1).used,[1111,1311].map(indexOf))
})

test('uneven bot income finishes every recipe with exact gold and no stranded components',()=>{
  for(const h of heroes){
    const u=shopper(h)
    const plan=buildFor(h,null,u.common)
    let remaining=plan.reduce((sum,id)=>sum+items[indexOf(id)].price,0)
    u.gold=0
    for(let step=0;step<220;step++){
      const income=Math.min(remaining,[3,25,72,300,113,48,175][step%7])
      remaining-=income
      u.gold+=income
      autoBuy(u)
      assert.ok(u.bag.length<=6&&u.gold>=0)
    }
    assert.equal(u.gold,0,h.name)
    assert.deepEqual(u.bag,completed(plan).map(indexOf),h.name)
  }
})

test('Team setup shows the exact upgrade and extra gold that bots use after 20 minutes',()=>{
  let upgrades=new Set()
  for(const h of heroes)for(const lane of ['Clash Lane','Mid Lane','Jungle','Farm Lane','Roaming']){
    const hero={...h,lane}
    for(const common of ['flash','smite']){
      const u=shopper(hero)
      u.common=common
      u.roamClock=1199
      for(let i=0;i<20;i++)autoBuy(u)
      const before=u.bag.slice(),gold=u.gold
      const expected=before.map(i=>botUpgrade(hero,common,items[i]))
      assert.ok(expected.filter(Boolean).length<=1)
      u.roamClock=1200
      autoBuy(u)
      const slot=expected.findIndex(Boolean)
      if(slot<0){
        assert.deepEqual(u.bag,before)
        assert.equal(u.gold,gold)
      }else{
        const upgrade=expected[slot]
        upgrades.add(upgrade.id)
        assert.deepEqual(u.bag,before.filter((_,i)=>i!==slot).concat(indexOf(upgrade.id)))
        assert.equal(gold-u.gold,upgrade.price-items[before[slot]].price)
      }
    }
  }
  assert.deepEqual(upgrades,new Set([1242,1157,1156,1350,1351]))
})

test('bot custom slots buy components, count duplicates and finish Pearl upgrades when unlocked',()=>{
  const u=shopper()
  u.botBuild=[1156,1422,1111,1111,1131,1335]
  const ids=()=>u.bag.map(i=>items[i].id).sort()
  u.gold=300
  autoBuy(u)
  assert.equal(u.bag.length,1)
  assert.ok(u.gold<300)
  for(let i=0;i<200;i++){u.gold+=100;autoBuy(u)}
  assert.deepEqual(ids(),[1141,...u.botBuild.slice(1)].sort())
  u.roamClock=1200
  autoBuy(u)
  assert.deepEqual(ids(),u.botBuild.slice().sort())
  const gold=u.gold
  autoBuy(u)
  assert.equal(u.gold,gold)
})

test('every catalog item can lead a custom bot build with incremental income',()=>{
  for(const {id,name} of items){
    const u=shopper()
    u.gold=300
    u.common='smite'
    u.botBuild=[id,1131,1132,1133,1325,1226]
    for(let step=0;step<180;step++){
      u.roamClock=step*10
      autoBuy(u)
      u.gold+=100
    }
    assert.deepEqual(u.bag.map(i=>items[i].id).sort(),u.botBuild.slice().sort(),name)
  }
})

for(const [id,ids] of [
  [169,[1425,1126,1136,1133,1141,1155]],
  [112,[1425,1135,1133,1155,1126,1138]],
  [174,[1425,1133,1136,1155,11210,1141]],
  [142,[1424,1233,1232,1240,1231,1238]],
  [106,[1424,1233,1240,1232,1231,1238]],
  [109,[1424,1233,1232,1240,1238,1231]],
  [152,[1426,12211,1234,1235,1727,1239]],
  [110,[1424,12211,1234,1727,1232,1231]],
  [166,[1422,13310,1331,1327,1335,1338]],
  [123,[1422,11311,1138,1338,1125,11210]],
  [117,[1422,1137,1338,11311,1138,1347]],
  [537,[1425,1135,1159,1126,1141,1155]]
]){
  const hero=heroes.find(h=>h.id===id)
  test(hero.name+' spends the same opening gold in Quick Buy and on the default bot plan',()=>{
    const player=new Match(hero,{arcana:{}}).player,bot=new Match(hero,{arcana:{}}).player
    const plan=buildFor(hero,null,'flash')
    assert.deepEqual(plan,ids)
    const [popular]=popularLoadouts(hero)
    assert.deepEqual(plan,popular.builds[id])
    assert.deepEqual(player.arcana,popular.arcana[id])
    assert.equal(player.common,id===166||id===537?'flash':popular.spells[id])
    for(const [income,item,cost] of [[0,1411,250],[400,ids[0],450]]){
      player.gold+=income
      bot.gold+=income
      const offer=recommend(player,plan)
      assert.deepEqual(offer,{i:indexOf(item),cost})
      assert.ok(purchase(player,offer.i))
      autoBuy(bot)
      assert.deepEqual(bot.bag,player.bag)
      assert.equal(bot.gold,player.gold)
      assert.equal(bot.speed,player.speed)
    }
    const custom=[1422,1131,1132,1133,1325,1226]
    assert.deepEqual(buildFor(hero,{[id]:custom},'flash'),custom)
    const mage=hero.role==='Mage'||id===537
    assert.equal(buildFor(hero,null,'smite')[0],mage?1531:1533)
    assert.equal(buildFor({...hero,lane:'Roaming'},null,'flash')[0],mage?1747:1723)
  })
}

test('selling and buying back a health item never heals',()=>{
  const g=new Match(heroes[0]),p=g.player,i=indexOf(1327)
  p.gold=50000
  assert.ok(purchase(p,i))
  p.hp=300;p.mana=0
  for(let n=0;n<3;n++){
    assert.ok(sell(p,0));assert.ok(purchase(p,i))
    assert.equal(p.hp,300);assert.equal(p.mana,0)
  }
  p.hp=p.max
  assert.ok(sell(p,0));assert.ok(purchase(p,i))
  assert.equal(p.hp,p.max)
})

function fullBag(){
  const u=shopper()
  u.common='flash'
  for(const id of [1111,1311,1111,1112,1421,1337])assert.ok(purchase(u,indexOf(id)))
  u.roamClock=72
  return u
}

test('full bag replacement selects an exact duplicate and records both transactions at the same time',()=>{
  const u=fullBag(),before=u.bag.slice(),rod=indexOf(1221)
  u.gold=655.25
  u.autoOrder={at:80}
  let bought
  u.onPurchase=id=>bought=id
  assert.ok(replaceGear(u,rod,2,before))
  assert.equal(bought,1221)
  assert.equal(u.autoOrder,null)
  assert.equal(u.gold,.25)
  const kept=before.filter((_,n)=>n!==2)
  assert.deepEqual(u.bag,[...kept,rod])
  assert.deepEqual(u.buildLog.slice(-2),[
    {at:72,action:'sell',item:before[2],gold:165,used:[],bag:kept},
    {at:72,action:'buy',item:rod,gold:-820,used:[],bag:u.bag}
  ])
  assert.equal(replaceGear(u,rod,2,before),false)
})

test('an unaffordable or stale replacement never sells first or consumes the pending order',()=>{
  for(const reason of ['gold','empty','stale','same','invalid','upgrade','boots','jungle','pearl','slot']){
    const u=fullBag(),bag=u.bag.slice()
    const id={same:1111,invalid:-5,upgrade:1121,boots:1422,jungle:1511,pearl:1349}[reason]??1221
    if(reason==='stale')assert.ok(purchase(u,indexOf(1121)))
    if(reason==='empty'){sell(u,5);bag.pop()}
    if(reason==='gold')u.gold=654.99
    u.autoOrder={at:80};u.preorder=1121
    const before=structuredClone([u.bag,u.gold,u.buildLog,u.autoOrder,u.preorder,u.hp,u.mana,u.kept])
    assert.equal(replaceGear(u,indexOf(id),reason==='slot'?6:0,bag),false,reason)
    assert.deepEqual([u.bag,u.gold,u.buildLog,u.autoOrder,u.preorder,u.hp,u.mana,u.kept],before,reason)
  }
})

test('confirmed replacement uses the same wounded health, stats and cooldown rules as a manual sale and purchase',()=>{
  const a=fullBag(),b=fullBag()
  for(const p of [a,b]){
    p.hp-=950
    p.mana-=80
  }
  const target=indexOf(1221)
  assert.ok(replaceGear(a,target,5,a.bag.slice()))
  assert.ok(sell(b,5))
  assert.ok(purchase(b,target))
  for(const key of ['hp','mana','max','maxMana','kept','bonus','bootReady','bag','gold','buildLog'])
    assert.deepEqual(a[key],b[key],key)
})
