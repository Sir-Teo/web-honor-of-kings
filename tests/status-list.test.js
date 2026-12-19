import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes,skillImage} from '../web/heroes.js'
import {statusList} from '../web/status-list.js'
import {items,indexOf} from '../web/equipment.js'
import {castDaji,captivatePenalty} from '../web/daji.js'

const hero=id=>heroes.find(h=>h.id===id)
const find=(g,key)=>statusList(g).find(e=>e.key===key)
function check(entries){
  assert.equal(new Set(entries.map(e=>e.key)).size,entries.length)
  for(const e of entries){
    assert.ok(e.name&&e.label&&e.detail,e.key)
    assert.ok(existsSync('web/'+e.icon),e.icon)
    assert.ok(e.end==null||Number.isFinite(e.end),e.key)
  }
}

test('each hero has a source image for every skill and valid starting effects',()=>{
  for(const h of heroes){
    for(const i of [0,1,2])assert.ok(existsSync('web/'+skillImage(h,i)))
    const g=new Match(h)
    check(statusList(g))
    for(const key of ['azure','crimson','wounded','stormUntil','primalUntil','reign','baseGuardUntil',
      'dread','chill','dewUntil','recoverUntil','smiteSpeed','tempestUntil','purgeUntil','traceUntil',
      'counterUntil','manaShieldUntil','skyUntil','weakenedUntil','frostEnd','blazeUntil'])g.player[key]=8
    Object.assign(g.player,{chillStacks:1,tempestCount:3,purgeStacks:2,blaze:5})
    check(statusList(g))
  }
})

test('Captivate reflects actual hits, reduction per stack, refresh and expiration',()=>{
  const g=new Match(hero(166)),p=g.player,daji=g.heroes[5]
  Object.assign(daji,{hero:hero(109),level:15})
  for(let i=0;i<4;i++){
    g.time++
    castDaji(g,daji,0,{start:daji,v:{x:1,y:0},hit:()=>true})
    g.dajiShots.pop().impact(p)
    const effect=find(g,'captivated')
    assert.ok(effect.negative)
    assert.equal(effect.name,'Daji · Captivate')
    assert.equal(effect.label,'Captivate −'+captivatePenalty(p,g.time)+' · 3s')
    assert.equal(effect.end,g.time+3)
  }
  assert.equal(captivatePenalty(p,g.time),216)
  g.time+=3
  assert.equal(find(g,'captivated'),undefined)
})

test('equipment uses the owned upgrade and enemy debuffs never inspect a hidden inventory',()=>{
  const g=new Match(hero(169)),p=g.player
  const id=indexOf(1156)
  p.bag.push(id)
  Object.assign(p,{daybreakUntil:2,maimSlow:3,imperil:3,weakenedUntil:2,weakness:.125})
  for(const e of g.heroes.slice(5))Object.defineProperty(e,'bag',{get(){throw Error('enemy inventory queried')}})
  check(statusList(g))
  assert.equal(find(g,'daybreakUntil').icon,items[id].icon)
  assert.match(find(g,'imperil').name,/or/)
  assert.match(find(g,'weakenedUntil').detail,/12\.5%/)
  g.time=2
  assert.equal(find(g,'daybreakUntil'),undefined)
  assert.equal(find(g,'maimSlow').negative,true)
})

test('stacked effects keep distinct keys and retain their own clocks',()=>{
  const g=new Match(hero(169)),p=g.player
  Object.assign(p,{sharedDewUntil:3,dewUntil:5,mark:{left:3,until:4}})
  const a=find(g,'mark')
  p.mark.left--
  assert.notEqual(a.label,find(g,'mark').label)
  assert.ok(find(g,'mark').negative)
  assert.deepEqual(statusList(g).map(e=>e.end),[4,5,3])
  g.time=4
  assert.deepEqual(statusList(g).map(e=>e.label),['Dew 1s'])
})
