import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {statusList} from '../web/status-list.js'
import {attackRate} from '../web/attack-speed.js'
import {rangedTiming} from '../web/ranged.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {windsBlocksBasic} from '../web/strikes.js'
import {laneContacts} from '../web/lane-impact.js'

const away={x:-1,y:0,distance:6}
function setup(id){
  const g=new Match(heroes.find(h=>h.id===id)),u=g.player,v=g.heroes[5]
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.sample=()=>false
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(v,{x:u.hero.ranged?56:52,y:50,hp:30000,max:30000})
  return {g,u,v}
}

test('a skill takes over an ordinary swing only before contact or release',()=>{
  for(const id of [166,142,110])for(const after of [false,true]){
    const {g,u,v}=setup(id)
    g.attack(u,v)
    const at=u.swingMotion.contact
    g.tick(at+(after ? .001 : -.001))
    const hit=v.hp<v.max
    assert.equal(hit,id===166&&after)
    assert.ok(g.cast(u,0,away))
    for(let n=0;n<20;n++)g.tick(1/30)
    assert.equal(v.hp<v.max,after,u.hero.name+' after='+after)
  }
})

test('rejected casts leave the basic attack and its interval intact',()=>{
  const {g,u,v}=setup(142)
  g.attack(u,v)
  const next=u.next
  u.mana=0
  assert.equal(g.cast(u,0,away),false)
  for(let n=0;n<20;n++)g.tick(1/30)
  assert.ok(v.hp<v.max)
  assert.equal(u.next,next)
})

test('Oak Bolt between Consort Yu’s two releases only cancels the second bolt',()=>{
  const {g,u,v}=setup(174)
  u.nextBolt=1
  g.attack(u,v)
  const primary=g.shots.find(s=>!s.dryad)
  g.tick(u.swingMotion.first+.001)
  assert.equal(primary.launch,null)
  assert.ok(g.shots.find(s=>s.dryad)?.launch)
  assert.ok(g.cast(u,0,away))
  assert.deepEqual(g.shots,[primary])
  for(let n=0;n<20;n++)g.tick(1/30)
  assert.ok(v.hp<v.max)
  assert.ok(!v.dryadStacks)
})

test('cancelled ordinary shots do not advance the next barrage or triple icicle',()=>{
  for(const id of [112,152]){
    const {g,u,v}=setup(id)
    g.attack(u,v)
    assert.ok(g.shots[0].launch)
    assert.equal(u.hits,0)
    assert.ok(g.cast(u,0,away))
    assert.equal(u.hits,0)
    assert.equal(g.shots.length,0)
  }
})

test('a cast leaves the windup of a different hero targeting the same enemy intact',()=>{
  const {g,u,v}=setup(142)
  const ally=g.heroes.find(h=>h.team===u.team&&h.hero.id===166)
  Object.assign(ally,{x:55,y:50})
  g.attack(ally,v)
  g.attack(u,v)
  assert.equal(g.shots.length,2)
  assert.ok(g.cast(u,0,away))
  assert.equal(g.shots.length,1)
  assert.equal(g.shots[0].u,ally)
  for(let n=0;n<6;n++)g.tick(1/30)
  assert.ok(v.hp<v.max)
})

test('charged icicles still fire when a spell takes over the pose',()=>{
  const {g,u,v}=setup(152)
  u.hits=2
  g.attack(u,v)
  assert.equal(g.shots.length,3)
  assert.ok(g.cast(u,0,away))
  assert.equal(g.shots.length,3)
  for(let n=0;n<17;n++)g.tick(1/30)
  assert.ok(v.hp<v.max)
  assert.equal(g.shots.length,0)
})

function readyLabel(g){
  const luban=g.player.hero.id===112
  const entry=statusList(g).find(x=>x.key===(luban?'barrage':'heart'))
  return luban?/^Suppressive Fire · [1-5]s$/.test(entry.label):entry.label.some(line=>/^Icicles ready · [1-5]s$/.test(line))
}

