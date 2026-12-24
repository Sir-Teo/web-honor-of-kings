import test from 'node:test'
import assert from 'node:assert/strict'
import {watchGame,observerView,actionHero} from '../web/watch-game.js'
import {inSight,teamEffectVisible,defeatVisible} from '../web/vision.js'
import {heroes,matchTeams} from '../web/heroes.js'
import {indexOf} from '../web/equipment.js'
import {soundRecorder} from '../web/sound-recording.js'
import {replayAudio} from '../web/replay-audio.js'

const setup=()=>({
  pick:heroes[0],pool:heroes,level:'Hard',common:'heal',
  settings:{arcana:{},builds:{166:[1111,1131,1124,1132,1325,1323]},auto:false,sound:true,voices:true},
  botSpells:{142:'sprint'},botLoadouts:{builds:{142:[1211,1111,1124,1132,1325,1323]}}
})

test('watch mode uses the selected draft, controls all ten heroes and starts rematches fresh',()=>{
  const options=setup(),copy=structuredClone(options)
  const g=watchGame(options)
  assert.deepEqual(g.heroes.map(u=>u.hero.id),matchTeams(options.pick,options.pool).flat().map(h=>h.id))
  assert.equal(g.difficulty,'Hard')
  assert.equal(g.player.common,'heal')
  const mage=g.heroes.find(u=>u.hero.id===142)
  assert.equal(mage.common,'sprint')
  assert.deepEqual(mage.botBuild,options.botLoadouts.builds[142])
  assert.deepEqual(g.player.botBuild,options.settings.builds[166])
  g.player.xp=140
  const moved=new Set(),original=g.heroBot.bind(g)
  g.heroBot=(u,dt)=>{moved.add(u);original(u,dt)}
  g.playerActions=()=>assert.fail('manual player controls in Watch')
  g.tick(1/30)
  assert.equal(moved.size,10)
  assert.equal(g.player.points,0)
  assert.deepEqual(g.player.bag,[indexOf(1111)])
  const fresh=watchGame(options)
  assert.ok(!fresh.time&&!fresh.player.bag.length&&!fresh.player.xp)
  assert.deepEqual(options,copy)
})

test('the spectator can see through fog and brush without revealing units or steering the match',()=>{
  const g=watchGame(setup()),v=observerView(g)
  const [player,,,,,enemy]=g.heroes
  assert.ok(!inSight(g,enemy,0)&&inSight(v,enemy,0))
  Object.assign(player,{x:46,y:46})
  Object.assign(enemy,{x:43,y:43})
  assert.equal(g.concealed(enemy,0),true)
  assert.equal(v.concealed(enemy,0),false)
  v.input.spectator=enemy
  v.input.camera={x:72,y:36}
  v.input.move.x=1
  assert.ok(!g.input.spectator&&!g.input.camera&&!g.input.move.x)
  assert.ok(!g.target(player,8))
  assert.ok(!g.replay)
  g.tick(1/30)
  assert.equal(v.time,g.time)
  assert.ok(v.heroes===g.heroes&&g.scouts!==v.scouts)
})

test('Auto keeps an idle focus, tracks combat and prioritizes an assault on the crystal',()=>{
  const g=watchGame(setup())
  g.time=80
  const [p,a,b,,,,red]=g.heroes
  assert.ok(actionHero(g,p)===p)
  a.heroCombat=g.time
  assert.ok(actionHero(g,p)===a)
  b.heroCombat=g.time
  assert.ok(actionHero(g,a)===a)
  const pit=g.bosses[0]
  pit.hp=pit.max
  pit.aggro=red
  Object.assign(red,{x:pit.x,y:pit.y})
  g.time+=4
  assert.ok(actionHero(g,p)===red)
  Object.assign(a,{x:50,y:50})
  const base=g.bases[0]
  Object.assign(red,{x:base.x,y:base.y})
  base.underAttackUntil=g.time+1
  a.heroCombat=g.time
  assert.ok(actionHero(g,a)===red)
  red.hp=0
  assert.ok(actionHero(g,red)!==red)
})

test('the observer mixes only current cues, cancels on pause and bounds storage at 8×',()=>{
  const g=watchGame(setup()),cues=[],heard=[]
  const source=soundRecorder(g,cues)
  const mixer=replayAudio(cues,g.settings,(key,gain,signal,offset,sync,pan,rate)=>heard.push({key,signal,rate,pan}),true)
  const u=g.heroes[5],ear={x:50,y:50,halfWidth:15}
  Object.assign(u,{x:88,y:10})
  g.time=15
  g.cue(u,'tower-attack')
  mixer.update(g.time,1,null,ear)
  assert.equal(heard.length,0)
  mixer.update(g.time,1,u,ear)
  assert.equal(heard.length,1)
  assert.equal(heard[0].pan,0)
  mixer.update(g.time,0,u,ear)
  assert.ok(heard[0].signal.aborted)
  for(let i=0;i<400;i++){
    g.time++
    g.cue(u,'tower-attack')
    mixer.update(g.time,8,u,ear)
  }
  assert.equal(heard.length,1)
  assert.ok(cues.length<128)
  g.time+=30
  u.x=54;u.y=50
  g.cue(u,'tower-attack')
  mixer.update(g.time,2,null,ear)
  assert.equal(heard.length,2)
  assert.ok(heard[1].pan>0)
  assert.equal(heard[1].rate,2)
  mixer.stop()
  source.finish()
  assert.ok(heard[1].signal.aborted&&!g.recordSound)
})

