import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {attackFraction} from '../web/attack-motion.js'
import {castPose} from '../web/cast-motion.js'
import {animate,instantiate,playableClip} from '../web/models.js'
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
  const clip=playableClip(193,name,load('-'+name.toLowerCase()))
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
    assert.deepEqual(cues,slot?[.2,.5]:[.1])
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
    const length=(clip.rows.length-1)/clip.rate
    const duration=(armored?[1.5,1.9]:[1.2,1.3])[slot]
    assert.equal(u.castMotion.duration,duration)
    for(let t=0;t<duration;t+=1/120){
      const p=pose(t)
      assert.ok(p.elapsed>previous&&p.elapsed<=length)
      previous=p.elapsed
    }
    assert.ok(Math.abs(pose(duration-.000001).elapsed-length)<.00001)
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
  assert.equal(pose(1).elapsed,1)
  assert.equal(pose(1.25).elapsed,1+8/30)
  assert.equal(pose(1.45).base,'Idle_Suit')
  assert.equal(pose(1.5),undefined)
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
  assert.equal(u.y,50)
  for(let i=0;i<8;i++)g.tick(1/30)
  assert.ok(u.y<50)
  assert.equal(pose(g.time).base,'Run_Suit')
  g.input.move.y=0
  for(let i=0;i<6;i++)g.tick(1/30)
  assert.equal(u.castMotion,null)
  assert.equal(pose(g.time),undefined)
})

test('all eight sword strokes stay on the attack bearing and leave the correct layered afterimage',async t=>{
  const T=await import('../web/lib/three.module.min.js')
  const {kaizerEffects}=await import('../web/kaizer-effects.js')
  const {swordFrame}=await import('../web/kaizer-motion.js')
  const parts=JSON.parse(readFileSync('web/assets/kaizer.json'))
  t.mock.method(globalThis,'fetch',async()=>({json:()=>parts}))
  t.mock.method(T.TextureLoader.prototype,'loadAsync',async()=>new T.Texture())
  assert.equal(parts.swings.flat().length,23)
  const strokes=new Set()
  for(const suit of [false,true])for(let index=0;index<4;index++){
    const g=new Match(hero),u=g.player,v=g.heroes[5]
    g.bot=g.defend=()=>{}
    g.wave=Infinity
    Object.assign(u,{x:50,y:50,attackAt:-.8,swing:index-1,armorUntil:suit?2:0})
    if(index===3)u.bonus.crit=100
    Object.assign(v,{x:52,y:50,hp:10000,max:10000})
    g.attack(u,v)
    const scene=new T.Scene(),paint=await kaizerEffects(scene,g)
    const visible=()=>scene.children.filter(m=>m.visible&&!m.userData.warrior)
    const draw=(hidden=false)=>{
      paint(new Set(hidden?[u]:[]),()=>true)
      return visible().map(m=>[m.name,...m.position.toArray(),...m.quaternion.toArray(),m.material.opacity])
    }
    const {meleeAt,sweep}=g.shots[0]
    assert.deepEqual(sweep,{kind:suit?'armored':'cut',index,yaw:Math.PI/2})
    const clip=load('-'+u.action.toLowerCase()+(suit?'_suit':''))
    assert.ok(Math.abs(attackFraction(u,meleeAt)*(clip.rows.length-2)-swordFrame(index,suit))<1e-6)
    assert.equal(draw().length,0)
    g.tick(meleeAt*.93)
    assert.equal(draw(true).length,0)
    assert.ok(draw().length)
    assert.equal(v.hp,v.max)
    v.y+=.5
    g.tick(meleeAt*.07+.001)
    assert.ok(v.hp<v.max)
    assert.deepEqual(g.fx.find(f=>f.sweep).sweep,sweep)
    const hit=draw()
    assert.ok(hit.length)
    u.x-=3
    u.face={x:0,y:1}
    assert.deepEqual(draw(),hit)
    g.tick(.03)
    const layers=parts.swings[index+4*Number(suit)]
    const after=draw()
    assert.deepEqual(after.map(a=>a[0]).sort(),layers.map(l=>parts[l.role].name).sort())
    assert.ok(after.flat().every(v=>typeof v==='string'||Number.isFinite(v)))
    strokes.add(JSON.stringify(after))
    g.tick(.2)
    assert.deepEqual(draw().map(a=>a[0]),[parts.arc.name])
    g.tick(.09)
    assert.equal(draw().length,0)
  }
  assert.equal(strokes.size,8)
})
