import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {assigned} from '../web/lanes.js'
import {plannedGear} from '../web/shop-presets.js'
import {preset,pageFor} from '../web/arcana.js'
import {buildFor,indexOf,items,validBuild,liveQuickStatus,advancePurchase} from '../web/equipment.js'
import {openingOfferIcons} from '../web/quick-buy.js'
import {loadoutPages,applyLoadout,activeLoadout,spellFor,copiedBuild,storeBuild,matchBuild} from '../web/loadouts.js'

const [arthur,angela]=heroes
test('preview and presets consume each held copy only once without changing the bag',()=>{
  const bag=[indexOf(1111),indexOf(1211),indexOf(1111)]
  const before=bag.slice()
  const plan=plannedGear({bag},[1111,1111,1111,1211,1211,1132])
  assert.deepEqual(plan.map(slot=>slot.owned),[true,true,false,true,false,false])
  assert.deepEqual(bag,before)
})

test('plan progress reserves exact upgrades first and marks exhausted Sanctuary separately',()=>{
  const u={bag:[1157,1157,1141].map(indexOf),revives:2}
  const ids=[11311,11311,1157,1349,1156,1337]
  const plan=plannedGear(u,ids)
  assert.deepEqual(plan.map(p=>p.owned),[true,false,true,false,false,false])
  assert.deepEqual(plan.map(p=>p.item.id),ids)
  assert.deepEqual(plan.filter(p=>p.exhausted).map(p=>p.item.id),[1337])
  assert.deepEqual(u.bag,[1157,1157,1141].map(indexOf))
  assert.deepEqual(plannedGear({bag:[indexOf(1157)]},[11311,1157]).map(p=>p.owned),[false,true])
})
const legacy=()=>({builds:{166:[1111,1131,1124,1132,1325,1323]},spells:{166:'heal'},arcana:{166:preset('Tank')}})

test('old saves become slot one and uncommitted edits stay isolated',()=>{
  const settings=legacy(),pages=loadoutPages(arthur,settings)
  assert.equal(activeLoadout(arthur,settings),0)
  assert.deepEqual(pages[0],settings)
  pages[0].builds[166][0]=1311
  pages[0].arcana[166].fill(0)
  assert.deepEqual(settings,legacy())
  assert.equal(pages.length,3)
})
test('switching after a reload preserves edits from quick spell, Arcana and shop shortcuts',()=>{
  let settings=legacy()
  const pages=loadoutPages(arthur,settings)
  pages[1].spells[166]='smite'
  pages[1].arcana[166]=preset('Speed')
  applyLoadout(arthur,settings,pages,1)
  assert.equal(activeLoadout(angela,settings),0)
  assert.equal(spellFor(angela,settings),'flash')
  assert.ok(items[indexOf(buildFor(arthur,settings.builds,spellFor(arthur,settings))[0])].jungle)
  settings.spells[166]='flash'
  settings.builds[166]=[1311,1131,1124,1132,1325,1323]
  settings.arcana[166]=preset('Physical')
  settings=JSON.parse(JSON.stringify(settings))
  applyLoadout(arthur,settings,loadoutPages(arthur,settings),0)
  assert.deepEqual(settings.builds,legacy().builds)
  assert.deepEqual(pageFor(arthur,settings.arcana),preset('Tank'))
  assert.equal(spellFor(arthur,settings),'heal')
  applyLoadout(arthur,settings,loadoutPages(arthur,settings),1)
  assert.equal(settings.builds[166][0],1311)
  assert.equal(spellFor(arthur,settings),'flash')
  assert.deepEqual(pageFor(arthur,settings.arcana),preset('Physical'))
})
test('saving and editing all three loadouts keeps automatic spells and opening gear tied to the lane',()=>{
  const jungle=assigned(arthur,'Jungle'),roam=assigned(arthur,'Roaming')
  let settings={}
  applyLoadout(arthur,settings,loadoutPages(arthur,settings),0)
  for(const [hero,spell,first] of [[jungle,'smite',1511],[arthur,'flash',1411],[roam,'heal',1701]]){
    for(const slot of [1,2,0]){
      const pages=loadoutPages(hero,settings)
      assert.equal(spellFor(hero,pages[slot]),spell)
      pages[slot].arcana[166]=preset(['Tank','Speed','Physical'][slot])
      assert.ok(applyLoadout(hero,settings,pages,slot))
      settings=JSON.parse(JSON.stringify(settings))
      assert.equal(activeLoadout(hero,settings),slot)
      assert.equal(settings.spells[166],undefined)
      assert.equal(spellFor(hero,settings),spell)
      const player={hero,common:spellFor(hero,settings),bag:[],gold:300}
      assert.deepEqual(openingOfferIcons(player,settings),[items[indexOf(first)].icon])
    }
  }
})
test('a manually chosen lane recommendation stays explicit across lane and loadout changes',()=>{
  const jungle=assigned(arthur,'Jungle')
  let settings={}
  const pages=loadoutPages(arthur,settings)
  pages[0].spells[166]='flash'
  applyLoadout(arthur,settings,pages,0)
  const next=loadoutPages(jungle,settings)
  next[2].spells[166]='smite'
  applyLoadout(jungle,settings,next,2)
  for(const [hero,expected] of [[arthur,['flash','flash','smite']],[jungle,['flash','smite','smite']]]){
    for(const slot of [0,1,2]){
      settings=JSON.parse(JSON.stringify(settings))
      applyLoadout(hero,settings,loadoutPages(hero,settings),slot)
      assert.equal(spellFor(hero,settings),expected[slot])
    }
  }
})
test('invalid slots and stale saved IDs fall back without modifying preferences',()=>{
  const settings=legacy()
  settings.loadouts={166:{active:14,slots:[null,{spells:{166:'bad'},arcana:{166:[0]},builds:{166:[-1]}}]}}
  const pages=loadoutPages(arthur,settings)
  assert.equal(activeLoadout(arthur,settings),0)
  assert.equal(pages[1].spells[166],'flash')
  assert.deepEqual(pages[1].builds[166],buildFor(arthur))
  assert.deepEqual(pages[1].arcana[166],pageFor(arthur))
  assert.equal(applyLoadout(arthur,settings,pages,3),false)
})

