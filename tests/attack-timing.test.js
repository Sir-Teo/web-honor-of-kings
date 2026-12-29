import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {attackTiming,drawAttackTiming} from '../web/attack-timing.js'
import {precisionHint} from '../web/precision.js'
import {restoreSettings} from '../web/settings.js'

const dt=1/30
function scene(id=169,speed=0){
  const g=new Match(heroes.find(h=>h.id===id),{autoAttack:false})
  const u=g.player,v=g.heroes[5]
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  u.bonus.speed=speed
  Object.assign(u,{x:50,y:50})
  Object.assign(v,{x:52,y:50,revealed:50,hp:1e5,max:1e5})
  const press=()=>{
    Object.assign(g.input,{attackMode:'basic',attack:true,attackPressed:true,hover:v})
    g.tick(dt)
    Object.assign(g.input,{attackMode:null,attack:false})
  }
  return {g,u,v,press,cue:()=>attackTiming(g),tick:()=>g.tick(dt)}
}

test('the first queued tap window matches a live early press at normal and capped attack speeds',()=>{
  for(const {id} of heroes)for(const speed of [0,200]){
    const {g,u,v,press,cue,tick}=scene(id,speed)
    assert.equal(cue(),undefined)
    press()
    const start=u.attackAt,at=u.next
    assert.equal(start,g.time)
    let previous
    while(g.time<at-1e-8&&cue()?.phase!=='tap'){
      const meter=cue()
      assert.ok(meter,id+' '+speed)
      assert.ok(!previous||meter.fraction>previous.fraction)
      previous=meter
      tick()
    }
    const first=cue()
    assert.equal(first?.phase,'tap',id+' '+speed)
    assert.ok(first.fraction>=first.notch-1e-8)
    assert.ok(previous.fraction<first.notch||previous.phase==='windup')
    press()
    assert.equal(cue().phase,'queued')
    assert.ok(g.input.bufferedAttack?.target===v)
    while(g.time<at-1e-8)tick()
    assert.equal(u.attackAt,g.time)
    assert.ok(u.attackAt>start)
    assert.equal(g.input.bufferedAttack,null)
  }
})

test('portrait and health bar taps on the first lit tick land once at the same deadline as Attack',()=>{
  for(const source of ['portrait','bar'])for(const {id} of heroes)for(const speed of [0,200]){
    const {g,u,v,press,cue,tick}=scene(id,speed)
    g.settings.tapHealthBars=true
    press()
    const start=u.attackAt,at=u.next
    while(g.time<at-1e-8&&cue()?.phase!=='tap')tick()
    assert.equal(cue()?.phase,'tap')
    assert.ok(g.tapLock(v,source),[source,id,speed].join(' '))
    assert.equal(cue().phase,'queued')
    while(g.time<at-1e-8){
      assert.equal(u.attackAt,start)
      tick()
    }
    const fired=g.time
    assert.equal(u.attackAt,fired)
    assert.equal(u.lastStrike.target,v)
    for(let j=0;j<36;j++)tick()
    assert.equal(u.attackAt,fired)
  }
})

test('lock taps distinguish recovery, first playable tick, and a canceled reservation',()=>{
  for(const source of ['portrait','bar'])for(const state of ['early','edge','unlock','hidden','stun']){
    const {g,u,v,tick}=scene()
    g.settings.tapHealthBars=true
    // The sixth step is the first one after 180 ms. Five steps are too early.
    u.next=state==='early'?.184:.18
    if(state==='stun')u.stun=.4
    const ready=state!=='early'&&state!=='stun'
    assert.equal(g.tapLock(v,source),ready,state)
    assert.equal(g.lockedTarget(),v)
    for(let j=0;j<5;j++)tick()
    assert.equal(u.attackAt,undefined)
    if(state==='unlock')g.tapLock(v,source)
    if(state==='hidden'){v.revealed=0;v.hiddenUntil=2}
    tick()
    assert.equal(u.attackAt!=null,state==='edge',state)
    assert.ok(!g.input.bufferedAttack)
  }
})

test('a held filter or blocked attack can still lock without advertising or reserving a portrait swing',()=>{
  for(const state of ['tower','minion','aim','spin','channel']){
    const {g,u,v}=scene()
    if(state==='aim')g.input.aiming=true
    else if(state==='spin')u.mechSpin={}
    else if(state==='channel')u.beam=2
    else Object.assign(g.input,{attack:true,attackMode:state})
    assert.equal(g.canTapAttack(v),false,state)
    assert.equal(g.tapPortrait(v),false,state)
    assert.equal(g.lockedTarget(),v)
    assert.ok(!g.input.bufferedAttack)
  }
})

