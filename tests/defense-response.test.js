import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {activeCall,sendSignal,trackCall} from '../web/signals.js'

function scene(){
  const g=new Match(heroes[0]),[,a,b,c,d]=g.heroes
  const tower=g.defenses.find(t=>t.team===0&&t.lane===1&&t.tier===3)
  g.time=100
  g.wave=Infinity
  for(const u of [a,b,c,d])Object.assign(u,{speed:4,nextShop:Infinity,common:'heal'})
  Object.assign(a,{x:47,y:67})
  Object.assign(b,{x:29,y:69})
  Object.assign(c,{x:26,y:63})
  return {g,tower,a,b,c,d}
}

const assigned=g=>[...g.call.responders.keys()].map(u=>u.hero.name)

test('the two fastest defenders reach tower cover ahead of a closer ally across the bank',()=>{
  const {g,tower,a,b,c}=scene()
  assert.ok(dist(a,tower)<dist(c,tower)&&dist(a,tower)<dist(b,tower))
  assert.ok(sendSignal(g,'objective',tower))
  assert.deepEqual(assigned(g),[c.hero.name,b.hero.name])
  const predicted=new Map(g.call.defenseArrivals)
  const bot=g.bot.bind(g)
  g.bot=(u,dt)=>{if(u===b||u===c)bot(u,dt)}
  for(let i=0;i<75&&predicted.size;i++){
    g.tick(1/30)
    for(const [u,at] of predicted){
      if(dist(u,tower)>tower.range)continue
      assert.ok(Math.abs(at-g.time)<.05)
      assert.equal(activeCall(g,u),g.call)
      predicted.delete(u)
    }
  }
  assert.equal(predicted.size,0)
})

test('a live crystal call protects other posts and skips compromised allies',()=>{
  for(const reason of ['retreat','hp','mana','recall','stun','stasis','beam','portal','teleport','post']){
    const {g,tower,a,b,c,d}=scene(),base=g.bases[0]
    for(const [i,u] of [a,b,c,d].entries())Object.assign(u,{x:base.x+i,y:base.y})
    if(reason==='retreat')a.retreat=true
    if(reason==='hp')a.hp=1
    if(reason==='mana')a.mana=0
    if(reason==='recall')a.recall=g.time+1
    if(reason==='stun')a.stun=g.time+7
    if(reason==='stasis')a.moonUntil=g.time+7
    if(reason==='beam')a.beam=g.time+7
    if(reason==='portal')g.portal.channel={u:a,v:tower}
    if(reason==='teleport')a.teleport={v:tower}
    const post=(u,objective)=>({life:u.life,order:{objective}})
    g.defenders=new Map([[b,post(b,base)]])
    if(reason==='post')g.defenders.set(a,post(a,tower))
    assert.ok(sendSignal(g,'objective',base))
    assert.deepEqual(assigned(g),[b.hero.name,c.hero.name],reason)
  }
})

test('a new lock or lost defender opens a seat without recalling a healthy responder',()=>{
  for(const reason of ['stun','walk','recall','retreat','death','life','post','displaced']){
    const {g,tower,a,b,c}=scene()
    assert.ok(sendSignal(g,'auto',tower))
    g.time+=.1
    if(reason==='stun')c.stun=g.time+6
    if(reason==='walk')c.walkFrom=g.time+6
    if(reason==='recall')c.recall=g.time+6
    if(reason==='retreat')c.retreat=true
    if(reason==='death')c.hp=0
    if(reason==='life')c.life++
    if(reason==='post')g.defenders=new Map([[c,{life:c.life,order:{objective:g.bases[0]}}]])
    if(reason==='displaced')Object.assign(c,c.spawn)
    trackCall(g)
    assert.deepEqual(assigned(g),[b.hero.name,a.hero.name],reason)
    assert.equal(activeCall(g,c),null)
    assert.ok(!g.call.defenseArrivals.has(c))
    const at=g.call.defenseArrivals.get(a)
    assert.ok(at>g.time+3&&at<g.time+4)
  }
})

test('the reserve belongs to the original call and still needs time to arrive',()=>{
  for(const reason of ['life','late']){
    const {g,tower,a,b,c,d}=scene()
    assert.ok(sendSignal(g,'objective',tower))
    Object.assign(d,{x:tower.x,y:tower.y})
    g.time+=reason==='life'?3.1:4
    if(reason==='life')a.life++
    c.retreat=true
    trackCall(g)
    assert.deepEqual(assigned(g),[b.hero.name])
    assert.equal(g.call.replyUntil,Math.min(g.time+3,g.call.until))
    c.retreat=false
    b.recall=g.time+3
    trackCall(g)
    assert.equal(g.call.responders.size,0)
    assert.equal(g.call.defenseArrivals.size,0)
  }
})

test('an archer actively clearing the wave stays assigned from outside tower cover',()=>{
  const {g,tower,a,b,c}=scene()
  for(const u of [a,c])Object.assign(u,u.spawn)
  Object.assign(b,{x:50,y:50,cd:[900,900,900],commonReady:900})
  const m=Object.assign(g.add(1,'minion',{x:44.5,y:54},5000,1,3),{lane:1,stun:900})
  const bot=g.bot.bind(g)
  g.bot=(u,dt)=>{if(u===b)bot(u,dt)}
  g.defend=()=>{}
  assert.ok(sendSignal(g,'objective',tower))
  assert.equal(g.call.defenseArrivals.get(b),g.time)
  for(let i=0;i<200;i++)g.tick(1/30)
  assert.ok(m.hp<m.max&&dist(b,tower)>tower.range)
  assert.equal(activeCall(g,b),g.call)
})

test('an unseen diver outside tower vision cannot change a guard’s ETA',()=>{
  const {g,tower,a,b,c}=scene()
  for(const u of [a,c])Object.assign(u,u.spawn)
  Object.assign(b,{x:50,y:50})
  const enemy=Object.assign(g.heroes[5],{x:47,y:52,hiddenUntil:g.time+5})
  assert.ok(dist(enemy,tower)<=tower.range+2&&dist(b,enemy)<g.attackReach(b))
  assert.ok(g.concealed(enemy,b.team))
  assert.ok(sendSignal(g,'objective',tower))
  assert.ok(g.call.defenseArrivals.get(b)>g.time+1)
  g.time+=.5
  enemy.revealed=g.time+2
  trackCall(g)
  assert.equal(g.call.defenseArrivals.get(b),g.time)
})
