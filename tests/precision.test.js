import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {attackControls} from '../web/assets/attack-controls.js'
import {attackButtons} from '../web/assets/attack-buttons.js'
import {restoreSettings} from '../web/settings.js'
import {precisionControl,precisionHint} from '../web/precision.js'
import {lockRange} from '../web/targeting.js'
import {castAreas} from '../web/ground-aim.js'

function setup(cast='lift',extra={},cancelPortraitPresses){
  const g=new Match(heroes.find(h=>h.id===169)),p=g.player
  Object.assign(g.settings,{preciseAttack:'precise',precisionCast:cast},extra)
  Object.assign(p,{x:50,y:50})
  const hero=Object.assign(g.heroes[5],{x:54,y:50})
  const minion=g.add(1,'minion',{x:43,y:50},4000,10,2)
  const classList={add(){},remove(){},toggle(){}}
  const button={clientWidth:attackButtons.basic.size,classList,setPointerCapture(){}}
  const wheel={hidden:true,classList,style:{setProperty(){}},firstChild:{style:{}}}
  const control=precisionControl(g,{groundDelta:(x,y)=>({x,y})},button,wheel,()=>true,cancelPortraitPresses)
  const event=(timeStamp,clientX=0,clientY=0,pointerId=1)=>({pointerId,clientX,clientY,timeStamp})
  const down=(t=0)=>control.start(event(t))
  const move=(x,t=40)=>control.move(event(t,x))
  const up=(x,t=50)=>control.release(event(t,x))
  function sample(t){
    const i=g.input
    i.attack=i.attackPressed=false
    i.attackMode=null
    control.sample(t)
    const result=i.attack&&!i.precision?g.attackTarget():null
    control.afterStep()
    return result
  }
  return {g,p,hero,minion,wheel,control,event,down,move,up,sample}
}

test('attack settings keep old profiles and validate the serialized continuous slider limits',()=>{
  const {buffer,modes,casting}=attackControls
  assert.deepEqual([buffer.min,buffer.preset,buffer.max],[3,5,8])
  assert.deepEqual(Object.values(modes),['Off','Precise','Fan-shaped'])
  assert.deepEqual(Object.values(casting),['Lift to Cast','Tap to Cast','Adaptive Cast'])
  for(const [saved,mode] of [[true,'precise'],[false,'off'],['fan','fan'],['unknown','off']]){
    assert.equal(restoreSettings({preciseAttack:saved}).preciseAttack,mode)
  }
  for(const [saved,expected] of [[-1,3],[4.51,4.5],[7.86,7.9],[90,8],[NaN,5],['8',5]]){
    assert.equal(restoreSettings({precisionBuffer:saved}).precisionBuffer,expected)
  }
  assert.equal(restoreSettings({precisionCast:'unknown'}).precisionCast,'adaptive')
})

test('Lift waits indefinitely and uses the last flick even without a move event',()=>{
  const {g,minion,down,up,sample,control,wheel}=setup()
  down()
  assert.equal(sample(1000),null)
  assert.equal(up(-39,1001),true)
  assert.equal(g.lockedTarget(),minion)
  assert.equal(control.releaseLock,g.input.lock)
  assert.ok(!control.active&&wheel.hidden&&!g.input.precision)
})

test('a fresh precision press supersedes an earlier auxiliary reservation',()=>{
  for(const cast of ['lift','adaptive','tap']){
    const {g,minion,down}=setup(cast)
    g.reserveAttack(minion,'minion',1/30)
    down()
    assert.equal(g.input.bufferedAttack,null)
  }
})

test('returning inside the buffer uses smart targeting, preserves the lock and hides the preview',()=>{
  const {down,move,up,wheel,g,hero}=setup()
  g.lockHero(hero)
  down()
  move(-39)
  assert.equal(g.input.precision.target.kind,'minion')
  move(0)
  assert.ok(g.input.precision.pending&&!g.input.precision.target)
  assert.equal(up(0),true)
  assert.ok(wheel.hidden)
  assert.equal(g.lockedTarget(),hero)
  down()
  move(-39)
  assert.equal(up(0),true)
  assert.equal(g.lockedTarget(),hero)
})

