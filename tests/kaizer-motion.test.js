import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {castPose} from '../web/cast-motion.js'
import {animate,instantiate} from '../web/models.js'
import {Vector3} from '../web/lib/three.module.min.js'

const load=name=>JSON.parse(readFileSync('web/assets/193'+name+'.json'))
const {nodes,parts}=load('')
const hero=heroes.find(h=>h.id===193)
function cast(i,armored=false){
  const g=new Match(hero),u=g.player
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],level:4,armorUntil:armored?8:0})
  Object.assign(g.heroes[5],{x:54,y:50})
  assert.ok(g.cast(u,i,{x:1,y:0}))
  const name=u.action+(armored?'_Suit':'')
  const clip=load('-'+name.toLowerCase())
  const model=instantiate(nodes,parts,null,{},null,true)
  model.clips={[name]:clip}
  const pose=t=>castPose(u,model,t<u.busy?name:'Idle',t)
  return {g,u,model,clip,name,pose}
}

// Use real skinned geometry so a swapped weapon track fails even if the
// animation clock and the scheduled callback still agree.
function swordTip(model,armored){
  const blade=armored?model.suit:model.normal
  const prop=model.getObjectByName('Bip001 Prop1')
  const pivot=prop.getWorldPosition(new Vector3())
  const joints=blade.geometry.attributes.skinIndex
  let longest=-1,index
  const point=new Vector3()
  const vertex=i=>blade.getVertexPosition(i,point).applyMatrix4(blade.matrixWorld)
  for(let i=0;i<joints.count;i++){
    if(blade.skeleton.bones[joints.getX(i)]!==prop)continue
    const d=vertex(i).distanceTo(pivot)
    if(d>longest){longest=d;index=i}
  }
  return ()=>vertex(index).z
}

for(const armored of [false,true]){
  const form=armored?'armored':'base'
  for(const slot of [0,1])test(form+' '+hero.skills[slot][0]+' reaches forward on its combat cues',()=>{
    const {g,u,model,pose,name,clip}=cast(slot,armored)
    const cues=slot?g.queue.map(e=>e.at):[u.blade.release]
    assert.deepEqual(cues,slot?[.08,.35]:[.16])
    const hand=model.getObjectByName('Bip001 L Hand')
    const depth=slot?swordTip(model,armored):()=>hand.matrixWorld.elements[14]
    function project(elapsed){
      animate(model,clip,elapsed,false,true)
      model.updateMatrixWorld(true)
      return depth()
    }
    for(const cue of cues){
      const p=pose(cue)
      assert.equal(p.name,name)
      assert.equal(p.yaw,Math.PI/2)
      const peak=project(p.elapsed)
      assert.ok(peak>project(p.elapsed-1/clip.rate))
      assert.ok(peak>project(p.elapsed+1/clip.rate))
      const tick=Math.ceil(cue*30)/30
      assert.ok(project(pose(tick).elapsed)>peak*.8)
    }
    let previous=-1
    const duration=(clip.rows.length-1)/clip.rate
    for(let t=0;t<duration;t+=1/120){
      const p=pose(t)
      assert.ok(p.elapsed>previous&&p.elapsed<=duration)
      previous=p.elapsed
    }
    assert.equal(pose(duration-.05).base,armored?'Idle_Suit':'Idle')
    assert.equal(pose(duration),undefined)
  })
}

test('a mid-swing armor change keeps both hits on the original clip and recovers into the new stance',()=>{
  for(const armored of [true,false]){
    const {pose,u,model,name,clip}=cast(1,armored)
    u.armorUntil=armored?0:8
    const current=armored?'Spell2':'Spell2_Suit'
    assert.equal(castPose(u,model,current,.35).name,name)
    assert.equal(pose((clip.rows.length-1)/clip.rate-.08).base,armored?'Idle':'Idle_Suit')
  }
})

test('Invincible Warrior finishes through armor activation and can yield immediately to an attack',()=>{
  const {g,u,pose}=cast(2)
  for(let j=0;j<32;j++)g.tick(1/30)
  assert.ok(u.armorUntil>g.time)
  assert.equal(pose(g.time).elapsed,g.time)
  assert.equal(pose(1.5).base,'Idle_Suit')
  g.heroes[5].x=52
  g.attack(u,g.heroes[5])
  assert.ok(u.action.startsWith('Atk'))
  assert.equal(pose(g.time),undefined)
})

test('steering through Blade Tempest preserves the aim until recovery and cannot replay the cast',()=>{
  const {g,u,pose}=cast(1,true)
  g.input.move={x:0,y:-1}
  for(let i=0;i<12;i++)g.tick(1/30)
  assert.equal(pose(g.time).yaw,Math.PI/2)
  for(let i=0;i<5;i++)g.tick(1/30)
  assert.equal(pose(g.time).base,'Run_Suit')
  g.input.move.y=0
  for(let i=0;i<4;i++)g.tick(1/30)
  assert.equal(u.castMotion,null)
  assert.equal(pose(g.time),undefined)
})
