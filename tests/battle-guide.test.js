import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {battleGuide,lesson} from '../web/battle-guide.js'
import {openingGuide,followOpening} from '../web/lanes.js'
import {battleCalls} from '../web/battle-audio.js'
import {sendSignal} from '../web/signals.js'
import {fortifyStructure} from '../web/attack-speed.js'
import {towerDanger} from '../web/tower-danger.js'

function setup(id=166){
  const g=new Match(heroes.find(h=>h.id===id),{battleGuide:true,advanced:true,keyboard:'azerty',sound:true,voices:true,auto:false})
  g.time=3
  const clips=[]
  const radio=battleCalls(g,(key,volume,signal)=>{
    const node=new EventTarget()
    clips.push({key,signal,node})
    return node
  })
  const p=g.player,update=battleGuide(g,radio)
  return {g,p,radio,clips,update,check:(...ids)=>lesson(g,true,true,id=>ids.includes(id))}
}

test('all 19 lessons use linked English recordings that were exported from the supplied package',()=>{
  const sounds=JSON.parse(readFileSync('web/assets/audio/sources.json'))
  const ids='move minions learn ultimate retreat recover recall buy siege danger wait dew crystal farm mid clash respawn map towers'.split(' ')
  assert.equal(Object.keys(sounds).filter(k=>k.startsWith('announcer-guide-')).length,ids.length)
  for(const id of [...ids,'assemble','move-out','tower-down']){
    const key='announcer-'+(ids.includes(id)?'guide-':'')+id
    const src=sounds[key],audio=readFileSync('web/assets/audio/'+key+'.wav')
    assert.equal(audio.readUInt32LE(24),24000)
    assert.equal(audio.readUInt32LE(40),src.samples*2)
    assert.ok(src.event&&src.media&&src.samples>24000)
  }
})

test('movement follows the active layout and completing it drops both highlight and playback',()=>{
  const {p,g,clips,update}=setup()
  assert.equal(update(true,true,true),undefined)
  assert.match(update(true,true).text,/ZQSD/)
  assert.equal(update(false,true).target,'#stick')
  assert.equal(clips.length,1)
  p.moving=true
  assert.equal(update(false,true),undefined)
  assert.ok(clips[0].signal.aborted)
  p.moving=false
  g.time=12
  assert.equal(update(true,true).id,'buy')
  assert.equal(update(true,false),undefined)
  assert.ok(clips[1].signal.aborted)
  g.time=21
  assert.equal(update(true,true).id,'clash')
  g.settings.battleGuide=false
  update(true,true)
  assert.ok(clips[2].signal.aborted)
})

test('roles, lane assignments, fog, available upgrades and the attack layout select the applicable lesson',()=>{
  for(const [id,kind] of [[166,'clash'],[169,'farm'],[142,'mid'],[167,undefined]]){
    const {check}=setup(id)
    assert.equal(check('clash','farm','mid')?.id,kind)
  }
  const {g,p,check}=setup()
  Object.assign(p,{x:50,y:50,points:1,level:2})
  assert.equal(check('learn').target,'.upgrade.s0')
  Object.assign(p,{level:4,ranks:[1,2,0]})
  assert.equal(check('ultimate').target,'.upgrade.s2')
  g.settings.auto=true
  p.autoAt=g.time+.4
  assert.equal(check('ultimate'),undefined)
  g.settings.autoByHero={[p.hero.id]:false}
  assert.equal(check('ultimate').target,'.upgrade.s2')
  g.time=20
  assert.equal(check('map').target,'#mini')
  g.time=80
  assert.equal(check('towers').id,'towers')
  g.add(1,'minion',{x:51,y:50},500,20,3)
  assert.match(check('minions').text,/^W ·/)
  g.settings.advanced=false
  assert.equal(check('minions').target,'#attack')
  g.concealed=()=>true
  assert.equal(check('minions'),undefined)
})

test('a living wave and the current tower target determine whether it is safe to advance',()=>{
  const {g,p,check}=setup()
  const d=g.defenses.find(u=>u.team===1&&u.lane===1&&u.tier===3)
  Object.assign(p,{x:d.x-3,y:d.y})
  const advice=()=>check('danger','siege','wait','crystal')
  assert.equal(advice().id,'wait')
  d.focus=g.add(0,'minion',{x:d.x-2,y:d.y},1000,15,3)
  assert.equal(advice().target,'#attackTower')
  d.focus=p
  assert.equal(advice().id,'danger')
  d.stun=g.time+3
  assert.equal(advice(),undefined)
  const base=g.bases[1]
  Object.assign(p,{x:base.x,y:base.y})
  base.focus=g.add(0,'minion',{x:p.x,y:p.y},1000,15,3)
  assert.notEqual(advice()?.id,'crystal')
  for(const u of g.defenses)if(u.team===1&&u.lane===1)u.hp=0
  assert.equal(advice().id,'crystal')
})

