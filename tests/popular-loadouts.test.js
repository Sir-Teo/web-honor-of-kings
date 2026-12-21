import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {commonSkills} from '../web/common.js'
import {count} from '../web/arcana.js'
import {nextBuildItem,purchase,validBuild,items,indexOf} from '../web/equipment.js'
import {Match} from '../web/game.js'
import {applyLoadout,loadoutPages,matchBuild} from '../web/loadouts.js'
import {popularLoadouts} from '../web/popular-loadouts.js'

for(const hero of heroes)test(hero.name+' has two complete, purchasable Popular setups',()=>{
  const options=popularLoadouts(hero),id=hero.id
  assert.equal(options.length,2)
  assert.notDeepEqual(options[0].builds[id].concat(options[0].arcana[id]),options[1].builds[id].concat(options[1].arcana[id]))
  for(const {builds,spells,arcana} of options){
    assert.ok(validBuild(builds[id]))
    assert.ok(commonSkills[spells[id]])
    for(let c=0;c<3;c++)assert.equal(count(arcana[id],c),10)
    const settings={},pages=loadoutPages(hero,settings)
    pages[1]={builds,spells,arcana}
    assert.ok(applyLoadout(hero,settings,pages,1))
    const player=new Match(hero).player
    player.common=settings.spells[id]
    player.gold=50000
    const plan=matchBuild(player,settings)
    assert.deepEqual(plan,builds[id])
    // With enough money to buy any item outright, the recommended
    // pages still open through their role upgrades. Other pages keep
    // the manual slot order.
    const [role,boots,core1,core2,...rest]=plan
    const order=plan.join()!==options[0].builds[id].join()?plan:
      role===1533?[1511,1523,1411,boots,core1,core2,role,...rest]:
      items[indexOf(role)].roam?[1701,items[indexOf(role)].recipe[0],1411,...plan]:plan
    for(const id of order){
      const {offer}=nextBuildItem(player,plan)
      assert.equal(items[offer.i].id,id)
      assert.ok(purchase(player,offer.i))
    }
    assert.equal(nextBuildItem(player,plan),null)
    assert.deepEqual(player.bag.map(i=>items[i].id).sort(),plan.slice().sort())
    assert.equal(player.gold,50000-plan.reduce((n,id)=>n+items[indexOf(id)].price,0))
  }
})

test('changing a Popular setup cannot edit its template',()=>{
  const h=heroes.find(h=>h.id===167)
  const [a,b]=popularLoadouts(h)
  assert.equal(a.spells[h.id],'smite')
  a.builds[h.id].fill(0)
  a.arcana[h.id].fill(0)
  const [fresh]=popularLoadouts(h)
  assert.deepEqual(fresh.builds[h.id],b.builds[h.id])
  assert.equal(fresh.arcana[h.id][18],7)
  assert.equal(fresh.arcana[h.id][10],3)
})
