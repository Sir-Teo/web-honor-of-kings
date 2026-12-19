import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {devaraPose,thunderRecovery} from '../web/devara-motion.js'

function load(id,extra){
  return Object.fromEntries(['Spell1','Spell2','Spell3',...extra].map(name=>
    [name,JSON.parse(readFileSync('web/assets/'+id+'-'+name.toLowerCase()+'.json'))]))
}
const clips=load(537,thunderRecovery),legacyClips=load('legacy',['Spell2_1'])
function scene(){
  const g=new Match(heroes.find(h=>h.id===537)),u=g.player
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],moving:false})
  const m={clips,legacyClips,last:'Idle',since:0}
  function sample(t,a,legacy=false){
    const pose=devaraPose(u,m,a,t,legacy)
    const name=pose?.name||a
    if(m.last!==name||legacy!==m.activeForm)m.since=t
    m.activeForm=legacy
    m.last=name
    return pose
  }
  return {m,g,u,sample}
}
const east={x:1,y:0}

test('dash covers all 17 intervals in .24 seconds and branches with movement',()=>{
  for(const move of [false,true]){
    const {g,u,sample}=scene()
    assert.ok(g.cast(u,0,east))
    const pose=sample(.12,u.action)
    assert.equal(pose.name,'Spell1')
    assert.equal(pose.elapsed*30,8.5)
    u.moving=move
    const branch=move?'Spell1_Run':'Spell1_Idle'
    assert.equal(sample(.24,u.action).name,branch)
    assert.equal(sample(.7,move?'Run':'Idle').name,branch)
    assert.equal(sample(.72,'Atk3'),undefined)
    assert.equal(u.busy,.65)
  }
})

test('Judgment follows through on the matching rig and can be interrupted',()=>{
  for(const legacy of [false,true])for(const move of [false,true]){
    const {g,u,sample}=scene()
    u.legacyUntil=legacy?8:0
    assert.ok(g.cast(u,1,east))
    u.moving=move
    u.face={x:0,y:1}
    assert.equal(sample(.2,u.action,legacy).yaw,Math.PI/2)
    const pose=sample(.66,move?'Run':'Idle',legacy)
    assert.equal(pose?.name,move?(legacy?undefined:'Spell2_1_Run'):'Spell2_1')
    assert.equal(sample(.7,'Stun',legacy),undefined)
    assert.equal(sample(1,'Idle',legacy),undefined)
  }
})

test('Legacy lands once and a new cast immediately replaces the landing',()=>{
  const {g,u,sample}=scene()
  assert.ok(g.cast(u,2,east))
  assert.equal(sample(.75,u.action).elapsed*30,23)
  assert.equal(sample(1.51,'Idle',true).name,'Spell3')
  assert.equal(sample(1.7,'Idle',true).name,'Spell3')
  g.time=1.72
  u.legacyUntil=9
  assert.ok(g.cast(u,1,east))
  assert.equal(sample(1.8,u.action,true).name,'Spell2')
  assert.equal(sample(2.4,'Idle',true).name,'Spell2_1')
  assert.equal(sample(3.5,'Idle',true),undefined)
})

test('rest, launch and braking use real elapsed time or ground distance as appropriate',()=>{
  const {u,sample}=scene()
  assert.equal(sample(8,'Idle').name,'Rest')
  u.moving=true
  assert.equal(sample(8.2,'Run').name,'Idle_Run')
  u.runDistance=u.hero.move/100
  assert.equal(sample(9.5,'Run').elapsed,.5)
  u.runDistance*=2
  assert.equal(sample(9.8,'Run'),undefined)
  u.moving=false
  assert.equal(sample(10,'Idle').name,'Run_Idle')
  assert.equal(sample(13,'Idle'),undefined)
})
