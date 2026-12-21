import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {animate,instantiate} from '../web/models.js'
import {Vector3} from '../web/lib/three.module.min.js'
import {castPose} from '../web/cast-motion.js'
import {swingPose} from '../web/attack-motion.js'
import {cameraRig} from '../web/camera.js'
import {frameMotion} from '../web/frame-motion.js'
import {cleaveElapsed} from '../web/dian-motion.js'

const load=key=>JSON.parse(readFileSync('web/assets/129'+key+'.json'))
const {nodes,parts}=load('')
const tick=1/30,east={x:1,y:0}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
function start(slot,intensity=0){
  const game=new Match(heroes.find(h=>h.id===129))
  game.bot=game.defend=()=>{}
  game.wave=Infinity
  const u=game.player,target=game.heroes[5]
  Object.assign(u,{x:50,y:slot===2?48:50,ranks:[1,1,1],level:4})
  Object.assign(target,{x:slot===2?57:slot===1?52:55,y:u.y,hp:10000,max:10000})
  if(slot===3){
    Object.assign(u,{rush:3,empowered:4,outburst:intensity?3:0,intensity})
    game.attack(u,target)
  }else assert.ok(game.cast(u,slot,east))
  const model=instantiate(nodes,parts,null)
  const clip=load('-spell'+(slot===3?1:slot+1))
  model.clips={[u.action]:clip}
  const pose=t=>castPose(u,model,t<u.busy?u.action:u.moving?'Run':'Idle',t)
  return {game,u,model,clip,target,pose}
}

for(const slot of [1,2])test('the left foot plants at the '+(slot===1?'Outburst':'Leap of Fury')+' impact pose',()=>{
  const {game,u,target,model,clip,pose}=start(slot)
  const foot=model.getObjectByName('Bip001 L Foot')
  const height=t=>{
    animate(model,clip,pose(t).elapsed,false,true)
    model.updateMatrixWorld(true)
    return foot.matrixWorld.elements[13]
  }
  const time=slot===1?.264:.528
  for(let j=0;j<Math.ceil(time*30)-1;j++)game.tick(tick)
  assert.equal(target.hp,target.max)
  assert.ok(height(time-tick)>.8)
  game.tick(tick)
  assert.ok(height(game.time)<.25)
  if(slot===2){
    game.tick(tick)
    assert.equal(target.hp,target.max)
    game.tick(tick)
  }
  assert.ok(target.hp<target.max)
  assert.equal(pose(.7).name,u.action)
  assert.equal(pose(u.castMotion.duration-.05).base,'Idle')
})

test('the spinning axe reaches forward at cleave contact with every Outburst strength',()=>{
  for(const power of [0,.5,1]){
    const {u,model,clip,game,target}=start(3,power)
    const axe=model.getObjectByName('Bip001 Prop1')
    const mesh=model.children.find(m=>m.isSkinnedMesh)
    const joints=mesh.geometry.attributes.skinIndex
    const vertex=i=>mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld)
    const pivot=axe.getWorldPosition(new Vector3())
    let far=-1,tip
    for(let j=0;j<joints.count;j++){
      if(mesh.skeleton.bones[joints.getX(j)]!==axe)continue
      const length=vertex(j).distanceTo(pivot)
      if(length>far){tip=j;far=length}
    }
    const at=age=>{
      animate(model,clip,cleaveElapsed(age,u.busy,clip),false,true)
      model.updateMatrixWorld(true)
      return vertex(tip)
    }
    const impact=u.swingMotion.contact
    near(impact,.1)
    near(cleaveElapsed(impact,u.busy,clip),5/clip.rate)
    assert.ok(at(impact-.01).x>0)
    assert.ok(at(impact).x<0)
    assert.ok(at(impact).z>2.5)
    const before=target.hp
    game.tick(impact-.001)
    assert.equal(target.hp,before)
    game.tick(.001)
    assert.ok(target.hp<before)
    assert.ok(u.dianMotion)
    game.tick(.197)
    assert.equal(u.dianMotion,null)
    assert.equal(u.x,54)
  }
})

for(const slot of [2,3])test((slot===2?'leap':'cleave')+' and camera travel together without resolving hits between ticks',()=>{
  const results=[]
  for(const rate of [30,60,90,120]){
    const {game,u,target}=start(slot)
    const view=frameMotion(game),camera=cameraRig()
    const {start:origin,end,from,until}=u.dianMotion
    for(let j=0;j<19;j++){
      view.capture()
      game.tick(tick)
      const before=[u.x,u.y,target.hp,u.rage,u.fury]
      for(let n=0;n<rate/30;n++){
        view.prepare(n/rate)
        view.project(()=>true)
        const p=view.point(u)
        const f=Math.max(0,Math.min(1,(view.flight.time-from)/(until-from)))
        const t=view.flight.time
        const x=slot===3?origin.x+f*(end.x-origin.x):
          t<.33?50-1.5*Math.max(0,Math.min(1,(t-.1)/.15)):48.5+8*Math.min(1,(t-.33)/.198)
        near(p.x,x)
        near(camera.frame(u,game.input,{width:36,height:25},1/rate,false,null,view.point).x,p.x)
        assert.deepEqual([u.x,u.y,target.hp,u.rage,u.fury],before)
      }
    }
    results.push([u.x,u.y,target.hp,u.rage,u.fury])
  }
  for(const result of results)assert.deepEqual(result,results[0])
})

test('rush grants speed without an extra cast animation or an attack delay',()=>{
  const {game,u,target}=start(0)
  assert.equal(u.busy,0)
  assert.ok(!u.castMotion)
  assert.ok(game.walkSpeed(u)>u.speed)
  game.attack(u,target)
  assert.equal(u.action,'Spell1')
  assert.equal(u.attackAt,0)
  assert.equal(u.dianMotion.until,.297)
})

test('moving out of a stationary cleave blends into Run2 then stops at the bank',()=>{
  const {game,u,target}=start(0)
  u.y=target.y=47
  target.x=52
  game.attack(u,target)
  game.input.move={x:0,y:-1}
  for(let i=0;i<5;i++)game.tick(tick)
  const frame=swingPose(u,u.action,game.time)
  assert.equal(frame.base,'Run2')
  assert.ok(frame.weight>0&&frame.weight<1)
  for(let i=0;i<22;i++)game.tick(tick)
  assert.ok(u.y<45&&!u.moving)
  assert.equal(u.swingMotion,null)
  assert.equal(u.castMotion,null)
})
