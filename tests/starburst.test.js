import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,purchase} from '../web/equipment.js'
import {activateRoam,roamTick} from '../web/roaming.js'
import {roamAim} from '../web/roam-guide.js'
import {statusList} from '../web/status-list.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {starburstBatches} from '../web/starburst-effects.js'
import * as T from '../web/lib/three.module.min.js'

import {linkPartner} from '../web/starburst.js'
import {rideNimbus} from '../web/wukong.js'
import {teamHealing} from '../web/recovery.js'

const layers=JSON.parse(readFileSync(new URL('../web/assets/starburst.json',import.meta.url)))
function setup(id=1747){
  const g=new Match(heroes.find(h=>h.id===184))
  g.bot=g.defend=g.playerActions=()=>{}
  g.time=23
  g.wave=Infinity
  const [u,a]=g.heroes
  u.gold=3000
  assert.ok(purchase(u,indexOf(id)))
  for(const [i,h] of [u,a].entries())Object.assign(h,{level:1,x:48+5*i,y:50,hp:500,max:5000,
    mana:50,maxMana:1000,heroCombat:0,vanguardAt:50})
  const at=t=>{g.time=t;roamTick(g,0)}
  const cast=()=>assert.ok(activateRoam(g,u))
  at(g.time)
  return {g,u,a,at,cast}
}

test('both Starsprings account for aura, regen, Azure expiry, boots, combat and healing caps on live ticks',()=>{
  for(const gear of [1747,1725]){
    const {g,u,a,cast}=setup(gear)
    Object.assign(u,{hp:4230,mana:815,azure:25.1,boots:1424,heroCombat:23,recall:23.3})
    a.hero=heroes.find(h=>h.id===109)
    Object.assign(a,{hp:4080,mana:783,wounded:24.1,magicItems:new Set([1226])})
    const preview=roamAim(g).targets
    assert.equal(preview.length,2)
    assert.equal(u.recall,23.3)
    cast()
    assert.ok(!u.recall)
    const plan=teamHealing(g,u.team)
    const sums=[{hp:0,mana:0},{hp:0,mana:0}]
    for(let n=1;n<=150;n++){
      g.tick(1/30)
      if(n%15)continue
      for(const [i,h] of [u,a].entries()){
        assert.equal(h.starPulse.at,g.time)
        sums[i].hp+=h.starPulse.hp
        sums[i].mana+=h.starPulse.mana
      }
    }
    for(const [i,h] of [u,a].entries()){
      const row=plan.get(h).rows.find(r=>r.key==='starburst')
      assert.equal(row.left,10)
      for(const k of ['hp','mana']){
        assert.ok(Math.abs(row[k]-sums[i][k])<1e-6,gear+' '+i+' '+k+' '+row[k]+' vs '+sums[i][k])
        assert.equal(preview[i][k==='hp'?'amount':k],Math.round(sums[i][k]))
      }
    }
  }
})

test('only casting cancels recall, and a snapped link cannot reconnect or spend a charge automatically',()=>{
  const {g,u,a,at,cast}=setup()
  a.recall=23.3
  assert.equal(roamAim(g).targets[1].caption,'Link may break')
  a.recall=0
  cast()
  assert.equal(linkPartner(g,a).partner,u)
  assert.equal(linkPartner(g,u).partner,a)
  u.recall=23.8
  assert.equal(teamHealing(g,u.team).get(a).rows[0].left,1)
  u.recall=0
  for(const x of [57.99,58,60]){
    a.x=x
    at(23.5)
    for(const h of [a,u]){
      const badge=statusList({...g,player:h}).find(v=>v.key==='starburst')
      assert.equal(badge.label.includes('Move closer'),x>=58)
      assert.match(badge.detail,/80% for 1s/)
      assert.equal(badge.timer,'×9')
    }
  }
  a.x=60.01
  at(23.6)
  a.x=53
  at(28)
  assert.ok(!u.link&&!linkPartner(g,a))
  assert.equal(a.starPulse.at,23.5)
  assert.equal(u.stars,1)
  cast()
  assert.equal(u.stars,0)
  at(123)
  assert.equal(u.stars,2)
  assert.equal(u.nextStar,null)
})