test('the movement cue follows the last release and heroes with mobile attacks can step immediately',()=>{
  for(const {id} of heroes){
    const {g,u,v,tick,cue}=scene(id)
    if(id===174)u.nextBolt=1
    g.attack(u,v)
    const {contact}=u.swingMotion
    g.input.move={x:0,y:-1}
    while(g.time<contact-1e-8){
      const moving=id===538
      assert.equal(cue().phase,moving?'move':'windup',String(id))
      tick()
      assert.equal(u.y<50,moving||g.time>contact+1e-8,String(id))
    }
    assert.equal(cue().phase,'move',String(id))
    tick()
    assert.ok(u.y<50)
  }
})

test('a three-shot volley holds the windup indication until the final release or interruption',()=>{
  for(const speed of [0,200])for(const interrupt of [false,true]){
    const {g,u,v,tick,cue}=scene(112,speed)
    Object.assign(u,{hits:4,barrageUntil:2})
    g.attack(u,v)
    const motion=u.swingMotion
    assert.equal(motion.pulse,-1)
    while(motion.pulse<2&&u.swingMotion){
      const meter=cue()
      assert.equal(meter.phase,'windup')
      assert.equal(meter.fired,motion.pulse+1)
      const remaining=2-motion.pulse
      assert.ok(meter.description.includes(remaining+(remaining===1?' round':' rounds')+' remaining'))
      if(interrupt&&motion.pulse===0)g.input.move={x:0,y:-1}
      tick()
    }
    assert.equal(motion.pulse,interrupt?0:2)
    assert.equal(cue().fired,undefined)
    assert.ok(['move','tap'].includes(cue().phase))
  }
})

test('the attack meter can be disabled and clears on control loss, cooldown reset and spectator views',()=>{
  const {g,u,cue,press}=scene()
  assert.equal(restoreSettings().attackTiming,true)
  assert.equal(restoreSettings({attackTiming:false}).attackTiming,false)
  press()
  for(const [obj,key,value] of [[g.settings,'attackTiming',false],[g,'replay',true],[g,'botPlayer',true],
    [g,'winner',0],[u,'hp',0],[u,'recall',1],[u,'moonUntil',1],[u,'stun',1],[u,'next',0],
    [u,'teleport',{}],[g.input,'preview',{}],[g.input,'aiming',true],[g.input,'bufferedSkill',{}]]){
    const save=obj[key]
    obj[key]=value
    assert.equal(cue(),undefined,key)
    obj[key]=save
    assert.equal(cue().phase,'windup')
  }
})

test('queued feedback identifies the owning control and follows the target even within a single cooldown',()=>{
  const {g,v,u,cue}=scene()
  g.settings.advanced=true
  Object.assign(u,{attackAt:-.6,next:.14})
  const minion=g.add(1,'minion',{x:51,y:50},4000,10,2)
  const tower=Object.assign(g.defenses.find(d=>d.team&&d.tier===3),{x:51,y:51})
  assert.equal(cue().phase,'tap')
  for(const [mode,unit,label] of [
    ['basic',v,'Attack queued · '+v.hero.name],['hero',v,'Hero attack queued · '+v.hero.name],
    ['minion',minion,'Last Hit queued'],['tower',tower,'Tower attack queued']
  ]){
    g.reserveAttack(unit,mode,dt)
    const meter=cue()
    assert.equal(meter.phase,'queued')
    assert.equal(meter.owner,mode==='hero'?'basic':mode)
    assert.equal(meter.description,label)
    assert.ok(meter.fraction>=meter.notch)
    assert.equal(attackTiming(g,new Set([unit])).phase,'tap')
    assert.equal(g.input.bufferedAttack.target,unit)
  }
  g.settings.advanced=false
  assert.equal(cue().owner,'basic')
  g.settings.attackTiming=false
  assert.equal(cue(),undefined)
})

test('a valid queued first attack has a button check without a fabricated health strip',()=>{
  const {g,u,v,cue}=scene()
  u.busy=.14
  g.reserveAttack(v,'basic',dt)
  const meter=cue()
  assert.equal(meter.phase,'queued')
  assert.equal(meter.fraction,undefined)
  drawAttackTiming({fillRect:()=>assert.fail('no cooldown has started')},meter,1)
  v.life++
  assert.equal(cue(),undefined)
})