test('buffer radius scales with the touch button and the release side wins at its boundary',()=>{
  for(const value of [3,5,8]){
    const {down,move,up,g}=setup('lift',{precisionBuffer:value})
    const edge=attackButtons.basic.size*value/attackControls.buffer.button
    down()
    move(-edge)
    assert.equal(g.input.precision.pending,true)
    move(-edge-.1)
    assert.equal(g.input.precision.pending,false)
    assert.equal(up(-edge),true)
  }
})

test('rounding out of a pending tap cannot turn it into a directed flick',()=>{
  for(const cast of ['lift','adaptive'])for(const returned of [false,true]){
    // The buffer edge is 11.88px. A rounded lift can land either side.
    const {down,move,up,g,minion,hero,control}=setup(cast,{preciseAttack:'fan',precisionBuffer:5.4})
    g.lockTarget(minion)
    down()
    if(returned)move(30,5)
    move(11.75,10)
    assert.ok(g.input.precision.pending)
    assert.ok(up(12,15))
    assert.equal(control.releaseLock,null)
    assert.equal(g.lockedTarget(),minion)
    down(20);move(11.75,25)
    assert.ok(up(13,30))
    assert.equal(g.lockedTarget(),hero)
  }
})

test('rounding into the buffer cannot turn a lost target into a smart attack',()=>{
  for(const cast of ['lift','adaptive'])for(const gesture of ['rounded','beforeDraw','move','center']){
    const {down,move,up,g,hero,minion,control}=setup(cast,{preciseAttack:'fan',precisionBuffer:5})
    Object.assign(minion,{x:54.1,y:50.1})
    down();move(11.25,10)
    assert.equal(g.input.precision.target,hero)
    hero.hiddenUntil=10
    if(gesture!=='beforeDraw'){
      control.afterStep()
      assert.ok(control.targetLost)
    }
    if(gesture==='move')move(11,12)
    assert.equal(up(gesture==='center'?0:11,15),gesture==='move'||gesture==='center')
    assert.equal(g.lockedTarget(),null)
    assert.equal(g.attackTarget(),minion)
  }
})

test('a rounded lift never switches to a replacement, a respawn or an invisible target',()=>{
  for(const change of ['move','life','hidden']){
    const {down,move,up,g,hero,minion}=setup()
    down();move(-39)
    assert.equal(g.input.precision.target,minion)
    hero.x=minion.x
    if(change==='move')minion.x-=3
    if(change==='life')minion.life++
    if(change==='hidden')minion.untargetableUntil=10
    assert.equal(up(-39.3),change==='move')
    assert.equal(g.lockedTarget(),change==='move'?minion:null)
  }
})

test('an unmoved crosshair cannot acquire a replacement during a tick that loses its enemy',()=>{
  for(const preciseAttack of ['precise','fan'])for(const cast of ['lift','adaptive','tap'])
    for(const change of ['hide','defeat','revive']){
      const {down,move,up,g,p,hero,minion,control}=setup(cast,{preciseAttack,autoAttack:false})
      g.bot=g.defend=()=>{}
      g.wave=Infinity
      Object.assign(minion,{x:54.1,y:50.1,stun:100})
      down();move(22,12)
      assert.equal(g.input.precision.target,hero)
      // Let Tap consume its opening attack on the original life.
      control.sample(33)
      g.tick(1/30)
      control.afterStep()
      assert.equal(p.lastStrike?.target,cast==='tap'?hero:undefined)
      if(change==='hide')hero.hiddenUntil=10
      else{
        g.hurt(g.heroes[1],hero,1e6,false,true)
        if(change==='revive'){
          g.respawn(hero)
          Object.assign(hero,{x:54,y:50})
        }
      }
      g.input.attack=false
      control.sample(66)
      g.tick(1/30)
      control.refresh()
      assert.equal(g.input.precision.target,null,change)
      assert.equal(g.preciseTarget(g.input.precision),change==='revive'?hero:minion)
      move(22.25,70)
      control.refresh()
      assert.equal(up(22.5,80),false)
      assert.equal(g.lockedTarget(),null)
    }
})