function graphics(g,eco=false){
  const scene=new T.Scene()
  const draw=starburstBatches(scene,g,new T.Camera(),layers,new T.Texture(),new T.Texture(),!eco&&new T.Texture())
  return (reduced=false,hide=[],visible=()=>true)=>{
    draw(new Set(hide),visible,h=>h,reduced,()=>0)
    return scene.children.filter(m=>m.visible)
  }
}

test('tether, mana-only light, empty grant, Eco, fog and reduced motion follow each endpoint',()=>{
  const {g,u,a,at,cast}=setup()
  u.hp=a.hp=a.max
  a.mana=a.maxMana
  cast()
  at(23.6)
  const draw=graphics(g),eco=graphics(g,true)
  const active=draw()
  assert.equal(active.length,3)
  const ray=active.find(m=>m.name===layers.ray.part.name)
  assert.equal(ray.position.x,u.x)
  assert.ok(ray.material.color.b>ray.material.color.g)
  assert.equal(eco().length,2)
  assert.deepEqual(draw(true).map(m=>m.name),['Starburst link'])
  assert.deepEqual(draw(false,[u]),[])
  assert.deepEqual(draw(false,[],()=>false),[])
  assert.ok(!draw(false,[a]).some(m=>m.name==='Starburst link'))
  const viewer=g.player
  g.player=g.heroes[5]
  assert.deepEqual(draw(),[])
  g.player=viewer
  u.life++
  assert.deepEqual(draw().map(m=>m.name).sort(),['Starburst glow','Starburst link'])
})

test('replay seeks restore scroll phase and show the tenth pulse after the tether disappears',()=>{
  const {g,u,a,at,cast}=setup()
  beginRecording(g)
  at(23.1)
  cast()
  captureFrame(g,true)
  for(let i=1;i<=10;i++){
    a.x=i<3?53:59
    at(23.1+i*.5)
    captureFrame(g,true)
  }
  assert.ok(!u.link)
  at(29.3)
  captureFrame(g,true)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  const draw=graphics(game)
  const pose=t=>{
    seek(t,0)
    return draw().map(m=>m.userData.particleBatch?[m.name,...['position','uv','color'].map(k=>
      Array.from(m.geometry.attributes[k].array.slice(0,m.geometry.drawRange.count*2)))]:
      [m.name,m.position.toArray(),m.material.opacity])
  }
  const green=pose(23.7),amber=pose(25.2),final=pose(28.2)
  assert.equal(green.length,4)
  assert.notDeepEqual(green.find(m=>m[0]==='Starburst link')[3],amber.find(m=>m[0]==='Starburst link')[3])
  assert.deepEqual(final.map(m=>m[0]),['Starburst glow',layers.ray.part.name,layers.ray.part.name])
  assert.deepEqual(pose(29.3),[])
  assert.deepEqual(pose(23),[])
  assert.deepEqual(pose(23.7),green)
  assert.deepEqual(pose(25.2),amber)
  assert.deepEqual(pose(28.2),final)
})

function movingPartner(id,leadAim){
  const {g,u,cast}=setup()
  g.settings.leadAim=leadAim
  u.x=41
  const a=g.makeHero(heroes.find(h=>h.id===id),u.team,1)
  Object.assign(a,{x:49,y:50,hp:400,max:5000,mana:500,maxMana:1000,ranks:[1,1,1],nextShop:100})
  g.heroes.push(a)
  g.units.push(a)
  const step=n=>{while(n-->0)g.tick(1/30)}
  const count=h=>teamHealing(g,u.team)?.get(h)?.rows.find(r=>r.key==='starburst')?.left??0
  return {g,u,a,cast,step,count}
}