test('report imports retain duplicate items, fill empty slots and leave the other pages untouched',()=>{
  const settings=legacy(),before=structuredClone(settings)
  const bag=[1111,1111,1422].map(indexOf)
  const preview=copiedBuild(arthur,bag,loadoutPages(arthur,settings)[0])
  assert.deepEqual(preview.ids,[1111,1111,1422,1131,1124,1132])
  assert.deepEqual(settings,before)
  assert.equal(storeBuild(arthur,settings,0,bag),true)
  assert.deepEqual(settings.builds[166],preview.ids)
  assert.deepEqual(settings.arcana,before.arcana)
  assert.deepEqual(settings.spells,before.spells)
  assert.equal(storeBuild(arthur,settings,1,[]),false)
  assert.equal(storeBuild(arthur,settings,1,[1421,1422].map(indexOf)),false)
  assert.equal(storeBuild(arthur,settings,1,[1533,1724].map(indexOf)),false)
})

test('jungle imports select Smite only on the destination and replace incompatible roaming gear',()=>{
  const settings=legacy(),pages=loadoutPages(arthur,settings)
  pages[1].builds[166]=[1724,1422,1333,1335,1341,1347]
  pages[1].arcana[166]=preset('Speed')
  applyLoadout(arthur,settings,pages,0)
  const before=structuredClone(settings)
  assert.ok(storeBuild(arthur,settings,1,[indexOf(1533)]))
  const result=loadoutPages(arthur,JSON.parse(JSON.stringify(settings)))
  assert.deepEqual(result[1].builds[166],[1533,1422,1333,1335,1341,1347])
  assert.equal(result[1].spells[166],'smite')
  assert.deepEqual(result[1].arcana[166],preset('Speed'))
  assert.deepEqual(settings.builds,before.builds)
  assert.deepEqual(settings.spells,before.spells)
  assert.deepEqual(settings.loadouts[166].slots[2],before.loadouts[166].slots[2])
  assert.equal(activeLoadout(arthur,settings),0)
})

test('in-match presets use the live spell and edit only the selected equipment',async()=>{
  const {shopSlot,editMatchBuild}=await import('../web/loadouts.js')
  const settings=legacy(),player={hero:arthur,common:'heal'}
  const pages=loadoutPages(arthur,settings)
  pages[2].spells[166]='smite'
  pages[2].builds[166]=[1531,1131,1124,1132,1325,1323]
  applyLoadout(arthur,settings,pages,0)
  const before=structuredClone(settings)
  assert.equal(shopSlot(player,settings),0)
  player.shopSlot=2
  assert.ok(!matchBuild(player,settings).includes(1531))
  player.common='smite'
  assert.deepEqual(matchBuild(player,settings),pages[2].builds[166])
  assert.deepEqual(settings,before)
  const edited=[1211,1211,1124,1132,1325,1323]
  editMatchBuild(player,settings,edited)
  assert.deepEqual(matchBuild(player,settings),edited)
  editMatchBuild(player,settings,null)
  assert.deepEqual(matchBuild(player,settings),buildFor(arthur,{},'smite'))
  delete before.loadouts[166].slots[2].builds[166]
  assert.deepEqual(settings,before)
  assert.equal(activeLoadout(arthur,settings),0)
  assert.equal(shopSlot({hero:arthur},settings),0)
})

