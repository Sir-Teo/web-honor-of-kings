import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {controlTargets,controlCaption,controlHint} from '../web/area-control.js'
import {combatSpell} from '../web/bot-common.js'
import {shape} from '../web/aim.js'
import {beginTeleport,portalTick} from '../web/portal.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {intimidateBatches,guardOpacity} from '../web/intimidate-effects.js'
import * as T from '../web/lib/three.module.min.js'

function fight(common='stun'){
  const g=new Match(heroes[0])
  g.time=20
  const [u,ally,,,,v,b]=g.heroes
  Object.assign(u,{common,x:50,y:50})
  Object.assign(ally,{common,x:50,y:51})
  Object.assign(v,{x:53,y:50,revealed:30})
  return {g,u,ally,v,b,preview:()=>controlTargets(g,u).map(controlCaption)}
}

test('Stun previews the added time, resistance, slow and existing control separately',()=>{
  for(const [held,slow,label] of [[0,0,'Stun 0.75s'],[.5,0,'+0.25s'],[.8,0,'Slow only'],[1,2,'No extension'],[1.5,0,'No extension']]){
    const {g,u,v,preview}=fight()
    v.silence=25
    v.stun=g.time+held
    v.slow=g.time+slow
    assert.deepEqual(preview(),[label])
    assert.ok(g.useCommon(u))
    assert.equal(v.stun,20+Math.max(.75,held))
    assert.equal(v.slow,20+Math.max(1,slow))
    assert.equal(v.silence,25)
  }
  const {g,u,v,preview}=fight()
  Object.assign(v,{rageUntil:21,iceArmor:true,boots:1422})
  assert.deepEqual(preview(),['Stun 0.43s'])
  assert.ok(g.useCommon(u))
  assert.equal(v.stun,20+.75*(.9*.75*.85))
  assert.equal(v.slow,20+.9*.75*.85)
})

test('Stun warns of interruptions only for vulnerable visible channels',()=>{
  for(const channel of ['Recall','Portal','Teleport']){
    const {g,u,v,preview}=fight()
    if(channel==='Recall')v.recall=22
    if(channel==='Portal')g.portal.channel={u:v,end:22}
    if(channel==='Teleport')assert.ok(beginTeleport(g,v,g.defenses.find(d=>d.team===v.team),50))
    v.indomitable=21
    assert.deepEqual(preview(),['Immune'])
    assert.equal(controlHint(g,u).detail,'Immune to Stun')
    v.indomitable=0
    assert.deepEqual(preview(),['Stop '+channel])
    assert.deepEqual(controlHint(g,u),{interrupt:true,detail:'Stop '+channel+' · '+v.hero.name})
    assert.ok(g.useCommon(u))
    if(channel==='Teleport')portalTick(g)
    assert.ok(!v.teleport&&!v.recall&&!g.portal.channel)
    assert.equal(controlHint(g,u),undefined)
  }
})

test('the Stun interrupt cue appears when Angela loses her beam shield',()=>{
  const g=new Match(heroes.find(h=>h.id===142)),u=g.player,v=g.heroes[5]
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:50,y:50,level:4,ranks:[1,1,1],revealed:5})
  Object.assign(v,{x:54,y:50,common:'stun'})
  assert.ok(g.cast(u,2,{x:1,y:0}))
  assert.equal(controlHint(g,v).detail,'Immune to Stun')
  g.hurt(v,u,1000,true)
  assert.ok(controlHint(g,v).interrupt)
  assert.ok(g.useCommon(v))
  g.tick(1/30)
  assert.ok(!u.beam)
})

test('Stun catches Luban’s remaining shots but ignores recovery after the last release',()=>{
  for(const fired of [false,true]){
    const g=new Match(heroes.find(h=>h.id===112)),u=g.player,v=g.heroes[5]
    g.bot=g.defend=g.playerActions=()=>{}
    g.wave=Infinity
    Object.assign(u,{x:50,y:50,barrage:true,revealed:5})
    Object.assign(v,{x:53,y:50,common:'stun'})
    g.attack(u,v)
    const motion=u.swingMotion
    assert.equal(motion.pulse,-1)
    if(fired){
      for(let i=0;i<60&&motion.pulse<2;i++)g.tick(1/30)
      assert.equal(motion.pulse,2)
      assert.ok(!controlHint(g,v).interrupt)
    }else{
      assert.equal(controlHint(g,v).detail,'Stop Barrage · '+u.hero.name)
      assert.ok(g.useCommon(v))
      g.tick(1/30)
      assert.ok(!u.swingMotion&&!g.fx.includes(motion.lane))
    }
  }
})

