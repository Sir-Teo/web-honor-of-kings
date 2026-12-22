import {test} from 'node:test'
import assert from 'node:assert/strict'
import {items,indexOf,quote} from '../web/equipment.js'
import {layoutFor} from '../web/shop-modes.js'
import {tier,componentTree,shopRows,catalogOrder,upgradesByPart} from '../web/shop-layout.js'

test('shop indexes preserve IDs, category order and unique upgrades for repeated parts',()=>{
  const all=[...items.keys()]
  assert.equal(indexOf('1411'),-1)
  assert.equal(indexOf(-1),-1)
  for(const [i,item] of items.entries()){
    assert.equal(indexOf(item.id),i)
    assert.deepEqual(upgradesByPart[i],all.filter(j=>items[j].recipe.includes(item.id)))
    const group=all.filter(j=>items[j].category===item.category)
    assert.deepEqual(catalogOrder(item.category,i),[i,...group.filter(j=>j!==i)])
    assert.deepEqual(catalogOrder(item.category),group)
  }
  assert.deepEqual(catalogOrder('All'),all)
})

test('all three shop layouts share the catalog, locked recipes and component credit',()=>{
  assert.equal(layoutFor({shopLayout:'removed'}),'classic')
  for(const bag of [[],[1111,1111,1311,1211],[1111,1311,1211,1511,1121,1349]]){
    const p={gold:1000,bag:bag.map(indexOf),common:'smite'}
    const order=items.map((_,i)=>i)
    const compact=shopRows(p,order,'compact'),detailed=shopRows(p,order,'detailed')
    for(const i of order){
      const deal=quote(p,i)
      for(const rows of [compact,detailed]){
        const row=rows.split('data-look="'+i+'"')[1].split('</button>')[0]
        assert.equal(row.includes('saving'),!deal.affordable)
        assert.ok(row.includes('<b>'+deal.cost+'</b>'))
      }
      const tree=componentTree(p,i)
      assert.ok(tree.includes('data-node="'+i+'" data-price="'+deal.cost+'"'))
      assert.equal(tree.match(/aria-pressed="true"/g).length,1)
      assert.equal(tree.match(/class="held /g)?.length||0,deal.used.length)
    }
  }
})
test('free boot exchange retains the original tier and only credits the old pair',()=>{
  const p={bag:[indexOf(1421)],gold:0,boots:1421,roamClock:301,bootReady:300}
  const i=indexOf(1422)
  assert.equal(tier(items[i]),'mid')
  assert.match(shopRows(p,[i],'compact'),/>Switch</)
  const tree=componentTree(p,i)
  assert.match(tree,/Free switch/)
  assert.match(tree,/Shadow Boots · Owned/)
  assert.doesNotMatch(tree,/Boots of Speed/)
})
