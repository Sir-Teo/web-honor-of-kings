import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {yingPose,yingClips} from '../web/ying-motion.js'

const asset=name=>JSON.parse(readFileSync('web/assets/538-'+name.toLowerCase()+'.json'))
const clips=Object.fromEntries([...yingClips,'Atk1','Atk2','Atk3'].map(name=>[name,asset(name)]))
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
function duel(){
  const g=new Match(heroes.find(h=>h.id===538)),u=g.player,v=g.heroes[5]
  Object.assign(u,{x:50,y:50,moving:true,runYaw:0})
  Object.assign(v,{x:52,y:50})
  return {g,u,v}
}

test('moving Ying lands all three attacks at the same frames as stationary strikes',()=>{
  const {g,u,v}=duel()
  for(const [i,hit] of [5,6,9].entries()){
    g.attack(u,v)
    const at=g.shots.at(-1).meleeAt
    u.face={x:0,y:1}
    const pose=yingPose(u,{clips},u.action,at)
    assert.equal(pose.name,'Atk'+(i+1)+'_Run')
    near(pose.elapsed*clips[pose.name].rate,hit)
    near(pose.yaw,Math.PI/2)
    const end=yingPose(u,{clips},u.action,u.busy-.000001)
    near(Math.round(end.elapsed*30),clips[end.name].rows.length-1)
    assert.ok(Math.abs(end.yaw)<.001)
    g.time=u.next
  }
})

test('Peacemaker tracks movement relative to the enemy while keeping the attack heading',()=>{
  const {g,u,v}=duel()
  Object.assign(u,{stacks:1,willUntil:5})
  g.attack(u,v)
  for(const [angle,step] of [[0,'Run'],[Math.PI/2,'Left'],[-Math.PI/2,'Right'],[Math.PI,'Back']]){
    u.runYaw=u.yingAim+angle
    const pose=yingPose(u,{clips},u.action,.2)
    assert.equal(pose.name,'Spell4_'+step)
    near(pose.yaw,Math.PI/2)
  }
})

test('Devastation and Wildfire sample contact and recovery frames at both attack speeds',()=>{
  for(const speed of [0,100])for(const stacks of [2,3]){
    const {g,u,v}=duel()
    Object.assign(u,{stacks,willUntil:5,baseSpeed:speed})
    g.attack(u,v)
    const pose=at=>yingPose(u,{clips},u.action,at/(1+speed/200))
    const hits=stacks===2?[[0,2],[.17,8],[.34,22]]:[[.35,30]]
    for(const [at,frame] of hits)near(pose(at).elapsed*30,frame)
    u.moving=false
    assert.equal(pose(.6).name,stacks===2?'Spell5_Idle01':'Spell6_1')
    assert.equal(spearInterrupted(u),true)
  }
})

function spearInterrupted(u){
  return ['Stun','Dead','Spell2_Run01','Spell3_1'].every(name=>!yingPose(u,{clips},name,.1))
}

test('combat stance can stop, resume and return to relaxed movement',()=>{
  const u={attackAt:0},m={last:'Run01',since:0,clips}
  const name=(a,t)=>yingPose(u,m,a,t).name
  assert.equal(name('Idle',1),'Run_Idle')
  assert.equal(name('Run',3.1),'Run_Rest')
  Object.assign(m,{last:'Run_Idle',since:1})
  assert.equal(name('Run',1.1),'Run01')
  assert.equal(name('Idle',2.3),'Idle01')
  m.last='Idle01'
  assert.equal(name('Idle',3.1),'Idle01_Up')
  Object.assign(m,{last:'Idle01_Up',since:3.1})
  assert.equal(name('Idle',4.3),'Idle')
})
