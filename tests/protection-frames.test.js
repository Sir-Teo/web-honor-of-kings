import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {protectionFrame,placeBars,healthSegments} from '../web/health.js'
import {indexOf,items,refreshGear} from '../web/equipment.js'
import {executeMarker,smitePreview} from '../web/common.js'
import {itemTimer} from '../web/live-score.js'
import {finishSanctuary} from '../web/sanctuary.js'
import {refreshVeil} from '../web/defense-items.js'
import {projectSequence} from '../web/team-aid.js'

function duel(...ids){
  const g=new Match(heroes.find(h=>h.id===166)),u=g.player,v=g.heroes[5]
  Object.assign(u,{x:50,y:50,common:'execute'})
  Object.assign(v,{x:52,y:50,bag:ids.map(indexOf),shield:0})
  refreshGear(v)
  v.hp=v.max
  return {g,u,v}
}

test('the APK level frames and shield strips fit their sockets',()=>{
  const bars=JSON.parse(readFileSync('web/assets/bars.json'))
  for(const name of ['Mingdao','Fuhuojia','ChiRe'])
    assert.deepEqual(bars['Battle_SoulFore_'+name].slice(2),[80,80])
  for(const key of ['bl_base_shield_1','bl_base_shield_2'])
    assert.deepEqual(bars[key].slice(2),bars.Battle_greenHp_v44.slice(2))
  const assets=JSON.parse(readFileSync('web/assets/sources.json'))
  for(const [strip,key] of Object.entries({shield:'bl_base_shield_1',veil:'bl_base_shield_2',
    health:'Battle_greenHp_v44',heal:'Battle_Hp_recovery'})){
    const file='vital-'+strip+'.png'
    const [x,y,w,h]=bars[key],image=readFileSync('web/assets/'+file)
    assert.deepEqual(assets[file],{atlas:'bars.png',rect:[x,y,x+w,y+h]})
    assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[w,h])
  }
})

test('Time Flux forecasts fit behind live shields and honor healing penalties without rescaling HP',()=>{
  const u={hp:500,max:1000,flux:{until:10,damage:800},veil:210,shield:200}
  assert.deepEqual(healthSegments(u,1),{current:910,general:200,veil:210,total:1000,pending:200,preview:90})
  assert.equal(healthSegments(u,1,false).pending,0)
  u.imperil=5
  u.veil=0
  assert.equal(healthSegments(u,1).preview,200)
  u.imperil=11
  assert.equal(healthSegments(u,1).preview,130)
  u.imperil=10
  u.shield=800
  assert.deepEqual(healthSegments(u,5),{current:1300,general:800,veil:0,total:1300,pending:200,preview:0})
  assert.equal(healthSegments(u,10).pending,0)
  u.hp=0
  assert.equal(healthSegments(u,5).current,0)
  assert.equal(healthSegments(u,5).pending,0)
})

test('Destiny precedes Sanctuary on a lethal hit, and each cooldown belongs only to the allied live board',()=>{
  const {g,u,v}=duel(1337,1127)
  const own={player:v,time:0}
  const timer=id=>itemTimer(own,v,items[indexOf(id)])
  v.hp=40
  assert.equal(protectionFrame(v,0),'Battle_SoulFore_Mingdao')
  assert.equal(executeMarker(g,v).lethal,false)
  g.hurt(u,v,200,false,true)
  assert.equal(v.hp,1)
  assert.equal(timer(1127),120)
  assert.equal(itemTimer(g,v,items[indexOf(1127)]),'')
  assert.equal(protectionFrame(v,0),'Battle_SoulFore_Fuhuojia')
  own.time=g.time=2
  assert.equal(executeMarker(g,v).lethal,false)
  g.hurt(u,v,200,false,true)
  assert.ok(v.sanctuary)
  assert.equal(protectionFrame(v,2),undefined)
  assert.equal(timer(1337),150)
  assert.equal(itemTimer(g,v,items[indexOf(1337)]),'')
  own.time=g.time=4
  finishSanctuary(v,g.time)
  assert.equal(protectionFrame(v,4),undefined)
  v.hp=40
  assert.equal(executeMarker(g,v).lethal,true)
  assert.equal(protectionFrame(v,120),'Battle_SoulFore_Mingdao')
  v.bag=[indexOf(1337)]
  refreshGear(v)
  assert.equal(protectionFrame(v,120),undefined)
  assert.equal(protectionFrame(v,152),'Battle_SoulFore_Fuhuojia')
  v.revives=2
  assert.equal(protectionFrame(v,152),undefined)
})