test('steering the wheel again after a lost target can select a fresh enemy',()=>{
  for(const preciseAttack of ['precise','fan']){
    const {down,move,up,g,hero,minion,control}=setup('lift',{preciseAttack})
    down();move(22)
    assert.equal(g.input.precision.target,hero)
    hero.hiddenUntil=10
    control.refresh()
    assert.equal(g.input.precision.target,null)
    move(-39)
    assert.equal(g.input.precision.target,minion)
    assert.equal(up(-39),true)
    assert.equal(control.releaseLock,g.input.lock)
    assert.equal(g.lockedTarget(),minion)
    down(70)
    assert.equal(up(0,80),true)
    assert.equal(control.releaseLock,null)
    assert.equal(g.lockedTarget(),minion)
  }
})

test('a single hidden step during catch-up drops the mark even if the enemy returns before the draw',()=>{
  for(const cast of ['lift','tap','adaptive'])for(const draw of [false,true]){
    const {down,move,up,g,p,hero,minion,control}=setup(cast,{autoAttack:false})
    g.bot=g.defend=()=>{}
    g.wave=Infinity
    Object.assign(minion,{x:54.1,y:50.1,stun:100})
    down();move(22,12)
    assert.equal(g.input.precision.target,hero)
    hero.hiddenUntil=1.5/30
    // beforeAction can run both ticks without an intervening draw. Check
    // the old highlight, but don't search for new candidates mid-batch.
    const target=g.preciseTarget.bind(g)
    g.preciseTarget=()=>assert.fail('rescanned the wheel between draws')
    for(let i=1;i<=2;i++){
      g.input.attack=false
      g.input.attackMode=null
      control.sample(i*1000/30)
      g.tick(1/30)
      control.afterStep()
      assert.equal(g.lockable(hero),i===2)
      assert.equal(g.input.precision.target,null)
      assert.equal(p.lastStrike?.target,cast==='tap'?minion:undefined)
    }
    g.preciseTarget=target
    if(draw)control.refresh()
    assert.equal(up(22,75),false)
    assert.equal(g.lockedTarget(),null)
    assert.equal(control.releaseLock,null)
  }
})

test('Tap hits the default target before a sub-tick flick changes the lock',()=>{
  const {down,up,g,hero,minion,sample}=setup('tap')
  down()
  assert.equal(up(-39,12),false)
  assert.equal(g.lockedTarget(),null)
  assert.equal(sample(33),hero)
  assert.ok(g.input.attackPressed)
  assert.equal(g.lockedTarget(),minion)
  assert.equal(sample(66),null)
})

test('only a directed release cancels held portrait presses, before any deferred lock',()=>{
  for(const cast of ['tap','lift','adaptive'])for(const x of [-39,85]){
    let canceled=0
    const {down,move,up,control,event,sample,g,hero,minion}=setup(cast,{},()=>canceled++)
    g.lockHero(hero)
    down();move(x);control.lost(event(45))
    down(50);move(x,55);up(0,60)
    assert.equal(canceled,0)
    down(65);move(x,70);up(x,75)
    assert.equal(canceled,1)
    if(cast==='tap')assert.equal(g.lockedTarget(),hero)
    sample(99)
    assert.equal(g.lockedTarget(),x<0?minion:null)
    assert.equal(canceled,1)
  }
})

