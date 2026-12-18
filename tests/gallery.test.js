import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {matchesHero} from '../web/gallery.js'
import {readFileSync} from 'node:fs'

test('favorites narrow the current lane, role and search together',()=>{
  const find=(filters,saved=[])=>heroes.filter(h=>matchesHero(h,filters,saved)).map(h=>h.name)
  const filters={lane:'Clash Lane',role:'Fighter',favorites:true,query:'Ar TH'}
  assert.deepEqual(find(filters),[])
  assert.deepEqual(find(filters,[166,142]),['Arthur'])
  assert.deepEqual(find({...filters,role:'Mage'},[166,142]),[])
  assert.deepEqual(find({...filters,lane:'Jungle'},[166,142]),[])
  assert.deepEqual(find({query:'LUBAN NO7'}),['Luban No.7'])
  assert.deepEqual(find({query:'无'}),[])
})

test('each gallery role and favorite state has APK source metadata',()=>{
  const sources=JSON.parse(readFileSync(new URL('../web/assets/sources.json',import.meta.url)))
  for(const h of heroes)assert.ok(sources['role-'+h.role.toLowerCase()+'.png'].key)
  for(const name of ['favorite','favorite-on'])assert.ok(sources[name+'.png'].rect)
})
