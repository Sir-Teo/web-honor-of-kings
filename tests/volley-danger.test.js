import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {incomingHits,incomingFire} from '../web/team-aid.js'
import {piercingDanger,flashPiercing} from '../web/piercing-danger.js'
import {flashLanding} from '../web/common.js'
const hero=id=>heroes.find(h=>h.id===id),east={x:1,y:0},dt=1/30
function scene(d=8,side=0,burst=false,v=east){
  const g=new Match(hero(167),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(110))
  const [u,a]=g.heroes
  Object.assign(a,{x:50-v.x*d,y:50-v.y*d,revealed:30,nextShop:Infinity})
  Object.assign(u,{x:50-side*v.y,y:50+side*v.x,hp:15000,max:15000,common:'flash',nextShop:Infinity})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  for(const t of g.defenses)if(t.team===u.team&&t.kind==='tower')t.hp=0
  g.cast(a,2,burst?{x:-v.y,y:v.x}:v)
  const step=(n=1)=>{while(n-->0)g.tick(dt)}
  if(burst){step(30);g.cast(a,2)}
  return {g,u,a,step,warning:()=>piercingDanger(g,u),flash:v=>flashPiercing(g,flashLanding(u,v))}
}

const ticks=hits=>hits?.map(h=>Math.round(h.at*30))??[]
function observe(g,u,step,n){
  const landed=[],hurt=g.hurt
  g.hurt=function(source,target,...args){
    const before=u.taken-u.shield
    const result=hurt.call(this,source,target,...args)
    if(target===u&&u.taken-u.shield>before)landed.push(Math.round(g.time*30))
    return result
  }
  step(n)
  return landed
}

test('Wings counts released arrows only and projects their actual magic damage',()=>{
  const {g,u,a,step,warning,flash}=scene()
  step(25)
  assert.ok(!warning()&&!incomingHits(g,u)&&!flash(east))
  step()
  assert.deepEqual(ticks(warning().hits),[34])
  assert.equal(warning().exit.partial,false)
  step(4)
  assert.deepEqual(ticks(warning().hits),[34,36,37,39])
  assert.equal(warning().exit.partial,true)
  step(3)
  a.volley=null
  const expected=[34,36,37,39,40,42]
  assert.deepEqual(ticks(warning().hits),expected)
  assert.deepEqual(ticks(incomingHits(g,u)),expected)
  assert.ok(incomingHits(g,u).every(h=>h.magic))
  const forecast=incomingFire(g,u)
  assert.deepEqual(observe(g,u,step,12),expected)
  assert.ok(Math.abs(forecast.damage-u.taken)<1e-6)
  assert.ok(!warning()&&!incomingHits(g,u))
})

test('soldier interception respects trailing edges, invulnerability and diagonal ties',()=>{
  for(const until of [0,33,34]){
    const {g,u,a,step,warning}=scene()
    const m=g.add(u.team,'minion',{x:46,y:50},5000,0,0)
    m.untargetableUntil=until/30
    if(!until)m.invulnerable=3
    step(26)
    a.volley=null
    const expected=until===34?[34]:[]
    assert.deepEqual(ticks(warning()?.hits),expected)
    assert.deepEqual(ticks(incomingHits(g,u)),expected)
    assert.deepEqual(observe(g,u,step,12),expected)
    assert.equal(m.hp<5000,until===33)
  }
  // A unit level with the player across a diagonal strip loses the
  // tie by spawn order. A soldier even 0.001 units closer wins it.
  for(const gap of [1e-13,.001]){
    const {g,u,a,step,warning}=scene(8,0,false,{x:Math.SQRT1_2,y:Math.SQRT1_2})
    step(26)
    a.volley=null
    const {x,y}=g.feathers[0].v
    g.add(u.team,'minion',{x:u.x-x*gap+y*.5,y:u.y-y*gap-x*.5},5000,0,0)
    const expected=gap===.001?[]:[34]
    assert.deepEqual(ticks(warning()?.hits),expected)
    assert.deepEqual(observe(g,u,step,10),expected)
  }
})

test('Shroud absorbs the first group and leaves the tail of the volley exposed',()=>{
  const {g,u,a,step,warning}=scene()
  step(33)
  a.volley=null
  assert.ok(g.cast(u,0))
  assert.deepEqual(ticks(warning().hits),[40,42])
  assert.deepEqual(observe(g,u,step,10),[40,42])
})

test('visible arrows retain the warning when the shooter disappears',()=>{
  const {g,u,a,step,warning,flash}=scene()
  step(26)
  a.revealed=0
  a.hiddenUntil=10
  assert.deepEqual(ticks(warning().hits),[34])
  assert.ok(!incomingHits(g,u))
  g.settings.shotWarnings=false
  assert.ok(!warning()&&!flash(east))
})

test('Burst stacks three released waves on a bearing with a gap between rays',()=>{
  for(const angle of [0,Math.PI/12]){
    const {g,u,step,warning}=scene(8,0,true,{x:Math.cos(angle),y:Math.sin(angle)})
    step(14)
    assert.ok(!warning())
    step(5)
    const expected=angle?[]:[52,52,52,54,54,56,56,56]
    assert.deepEqual(ticks(warning()?.hits),expected)
    assert.ok(!warning()?.exit)
    assert.deepEqual(ticks(incomingHits(g,u)),expected)
    assert.deepEqual(observe(g,u,step,12),expected)
  }
})

test('walk guides escape a single arrow and the far edge of a radial stack',()=>{
  for(const burst of [false,true]){
    const {u,a,step,warning,g}=scene(burst?11:8,0,burst)
    step(burst?19:26)
    a.volley=null
    const {exit}=warning()
    assert.equal(exit.partial,false)
    g.input.move=exit
    step(20)
    assert.equal(u.taken,0)
  }
})

test('Flash distinguishes moving along the fan from crossing it or leaving Burst range',()=>{
  for(const [burst,dir,label,n] of [[false,east,'In volley',40],[false,{x:0,y:-1},'Clears arrows',34],
    [true,{x:0,y:-1},'In Burst',53],[true,east,'Clears arrows',52]]){
    const {g,u,a,step,flash}=scene(8,0,burst)
    step(burst?19:30)
    a.volley=null
    const clear=label==='Clears arrows'
    assert.deepEqual(flash(dir),{clear,label,at:n/30})
    assert.ok(g.useCommon(u,dir))
    assert.equal(observe(g,u,step,20)[0],clear?undefined:n)
  }
})