test('a completed Tap flick cannot overwrite a newer portrait lock or its reserved swing',()=>{
  const {down,up,g,p,hero,sample}=setup('tap')
  g.bot=g.defend=()=>{}
  p.next=.15
  down()
  assert.equal(up(-39,12),false)
  assert.ok(g.tapPortrait(hero))
  const queued=g.input.bufferedAttack
  assert.equal(sample(33),null)
  assert.equal(g.lockedTarget(),hero)
  assert.equal(g.input.bufferedAttack,queued)
  for(let i=0;i<5;i++)g.tick(1/30)
  assert.equal(p.lastStrike?.target,hero)
})

test('a locked Tap opening cannot switch enemies during its tick, then a held thumb retargets',()=>{
  for(const hold of [false,true]){
    const {down,up,g,p,hero,minion,control}=setup('tap',{autoAttack:false})
    g.bot=g.defend=()=>{}
    assert.ok(g.lockHero(hero))
    down()
    if(!hold)up(0,12)
    const owner=control.sample(33)
    g.later(null,.01,()=>{hero.hiddenUntil=1})
    g.tick(1/30,owner?.direct)
    control.afterStep()
    assert.ok(!p.lastStrike&&!g.input.bufferedAttack)
    assert.equal(g.pursuitHint?.text,'Target lost · Attack canceled')
    g.input.attack=false
    assert.equal(control.sample(66),undefined)
    assert.equal(g.input.attackPressed,false)
    g.tick(1/30)
    assert.equal(p.lastStrike?.target,hold?minion:undefined)
  }
})

test('the opening Tap distinguishes a release from a hold if the target vanishes at tick end',()=>{
  for(const hold of [false,true]){
    const {down,up,g,p,hero,control}=setup('tap',{autoAttack:false})
    p.next=.15
    g.defend=()=>{}
    g.bot=u=>{if(u===hero)hero.hiddenUntil=1}
    assert.ok(g.lockHero(hero))
    down()
    if(!hold)up(0,12)
    const owner=control.sample(33)
    g.tick(1/30,owner?.direct)
    control.afterStep()
    assert.equal(g.input.bufferedAttack,null)
    assert.equal(g.pursuitHint?.text,hold?undefined:'Target lost · Attack canceled')
  }
})

test('a walk issued after Tap suppresses its pending press and flick but leaves a physical hold live',()=>{
  for(const gesture of ['tap','flick','hold']){
    const {down,up,g,sample,hero}=setup('tap')
    down()
    if(gesture!=='hold')assert.equal(up(gesture==='tap'?0:-39,12),false)
    g.order({x:41,y:59})
    const order=g.input.order
    assert.ok(order)
    assert.equal(sample(33),gesture==='hold'?hero:null,gesture)
    assert.equal(g.input.attackPressed,false)
    assert.equal(g.lockedTarget(),null)
    g.tick(1/30)
    if(gesture!=='hold')assert.equal(g.input.order,order)
  }
})

test('Tap executes once even if aiming starts before its first tick, then resumes normal holds',()=>{
  const {down,move,up,g,hero,minion,sample}=setup('tap')
  down();move(-39,20)
  assert.equal(sample(33),hero)
  assert.equal(g.input.precision.target,minion)
  assert.equal(sample(66),null)
  assert.equal(up(-39,80),true)
  down(100)
  assert.equal(sample(133),minion)
  assert.equal(sample(166),minion)
  assert.ok(!g.input.attackPressed)
  assert.equal(up(0,175),false)
})

test('a completed precision flick keeps its opening attack and new lock when a skill takes the wheel',()=>{
  const {down,up,g,hero,minion,control,sample}=setup('tap')
  down()
  assert.equal(up(-39,12),false)
  assert.equal(control.yieldToSkill(),null)
  assert.equal(sample(33),hero)
  assert.equal(g.lockedTarget(),minion)
  assert.equal(sample(66),null)
})