for(const [id,hits] of [[112,3],[152,1]]){
  const name=heroes.find(h=>h.id===id).name
  test(name+' only advances the basic counter when a projectile actually leaves',()=>{
    for(const speed of [0,200])for(const stop of ['stun','conceal','untargetable','lost life','attacker replaced']){
      const {g,u,v}=setup(id)
      u.bonus={speed}
      u.hits=hits
      v.revealed=2
      const delay=rangedTiming[id].release/(1000*attackRate(u,g.time))
      const lane=g.add(1,'minion',{x:55,y:51},2500,0,0)
      lane.stun=4
      g.attack(u,v)
      const deadline=u.next
      assert.equal(g.shots.length,1)
      assert.ok(Math.abs(g.shots[0].launch.at-delay)<1e-8)
      g.tick(delay-.001)
      assert.equal(u.hits,hits)
      assert.equal(readyLabel(g),false)
      if(stop==='stun')u.stun=g.time+.5
      if(stop==='conceal')Object.assign(v,{revealed:0,hiddenUntil:1})
      if(stop==='untargetable')v.untargetableUntil=g.time+.4
      if(stop==='lost life')v.life++
      if(stop==='attacker replaced')u.life++
      g.tick(.002)
      assert.equal(g.shots.length,0,stop)
      assert.equal(u.next,deadline)
      assert.equal(u.hits,hits)
      assert.equal(readyLabel(g),false)
      assert.equal(laneContacts(g,u,lane,5).at.length,1)
    }
  })

  test(name+' release commits once at every speed and the next attack has three contacts',()=>{
    for(const speed of [0,50,200]){
      const {g,u,v}=setup(id)
      u.bonus={speed}
      u.hits=hits
      v.revealed=10
      g.attack(u,v)
      const at=g.shots[0].launch.at
      g.tick(at)
      assert.equal(g.shots[0].launch,null)
      assert.equal(u.hits,hits+1)
      assert.equal(readyLabel(g),true)
      const lane=g.add(1,'minion',{x:56,y:50},2500,0,0)
      lane.stun=4
      assert.equal(laneContacts(g,u,lane,6).at.length,3)
      // Neither losing a released projectile nor an intervening stun
      // can undo the basic attack. The third icicle must not count twice.
      u.stun=at+.05
      v.life++
      while(g.time+1e-8<u.next)g.tick(1/30)
      assert.equal(u.hits,hits+1)
      g.attack(u,v)
      assert.equal(u.action,'Atk3')
      assert.equal(u.hits,id===112?0:3)
      for(let i=0;i<10;i++)g.tick(1/30)
      assert.equal(u.hits,id===112?0:3)
      assert.equal(readyLabel(g),false)
    }
  })
}

test('a second frost shot started on the last tick keeps its stage only if it releases',()=>{
  for(const interrupt of [false,true]){
    const {g,u,v}=setup(152)
    g.attack(u,v)
    for(let i=0;i<149;i++)g.tick(1/30)
    assert.equal(u.hits,1)
    assert.equal(u.icicleUntil,5)
    g.attack(u,v)
    assert.equal(u.action,'Atk2')
    if(interrupt)u.stun=6
    g.tick(1/30)
    assert.equal(u.hits,0)
    assert.equal(readyLabel(g),false)
    for(let i=0;i<10;i++)g.tick(1/30)
    assert.equal(u.hits,interrupt?0:2)
    assert.equal(readyLabel(g),!interrupt)
    if(!interrupt)assert.ok(Math.abs(u.icicleUntil-299/30)<1e-7)
  }
})

test('Frozen Heart contact, immunity and replay agree on the last empowered tick',()=>{
  const {g,u,v}=setup(152)
  beginRecording(g)
  const step=n=>{
    for(let i=0;i<n;i++){
      g.tick(1/30)
      captureFrame(g,true)
    }
  }
  g.attack(u,v)
  step(30)
  g.attack(u,v)
  step(30)
  assert.equal(u.icicleUntil,6)
  const m=g.add(1,'minion',{x:55,y:50},2500,0,0)
  m.skin='warrior1'
  m.stun=v.immune=10
  for(const [time,count] of [[5.999,3],[6,1]]){
    assert.equal(laneContacts(g,u,m,5,time).at.length,count)
    assert.equal(windsBlocksBasic(u,v,time),count===1)
  }
  step(119)
  assert.equal(readyLabel(g),true)
  step(2)
  assert.equal(readyLabel(g),false)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const [t,count,end] of [[.9,1,5],[2,2,6],[6,0,0],[5.9,2,6]]){
    seek(t,0)
    assert.equal(game.player.hits,count)
    assert.equal(game.player.icicleUntil,end)
    assert.equal(readyLabel(game),count===2)
  }
})