test('coaching checks actual healing availability and never advises recall during a channel',()=>{
  const {g,p,check}=setup()
  const aid=()=>check('recover','recall','retreat','dew','respawn')
  g.time=65
  p.hp=p.max*.3
  assert.equal(aid(),undefined)
  Object.assign(p,{x:50,y:50,lastFight:64})
  assert.equal(aid().id,'retreat')
  g.time=68
  assert.equal(aid().id,'recover')
  p.recoveryReady=120
  assert.equal(aid().id,'recall')
  p.stun=70
  assert.equal(aid(),undefined)
  g.time=72
  const drop=g.dew.find(d=>d.tower.team===0)
  Object.assign(p,{x:drop.x+3,y:drop.y})
  assert.equal(aid().id,'dew')
  drop.tower.hp=0
  assert.equal(aid().id,'recall')
  assert.ok(g.toggleRecall(p))
  assert.equal(aid(),undefined)
  p.hp=0
  assert.equal(aid().id,'respawn')
  p.sanctuary=true
  assert.equal(aid(),undefined)
})

test('urgent guidance can interrupt a lesson but never an active command',async()=>{
  const {g,p,update,clips,radio}=setup()
  update(true,true)
  const d=g.defenses.find(u=>u.team===1&&u.tier===3)
  Object.assign(p,{x:d.x,y:d.y})
  d.focus=p
  assert.equal(update(true,true).id,'danger')
  assert.ok(clips[0].signal.aborted)
  sendSignal(g,'attack',p)
  radio.update()
  assert.equal(clips[2].key,'battle-call-warning')
  assert.ok(clips[1].signal.aborted)
  assert.equal(radio.guide('retreat',true),false)
  assert.equal(clips.at(-1).key,'announcer-charge')
  await Promise.resolve()
  radio.stop()
  assert.ok(clips.at(-1).signal.aborted)
})

test('Practice and disabled tips stay silent, muted announcer leaves captions available',()=>{
  const {g,update,clips}=setup()
  g.practice={}
  assert.equal(update(false,true),undefined)
  g.practice=null
  g.settings.battleGuide=false
  assert.equal(update(false,true),undefined)
  Object.assign(g.settings,{battleGuide:true,announcerVolume:0})
  assert.equal(update(false,true).id,'move')
  assert.equal(clips.length,0)
})

test('a visible shot interrupts healing advice even through a shield',()=>{
  const {g,p,check}=setup()
  const enemy=g.heroes[5]
  Object.assign(p,{x:50,y:50,hp:p.max*.25,shield:500,shieldUntil:8,lastFight:-10})
  Object.assign(enemy,{x:54,y:50,revealed:8})
  g.shots.push({u:enemy,v:p,life:p.life,x:54,y:50,handX:0,speed:20,damage:250})
  const advice=()=>check('recover','recall')?.id
  for(const [ready,expected] of [[0,'recover'],[10,'recall']]){
    p.recoveryReady=ready
    assert.equal(advice(),undefined)
    p.immune=4
    assert.equal(advice(),expected)
    p.immune=0
    g.concealed=()=>true
    assert.equal(advice(),expected)
    delete g.concealed
  }
})

test('the tower lesson waits if its committed shot kills the last minion on the next lock tick',()=>{
  for(const gap of [3,3.1])for(const extra of [false,true]){
    const g=new Match(heroes.find(h=>h.id===166),{auto:false,advanced:true},null,heroes,null,'Standard',null,heroes[1])
    const u=g.player,d=g.defenses.find(d=>d.team&&d.tier===3&&d.lane===1)
    g.bot=()=>{}
    Object.assign(u,{x:d.x-6,y:d.y+6})
    const m=g.add(0,'minion',{x:d.x-gap,y:d.y},330,20,10)
    m.siege=true
    fortifyStructure(d,0,2)
    g.tick(1/30)
    if(extra)g.add(0,'minion',{x:d.x-8,y:d.y},1100,20,10)
    const losing=gap===3&&!extra
    const advice=lesson(g,false,null,id=>id==='wait'||id==='siege')
    assert.equal(advice.id,losing?'wait':'siege')
    assert.equal(advice.target,losing?undefined:'#attackTower')
    assert.equal(!!towerDanger(g)?.cover,losing)
    assert.equal(d.focus,m)
    assert.equal(m.hp,330)
    for(let i=0;i<15;i++)g.tick(1/30)
    assert.equal(d.focus===u,losing)
    assert.equal(m.hp===0,gap===3)
  }
})

