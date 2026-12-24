import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,purchase,sell} from '../web/equipment.js'
import {activateRoam,roamTick,rallySpeed} from '../web/roaming.js'
import {roamAim} from '../web/roam-guide.js'
import {heroWalkSpeed} from '../web/movement.js'
import {statusList} from '../web/status-list.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {rallyBatches} from '../web/rally-effects.js'
import * as T from '../web/lib/three.module.min.js'

const load=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
const layers=load('rally')
function setup(id=1753){
  const g=new Match(heroes.find(h=>h.id===184))
  const [p,caster,late,,,enemy]=g.heroes
  Object.assign(p,{x:42,y:50,face:{x:0,y:1}})
  Object.assign(caster,{x:50,y:50,gold:5000,level:8})
  Object.assign(late,{x:58.01,y:50})
  Object.assign(enemy,{x:49,y:50})
  assert.ok(purchase(caster,indexOf(id)))
  const at=t=>{g.time=t;roamTick(g,0)}
  at(20)
  const cast=()=>assert.ok(activateRoam(g,caster))
  const badge=()=>statusList(g).find(e=>e.key==='rallyUntil')
  return {g,p,caster,late,enemy,at,cast,badge}
}

test('a grouped team gets one speed caption and a gain on every covered portrait',()=>{
  const {g,caster}=setup()
  for(const h of g.heroes.slice(0,5))h.x=h.y=50
  const plan=()=>roamAim({...g,player:caster}).targets
  assert.deepEqual(plan().map(h=>h.gain),Array(5).fill('+150%'))
  assert.deepEqual(plan().filter(h=>h.caption).map(h=>h.caption),['Up to +150% · 5 heroes'])
  for(const h of g.heroes)if(h!==caster)h.x=70
  assert.equal(plan()[0].caption,'Up to +150% speed')
})

test('both Howls grant at the edge on cast, keep accelerating outside and retain the original item',()=>{
  for(const id of [1723,1753]){
    const {g,p,caster,late,enemy,at,cast,badge}=setup(id)
    cast()
    assert.equal(badge().label,'Rally +0% · 5s')
    assert.equal(caster.rallyAt,20)
    assert.equal(p.rallyAt,20)
    assert.ok(!late.rallyUntil&&!enemy.rallyUntil)
    p.x=41
    caster.level=15
    sell(caster,0)
    at(21)
    assert.equal(badge().label,'Rally +75% · 4s')
    assert.match(badge().detail,/Accelerating to \+150%/)
    assert.equal(badge().icon,'assets/items/'+id+'.png')
    assert.equal(g.walkSpeed(p),heroWalkSpeed(p,0,.75,1))
    assert.equal(g.walkSpeed(p,p.face,22),heroWalkSpeed(p,0,1.5,1))
    p.x=43
    at(22)
    assert.equal(p.rallyAt,20)
    assert.equal(badge().label,'Rally +150% · 3s')
    assert.equal(rallySpeed(p,24.999),1.5)
    at(25)
    assert.equal(badge(),undefined)
    assert.equal(g.walkSpeed(p),heroWalkSpeed(p,0,0,1))
  }
})

test('late entry ignores earlier hits and shield contact slows just the recipient through reentry',()=>{
  const {g,p,late,caster,enemy,at,cast}=setup()
  cast()
  at(20.5)
  g.hurt(enemy,late,1,false,true)
  late.x=58
  at(21)
  assert.equal(late.rallyAt,21)
  assert.equal(late.rallyUntil,25)
  assert.equal(rallySpeed(late,21),.75)
  Object.assign(late,{shield:500,shieldUntil:25,x:61})
  const hp=late.hp
  at(21.5)
  g.hurt(enemy,late,1,false,true)
  assert.equal(late.hp,hp)
  assert.equal(rallySpeed(late,21.5),.2)
  late.x=55
  at(22.5)
  assert.equal(rallySpeed(late,22.5),.2)
  assert.equal(rallySpeed(caster,22.5),1.5)
  assert.equal(rallySpeed(p,22.5),1.5)
  assert.equal(rallySpeed(late,25),0)
})

