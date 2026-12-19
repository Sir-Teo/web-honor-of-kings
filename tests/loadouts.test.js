import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {preset,pageFor} from '../web/arcana.js'
import {buildFor,indexOf,items} from '../web/equipment.js'
import {loadoutPages,applyLoadout,activeLoadout,spellFor,copiedBuild,storeBuild} from '../web/loadouts.js'

const [arthur,angela]=heroes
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
