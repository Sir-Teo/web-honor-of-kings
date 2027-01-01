import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attributeState,attributeLayout,attributePulses,attributeRenderer} from '../web/attribute-hud.js'
import {placeBars} from '../web/health.js'
import {particleFrame} from '../web/particle-frame.js'
import {castDaji} from '../web/daji.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

const asset=name=>JSON.parse(readFileSync('web/assets/'+name+'.json'))
const data=asset('status-motion').attribute,atlas=asset('bars')
const make=id=>new Match(heroes.find(h=>h.id===id))
function strike(g,u,v,success=true){
  castDaji(g,u,0,{start:u,v:{x:1,y:0},hit:()=>success})
  g.dajiShots.pop().impact(v)
}

test('both APK bar prefabs share the burst curve and have distinct count ink and offsets',()=>{
  const sources=asset('sources')
  assert.equal(sources['status/hero/attributes'].key,'c3ea773931f200bb')
  assert.equal(sources['status/boss/attributes'].key,'35f22d72c79d3be8')
  assert.deepEqual(data.hero.count,[1.6,1.65])
  assert.deepEqual(data.boss.count,data.hero.count)
  assert.equal(data.hero.gap,2.73)
  assert.equal(data.boss.gap,3.8)
  assert.equal(data.hero.ink[0],255)
  assert.equal(data.boss.ink[0],218)
  const frame=particleFrame(data.pulse,.3)
  assert.deepEqual(frame.rgb,[255,89,51])
  assert.ok(frame.alpha>.58&&frame.alpha<.59)
  assert.equal(particleFrame(data.pulse,.65),undefined)
})

test('only Daji and her victim see the landed stacks, refreshed at cap and cleared by Purify',()=>{
  const g=make(109),u=g.player,v=g.heroes[5],age=attributePulses()
  const state=()=>attributeState(v,u,g.time)
  strike(g,u,v,false)
  assert.equal(state(),undefined)
  for(let i=1;i<=4;i++){
    g.time=i
    strike(g,u,v)
    assert.deepEqual(state(),{icon:'Battle_spelldefense_reduce',count:Math.min(i,3)})
    assert.deepEqual(state(),attributeState(v,v,i))
    assert.equal(attributeState(v,g.heroes[1],i),undefined)
    assert.equal(attributeState(v,g.heroes[6],i),undefined)
    assert.equal(age(v,state(),i),i===4?1:0)
  }
  assert.equal(attributeState(v,u,6.99).count,3)
  assert.equal(attributeState(v,u,7),undefined)
  Object.assign(v,{common:'cleanse',commonReady:0})
  assert.ok(g.useCommon(v))
  assert.equal(state(),undefined)
  age(v,state(),g.time)
  g.time+=2
  strike(g,u,v)
  assert.equal(state().count,1)
  assert.equal(age(v,state(),g.time),0)
  v.hp=0
  assert.equal(state(),undefined)
})

test('the boss indicator clears aggro, hides on leash and never appears on lane units',()=>{
  const g=make(109),u=g.player,b={u:{hp:500,boss:true},x:220,y:88,width:140}
  strike(g,u,b.u)
  const renderer=attributeRenderer(data)
  const a=renderer.prepare(b,u,0,480,true)
  assert.equal(a.count,1)
  assert.ok(a.left>=b.width/2+21)
  b.u.returning=true
  assert.equal(renderer.prepare(b,u,0,480),undefined)
  b.u.returning=b.u.boss=false
  assert.equal(renderer.prepare(b,u,0,480),undefined)
})

test('the single self slot selects live debuffs before stacks and temporary stat bonuses',()=>{
  for(const [fields,id,stat,count] of [
    [{pitSunder:3,rageEnd:2,rage:3},129,'physicalspelldefense_reduce'],
    [{shockUntil:2},109,'attackspeed_reduce'],
    [{rageEnd:2,rage:6,outburst:2},129,'physicalattack_increase',6],
    [{chastiseUntil:2,chastise:3},169,'attackspeed_increase',3],
    [{wardEnd:2,ward:150},184,'physicalspelldefense_increase'],
    [{armorUntil:2},193,'physicalattack_increase'],
    [{outburst:2},129,'attackspeed_increase'],
    [{winds:2},174,'attackspeed_increase'],
    [{hiddenUntil:2},153,'attackspeed_increase'],
    [{spirit:100},105,'attackspeed_increase']
  ]){
    const u={hero:{id},hp:900,...fields}
    const a=attributeState(u,u,1)
    assert.equal(a.icon,'Battle_'+stat)
    assert.deepEqual(atlas[a.icon].slice(2),[64,64])
    assert.equal(a.count,count)
    assert.equal(attributeState(u,{team:1},1),undefined)
    if(!fields.spirit)assert.equal(attributeState(u,u,3),undefined)
  }
  const u={hp:100,hero:{id:123},x:8.3,y:0,arena:{until:3,center:{x:3,y:0},defense:100}}
  assert.equal(attributeState(u,u,2).icon,'Battle_physicalspelldefense_increase')
  u.x+=.1
  assert.equal(attributeState(u,u,2),undefined)
})

test('the player stat icon yields to wounded lane troops only when the opposite side is clear',()=>{
  const renderer=attributeRenderer(data)
  const u={hero:{id:169},hp:1800,max:3000,team:0,chastiseUntil:3,chastise:2}
  const soldier=x=>({laneBody:{x},x,y:106,left:18,right:18,above:3,below:7})
  function side(units){
    const b={u,x:370,y:103,width:82}
    placeBars([b],u,1,[],null,null,740,u,[],renderer,units)
    return Math.sign(b.attribute.dx)
  }
  assert.equal(side([soldier(425)]),-1)
  assert.equal(side([soldier(425),soldier(287)]),1)
  assert.equal(side([{...soldier(425),laneBody:null}]),1)
  assert.equal(side([{...soldier(425),y:150}]),1)
})

test('bars reserve the entire digit, flip near the edge and leave targets clear',()=>{
  const g=make(109),u=g.player,v=g.heroes[5],renderer=attributeRenderer(data)
  strike(g,u,v)
  v.stun=1
  for(const width of [48,65,105])for(const x of [4,160,297]){
    const bounds=[],b={u:v,x,y:100,width}
    const a=attributeLayout(b,data.hero,320)
    assert.equal(a.dx<0,x===297)
    assert.ok(a.size>=20&&x+a.left>=0&&x+a.right<=320)
    const k=Math.max(.32,width/186)
    assert.ok(a.left>=93*k||a.right<=-149*k)
    placeBars([b],u,0,bounds,null,null,320,u,[],renderer)
    assert.ok(bounds[0].left<=b.x+a.left&&bounds[0].right>=b.x+a.right)
    assert.ok(bounds[0].left>=0&&bounds[0].right<=320&&b.x>=41&&b.x+41<=320)
    assert.ok(bounds[0].top<=b.y+a.top&&bounds[0].bottom>=b.y+a.bottom)
  }
})