test('team views use live sight, brush and scouting without changing bot targeting',()=>{
  const g=watchGame(setup()),scene=observerView(g)
  const [blue,,,,,red]=g.heroes
  Object.assign(blue,{x:46,y:46})
  Object.assign(red,{x:43,y:43})
  const input=g.input,scouts=g.scouts
  for(const team of [0,1,null,1,0]){
    scene.setVision(team)
    assert.equal(scene.concealed(red),team===0)
    assert.equal(scene.concealed(blue),false)
    assert.equal(inSight(scene,g.bases[1],0),team!==0)
    assert.equal(inSight(scene,g.bases[0],0),team!==1)
    assert.ok(g.concealed(red,0))
    assert.ok(!g.target(blue,8))
    assert.equal(g.visionTeam,undefined)
    assert.equal(g.scouts,scouts)
    assert.equal(g.input,input)
  }
  g.scouts.push({team:0,x:43,y:43,until:12,range:2})
  assert.equal(scene.concealed(red),false)
  red.hiddenUntil=10
  assert.equal(scene.concealed(red),true)
  red.revealed=4
  assert.equal(scene.concealed(red),false)
  g.time=5
  assert.equal(scene.concealed(red),true)
  scene.setVision(null)
  assert.equal(scene.concealed(red),false)
  assert.equal(g.concealed(red,0),true)
})

test('Auto chooses a living hero on the requested team even across a wipe',()=>{
  const g=watchGame(setup())
  const [blue,ally,,,,red]=g.heroes
  g.time=50
  red.heroCombat=50
  ally.heroCombat=49
  red.hp=1
  assert.equal(actionHero(g,blue),red)
  assert.equal(actionHero(g,red,0),ally)
  assert.equal(actionHero(g,ally,1),red)
  for(const u of g.heroes)if(!u.team)u.hp=0
  assert.equal(actionHero(g,red,0).team,0)
  ally.hp=1
  assert.equal(actionHero(g,blue,0),ally)
})

test('the spectator can revisit an unwitnessed death without revealing it to the other team',()=>{
  for(const team of [0,1]){
    const g=watchGame(setup()),scene=observerView(g)
    const u=g.heroes.find(h=>h.team===team),victim=g.heroes.find(h=>h.team!==team)
    Object.assign(victim,{x:50,y:50,hp:1,hiddenUntil:100})
    g.hurt(u,victim,1e5,false,true)
    assert.equal(victim.hp,0)
    assert.equal(defeatVisible(scene,victim.defeat),true)
    for(const side of [team,1-team,team]){
      scene.setVision(side)
      assert.equal(defeatVisible(scene,victim.defeat),side!==team)
      assert.equal(defeatVisible(g,victim.defeat),team===1)
    }
  }
})

test('a single visible tick leaves a stationary observation even if the camera was elsewhere',()=>{
  const g=watchGame(setup()),view=observerView(g)
  const [blue,,,,,red]=g.heroes
  Object.assign(red,{x:43,y:43})
  Object.assign(blue,{x:46,y:46})
  view.observe()
  view.setVision(0)
  assert.equal(view.sighting(red),undefined)
  view.setVision(null)
  g.time=12
  red.revealed=g.time+.02
  view.observe()
  g.time+=1/30
  Object.assign(red,{x:80,y:15})
  view.observe()
  view.setVision(0)
  assert.deepEqual(view.sighting(red),{x:43,y:43,at:12})
  assert.equal(view.sighting(blue),undefined)
  view.setVision(1)
  assert.equal(view.sighting(red),undefined)
  assert.deepEqual(view.sighting(blue),{x:46,y:46,at:12})
})

test('a long shot is visible to its own team and opponents with sight of its current position',()=>{
  const g=watchGame(setup()),view=observerView(g),shot={x:50,y:50}
  for(const team of [0,1]){
    view.setVision(team)
    assert.equal(teamEffectVisible(view,team,shot),true)
    assert.equal(teamEffectVisible(view,1-team,shot),false)
    g.scouts.push({...shot,team,range:2,until:10})
    assert.equal(teamEffectVisible(view,1-team,shot),true)
    g.scouts.length=0
  }
  view.setVision(null)
  assert.equal(teamEffectVisible(view,1,shot),true)
})
