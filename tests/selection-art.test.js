import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {heroes,art,cardArt} from '../web/heroes.js'
import {banMotion} from '../web/assets/ban-motion.js'

test('draft panels, heading and three ban slots retain independent APK timing',()=>{
  const {board,reveal}=banMotion
  assert.equal(board.rate,60)
  assert.deepEqual([board.left[0],board.right[0],board.alpha[0],board.alpha.at(-1)],[-488,512.00001,0,1])
  assert.ok(Math.min(...board.timer)<board.timer.at(-1))
  assert.ok(Math.min(...board.tips)<board.tips.at(-1))
  assert.equal(reveal.rate,30)
  assert.equal(reveal.show[6],1)
  assert.equal(reveal.hide[12],0)
  assert.equal(reveal.outer.findIndex(([x])=>x<1.8),7)
  assert.equal(reveal.middle.findIndex(([x])=>x<1.8),8)
  assert.deepEqual(reveal.opacity.map(alpha=>alpha.indexOf(1)),[8,9,8])
  assert.deepEqual(reveal.shrink.at(-1),[.8,.8])
  assert.deepEqual([reveal.open.grid.at(-1),reveal.close.grid.at(-1)],[1,0])
})

test('each hero has a matched square portrait and keeps any loading card separate',()=>{
  const file=name=>readFileSync(new URL('../web/'+name,import.meta.url))
  const sources=JSON.parse(file('assets/sources.json'))
  const size=name=>{
    const png=file(name)
    return [png.readUInt32BE(16),png.readUInt32BE(20)]
  }
  const keys=new Set()
  for(const hero of heroes){
    const portrait=art(hero),card=cardArt(hero)
    const data=sources[portrait.slice('./assets/'.length)]
    assert.equal(data.texture,'30'+hero.id+'00')
    assert.equal(data.reference,'portrait/'+hero.id)
    assert.ok(sources[data.reference].sha256&&data.meanError<20)
    keys.add(data.key)
    assert.deepEqual(size(portrait),[100,100])
    if(card)assert.deepEqual(size(card),[180,280])
  }
  assert.equal(keys.size,heroes.length)
  assert.equal(heroes.filter(cardArt).length,8)
})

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