test('preset preview counts duplicate items and keeps a live preorder first',async()=>{
  const {nextBuildItem,recommend}=await import('../web/equipment.js')
  const u={hero:arthur,bag:[indexOf(1111)],gold:300,common:'heal',preorder:1211}
  const ids=[1111,1111,1131]
  assert.equal(nextBuildItem(u,ids).i,indexOf(1111))
  assert.equal(recommend(u,ids).i,indexOf(1211))
  u.preorder=null
  assert.equal(recommend(u,ids).i,indexOf(1111))
  u.bag.push(indexOf(1111))
  assert.equal(nextBuildItem(u,ids).i,indexOf(1131))
  assert.equal(nextBuildItem(u,[1111,1111]),null)
})

test('edits after applying a loadout leave the saved inactive slots intact',()=>{
  const settings=legacy(),pages=loadoutPages(arthur,settings)
  assert.ok(applyLoadout(arthur,settings,pages,1))
  pages[0].builds[166].fill(1311)
  pages[0].spells[166]='sprint'
  assert.deepEqual(loadoutPages(arthur,settings)[0],legacy())
})

test('leaving Smite never repeats an item, even with a recommended jungle build',()=>{
  for(const hero of heroes){
    const jungle=buildFor(hero,{},'smite')
    const ids=buildFor(hero,{[hero.id]:jungle},'flash')
    assert.equal(new Set(ids).size,6,hero.name+' '+ids)
    assert.ok(ids.every(id=>items[indexOf(id)]&&!items[indexOf(id)].jungle),hero.name)
    assert.equal(ids.filter(id=>items[indexOf(id)].stats.move).length,jungle.filter(id=>items[indexOf(id)].stats.move).length)
  }
})

test('a saved jungle build with every lane item except boots still opens Quick Buy without Smite',()=>{
  const hero=heroes.find(h=>h.id===169),settings={}
  const saved=[1533,1126,1136,1133,1141,1155]
  assert.ok(storeBuild(hero,settings,2,saved.map(indexOf)))
  const reload=JSON.parse(JSON.stringify(settings))
  const player={hero,common:'flash',shopSlot:2,bag:[],gold:300}
  const ids=matchBuild(player,reload)
  assert.deepEqual(openingOfferIcons(player,reload),[items[indexOf(1411)].icon])
  assert.deepEqual(ids,[1425,...saved.slice(1)])
  assert.equal(liveQuickStatus(player,ids).target,indexOf(1425))
  assert.deepEqual(reload,settings)
  player.common='smite'
  assert.deepEqual(matchBuild(player,reload),saved)
  assert.ok(applyLoadout(hero,reload,loadoutPages(hero,reload),2))
  reload.spells[hero.id]='heal'
  assert.deepEqual(buildFor(hero,reload.builds,spellFor(hero,reload)),ids)
  assert.deepEqual(reload.builds[hero.id],saved)
})

test('a non-Smite fallback replaces only the jungle slot when all other defaults are already planned',()=>{
  for(const id of [169,538,167,153,129]){
    const hero=heroes.find(h=>h.id===id)
    const [boots,...lane]=buildFor(hero,{},'flash')
    for(let slot=0;slot<6;slot++){
      const saved=lane.slice(),expected=lane.slice()
      saved.splice(slot,0,1533)
      expected.splice(slot,0,boots)
      const plan=buildFor(hero,{[id]:saved},'flash')
      assert.ok(validBuild(plan),hero.name)
      assert.deepEqual(plan,expected)
      const player={hero,common:'flash',gold:300,bag:lane.map(indexOf)}
      assert.equal(liveQuickStatus(player,plan).target,indexOf(boots))
      assert.equal(saved[slot],1533)
    }
  }
})

test('a changed preset or edit cancels the pending spend before the next tick, even with the same first item',async()=>{
  const {selectShopSlot,editMatchBuild}=await import('../web/loadouts.js')
  const settings=legacy(),player={hero:arthur,common:'heal',bag:[],gold:300}
  const pages=loadoutPages(arthur,settings)
  const plan=matchBuild(player,settings)
  pages[1].builds[166]=plan.slice()
  pages[2].builds[166]=[...plan.slice(0,5),1211]
  applyLoadout(arthur,settings,pages,0)
  const tick=t=>advancePurchase(player,matchBuild(player,settings),t)
  tick(0)
  selectShopSlot(player,settings,1)
  assert.equal(player.autoOrder.at,5)
  selectShopSlot(player,settings,2)
  assert.equal(player.autoOrder,null)
  selectShopSlot(player,settings,0)
  tick(5)
  assert.equal(player.autoOrder.at,10)
  editMatchBuild(player,settings,plan)
  assert.equal(player.autoOrder.at,10)
  editMatchBuild(player,settings,[...plan.slice(0,5),1211])
  assert.equal(player.autoOrder,null)
  editMatchBuild(player,settings,plan)
  tick(10)
  assert.equal(player.autoOrder.at,15)
  editMatchBuild(player,settings,null)
  assert.equal(player.autoOrder,null)
  assert.deepEqual(player.bag,[])
  assert.equal(player.gold,300)
})
