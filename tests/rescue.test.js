import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,purchase} from '../web/equipment.js'
import {activateRoam,roamTick,rescueShield} from '../web/roaming.js'
import {roamAim} from '../web/roam-guide.js'
import {rescueForecast} from '../web/team-aid.js'
import {statusList} from '../web/status-list.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {rescueBatches,shellPool} from '../web/rescue-effects.js'
import * as T from '../web/lib/three.module.min.js'

const load=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
const layers=load('rescue'),model=load('shields').models.rescue

function setup(id=1724){
  const g=new Match(heroes.find(h=>h.id===184))
  const [u,h]=g.heroes
  Object.assign(u,{x:50,y:50,level:8,gold:5000})
  assert.ok(purchase(u,indexOf(id)))
  u.max=u.hp=5000
  Object.assign(h,{x:55,y:50,hp:400,shield:0,spirit:0,enlightenment:0,earth:95,combatUntil:95,vanguardAt:95})
  const tower=g.defenses.find(d=>d.team&&d.kind==='tower')
  Object.assign(tower,{x:61,y:50,atk:500})
  const at=t=>{g.time=t;roamTick(g,0)}
  at(90)
  const fire=damage=>{
    g.attack(tower,h)
    const shot=g.shots.at(-1)
    shot.damage=damage
    return shot
  }
  const cast=()=>assert.ok(activateRoam(g,u))
  const label=()=>roamAim(g).targets.find(r=>r.target===h)
  const badge=()=>statusList({...g,player:h}).find(e=>e.key==='rescue')
  return {g,u,h,at,fire,cast,label,badge}
}

test('both Redemption items preview the actual shield spent, a save and a lethal overflow',()=>{
  for(const id of [1721,1724]){
    const {g,u,h,at,fire,cast,label,badge}=setup(id)
    assert.equal(label().amount,860)
    const shot=fire(200)
    assert.equal(label().caption,'Blocks 200')
    shot.damage=1260
    assert.equal(label().caption,'Still lethal')
    shot.damage=800
    assert.equal(label().caption,'Prevents KO')
    assert.match(label().detail,/Blocks 800 damage expected in 0.9s/)
    assert.equal(h.hp,400)
    assert.ok(!h.rescue&&!shot.done)
    cast()
    assert.equal(h.rescueCapacity,860)
    assert.ok(purchase(u,indexOf(id===1721?1723:1753)))
    h.x=60
    at(90.7)
    g.landShot(shot)
    assert.deepEqual([h.hp,h.rescue],[400,60])
    assert.match(badge().detail,/Cai Yan’s 860-point shield has absorbed 800 damage/)
    assert.equal(badge().icon,'assets/items/'+id+'.png')
    at(94)
    assert.equal(badge(),undefined)
  }
})

test('Rescue spends after Tempest, before ordinary shields and does not overwrite the live pools',()=>{
  const {g,h,fire,label,cast}=setup()
  const shot=fire(680)
  Object.assign(h,{stormShield:300,stormUntil:91,shield:100,shieldUntil:92})
  assert.equal(label().caption,'Blocks 380')
  assert.equal(h.stormShield,300)
  assert.equal(h.shield,100)
  cast()
  g.landShot(shot)
  assert.deepEqual([h.stormShield,h.rescue,h.shield],[0,480,100])
})

test('two shots share a single shield while an earlier protection expires between hits',()=>{
  const {g,h,fire,label,at,cast}=setup()
  const late=fire(700)
  const early={...late,x:h.x+1,damage:350}
  g.shots.push(early)
  Object.assign(h,{stormShield:500,stormUntil:90.5})
  assert.equal(label().caption,'Prevents KO')
  assert.match(label().detail,/Blocks 700/)
  assert.ok(g.shots[0]===late)
  cast()
  at(90.4)
  g.landShot(early)
  assert.deepEqual([h.stormShield,h.rescue],[150,860])
  at(90.7)
  g.landShot(late)
  assert.deepEqual([h.hp,h.rescue],[400,160])
})

test('the item interrupts its owner’s recall while another hero can finish before impact',()=>{
  const {g,h,u,fire,label,cast}=setup()
  const shot=fire(350)
  h.recall=u.recall=90.1
  assert.equal(label().caption,'')
  Object.assign(shot,{v:u,life:u.life,x:u.x+2})
  assert.equal(roamAim(g).targets.find(r=>r.target===u).caption,'Blocks 350')
  assert.equal(u.recall,90.1)
  cast()
  assert.equal(u.recall,0)
  assert.equal(h.recall,90.1)
})

