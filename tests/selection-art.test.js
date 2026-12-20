import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

test('normal selection controls retain the dimensions and source form of each APK sprite',()=>{
  const file=name=>readFileSync(new URL('../web/assets/'+name,import.meta.url))
  const sources=JSON.parse(file('sources.json'))
  assert.equal(sources['hero-select/form'].key,'21b58007d34f8c28')
  assert.deepEqual(sources['select-camp.png'].colors,{Blue:[48,147,233,200],Red:[182,50,52,150]})
  for(const [key,control,w,h] of [
    ['confirm','btnConfirm',140,56],['skill','skillFrame',60,60],
    ['active','skillFrame_Select',110,110],['setup','CustomDefineOverviewBtn',40,40],
    ['down','JianTou',16,10],['help','Image',18,18],['frame','headFrame',16,16],
    ['swap','ExchangeBtn',58,58],['camp','CampColor',100,10]
  ]){
    const name='select-'+key+'.png'
    const png=file(name)
    const s=sources[name]
    assert.equal(s.form,'hero-select/form')
    assert.equal(s.control,control)
    assert.equal(sources[s.atlas].key,key==='help'?'1f20abcaed93d90c':'64e7ea83760ecd5e')
    const [l,t,r,b]=s.rect
    assert.deepEqual([r-l,b-t],[w,h])
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[w,h])
  }
})