test('a skill takes the wheel without losing or repeating a pending Tap attack',()=>{
  const {down,move,up,g,control,wheel,sample,hero}=setup('tap')
  down()
  assert.equal(control.yieldToSkill(),null)
  move(-39,10)
  assert.ok(wheel.hidden&&!g.input.precision)
  assert.equal(up(-39,15),false)
  assert.equal(sample(33),hero)
  assert.equal(g.lockedTarget(),null)
  assert.equal(sample(66),null)
  down(70)
  assert.equal(sample(100),hero)
  assert.equal(control.yieldToSkill(),1)
  assert.equal(control.active,false)
})

test('a touch that starts during skill aim keeps its timing and never takes the wheel on release',()=>{
  for(const cast of ['lift','tap','adaptive']){
    const {control,g,wheel,event,move,up,sample,hero,minion}=setup(cast)
    g.lockTarget(hero)
    wheel.hidden=false
    control.start(event(0),true)
    move(-39,10)
    assert.equal(sample(33),cast==='tap'?hero:null)
    assert.equal(wheel.hidden,false)
    assert.ok(!g.input.precision)
    // The skill ends first. The held thumb is still an ordinary attack.
    wheel.hidden=true
    move(-50,70)
    assert.ok(!g.input.precision&&wheel.hidden)
    assert.equal(sample(140),cast==='lift'?null:hero)
    assert.equal(up(-50,170),cast==='lift')
    assert.equal(g.lockedTarget(),hero)
    assert.equal(sample(200),null)
    // A fresh gesture can use the crosshair again.
    control.start(event(230))
    move(-39,240)
    sample(260)
    assert.ok(!wheel.hidden&&g.input.precision.target===minion)
  }
})

test('canceling the attack finger leaves skill aim alone and discards even a pending Tap',()=>{
  for(const cast of ['lift','tap','adaptive']){
    const {control,g,wheel,event,move,up,sample,hero}=setup(cast)
    g.lockTarget(hero)
    wheel.hidden=false
    control.start(event(0),true)
    move(-39,10)
    control.lost(event(15))
    assert.equal(up(-39,20),false)
    assert.equal(sample(33),null)
    assert.equal(sample(300),null)
    assert.ok(!wheel.hidden&&!control.active&&!g.input.precision)
    assert.equal(g.lockedTarget(),hero)
  }
})

test('an Adaptive press keeps its tap or original hold deadline after yielding the wheel',()=>{
  const {down,move,up,g,control,wheel,sample,hero,event}=setup('adaptive')
  down()
  assert.equal(control.yieldToSkill(),null)
  move(-39,12)
  assert.equal(sample(33),null)
  assert.equal(up(-39,48),true)
  assert.ok(wheel.hidden&&!g.input.precision&&!g.lockedTarget())
  down(100)
  control.yieldToSkill()
  assert.equal(sample(239),null)
  assert.equal(sample(240),hero)
  assert.equal(up(0,250),false)
  down(300)
  control.yieldToSkill()
  control.lost(event(320))
  assert.equal(sample(500),null)
})

test('taking the wheel during a precision drag never starts a repeating attack',()=>{
  const {down,move,control,wheel}=setup('tap')
  down()
  move(-39,12)
  assert.equal(control.yieldToSkill(),null)
  assert.ok(wheel.hidden&&!control.active)
})

test('Adaptive starts only on a due tick and learns from completed swipes within this match',()=>{
  const {down,move,up,sample,hero,control,event}=setup('adaptive')
  down();move(-39,12);control.lost(event(15))
  down(100)
  assert.equal(sample(239),null)
  assert.equal(sample(240),hero)
  assert.equal(up(0,260),false)
  down(300);move(-39,310);up(-80,320)
  down(400)
  assert.equal(sample(510),null)
  assert.equal(sample(530),hero)
  assert.equal(up(0,550),false)
  const slow=setup('adaptive')
  slow.down();slow.move(-39,130);slow.up(-80,160)
  slow.down(200)
  assert.equal(slow.sample(341),null)
  assert.equal(slow.sample(360),slow.hero)
})

