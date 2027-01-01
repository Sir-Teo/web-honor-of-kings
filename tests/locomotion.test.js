import {Vector3,Quaternion} from '../web/lib/three.module.min.js'
import {animate,registerVariation} from '../web/models.js'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {open,travel} from '../web/nav.js'
import {flee} from '../web/garuda.js'
import {strideWeight,glideAction,groundRun,runSeconds,walkGround,restClips,travelPose,variedPose} from '../web/locomotion.js'

const east={x:1,y:0}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} vs ${b}`)

test('stride follows walking speed across slows, haste and frame rates',()=>{
  for(const steps of [1,6,12]){
    const g=new Match(heroes[0]),u=g.player
    Object.assign(u,{x:50,y:50})
    for(const [status,rate] of [[{},1],[{slow:2},230.875/385],[{slow:0,sprintUntil:2,lastFight:-10},561.25/385]]){
      Object.assign(u,status)
      const start=runSeconds(u)
      for(let i=0;i<steps;i++)g.walk(u,east,.1/steps)
      near(runSeconds(u)-start,.1*rate)
    }
    u.speed+=1
    u.sprintUntil=0
    const start=runSeconds(u)
    g.walk(u,east,.1)
    near(runSeconds(u)-start,.1*u.speed*100/u.hero.move)
  }
})

test('sliding tracks the wall and stops at contact without rotating skill aim',()=>{
  const u=new Match(heroes[0]).player
  Object.assign(u,{x:6,y:40})
  travel(u,east,10)
  assert.ok(open(u.x,u.y))
  while(open(u.x+.01,u.y))walkGround(u,east,.01)
  const start=runSeconds(u)
  walkGround(u,east,.01)
  assert.equal(u.moving,false)
  near(runSeconds(u),start)
  const face=u.face={x:.8,y:.6},x=u.x
  walkGround(u,face,.02)
  near(u.x,x)
  assert.equal(u.moving,true)
  near(u.runYaw,0)
  assert.equal(u.face,face)
  near(runSeconds(u)-start,.012/u.speed)
})

test('fear advances the cycle while relocation and knockback leave it alone',()=>{
  const g=new Match(heroes[0]),u=g.player
  Object.assign(u,{x:50,y:50,fearUntil:1,fleeDir:east,slow:1})
  flee(g,u,.1)
  travel(u,east,1)
  u.x+=40
  near(runSeconds(u),g.walkSpeed(u)*.1/u.speed)
})

test('only grounded runs including charge and armor use distance',()=>{
  for(const hero of heroes){
    const u={hero}
    assert.equal(groundRun(u,'Run'),![110,118,184].includes(hero.id))
    assert.equal(groundRun(u,'Spell1_Run'),hero.id===166)
    assert.equal(groundRun(u,'Run',true),false)
    for(const a of ['Run1_01','Spell2_Run01','Atk1','Idle','Dead'])assert.equal(groundRun(u,a),false)
    if([105,193].includes(hero.id))assert.ok(groundRun(u,'Run_Suit'))
  }
})

test('Garuda can brake, reverse and cast before her movement transitions finish',()=>{
  const m={last:'Idle',since:0,clips:{Idle_Run:{rate:30,rows:Array(20)},Run_Stop:{rate:30,rows:Array(39)}}}
  assert.equal(glideAction(m,'Run',0),'Idle_Run')
  m.last='Idle_Run'
  assert.equal(glideAction(m,'Run',.6),'Idle_Run')
  assert.equal(glideAction(m,'Run',19/30),'Run')
  assert.equal(glideAction(m,'Idle',.1),'Run_Stop')
  m.last='Run_Stop'
  assert.equal(glideAction(m,'Idle',1),'Run_Stop')
  assert.equal(glideAction(m,'Idle',38/30),'Idle')
  assert.equal(glideAction(m,'Run',.1),'Idle_Run')
  for(const action of ['Spell1_Run','Atk1','Stun','Dead'])assert.equal(glideAction(m,action,.1),action)
})

function rig(id,action,names){
  const nodes=JSON.parse(readFileSync('web/assets/'+id+'.json')).nodes
  const clips={}
  for(const name of [action,...names]){
    const c=clips[name]=JSON.parse(readFileSync('web/assets/'+id+'-'+name.toLowerCase()+'.json'))
    const width=c.tracks.reduce((n,[key,type])=>{
      assert.ok(nodes[key])
      return n+(type==='quaternion'?4:3)
    },0)
    assert.ok(c.rows.every(row=>row.length===width&&row.every(Number.isFinite)))
  }
  return {clips}
}

test('Sun Bin completes each flight variation and carries skipped frames to the next loop',()=>{
  const model=rig(118,'Run',restClips(118,'Run'))
  const pick=t=>variedPose(model,118,'Run',t)
  let t=0
  assert.equal(pick(t).name,'Run')
  for(const name of ['Run_1','Run_2','Run_3']){
    t+=125/30
    assert.equal(pick(t-.001).name,'Run')
    assert.equal(pick(t+.01).name,name)
    near(pick(t+.01).elapsed,.01)
    t+=(model.clips[name].rows.length-1)/30
    assert.equal(pick(t+.02).name,'Run')
    near(pick(t+.02).elapsed,.02)
  }
  assert.equal(pick(t*10000+5).name,'Run_1')
})

test('Lian Po keeps his stride through the running variation and drops it on combat',()=>{
  const m=rig(105,'Run',restClips(105,'Run')),u={hero:{id:105,move:400},runDistance:2}
  near(travelPose(u,m,'Run',2).elapsed,.5)
  u.runDistance=20
  assert.equal(travelPose(u,m,'Run',9).name,'Run_rest')
  near(travelPose(u,m,'Run',11).elapsed,5-125/30)
  u.lastFight=11
  assert.equal(travelPose(u,m,'Run',12),undefined)
  assert.equal(travelPose(u,m,'Run',16).name,'Run')
})

test('recall, reduced motion and combat interrupt rest without affecting boosted runs',()=>{
  for(const id of [153,123,110]){
    const action=id===110?'Run':'Idle'
    const m=rig(id,action,restClips(id,action)),u={hero:{id}}
    assert.equal(travelPose(u,m,action,0).name,action)
    if(id===110){
      const delay=5*(m.clips.Run.rows.length-1)/m.clips.Run.rate
      assert.equal(travelPose(u,m,action,delay-.001).name,'Run')
      near(travelPose(u,m,action,delay+.01).elapsed,.01)
      assert.equal(travelPose(u,m,action,delay+.02).name,'Run_Rest')
    }else assert.equal(travelPose(u,m,action,6).name,'Rest')
    u.recall=9
    assert.equal(travelPose(u,m,action,7),undefined)
    u.recall=0
    assert.equal(travelPose(u,m,action,10).name,action)
    assert.equal(travelPose(u,m,action,16,true),undefined)
    assert.equal(travelPose(u,m,'Atk1',17),undefined)
  }
  for(const id of [129,153]){
    const m=rig(id,'Run',['Run2']),u={hero:{id},rush:4,fadeSpeed:2,hiddenUntil:4,lastFight:3}
    assert.equal(travelPose(u,m,'Run',3).name,'Run2')
    if(id===153)u.fadeSpeed=8
    assert.equal(travelPose(u,m,'Run',4),undefined)
    assert.ok(groundRun(u,'Run2'))
  }
  assert.equal(glideAction({last:'Run_Rest'},'Idle',5),'Run_Stop')
})

test('interrupting a variation restores every channel omitted by the base clip',()=>{
  for(const [id,base] of [[110,'Run'],[118,'Run'],[153,'Idle']]){
    const names=restClips(id,base)
    const {clips}=rig(id,base,names)
    const {nodes}=JSON.parse(readFileSync('web/assets/'+id+'.json'))
    const bones={},model={bones}
    for(const [key,{position,rotation,scale}] of Object.entries(nodes)){
      bones[key]={position:new Vector3(...position),quaternion:new Quaternion(...rotation),scale:new Vector3(...scale)}
    }
    animate(model,clips[base],.1)
    const initial=JSON.stringify(bones)
    for(const name of names){
      registerVariation(model,clips[base],clips[name])
      animate(model,clips[name],.7)
      assert.ok(model.restoreTracks.length)
      animate(model,clips[base],.1)
      assert.ok(JSON.stringify(bones)===initial,id+' '+name)
    }
  }
})

function movingRig(id){
  const model=rig(id,'Idle',['Run','Atk1','Stun'])
  const {nodes}=JSON.parse(readFileSync('web/assets/'+id+'.json'))
  model.bones={}
  model.rotation={y:0}
  for(const [key,{position,rotation,scale}] of Object.entries(nodes)){
    model.bones[key]={position:new Vector3(...position),quaternion:new Quaternion(...rotation),scale:new Vector3(...scale)}
  }
  return model
}
function sample(model,name,t,elapsed,yaw=0,enabled=true){
  model.rotation.y=yaw
  const clip=model.clips[name]
  const weight=strideWeight(model,name,clip,t,enabled)
  animate(model,clip,elapsed,false,false,weight)
  return weight
}

test('stride transitions use the displayed pose, even on rapid stops and repeated frames',()=>{
  for(const {id} of heroes){
    if([110,537].includes(id))continue
    const m=movingRig(id)
    sample(m,'Idle',0,.35)
    const idle=JSON.stringify(m.bones)
    near(sample(m,'Run',.05,.05),.5)
    const middle=JSON.stringify(m.bones)
    assert.notEqual(middle,idle)
    sample(m,'Run',.05,.05)
    assert.equal(JSON.stringify(m.bones)===middle,true,id+' repeat')
    near(sample(m,'Idle',.05,0),0)
    assert.equal(JSON.stringify(m.bones)===middle,true,id+' reverse')
    near(sample(m,'Idle',.12,.07),.5)
    near(sample(m,'Idle',.2,.15),1)
    const end=JSON.stringify(m.bones)
    animate(m,m.clips.Idle,.15)
    assert.equal(JSON.stringify(m.bones)===end,true,id+' idle')
  }
})

test('stride turns take the short arc and combat immediately takes over',()=>{
  for(const steps of [1,2,6]){
    const m=movingRig(166)
    sample(m,'Run',0,0,Math.PI-.1)
    sample(m,'Run',.01,.01,-Math.PI+.1)
    near(m.rotation.y,-Math.PI+.1)
    for(let i=1;i<=steps;i++)sample(m,'Run',.01+.06*i/steps,.1,0)
    near(m.rotation.y,-Math.PI/2+.1)
    for(const action of ['Atk1','Stun']){
      sample(m,'Run',.08,.2)
      assert.ok(sample(m,'Idle',.1,.02)<1)
      near(sample(m,action,.11,.05,Math.PI),1)
      near(m.rotation.y,Math.PI)
      assert.equal(m.stride,null)
    }
  }
})

test('camera gaps, paused redraws and reduced motion never replay earlier turns',()=>{
  const m=movingRig(142)
  sample(m,'Idle',0,0)
  assert.ok(sample(m,'Run',.02,.02,Math.PI)<1)
  const yaw=m.rotation.y
  sample(m,'Run',.02,.02,Math.PI)
  near(m.rotation.y,yaw)
  near(sample(m,'Idle',1,0,Math.PI),1)
  near(m.rotation.y,Math.PI)
  near(sample(m,'Run',1.01,.1,0,false),1)
  near(m.rotation.y,0)
  assert.equal(m.stride,null)
})