test('Ardent Dominion is spent only by a surviving hit and never blocks an execute preview',()=>{
  const {g,u,v}=duel(1227)
  assert.equal(protectionFrame(v,0),'Battle_SoulFore_ChiRe')
  v.hp=10
  assert.equal(executeMarker(g,v).lethal,true)
  g.hurt(u,v,1,false,true)
  assert.ok(v.manaShield>0)
  assert.equal(protectionFrame(v,0),undefined)
  assert.equal(protectionFrame(v,89.9),undefined)
  assert.equal(protectionFrame(v,90),'Battle_SoulFore_ChiRe')
  assert.equal(itemTimer({player:v,time:1.2},v,items[indexOf(1227)]),89)
  assert.equal(itemTimer(g,v,items[indexOf(1227)]),'')
  v.bag=[]
  refreshGear(v)
  assert.equal(protectionFrame(v,91),undefined)
})

test('a magic veil preserves general shields on spell impact and cannot stop Execute or Smite Aura',()=>{
  const {g,u,v}=duel(1335)
  refreshVeil(v,0)
  v.hp=20
  v.shield=50
  const before=v.veil
  g.hurt(u,v,40,true)
  assert.ok(v.veil<before&&v.veil>0)
  assert.equal(v.shield,50)
  const remaining=v.veil
  g.hurt(u,v,49,false,true)
  assert.equal(v.shield,1)
  assert.equal(v.veil,remaining)
  assert.equal(executeMarker(g,v).lethal,true)
  u.common='smite'
  u.bag=[indexOf(1533)]
  refreshGear(u)
  assert.equal(smitePreview(g,u,{x:1,y:0,distance:2})?.lethal,true)
})

test('the health layout reserves the crest during crowding and restores the regular level bounds on cooldown',()=>{
  const {u,v}=duel(1337)
  const top=t=>{
    const boxes=[]
    placeBars([{u:v,x:220,y:120,width:93}],u,t,boxes)
    return boxes[0].top
  }
  v.reviveReady=5
  assert.equal(top(4),109)
  assert.equal(top(5),104)
})

test('Destiny blocks only until the strip ends and can save a life when its score timer clears',()=>{
  const {g,u,v}=duel(1127)
  v.hero=heroes.find(h=>h.id===166)
  const timer=()=>itemTimer({player:v,time:g.time},v,items[indexOf(1127)])
  g.time=3815/30
  g.hurt(u,v,1e6,false,true)
  assert.equal(v.hp,1)
  v.hp=40
  g.time=3844/30
  g.hurt(u,v,1,false,true)
  assert.equal(v.hp,40)
  g.time=3845/30
  g.hurt(u,v,1,false,true)
  assert.equal(v.hp,39)
  g.time=7414/30
  assert.equal(timer(),1)
  assert.equal(executeMarker(g,v).lethal,true)
  g.time=7415/30
  assert.equal(timer(),'')
  assert.equal(protectionFrame(v,g.time),'Battle_SoulFore_Mingdao')
  assert.equal(executeMarker(g,v).lethal,false)
  g.hurt(u,v,1e6,false,true)
  assert.equal(v.hp,1)
  assert.equal(timer(),120)
})

test('Mana Shield ends on the fourth second and cleanses again as its crest returns',()=>{
  const {g,u,v}=duel(1227)
  v.hp=150
  g.time=3725/30
  g.hurt(u,v,1,false,true)
  g.time=3844/30
  assert.ok(healthSegments(v,g.time).general>0)
  g.time=3845/30
  assert.equal(healthSegments(v,g.time).general,0)
  g.hurt(u,v,1,false,true)
  assert.equal(v.hp,148)
  v.stun=220
  g.time=6424/30
  g.hurt(u,v,1,false,true)
  assert.equal(v.stun,220)
  g.time=6425/30
  assert.equal(itemTimer({player:v,time:g.time},v,items[indexOf(1227)]),'')
  assert.equal(protectionFrame(v,g.time),'Battle_SoulFore_ChiRe')
  g.hurt(u,v,1,false,true)
  assert.equal(v.stun,0)
  assert.ok(healthSegments(v,g.time).general>0)
})

test('Mist Veil refills before magic damage on its due tick in forecasts and live combat',()=>{
  const {g,u,v}=duel(1335)
  g.time=73/30
  const hits=[74,523,524].map((tick,i)=>({u,at:tick/30,power:i?50:2000,magic:true,spell:true}))
  const preview=projectSequence(g,v,hits)
  assert.ok(preview[1].hpLoss>0)
  assert.equal(preview[2].hpLoss,0)
  assert.ok(!v.veilReady)
  for(const [i,hit] of hits.entries()){
    const hp=v.hp
    g.time=hit.at
    g.hurt(u,v,hit.power,true)
    assert.ok(Math.abs(hp-v.hp-preview[i].hpLoss)<1e-6)
  }
  assert.ok(v.veil>0)
})
