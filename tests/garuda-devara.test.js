import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {open} from '../web/nav.js'

function duel(id){
  const g=new Match(heroes.find(h=>h.id===id)),p=g.player,e=g.heroes[5]
  g.wave=Infinity;g.bot=()=>{}
  Object.assign(p,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(e,{x:54,y:50})
  return {g,p,e}
}

test('Garuda arrows pierce nearby targets and the full volley is exactly 90 shots',()=>{
  const {g,p,e}=duel(110)
  const m=g.add(1,'minion',{x:57,y:50},2000,0,0)
  g.attack(p,e)
  assert.equal(e.hp,e.max)
  g.tick(.32)
  assert.equal(m.hp,2000-287)
  assert.equal(e.hp,e.max-287)
  assert.ok(g.cast(p,2))
  const volley=p.volley
  assert.equal(g.canRecast(p,2),false)
  g.tick(.5)
  assert.ok(volley.left>0&&volley.left<90)
  assert.ok(g.cast(p,1))
  assert.ok(g.canRecast(p,2))
  g.tick(4.6)
  assert.equal(volley.left,0)
  assert.equal(p.volley,null)
  assert.equal(g.cast(p,2),false)
})

test('Garuda disperses remaining arrows without paying twice or restarting cooldown',()=>{
  const {g,p,e}=duel(110)
  p.mana=100
  g.cast(p,2)
  g.tick(.5)
  const volley=p.volley
  const left=volley.left,mana=p.mana
  const before=new Set(g.feathers)
  assert.ok(g.cast(p,2))
  assert.equal(g.feathers.filter(f=>!before.has(f)).length,left)
  assert.equal(p.mana,mana)
  assert.equal(p.cd[2],35)
  assert.equal(e.dread,g.time+2)
  g.tick(.5)
  assert.equal(g.feathers.length,0)
})

test('Devara earns an extra basic cast and keeps the original cooldown',()=>{
  const {g,p,e}=duel(537)
  e.x=52
  for(let i=0;i<6;i++){g.attack(p,e);g.tick(.6)}
  assert.equal(p.resolve,6)
  g.cast(p,0,{x:1,y:0})
  const ready=p.cd[0]
  assert.ok(!g.canRecast(p,0))
  g.tick(.4)
  assert.ok(g.canRecast(p,0))
  assert.ok(g.cast(p,0,{x:-1,y:0}))
  assert.equal(p.cd[0],ready)
  assert.equal(p.resolve,0)
  assert.equal(g.cast(p,0),false)
  assert.equal(p.shield,360)
})

test('Millennium Echo lands safely, chains ranged attacks and ends after eight seconds',()=>{
  const {g,p,e}=duel(537)
  g.cast(p,2)
  g.tick(1.51)
  assert.ok(p.legacyUntil>g.time&&open(p.x,p.y))
  assert.ok(p.shield>0&&e.hp<e.max)
  const m=g.add(1,'minion',{x:56,y:50},2000,0,0)
  g.attack(p,e)
  assert.equal(m.hp,2000-p.atk*.5)
  g.tick(8.01)
  assert.ok(p.legacyUntil<=g.time)
  g.attack(p,e)
  assert.equal(m.hp,2000-p.atk*.5)
})

test('each extra form and attack is bound to the corresponding APK skeleton',()=>{
  const asset=name=>JSON.parse(readFileSync('web/assets/'+name+'.json'))
  for(const id of ['537','legacy','110']){
    const {parts,nodes}=asset(id)
    for(const part of parts)assert.ok(part.bones.every(key=>nodes[key]))
    const clips=id==='110'?['spell3_2','spell3_3','spell3_4']:[...Array.from({length:8},(_,i)=>'atk'+(i+1)),'idle','run','spell1','spell2','spell3']
    for(const clip of clips){
      const {tracks,rows}=asset(id+'-'+clip)
      assert.ok(tracks.length>0&&tracks.every(([key])=>nodes[key]))
      assert.ok(rows.length>1&&rows.every(r=>r.every(Number.isFinite)))
    }
  }
})

test('Thunderblaze hits each unit once during travel and keeps its full shield',()=>{
  const {g,p,e}=duel(537)
  p.ranks[0]=6;p.magic=100;p.bonus={health:1000}
  const hits=[]
  g.hurt=(_,target,power,magic)=>hits.push([target.x,power,magic])
  g.cast(p,0,{x:1,y:0})
  assert.equal(p.shield,775)
  assert.equal(p.x,50)
  g.tick(.12)
  assert.equal(p.x,53)
  assert.equal(hits.length,0)
  g.tick(.06);g.tick(.08)
  assert.equal(p.x,56)
  assert.deepEqual(hits,[[e.x,530,true]])
  assert.equal(p.lightningDash,null)
})

test('Divine Judgment stops on contact and only pushes enemies still inside the explosion',()=>{
  const {g,p,e}=duel(537)
  const far=g.add(1,'minion',{x:57,y:50},2000,0,0)
  const near=g.add(1,'minion',{x:51,y:54},2000,0,0)
  g.cast(p,1,{x:1,y:0})
  g.tick(.2)
  assert.ok(g.judgments[0].x>50&&g.judgments[0].x<54)
  g.tick(.12)
  assert.equal(g.judgments[0].x,54)
  assert.equal(far.hp,2000)
  e.y=57;near.y=50
  g.tick(.36)
  assert.equal(e.hp,e.max)
  assert.equal(far.hp,1760)
  assert.equal(near.hp,1760)
  assert.ok(near.x-51>far.x-57)
  assert.equal(g.judgments.length,0)
})

test('Millennium Echo prioritizes heroes, allows steering and locks basic skills during flight',()=>{
  const {g,p,e}=duel(537)
  const minion=g.add(1,'minion',{x:51,y:50},2000,0,0)
  const hits=[]
  g.hurt=(_,target,power)=>hits.push([target===e,power])
  g.cast(p,2)
  assert.equal(g.cast(p,1),false)
  const speed=p.speed
  g.input.move={x:1,y:0}
  g.tick(.4)
  assert.ok(Math.abs(p.x-50-.4*speed*1.3)<.001)
  g.input.move={x:0,y:0}
  g.tick(1.11)
  assert.equal(p.resolve,5)
  assert.deepEqual(hits.slice(0,5),Array(5).fill([true,100]))
  assert.equal(p.shield,800)
  assert.ok(open(p.x,p.y)&&p.legacyUntil>g.time)
  assert.ok(hits.some(([hero,n])=>!hero&&n===200))
  assert.equal(minion.hp,2000)
})

test('Ranged enhanced attacks heal once without lifesteal and expire their range boost',()=>{
  const {g,p,e}=duel(537)
  const m=g.add(1,'minion',{x:55,y:50},2000,0,0)
  Object.assign(p,{legacyUntil:9,thunderHit:5,hp:1000,drain:1,vamp:1,magic:100,bonus:{health:1000}})
  g.tick(.01)
  assert.equal(p.range,11)
  g.attack(p,e)
  assert.equal(p.range,8)
  assert.equal(p.hp,1087)
  assert.equal(p.resolve,2)
  assert.equal(m.hp,2000-130*.75-p.atk*.5)
})

test('Divine Judgment detonates at range and is cancelled if the caster dies first',()=>{
  for(const killed of [false,true]){
    const {g,p,e}=duel(537)
    e.y=60
    g.cast(p,1,{x:1,y:0})
    g.tick(.8)
    assert.equal(g.judgments[0].x,64)
    e.x=64;e.y=50
    if(killed)g.hurt(e,p,9000)
    g.tick(.4)
    assert.equal(g.judgments.length,0)
    // The kill can grant a level and increase the target’s maximum health.
    assert.equal(e.max-e.hp,killed?0:240)
  }
})

test('Both forms alternate the two clips for each attack style',()=>{
  for(const legacy of [false,true]){
    const {g,p,e}=duel(537)
    p.legacyUntil=legacy?20:0
    for(let i=0;i<4;i++){
      for(const extra of [0,4]){
        e.x=i%2?52:55
        e.hp=10000
        p.thunderHit=i>=2?g.time+2:0
        g.attack(p,e)
        assert.equal(p.action,'Atk'+(1+i+extra))
        g.time++
      }
    }
  }
})

import {purchase,refreshGear} from '../web/equipment.js'
import {burst,burstAngle} from '../web/aim.js'
import {wingSpeed} from '../web/garuda.js'

test('Feathers can miss and only the front target absorbs a barrage',()=>{
  const {g,p,e}=duel(110)
  g.attack(p,e)
  e.y+=3
  g.tick(.4)
  assert.equal(e.hp,e.max)
  e.y=50
  const rear=g.add(1,'minion',{x:57,y:50},2000,0,0)
  assert.ok(g.cast(p,2))
  g.tick(.4)
  assert.ok(e.hp<e.max)
  assert.equal(rear.hp,rear.max)
})

test('Arrows of Gold pulses five times and wing speed decays to its passive value',()=>{
  const {g,p,e}=duel(110)
  assert.ok(g.cast(p,0))
  g.tick(.01)
  assert.equal(e.featherRate,.15)
  assert.equal(e.max-e.hp,150)
  g.tick(2.51)
  assert.equal(e.max-e.hp,750)
  assert.ok(e.featherSlow>g.time)
  assert.ok(g.cast(p,1))
  assert.equal(p.shield,300)
  assert.equal(wingSpeed(p,g.time),115)
  g.tick(1.5)
  assert.equal(wingSpeed(p,g.time),65)
  g.tick(1.5)
  assert.equal(wingSpeed(p,g.time),15)
})

for(const cleanse of [true,false])test('Dread respects Arcana and purchases until '+(cleanse?'Purify':'expiry'),()=>{
  const {g,p,e}=duel(110)
  e.arcanaStats={attack:12};e.gold=1000
  refreshGear(e)
  const base=e.atk
  assert.ok(purchase(e,1))
  assert.equal(e.atk,base+20)
  g.cast(p,2,{x:-1,y:0})
  g.tick(.4)
  assert.ok(g.cast(p,2))
  assert.equal(e.atk,base)
  assert.ok(purchase(e,1))
  assert.equal(e.bonus.attack,12)
  g.tick(.1)
  assert.ok(e.x>54)
  if(cleanse){
    e.common='cleanse'
    assert.ok(g.useCommon(e))
  }else g.tick(2)
  assert.equal(e.atk,base+40)
  assert.equal(e.dread,0)
})

test('Burst uses the preview directions, remaining ammo and Dread radius',()=>{
  const {g,p,e}=duel(110)
  e.x=p.x+burst.dread
  const outside=g.add(1,'minion',{x:e.x+.01,y:50},4000,0,0)
  g.cast(p,2,{x:0,y:-1})
  g.tick(.7)
  const count=p.volley.left
  const old=new Set(g.feathers)
  assert.ok(g.cast(p,2,{x:1,y:0}))
  const released=g.feathers.filter(f=>!old.has(f))
  assert.equal(released.length,count)
  for(const [i,shot] of released.entries()){
    assert.equal(shot.left,burst.reach)
    const a=burstAngle(i,count)
    assert.deepEqual(shot.v,{x:Math.cos(a),y:Math.sin(a)})
  }
  assert.ok(e.fearUntil>g.time)
  assert.equal(outside.fearUntil,undefined)
})