test('an interrupted lift never becomes a repeated attack or survives a player respawn',()=>{
  const {down,move,up,g,p,control,wheel,event}=setup()
  down()
  assert.equal(control.yieldToSkill(),null)
  down();move(-39)
  control.lost(event(42,0,0,2))
  assert.ok(control.active)
  p.life++
  assert.equal(up(-39),false)
  assert.ok(!g.input.precision&&!control.active&&wheel.hidden&&!g.input.lock)
})

test('fan selection and the projected 90 degree sector share their direction and reach',()=>{
  const {down,move,up,g,p,hero,minion,control}=setup('lift',{preciseAttack:'fan'})
  hero.x=47;hero.y=50.5
  down();move(-18)
  assert.equal(g.input.precision.target,minion)
  const [area]=castAreas(g)
  assert.equal(area.name,'sector90')
  assert.equal(area.radius,lockRange)
  assert.equal(area.point,p)
  assert.equal(Math.abs(area.angle),Math.PI)
  hero.y=50
  control.refresh()
  assert.equal(g.input.precision.target,hero)
  minion.x=p.x-lockRange-.01
  hero.y=53.01
  control.refresh()
  assert.equal(g.input.precision.target,null)
  hero.y=53
  control.refresh()
  assert.equal(g.input.precision.target,hero)
  hero.untargetableUntil=10
  control.refresh()
  assert.equal(g.input.precision.target,null)
  assert.equal(up(-18),false)
  assert.equal(castAreas(g),undefined)
})

test('the precision caption follows release timing, range and target loss without changing the lock',()=>{
  for(const cast of ['adaptive','lift','tap']){
    const {g,p,hero,minion,control,down,move,sample,up}=setup(cast)
    const name=hero.hero.name
    g.lockTarget(minion)
    const original=g.input.lock
    down()
    assert.equal(precisionHint(g),undefined)
    move(22,20)
    if(cast==='tap'){
      assert.equal(precisionHint(g),name+'\nNext lock')
      assert.equal(sample(33),minion)
      g.input.attack=false
    }
    assert.equal(precisionHint(g),name+'\nRelease to attack')
    p.next=.4
    assert.equal(precisionHint(g),name+'\nQueue in 0.3s')
    p.next=.15
    assert.equal(precisionHint(g),name+'\nRelease to queue')
    hero.x=p.x+g.attackReach()+.2
    assert.equal(precisionHint(g),name+'\nOut of range')
    p.daybreakUntil=.1
    assert.equal(precisionHint(g),name+'\nRange boost ending')
    hero.x=p.x+p.range-.02
    g.input.move.x=-1
    p.daybreakUntil=0
    assert.equal(precisionHint(g),name+'\nStop to stay in range')
    g.settings.attackTiming=false
    assert.equal(precisionHint(g),undefined)
    g.settings.attackTiming=true
    move(85,45)
    assert.equal(precisionHint(g),'Release to clear lock')
    assert.equal(g.input.lock,original)
    assert.ok(!g.input.bufferedAttack)
    assert.equal(up(85),false)
    assert.equal(g.input.lock,null)
    assert.equal(precisionHint(g),undefined)
    assert.ok(!control.active)
  }
})

test('precision lift uses visible enemy motion without committing the lock',()=>{
  const {g,p,hero,down,move}=setup('lift',{leadAim:true})
  p.y=hero.y=48
  p.next=5/30
  hero.x=p.x+g.attackReach()-.2
  hero.observed={at:g.time,life:hero.life,x:hero.x,y:hero.y,dx:1,dy:0,speed:4.5}
  down()
  move(45,20)
  assert.equal(g.input.precision.target,hero)
  assert.match(precisionHint(g),/Enemy leaving range$/)
  hero.observed.life--
  assert.match(precisionHint(g),/Release to queue$/)
  assert.ok(!g.input.lock&&!g.input.bufferedAttack)
})

