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