test('losing the caster stops new grants while the existing boost lasts until death',()=>{
  const {g,p,late,caster,enemy,at,cast,badge}=setup()
  cast()
  at(20.25)
  g.hurt(enemy,caster,caster.max*10,false,true)
  late.x=50
  at(21)
  assert.ok(!late.rallyUntil)
  assert.equal(rallySpeed(p,21),.75)
  g.hurt(enemy,p,p.max*10,false,true)
  assert.equal(badge(),undefined)
  g.respawn(p)
  at(22)
  assert.equal(rallySpeed(p,22),0)
})

function renderer(game,eco=false){
  const scene=new T.Scene()
  const render=rallyBatches(scene,game,new T.Camera(),layers,new T.Texture(),!eco&&new T.Texture())
  return (hidden=new Set(),visible=()=>true,reduced=false)=>{
    render(hidden,visible,u=>u,reduced)
    return scene.children.filter(m=>m.visible)
  }
}

test('the mobile glow persists in Eco, smoke tiles are independent and hidden trails are discarded',()=>{
  const sources=load('sources')
  assert.equal(sources['rally/glowTex'].key,sources['level-glow_shan/texture'].key)
  assert.equal(sources['rally-smoke.png'].texture,'smoke_CPgt_wlt_002')
  assert.equal(layers.smoke.part.position.length,62*3)
  const {g,p,cast,at}=setup()
  const show=h=>h===p
  const render=renderer(g),eco=renderer(g,true)
  cast()
  render(undefined,show)
  p.x=43;p.runDistance=1
  at(20.35)
  const [light,...rings]=render(undefined,show)
  assert.equal(light.name,'Rally glow')
  assert.equal(light.geometry.drawRange.count,12)
  assert.equal(rings.length,3)
  assert.notDeepEqual(rings[0].material.map.offset,rings[1].material.map.offset)
  assert.equal(eco(undefined,show).length,1)
  const x=()=>light.geometry.attributes.position.getX(4)+light.geometry.attributes.position.getX(5)
  assert.equal(x(),84)
  assert.equal(render(new Set([p]),show).length,0)
  assert.equal(render(undefined,show)[1]===rings[0],true)
  assert.equal(x(),86)
  assert.equal(render(undefined,show,true).length,1)
  assert.equal(light.geometry.drawRange.count,6)
  p.hp=0
  assert.equal(render(undefined,show).length,0)
})

test('replay seeks restore glow positions, combat dimming and smoke without sampling every speed',()=>{
  const {g,p,enemy,cast,at}=setup()
  beginRecording(g)
  at(20.1)
  cast()
  captureFrame(g,true)
  at(20.3)
  p.x+=.5
  captureFrame(g,true)
  at(20.45)
  p.x+=.5
  g.hurt(enemy,p,1,false,true)
  captureFrame(g,true)
  at(20.6)
  g.hurt(enemy,p,1,false,true)
  captureFrame(g,true)
  at(25.2)
  captureFrame(g,true)
  const field=structuredClone(finishRecording(g).field)
  const {game,seek}=fieldPlayback(g,field)
  const render=renderer(game)
  function pose(t){
    seek(t,0)
    return render(undefined,h=>h===game.player).map(m=>m.userData.particleBatch?
      ['position','color'].map(key=>Array.from(m.geometry.attributes[key].array.slice(0,
        m.geometry.drawRange.count/6*4*m.geometry.attributes[key].itemSize))):
      [m.position.toArray(),m.scale.toArray(),m.quaternion.toArray(),m.material.map.offset.toArray(),m.material.opacity])
  }
  const after=pose(20.48)
  assert.ok(after.length>1)
  assert.equal(rallySpeed(game.player,20.48),.2)
  const {changes}=game.player.replayRallyPath
  assert.equal(changes.rallyRate,undefined)
  assert.equal(changes.heroCombat.length,2)
  assert.deepEqual(pose(25.2),[])
  assert.deepEqual(pose(20),[])
  const before=pose(20.4)
  assert.ok(before.length>1)
  assert.ok(Math.abs(rallySpeed(game.player,20.4)-.225)<1e-7)
  assert.deepEqual(pose(20.48),after)
  assert.deepEqual(pose(20.4),before)
})