test('the attack track fits in the reserved resource strip and changes shape on open and queued taps',()=>{
  for(const k of [.32,.43,.6,1]){
    const states=[]
    for(const phase of ['windup','move','tap','queued']){
      const rects=[]
      drawAttackTiming({fillRect(...box){rects.push(box)}},{phase,notch:.8,fraction:.82},k)
      for(const [x,y,w,h] of rects){
        assert.ok(x>=-1&&x+w<=Math.round(186*k)+1)
        assert.ok(y>28*k&&y+h<=Math.ceil(43*k)+2)
        assert.ok(w>0&&h>0)
      }
      states.push(rects)
    }
    assert.notDeepEqual(states[1],states[2])
    assert.notDeepEqual(states[2],states[3])
  }
})

test('steering updates the reservation warning without committing, consuming or replacing the tap',()=>{
  for(const {id} of heroes)for(const save of [false,true]){
    const {g,u,v,cue,tick}=scene(id)
    u.next=5*dt
    v.x=u.x+g.attackReach()-.05
    assert.ok(g.tapPortrait(v))
    const tap=g.input.bufferedAttack
    assert.equal(cue().risk,undefined)
    g.input.move.x=-1
    assert.equal(cue().risk,'Stop to stay in range',id)
    assert.match(cue().description,/queued .*Stop to stay in range/)
    assert.equal(attackTiming(g,new Set([v])),undefined)
    assert.equal(g.input.bufferedAttack,tap)
    assert.equal(u.x,50)
    if(save){
      g.input.move.x=0
      assert.equal(cue().risk,undefined)
    }
    for(let k=0;k<5;k++)tick()
    assert.equal(u.lastStrike?.target===v,save,id)
    assert.equal(g.input.bufferedAttack,null)
    assert.equal(g.pursuitHint?.text,save?undefined:'Out of range · Attack canceled')
  }
})

test('the ready tick, movement locks and the actual terrain can keep every attack button in range',()=>{
  for(const mode of ['basic','hero','minion','tower'])for(const state of ['late','ready','locked','wall']){
    const {g,u,v,cue,tick}=scene(109)
    g.settings.advanced=true
    if(state==='wall')Object.assign(u,{x:51,y:43})
    const target=mode==='minion'?g.add(1,'minion',u,500,1,1):
      mode==='tower'?g.defenses.find(t=>t.team===1&&t.tier===3):v
    Object.assign(target,{x:u.x+g.attackReach()-.08,y:u.y,revealed:10,stun:1})
    u.next=state==='ready'?dt:5*dt
    if(state==='locked')u.walkFrom=4*dt
    g.input.move.x=-1
    g.reserveAttack(target,mode,dt)
    assert.equal(cue().owner,mode==='hero'?'basic':mode)
    assert.equal(cue().risk,state==='late'?'Stop to stay in range':undefined)
    for(let k=0;k<5;k++)tick()
    assert.equal(u.lastStrike?.target===target,state!=='late',mode+' '+state)
  }
})

test('expiring extra range is distinguished from retreat, including a step into reach on release',()=>{
  for(const [expiry,gap,move,ok] of [[4,.2,0,false],[5,.58,1,true],[5,.85,1,false],[6,.5,0,true]]){
    const {g,u,v,cue,tick}=scene()
    u.next=5*dt
    u.daybreakUntil=expiry*dt
    v.x=u.x+u.range+gap
    g.input.move.x=move
    assert.ok(g.tapPortrait(v))
    assert.equal(cue().risk,ok?undefined:'Range boost ending')
    for(let k=0;k<5;k++)tick()
    assert.equal(u.lastStrike?.target===v,ok)
  }
})

test('a pending flick predicts exactly one step, preserving the firing tick at maximum range',()=>{
  for(const [ticks,gap,ok] of [[5,.06,false],[5,.18,true],[1,.06,true]]){
    const {g,u,v,cue,tick}=scene()
    v.x=u.x+g.attackReach()-gap
    u.next=ticks*dt
    assert.ok(g.tapPortrait(v))
    g.input.flick={x:-1,y:0}
    assert.equal(cue().risk,ok?undefined:'Step leaves range')
    g.input.move=g.input.flick
    g.input.flick=undefined
    tick()
    g.input.move={x:0,y:0}
    for(let k=1;k<ticks;k++)tick()
    assert.equal(u.lastStrike?.target===v,ok)
  }
})