test('bots chain on the last tick and skip untargetable, hidden and immune heroes',()=>{
  for(const common of ['stun','intimidate']){
    const {g,u,v,preview}=fight(common)
    u.hp=u.max*.2
    v.untargetableUntil=22
    assert.deepEqual(preview(),[])
    assert.equal(combatSpell(g,u),false)
    v.untargetableUntil=0
    v.invulnerable=22
    assert.deepEqual(preview(),['Immune'])
    assert.equal(combatSpell(g,u),false)
    Object.assign(v,{invulnerable:0,revealed:0,hiddenUntil:22})
    assert.deepEqual(preview(),[])
    assert.equal(controlHint(g,u),undefined)
    assert.equal(combatSpell(g,u),false)
    // A blind cast still lands.
    assert.ok(g.useCommon(u))
    assert.ok((common==='stun'?v.stun:v.weakenedUntil)>20)
  }
  const {g,u,v}=fight()
  v.stun=g.time+2/30
  assert.equal(combatSpell(g,u),false)
  g.time+=1/30
  assert.ok(combatSpell(g,u))
  assert.equal(v.stun,g.time+.75)
})

test('control previews, bot decisions and contacts agree on the APK circle edges',()=>{
  for(const [key,radius] of [['stun',4],['intimidate',4.5]]){
    const {g,u,v,b,preview}=fight(key)
    assert.equal(shape(u.hero,3,key).reach,radius)
    u.hp=u.max/2
    v.x=u.x+radius+.001
    assert.deepEqual(preview(),[])
    assert.equal(combatSpell(g,u),false)
    Object.assign(b,{x:u.x-radius,y:u.y,revealed:30})
    assert.deepEqual(preview(),[key==='stun'?'Stun 0.75s':'−25%'])
    assert.ok(combatSpell(g,u))
    const end=key==='stun'?'stun':'weakenedUntil'
    assert.ok(b[end]>g.time)
    assert.ok(!(v[end]>g.time))
    assert.equal(g.fx.find(f=>f.areaSpell===key).r,radius)
  }
})

test('Intimidate follows its caster, catches late entrants and stops at the guard deadline',()=>{
  const {g,u,v,b,ally}=fight('intimidate')
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(v,{x:56,hiddenUntil:26,revealed:0})
  Object.assign(b,{x:53,y:50,invulnerable:24})
  assert.ok(g.useCommon(u))
  assert.ok(!v.weakenedUntil&&!b.weakenedUntil)
  u.x=51.5
  g.tick(1/30)
  assert.equal(v.weakenedUntil,24)
  assert.equal(v.intimidatedUntil,25+1/30)
  assert.equal(v.weakness,.25)
  g.tick(1/30)
  assert.equal(v.weakness,.25)
  assert.equal(v.intimidatedUntil,25+1/30)
  v.common='cleanse'
  assert.ok(g.useCommon(v))
  g.tick(1/30)
  assert.ok(!v.weakenedUntil)
  ally.x=53
  assert.ok(g.useCommon(ally))
  assert.equal(v.weakness,.125)
  assert.equal(v.weakenedUntil,24.1)
  g.hurt(b,ally,ally.hp+100000,false,true)
  assert.equal(ally.hp,0)
  g.time=24-1/30
  g.tick(1/30)
  assert.equal(g.time,24)
  assert.ok(!b.weakenedUntil)
  assert.ok(!u.guardContacts&&!ally.guardContacts)
})