test('Starburst previews and grants only the opening pulse before an ally leaps out of range',()=>{
  for(const lead of [true,false]){
    const {g,u,a,cast,count,step}=movingPartner(123,lead)
    assert.ok(g.cast(a,2,{x:1,y:0,distance:7}))
    const aim=roamAim(g)
    assert.ok(aim.ally===a)
    for(const r of aim.targets)assert.match(r.detail,/150 HP · 25 MP over 1 pulse$/)
    cast()
    const detail=()=>statusList(g).find(v=>v.key==='starburst').detail
    assert.match(detail(),/Link may break after 1 pulse\./)
    for(const h of [u,a])assert.equal(count(h),1)
    step(15)
    for(const h of [u,a]){
      assert.equal(h.starPulse.hp,150)
      assert.equal(h.starPulse.mana,25)
      assert.equal(count(h),0)
    }
    assert.match(detail(),/Link may break before next pulse/)
    step(8)
    assert.ok(u.link)
    step(1)
    assert.ok(!u.link)
    step(6)
    assert.equal(a.starPulse.at,23.5)
  }
})

test('Starburst checks dashes before the pulse on the same tick and drops a canceled path',()=>{
  for(const id of [537,193,166,167])for(const stop of [true,false]){
    const {g,u,a,cast,count,step}=movingPartner(id,false)
    cast()
    assert.ok(u.link.ally===a)
    a.x=52.4
    if(id===537||id===193)assert.ok(g.cast(a,id===537?0:1,{x:1,y:0}))
    else{
      if(id===166)a.charge=27
      else a.empowered=27
      g.attack(a,g.add(1,'minion',{x:a.x+(id===167?2.1:3),y:a.y},5000,1,1))
    }
    const ticks=id===537?1:id===167?4:5
    u.link.next=23+ticks/30
    const before=[a.x,a.y,a.hp,u.link.next,u.link.left]
    assert.equal(count(a),0)
    if(stop)a.stun=24
    assert.equal(count(u),stop?10:0)
    assert.deepEqual([a.x,a.y,a.hp,u.link.next,u.link.left],before)
    step(ticks-1)
    assert.ok(u.link)
    step(1)
    assert.equal(!!u.link,stop)
    assert.equal(!!a.starPulse,stop)
  }
})

test('Starburst stays broken when the spear returns to its starting point',()=>{
  for(const dir of [1,-1]){
    const {g,u,a,cast,count,step}=movingPartner(538,false)
    cast()
    assert.ok(g.cast(a,2,{x:dir,y:0}))
    const before={x:a.x,y:a.y}
    assert.equal(count(u),dir>0?1:10)
    step(15)
    assert.equal(a.starPulse.at,23.5)
    assert.equal(count(a),dir>0?0:9)
    step(25)
    assert.deepEqual({x:a.x,y:a.y},before)
    assert.equal(!!u.link,dir<0)
    assert.equal(a.starPulse.at,dir>0?23.5:24)
  }
})

test('Starburst checks Nimbus before the flight step and leaves the rider untouched',()=>{
  const {g,u,a,cast,count,step}=movingPartner(167,true)
  cast()
  Object.assign(a,{x:52.4,recall:28,spawn:{x:100,y:50}})
  assert.ok(rideNimbus(a,22.35))
  u.link.next=23+1/30
  const before=structuredClone(a.nimbus)
  assert.equal(count(a),1)
  assert.deepEqual(a.nimbus,before)
  step(1)
  assert.equal(a.starPulse.hp,150)
  assert.equal(count(u),0)
  step(1)
  assert.ok(!u.link)
})

test('an Advance vault can break Starburst past the normal dash limit',()=>{
  for(const distance of [3,14]){
    const {g,u,a,cast,count,step}=movingPartner(167,false)
    u.x=40
    a.x=48
    Object.assign(g.heroes[5],{x:a.x+distance,y:a.y,revealed:30})
    cast()
    assert.ok(g.cast(a,1,{x:1,y:0}))
    const pulses=count(a)
    step(30)
    assert.equal(pulses,distance===3?0:10)
    assert.equal(!!u.link,distance===14)
    assert.equal(!!a.starPulse,distance===14)
  }
})
