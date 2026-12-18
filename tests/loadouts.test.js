import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {preset,pageFor} from '../web/arcana.js'
import {buildFor,indexOf,items} from '../web/equipment.js'
import {loadoutPages,applyLoadout,activeLoadout,spellFor} from '../web/loadouts.js'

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