test('guard, an unreleased or hidden attack, stale shots and a backup life cannot promise a save',()=>{
  const {g,u,h,fire,label}=setup()
  const s=fire(600)
  const forecast=()=>rescueForecast(g,h,rescueShield(u))
  h.teleportGuards=1
  assert.equal(forecast(),undefined)
  h.teleportGuards=0
  s.life++
  assert.equal(forecast(),undefined)
  s.life--
  h.defenseItems=new Set([1337])
  assert.equal(label().caption,'Blocks 600')
  h.defenseItems.clear()
  h.weapons=new Set([1127])
  assert.equal(label().caption,'Blocks 600')
  s.launch=true
  assert.equal(forecast(),undefined)
  const enemy=g.heroes[5]
  Object.assign(enemy,{x:56,y:50,hiddenUntil:93,revealed:0})
  Object.assign(s,{launch:false,u:enemy,x:56,handX:56})
  assert.equal(forecast(),undefined)
  enemy.hiddenUntil=0
  enemy.revealed=93
  assert.ok(forecast()?.absorbed>0)
})

function graphics(game,eco=false){
  const scene=new T.Scene()
  const names=eco?['core','pulse']:['core','pulse','halo','circle','light']
  const maps=Object.fromEntries(names.map(k=>[k,new T.Texture()]))
  const draw=rescueBatches(scene,game,new T.Camera(),layers,maps)
  const shell=shellPool(scene,model,layers.shell,new T.Texture(),new T.Texture())
  return (hidden=new Set(),visible=()=>true,reduced=false)=>{
    draw(hidden,visible,h=>h,reduced,()=>1)
    for(const h of game.heroes)if(!hidden.has(h)&&visible(h)&&h.hp&&h.rescue&&h.rescueUntil>game.time)
      shell.draw(h,1,game.time+4-h.rescueUntil,reduced)
    shell.finish()
    return scene.children.filter(m=>m.visible)
  }
}

test('Rescue bursts and sustained layers respect mobile tiers, height, reduced motion, fog and break',()=>{
  const {g,u,h,cast,at}=setup()
  const full=graphics(g),eco=graphics(g,true)
  cast()
  at(90.15)
  assert.equal(full().length,7)
  assert.equal(eco().length,4)
  const [a,b]=full().filter(m=>m.name===model.mesh.name)
  assert.equal(a.position.y,1+layers.shell.height)
  assert.notEqual(a.material.map,b.material.map)
  assert.equal(full(new Set([u]),v=>v!==h).length,0)
  assert.deepEqual(eco(undefined,undefined,true).map(m=>m.name),Array(2).fill(model.mesh.name))
  at(93.8)
  assert.equal(full().length,4)
  g.hurt(g.heroes[5],h,h.rescue,false,true)
  assert.equal(full().length,3)
  assert.equal(full().find(m=>m.name==='Rescue circle').geometry.drawRange.count,6)
  at(94)
  assert.equal(full().length,0)
})

test('reverse seeks restore each recipient’s original amount, item, phase and partial hit',()=>{
  const {g,u,h,at,cast}=setup(1721)
  beginRecording(g)
  at(90.1)
  cast()
  captureFrame(g,true)
  at(90.4)
  g.hurt(g.heroes[5],h,170,false,true)
  captureFrame(g,true)
  at(92)
  g.hurt(g.heroes[5],u,860,false,true)
  captureFrame(g,true)
  at(94.1)
  captureFrame(g,true)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  const draw=graphics(game)
  const pose=t=>{
    seek(t,0)
    return draw().map(m=>m.userData.particleBatch?[m.name,...m.geometry.attributes.position.array.slice(0,m.geometry.drawRange.count*2)]:
      [m.name,m.position.toArray(),m.material.map.offset.x,m.material.opacity])
  }
  const flash=pose(90.25)
  assert.equal(flash.length,7)
  const later=pose(92.5)
  assert.equal(later.length,3)
  const ally=game.heroes[1]
  assert.ok(ally.rescuer===game.player)
  assert.deepEqual([ally.rescue,ally.rescueCapacity,ally.rescueItem],[690,860,1721])
  assert.deepEqual(pose(94.1),[])
  assert.deepEqual(pose(90),[])
  assert.deepEqual(pose(90.25),flash)
  assert.deepEqual(pose(92.5),later)
})
