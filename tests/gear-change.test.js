import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {gearChanges} from '../web/gear-change.js'
import {indexOf,purchase,quote,refreshGear,replaceGear,roamingGap} from '../web/equipment.js'

function buy(u,ids){
  for(const id of ids)assert.ok(purchase(u,indexOf(id)),String(id))
}
function setup(ids,hero=166){
  const u=new Match(heroes.find(h=>h.id===hero)).player
  u.gold=50000
  u.roamClock=1200
  buy(u,ids)
  u.roamClock=1500
  return u
}
function preview(u,id,slot){
  const i=indexOf(id),deal=quote(u,i)
  assert.ok(slot===undefined?deal.allowed:deal.needsSlot)
  const copy=structuredClone(deal)
  const {rows}=gearChanges(u,i,deal,slot)
  assert.deepEqual(deal,copy)
  return Object.fromEntries(rows.map(r=>[r.name,r.change+r.unit]))
}

test('net changes consume both components and include modifiers to the full build',()=>{
  assert.deepEqual(preview(setup([1111,1111]),1121),{Attack:'35'})
  assert.deepEqual(preview(setup([1221,1221]),1232),{'Magic attack':'33'})
  assert.deepEqual(preview(setup([1158,1122]),1132),{
    'Max HP':'50',Attack:'10',Lifesteal:'13%','Physical skill lifesteal':'25%'
  })
  assert.deepEqual(preview(setup([1141,1349]),1156),{Armor:'-150','Magic defense':'-150'})
  const u=setup([1129,11211,1111])
  u.dread=2
  refreshGear(u)
  assert.deepEqual(preview(u,1159),{'Max HP':'150',Attack:'-5'})
  assert.equal(u.dread,2)
})

test('stat caps, learned movement and resource types apply to a projected upgrade',()=>{
  const boots=preview(setup([1421],142),1424)
  assert.deepEqual(boots,{'Max mana':'400',Armor:'-100','Magic defense':'-50','Magic pierce':'60'})
  assert.ok(!('Max mana' in preview(setup([1421]),1424)))
  assert.deepEqual(preview(setup([1336,1336,1411]),1423),{'Move speed':'20'})
  assert.deepEqual(preview(setup([1721]),1747),{})
  const parts=[1422,1131,1136,1135,1141]
  assert.equal(preview(setup(parts),1347)['Move speed'],'19.2')
  const u=setup(parts,110)
  u.ranks[1]=2
  assert.equal(preview(u,1347)['Move speed'],'20.9')
})

test('a trade forecasts the precise slot, keeping active effects and receipts intact',()=>{
  const u=setup([1123,1111,1311,1112,1421,1337])
  const before=structuredClone({bag:u.bag,gold:u.gold,log:u.buildLog,bonus:u.bonus})
  u.stormStrike=3
  u.veil=288
  assert.deepEqual(preview(u,1221,5),{
    'Max HP':'-900','Magic attack':'120',Armor:'-150','Magic defense':'-150','Cooldown reduction':'-5%'
  })
  assert.deepEqual(preview(u,1221,1),{Attack:'-20','Magic attack':'120'})
  assert.equal(u.stormStrike,3)
  assert.equal(u.veil,288)
  assert.deepEqual({bag:u.bag,gold:u.gold,log:u.buildLog,bonus:u.bonus},before)
})

test('the preview respects a roaming tie, then includes a transfer without changing either wearer',()=>{
  const [u,ally]=new Match(heroes[0]).heroes
  u.gold=5110
  ally.gold=5000
  buy(ally,[1724])
  buy(u,[1721,1111,1111,1111,1111,1111])
  assert.equal(roamingGap(u),-110)
  assert.deepEqual(preview(u,1312,1),{Attack:'-20',Armor:'100'})
  ally.gold++
  const max=u.max
  const projected=preview(u,1312,1)
  assert.equal(projected['Max HP'],'1600')
  assert.equal(u.inactiveRoam,1721)
  assert.equal(ally.roam.id,1724)
  assert.equal(u.max,max)
  assert.ok(replaceGear(u,indexOf(1312),1,u.bag.slice()))
  assert.equal(u.max-max,Number(projected['Max HP']))
  assert.equal(ally.inactiveRoam,1724)
})

test('a late payout before the next election cannot leave a stale aura in an upgrade preview',()=>{
  const [u,ally]=new Match(heroes[0]).heroes
  u.gold=4900
  ally.gold=5000
  buy(u,[1721,1111])
  buy(ally,[1724])
  u.gold+=500
  const max=u.max
  const projected=preview(u,1121)
  assert.equal(projected['Max HP'],'-1600')
  assert.equal(u.roam.id,1721)
  buy(u,[1121])
  assert.equal(u.max-max,Number(projected['Max HP']))
})