test('returning to the attack buffer explains the retained lock without clearing it on lift',()=>{
  for(const cast of ['lift','adaptive','tap'])for(const locked of [true,false]){
    const {down,move,up,control,g,minion}=setup(cast)
    if(locked)g.lockTarget(minion)
    const lock=g.input.lock
    down()
    assert.equal(precisionHint(g),undefined)
    move(25)
    move(0)
    assert.equal(precisionHint(g),locked?'Keep lock':'Smart targeting')
    assert.equal(up(0),cast!=='tap')
    assert.equal(control.releaseLock,null)
    assert.equal(g.input.lock,lock)
    assert.equal(precisionHint(g),undefined)
  }
})

test('a new swipe through the buffer can replace a lost precision target even in one frame',()=>{
  for(const mode of ['precise','fan'])for(const drawn of [true,false])for(const [turn,retarget] of [[11,true],[11.01,false],[0,true]]){
    const {g,hero,minion,control,down,move,up,event}=setup('lift',{preciseAttack:mode,precisionBuffer:5})
    down()
    move(22,10)
    assert.equal(g.input.precision.target,hero)
    hero.hiddenUntil=10
    if(drawn){
      control.afterStep()
      assert.ok(control.targetLost)
    }
    Object.assign(minion,{x:54,y:50})
    const end=event(30,22)
    control.move({...end,type:'pointermove',getCoalescedEvents:()=>[event(21,turn),end]})
    assert.equal(control.targetLost,!retarget)
    assert.equal(g.input.precision.target,retarget?minion:null)
    assert.equal(up(22),retarget)
    assert.equal(g.lockedTarget(),retarget?minion:null)
  }
})

test('precision counts down to the first usable lift through overlapping control and attack recovery',()=>{
  for(const [stun,next,first,action,wait] of [
    [1,.4,29,'attack','1.0s'],[.32,.45,9,'queue','0.3s'],[.1,.4,7,'queue','0.3s']
  ]){
    const {g,p,hero,down,move,up,control}=setup('lift',{autoAttack:false})
    g.bot=g.defend=()=>{}
    g.wave=Infinity
    Object.assign(p,{stun,next})
    const name=hero.hero.name+'\n'
    down()
    move(22,20)
    assert.equal(precisionHint(g),name+(action==='attack'?'Attack':'Queue')+' in '+wait)
    assert.equal(g.time,0)
    assert.ok(!g.input.lock&&!g.input.bufferedAttack)
    for(let i=0;i<first;i++){
      assert.doesNotMatch(precisionHint(g),/Release to |Lock only/)
      g.tick(1/30)
    }
    assert.equal(precisionHint(g),name+'Release to '+action)
    assert.ok(up(22,1100))
    assert.equal(control.releaseLock.target,hero)
    Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'basic'})
    g.tick(1/30,{target:hero,life:hero.life,lock:control.releaseLock})
    g.input.attack=false
    if(action==='queue')assert.equal(g.input.bufferedAttack.target,hero)
    while(g.input.bufferedAttack&&g.time<1.1)g.tick(1/30)
    assert.equal(p.attackAt,Math.ceil(Math.max(stun,next)*30)/30)
  }
})

test('precision waits for the latest control deadline and avoids timing an unavailable lift',()=>{
  const {g,p,hero,down,move}=setup()
  down()
  move(22)
  const name=hero.hero.name+'\n'
  Object.assign(p,{stun:.3,moonUntil:.6,next:.45,silence:2})
  assert.equal(precisionHint(g),name+'Attack in 0.6s')
  p.shotReady=.8
  assert.equal(precisionHint(g),name+'Attack in 0.8s')
  p.chargingAt=0
  assert.equal(precisionHint(g),name+'Lock only')
  p.chargingAt=null
  g.input.attack=true
  g.input.attackMode='minion'
  assert.equal(precisionHint(g),name+'Lock only')
})