// Use real walking samples. Never tell the predictor where the enemy
// plans to go. Only the bot's turn advances the runner.
function runner(gap,dir=1){
  const fight=scene(),{g,u,v,tick}=fight
  g.settings.leadAim=true
  u.y=v.y=48
  v.x=u.x+u.range-gap-3*dir*.15
  g.walkSpeed=()=>4.5
  g.bot=h=>{if(h===v)g.walk(h,{x:dir,y:0},dt)}
  tick();tick();tick()
  assert.ok(v.observed.speed)
  u.next=g.time+5*dt
  return fight
}

test('range cues match the last enemy walk before a reserved swing, including a closing runner',()=>{
  for(const [gap,dir,move,risk] of [
    [.58,1,0,'Enemy leaving range'],[.62,1,0,undefined],
    [.22,1,1,undefined],[.22,1,-1,'Enemy leaving range'],
    [.72,1,-1,'Stop to stay in range'],[.2,-1,-1,undefined],
    // Walking away loses the reservation before the enemy can follow.
    [.08,-1,-1,'Stop to stay in range']
  ]){
    const {g,u,v,tick,cue}=runner(gap,dir)
    g.input.move.x=move
    assert.ok(g.tapPortrait(v))
    const pending=g.input.bufferedAttack,x=v.x,sample={...v.observed}
    assert.equal(cue().risk,risk,[gap,dir,move].join('/'))
    assert.equal(attackTiming(g,new Set([v])),undefined)
    assert.equal(g.input.bufferedAttack,pending)
    assert.deepEqual(v.observed,sample)
    assert.equal(v.x,x)
    for(let j=0;j<5;j++)tick()
    assert.equal(u.lastStrike?.target===v,!risk)
  }
})

test('a hero closing before Daybreak expires can enter normal range before the first short tick',()=>{
  for(const [expiry,land] of [[3,false],[4,true]]){
    const {g,u,v,tick,cue}=runner(-.4,-1)
    u.daybreakUntil=g.time+expiry*dt
    assert.ok(g.tapPortrait(v))
    assert.equal(cue().risk,land?undefined:'Range boost ending')
    for(let j=0;j<5;j++)tick()
    assert.equal(u.lastStrike?.target===v,land)
  }
})

test('runner warnings follow the Lead setting and disappear when the target stops or turns',()=>{
  const {g,u,v,tick,cue}=runner(.48)
  assert.ok(g.tapPortrait(v))
  assert.equal(cue().risk,'Enemy leaving range')
  g.settings.leadAim=false
  assert.equal(cue().risk,undefined)
  g.settings.leadAim=true
  assert.equal(cue().risk,'Enemy leaving range')
  g.bot=h=>{if(h===v)g.walk(h,{x:-1,y:0},dt)}
  tick()
  assert.equal(cue().risk,undefined)
  for(let j=0;j<4;j++)tick()
  assert.equal(u.lastStrike.target,v)
})

// Commit an actual enemy action. Portrait, health-bar and precision
// controls should describe the same reservation that Match evaluates.
function committedTap(id,leadAim,gap,age,ticks,risk,{move=0,dir=1,interrupt=false,lunge=false,slot,earlier=false}={}){
  const {g,u,tick,cue}=scene()
  Object.assign(g.settings,{leadAim,tapHealthBars:true})
  Object.assign(u,{x:49,y:44})
  const v=g.makeHero(heroes.find(h=>h.id===id),1,1)
  g.heroes.push(v)
  if(earlier)g.units.unshift(v)
  else g.units.push(v)
  Object.assign(v,{x:u.x+g.attackReach()-gap,y:u.y,ranks:[1,1,1],revealed:50})
  if(slot!=null){
    g.add(0,'minion',{x:v.x+(id===167?3:5),y:v.y},5000,1,1)
    assert.ok(g.cast(v,slot,{x:dir,y:0,distance:5}))
  }else if(lunge){
    if(id===166)v.charge=g.time+4
    else v.empowered=g.time+4
    const creep=g.add(0,'minion',{x:v.x+dir*(id===166?3:5),y:v.y},5000,1,1)
    g.attack(v,creep)
    assert.ok(v.staffDash||v.chargeDash)
  }else if(id===537)assert.ok(g.cast(v,0,{x:dir,y:0}))
  else if(id===167){
    assert.ok(g.toggleRecall(v))
    tick()
    assert.ok(g.toggleRecall(v))
  }else assert.ok(g.cast(v,id===123?2:1,{x:dir,y:0}))
  for(let i=0;i<age;i++)tick()
  if(slot!=null)u.x=v.x-g.attackReach()+gap
  if(interrupt)v.stun=g.time+4*dt
  u.next=g.time+ticks*dt
  g.input.move.x=move
  const point=[v.x,v.y],action=ticks===1?'Release to attack':'Release to queue'
  g.input.precision={target:v}
  assert.equal(precisionHint(g),v.hero.name+'\n'+(risk??action))
  g.input.precision=null
  assert.ok(leadAim?g.tapPortrait(v):g.tapLock(v,'bar'))
  const queued=g.input.bufferedAttack
  assert.equal(cue().risk,risk)
  assert.equal(attackTiming(g,new Set([v])),undefined)
  assert.equal(g.input.bufferedAttack,queued)
  assert.deepEqual([v.x,v.y],point)
  for(let i=0;i<ticks;i++)tick()
  assert.equal(u.lastStrike?.target===v,!risk)
}

