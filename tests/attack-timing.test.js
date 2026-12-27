import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {attackTiming,drawAttackTiming} from '../web/attack-timing.js'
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
