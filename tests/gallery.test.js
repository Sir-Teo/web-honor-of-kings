import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {matchesHero,galleryStats,sortedHeroes} from '../web/gallery.js'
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

test('overview sprites preserve the APK form, source atlas and dimensions',()=>{
  const data=path=>readFileSync(new URL('../web/assets/'+path,import.meta.url))
  const sources=JSON.parse(data('sources.json'))
  assert.deepEqual(sources['overview/form'].card,[180,280])
  for(const name of ['shade','line','filigree','frame','back','selected']){
    const key='overview-'+name+'.png'
    const {form,atlas,control,rect}=sources[key]
    assert.equal(form,'overview/form')
    assert.ok(control&&sources[form].sha256&&sources[atlas].sha256)
    const [x,y,right,bottom]=rect,image=data(key)
    assert.equal(image.readUInt32BE(16),right-x)
    assert.equal(image.readUInt32BE(20),bottom-y)
  }
})

test('gallery ranks personal results independently from proficiency and the draft order',()=>{
  const match=(id,winner)=>({player:{hero:{id}},winner,finished:1})
  const rows=galleryStats([
    match(166,1),match(142,0),match(169,0),match(169,0),match(167,1),match(167,0)
  ],{167:420,142:150,105:3400})
  const order=mode=>sortedHeroes(rows,mode).map(r=>heroes[r.index].id)
  assert.deepEqual(order('recent').slice(0,4),[166,142,169,167])
  assert.deepEqual(order('wins').slice(0,4),[169,142,167,166])
  assert.deepEqual(order('games').slice(0,4),[169,167,166,142])
  assert.deepEqual(order('points').slice(0,3),[105,167,142])
  assert.equal(order('name')[0],142)
  assert.deepEqual(order('default'),heroes.map(h=>h.id))
  assert.equal(rows.find(r=>heroes[r.index].id===105).games,0)
  assert.deepEqual(sortedHeroes(galleryStats([],{}),'wins').map(r=>r.index),heroes.map((_,i)=>i))
})