test('a released lane shot can remove the last cover on the same tick the tower acquires',()=>{
  // At five units the APK arrow and bolt take 15 ticks after release.
  // Both artillery shots take 8. One earlier lock still hits the soldier.
  for(const [skin,ticks] of [['archer1',15],['wizard1',15],['cannon1',8],['ballista1',8]]){
    for(const offset of [-1,0,1]){
      const {g,p}=setup()
      g.bot=()=>{}
      g.wave=Infinity
      const d=g.defenses.find(d=>d.team===1&&d.tier===3&&d.lane===1)
      Object.assign(p,{x:d.x-6,y:d.y+6,next:90})
      const m=g.add(0,'minion',{x:d.x-5,y:d.y},50,20,10)
      const a=Object.assign(g.add(1,'minion',{x:m.x+5,y:m.y},800,190,6),{skin})
      Object.assign(d,{focus:m,next:90})
      g.attack(a,m)
      const shot=a.windup
      assert.ok(shot)
      for(let i=0;i<45&&a.windup;i++)g.tick(1/30)
      assert.ok(!a.windup&&!shot.done)
      d.next=g.time+(ticks+offset)/30
      const before=[shot.x,shot.y,m.hp]
      const advice=lesson(g,false,null,id=>id==='wait'||id==='siege')
      assert.equal(advice.id,offset<0?'siege':'wait')
      assert.equal(!!towerDanger(g)?.cover,offset>=0)
      assert.deepEqual([shot.x,shot.y,m.hp],before)
      for(let i=0;i<ticks+offset;i++)g.tick(1/30)
      assert.equal(d.focus===p,offset>=0)
      assert.equal(m.hp===0,offset>=0)
    }
  }
})

test('a lethal tower bolt stops an active siege lesson and its announcement',()=>{
  const {g,p,update,clips}=setup()
  const d=g.defenses.find(d=>d.team===1&&d.tier===3&&d.lane===1)
  Object.assign(p,{x:d.x-6,y:d.y+6})
  d.focus=g.add(0,'minion',{x:d.x-6,y:d.y},470,0,1)
  assert.equal(update(false,false).id,'siege')
  assert.equal(clips[0].key,'announcer-guide-siege')
  g.defend(d)
  assert.ok(g.shots.some(s=>s.v===d.focus))
  assert.equal(update(false,false),undefined)
  assert.ok(clips[0].signal.aborted)
  assert.equal(d.focus.hp,470)
})

test('opening lessons point to the current lane control and stop once the route is accepted',()=>{
  for(const [id,kind] of [[166,'clash'],[169,'farm'],[142,'mid']]){
    const {g,p,clips,update}=setup(id)
    g.time=12
    const lane=p.hero.lane
    const walk=update(false,false,false,true)
    assert.equal(walk.id,kind)
    assert.equal(walk.target,'#openingWalk')
    assert.equal(walk.text,'Tap Walk to reach '+lane)
    const keyboard=update(true,false,false,true)
    assert.equal(keyboard.text,'End · Walk to '+lane)
    assert.equal(keyboard.target,'#mini')
    // A rally can temporarily take over both the shortcut and the button.
    const fallback=update(false,false,false,false)
    assert.equal(fallback.target,'#mini')
    assert.doesNotMatch(fallback.text,/Tap Walk|End/)
    assert.equal(clips.length,1)
    assert.ok(followOpening(g,openingGuide(g)))
    assert.equal(update(false,false),undefined)
    assert.ok(clips[0].signal.aborted)
    // There may be a paint before the first movement tick.
    g.time=3
    assert.equal(lesson(g,false,false,id=>id==='move'),undefined)
  }
})

test('visible ranged basics can remove the last cover on the acquisition tick',()=>{
  // Five units to the target. The released origin, flight speed and
  // collision depth vary with the APK action, even at the same range.
  for(const [id,ticks] of [[106,10],[109,9],[112,3],[118,2],[142,10],[152,7],[169,5],[184,9]]){
    for(const offset of [-1,0]){
      const pick=id=>heroes.find(h=>h.id===id)
      const g=new Match(pick(166),{auto:false,autoAttack:false,advanced:true},null,heroes,null,'Standard',null,pick(id))
      g.bot=()=>{}
      g.wave=Infinity
      const p=g.player,d=g.defenses.find(d=>d.team===1&&d.tier===3&&d.lane===1)
      Object.assign(p,{x:d.x-6,y:d.y+6,next:90})
      const m=g.add(0,'minion',{x:d.x-5,y:d.y},50,20,10)
      const a=Object.assign(g.heroes.find(h=>h.team&&h.hero.id===id),{x:m.x+5,y:m.y})
      Object.assign(d,{focus:m,next:90})
      g.attack(a,m)
      const s=g.shots.find(s=>s.u===a)
      for(let i=0;i<45&&s.launch;i++)g.tick(1/30)
      assert.ok(!s.launch&&!s.done)
      d.next=g.time+(ticks+offset)/30
      const before=[s.x,s.y,m.hp,s.roll?.used]
      const tip=lesson(g,false,null,id=>id==='wait'||id==='siege')
      assert.equal(tip.id,offset<0?'siege':'wait',a.hero.name)
      assert.equal(!!towerDanger(g)?.cover,offset===0)
      assert.deepEqual([s.x,s.y,m.hp,s.roll?.used],before)
      for(let i=0;i<ticks+offset;i++)g.tick(1/30)
      assert.equal(d.focus===p,offset===0)
      assert.equal(m.hp===0,offset===0)
    }
  }
})