test('Intimidate warns when a repeat replaces the stronger penalty, even in a crowd',()=>{
  const {g,u,v,b,ally,preview}=fight('intimidate')
  assert.deepEqual(preview(),['−25%'])
  assert.ok(g.useCommon(ally))
  assert.deepEqual(preview(),['25→12.5%'])
  assert.equal(controlHint(g,u).detail,'Half strength · Full in 5.0s')
  Object.assign(b,{x:50,y:45.5,revealed:30})
  assert.equal(controlHint(g,u).detail,'2 heroes · 1 at half strength')
  u.hp=u.max/2
  assert.equal(combatSpell(g,u),false)
  u.hp=u.max/5
  assert.ok(combatSpell(g,u))
  assert.equal(v.weakness,.125)
  assert.equal(b.weakness,.25)
  assert.equal(u.guardUntil,24)
})

test('Purify clears the damage penalty but the five-second repeat window survives',()=>{
  const {g,u,ally,v,preview}=fight('intimidate')
  assert.ok(g.useCommon(ally))
  v.common='cleanse'
  assert.ok(g.useCommon(v))
  assert.ok(!v.weakenedUntil)
  assert.deepEqual(preview(),['−12.5%'])
  u.hp=u.max*.5
  g.time=24.99
  assert.equal(controlHint(g,u).detail,'Half strength · Full in 0.1s')
  assert.equal(combatSpell(g,u),false)
  g.time=25
  assert.deepEqual(preview(),['−25%'])
  assert.ok(combatSpell(g,u))
  assert.equal(v.weakness,.25)
})

const load=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
const data=load('intimidate'),part=load('area-spells').models.spiral
function graphics(game,eco=false){
  const scene=new T.Scene()
  const draw=intimidateBatches(scene,game,new T.Camera(),part,data,new T.Texture(),!eco&&new T.Texture())
  return (reduced=false,hidden=new Set(),visible=()=>true)=>{
    draw(hidden,visible,u=>u,reduced,()=>.25)
    return scene.children.filter(m=>m.visible)
  }
}

test('Intimidate guard has independent scroll phases and retires on KO, lost vision or expiry',()=>{
  const {g,u,ally}=fight('intimidate')
  assert.equal(guardOpacity(.408),1)
  assert.equal(guardOpacity(.206),.5)
  assert.equal(guardOpacity(.004),0)
  const draw=graphics(g)
  g.useCommon(u)
  g.time=20.5
  g.useCommon(ally)
  g.time=20.9
  const rings=draw().filter(m=>!m.userData.particleBatch)
  assert.equal(rings.length,4)
  assert.equal(new Set(rings.map(m=>m.material.map)).size,4)
  assert.notEqual(rings[0].material.map.offset.y,rings[2].material.map.offset.y)
  assert.equal(rings[0].geometry.attributes.color.itemSize,4)
  assert.equal(graphics(g,true)().length,2)
  const still=draw(true)
  assert.equal(still.length,2)
  assert.ok(still.every(m=>m.material.map.offset.y===0))
  assert.deepEqual(draw(false,new Set([u,ally])),[])
  assert.deepEqual(draw(false,new Set(),()=>false),[])
  u.hp=0
  g.time=21
  assert.equal(draw().length,3)
  g.time=24.5
  assert.deepEqual(draw(),[])
})

test('seeking into an Intimidate guard restores the original spark trail and penalty',()=>{
  const {g,u}=fight('intimidate')
  beginRecording(g)
  g.time=20.1
  assert.ok(g.useCommon(u))
  for(let i=0;i<=25;i++){
    g.time=20.1+i*.2
    u.x=50+Math.min(i,10)*.6
    captureFrame(g,true)
  }
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  const draw=graphics(game)
  function pose(t){
    seek(t,0)
    return draw().map(m=>m.userData.particleBatch?
      Array.from(m.geometry.attributes.position.array.slice(0,m.geometry.drawRange.count*2)):
      [m.position.x,m.material.map.offset.y,m.material.opacity])
  }
  const first=pose(20.9)
  assert.equal(first.length,3)
  assert.ok(first[0].length&&first.flat().every(Number.isFinite))
  assert.equal(game.heroes[5].weakness,.25)
  assert.equal(game.heroes[5].weakenedUntil,24.1)
  assert.notDeepEqual(pose(21.8)[0],first[0])
  assert.deepEqual(pose(24.1),[])
  assert.deepEqual(pose(20),[])
  assert.deepEqual(pose(20.9),first)
})