test('both Blade Tempest steps precede the swing, including a ready attack and a closing step',()=>{
  for(const lead of [false,true]){
    const leaving='Enemy leaving range'
    committedTap(193,lead,.1,3,1,leaving)
    committedTap(193,lead,1,3,5,leaving)
    committedTap(193,lead,2.72,12,5,leaving)
    committedTap(193,lead,1,3,5,undefined,{interrupt:true})
    committedTap(193,lead,1.25,3,3,undefined,{move:1})
    committedTap(193,lead,1.75,3,3,'Stop to stay in range',{move:-1})
    committedTap(193,lead,.01,3,3,undefined,{move:-1,dir:-1})
  }
})

test('takeoff breaks a reservation on the same tick, while Nimbus moves after the player acts',()=>{
  for(const lead of [false,true]){
    committedTap(123,lead,.6,17,1,'Takeoff breaks lock')
    committedTap(123,lead,.6,13,4)
    committedTap(123,lead,.6,13,5,'Takeoff breaks lock')
    committedTap(167,lead,.3,15,5)
    committedTap(167,lead,.3,16,5,'Enemy leaving range')
  }
})

test('the meter opens on the first playable tick after control, unless another action still blocks it',()=>{
  const {g,u,v,cue,tick}=scene()
  g.time=11/30
  Object.assign(u,{attackAt:0,swing:0,next:.5,stun:.4,moonUntil:13/30})
  assert.equal(cue(),undefined)
  u.moonUntil=.4
  g.input.aiming={}
  assert.equal(cue(),undefined)
  g.input.aiming=null
  assert.equal(cue()?.phase,'tap')
  g.tapPortrait(v)
  tick()
  assert.equal(cue()?.phase,'queued')
  while(g.time<.5)tick()
  assert.equal(u.attackAt,.5)
})

test('a directed tap checks the enemy dash before each swing, including a ready attack',()=>{
  for(const lead of [false,true])for(const id of [166,167,537]){
    const lunge=id!==537
    committedTap(id,lead,.12,0,5,'Enemy leaving range',{lunge})
    committedTap(id,lead,.12,0,5,undefined,{lunge,interrupt:true})
    committedTap(id,lead,.12,0,5,undefined,{lunge,dir:-1})
    if(id!==166)committedTap(id,lead,.12,0,1,'Enemy leaving range',{lunge})
  }
})

test('a tap follows Ram, Cloudchaser, Starburn and the Fury backstep before windup',()=>{
  for(const lead of [true,false]){
    for(const [id,slot] of [[105,0],[538,1]]){
      committedTap(id,lead,.12,0,1,'Enemy leaving range',{slot})
      committedTap(id,lead,.12,0,1,undefined,{slot,interrupt:true})
    }
    committedTap(538,lead,.12,13,3,'Enemy leaving range',{slot:2})
    committedTap(129,lead,.12,4,3,undefined,{slot:2,move:-1})
  }
})

test('Furious Advance scans before a tap and vaults in movement order',()=>{
  for(const lead of [true,false]){
    committedTap(167,lead,.12,0,3,'Enemy leaving range',{slot:1})
    committedTap(167,lead,.12,0,5,undefined,{slot:1,interrupt:true})
    for(const earlier of [false,true])
      committedTap(167,lead,.12,9,1,earlier?'Enemy leaving range':undefined,{slot:1,earlier})
  }
})
