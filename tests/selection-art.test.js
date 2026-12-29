import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {alternateCards,setCard} from '../web/card-art.js'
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
  const cards=new Set()
  for(const h of heroes)for(const [id] of alternateCards(h.id)){
    const original=art(h),classic=cardArt(h)
    assert.ok(setCard(h.id,id))
    assert.equal(art(h),original)
    assert.equal(cardArt(h),'./assets/card-'+id+'.png')
    assert.deepEqual(size(cardArt(h)),[180,280])
    const data=sources['card-'+id+'.png']
    assert.equal(data.reference,'hero-card/'+id)
    assert.equal(data.texture,String(id))
    const source=sources[data.reference]
    assert.match(source?.key,/^[0-9a-f]{16}$/)
    assert.match(source?.sha256,/^[0-9a-f]{64}$/)
    assert.ok(!setCard(h.id,id+10000))
    assert.ok(setCard(h.id,0))
    assert.equal(cardArt(h),classic)
    cards.add(id)
  }
  assert.equal(cards.size,5)
  assert.equal(keys.size,heroes.length)
  assert.equal(heroes.filter(cardArt).length,8)
})

test('normal selection controls retain the dimensions and source form of each APK sprite',()=>{
  const file=name=>readFileSync(new URL('../web/assets/'+name,import.meta.url))
  const sources=JSON.parse(file('sources.json'))
  assert.equal(sources['hero-select/form'].key,'21b58007d34f8c28')
  const list=sources['hero-select/list-cell']
  assert.equal(list.key,'ff99b7934d3c4d15')
  assert.equal(list.width,2*(list.cell[0]+list.gap[0]))
  assert.deepEqual(list.icon,[100,100])
  assert.deepEqual(sources['select-camp.png'].colors,{Blue:[48,147,233,200],Red:[182,50,52,150]})
  for(const [key,control,w,h] of [
    ['confirm','btnConfirm',140,56],['skill','skillFrame',60,60],
    ['active','skillFrame_Select',110,110],['setup','CustomDefineOverviewBtn',40,40],
    ['down','JianTou',16,10],['help','Image',18,18],['frame','headFrame',16,16],
    ['swap','ExchangeBtn',58,58],['camp','CampColor',100,10],
    ['hero','selectImg',50,50],['expand','btnOpenFullHeroPanel',40,70],
    ['arrow','Img_Arrow',60,72],['self','SelfBg',51,51]
  ]){
    const name='select-'+key+'.png'
    const png=file(name)
    const s=sources[name]
    assert.equal(s.form,key==='hero'?'hero-select/list-cell':'hero-select/form')
    assert.equal(s.control,control)
    assert.equal(sources[s.atlas].key,['help','self'].includes(key)?'1f20abcaed93d90c':'64e7ea83760ecd5e')
    const [l,t,r,b]=s.rect
    assert.deepEqual([r-l,b-t],[w,h])
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[w,h])
  }
})
