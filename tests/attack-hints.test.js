import test from 'node:test'
import assert from 'node:assert/strict'
import {attackHint,attackHintSources} from '../web/assets/attack-hints.js'
import {attackButtons} from '../web/assets/attack-buttons.js'
import {Match} from '../web/game.js'
import {purchase,indexOf} from '../web/equipment.js'
import {heroes} from '../web/heroes.js'
import {lastHitHint,laneContacts} from '../web/lane-impact.js'
import {bindAttackHints,lastHitGuide} from '../web/attack-hints.js'
import {cancelCastRequest,requestSkill} from '../web/skill-buffer.js'
import {lastHitDamage} from '../web/strikes.js'
import {barragePower} from '../web/luban.js'
import {lubanActions} from '../web/assets/luban-actions.js'

test('auxiliary highlights use the shared 66-unit face and the entire structure clip',()=>{
  assert.equal(attackButtons.minion.size,66)
  assert.equal(attackButtons.tower.size,66)
  const {size,spin,rate,frames}=attackHint
  assert.deepEqual(size,[61,62])
  assert.deepEqual(spin,[67.83,67.83])
  assert.equal(rate,60)
  assert.equal(frames.length,73)
  assert.equal((frames.length-1)/rate,1.2)
  assert.deepEqual(frames[12],[.981,65.3323,66.4153,.4761,-97.5003,.4673,.9055,63.509,64.532])
  for(const frame of [frames[0],frames.at(-1)])
    for(const i of [0,3,5,6])assert.equal(frame[i],0)
  assert.ok(frames.at(-1)[4]<-579)
  for(let i=1;i<frames.length;i++){
    const step=frames[i-1][4]-frames[i][4]
    assert.ok(step>=0&&step<9)
  }
  assert.equal(Object.keys(attackHintSources).length,5)
  for(const digest of Object.values(attackHintSources))assert.match(digest,/^[0-9a-f]{64}$/)
})

const match=()=>new Match(heroes.find(h=>h.id===152))
test('a lane opens from the outside in and only a fully open lane exposes the crystal',()=>{
  for(let lane=0;lane<3;lane++){
    const g=match(),p=g.player,base=g.bases[1]
    const towers=g.defenses.filter(t=>t.team===1&&t.lane===lane)
    const inRange=t=>{
      Object.assign(p,{x:t.x-1,y:t.y})
      return g.auxiliaryTarget('tower')
    }
    assert.equal(inRange(g.bases[0]),null)
    for(const tier of [3,2,1]){
      const t=towers.find(t=>t.tier===tier)
      assert.equal(inRange(base),null)
      for(const inner of towers.filter(t=>t.tier<tier))assert.notEqual(inRange(inner),inner)
      assert.equal(inRange(t),t)
      t.untargetableUntil=2
      assert.equal(inRange(t),null)
      t.hp=0
      assert.equal(inRange(t),null)
    }
    assert.equal(inRange(base),base)
    p.x-=g.attackReach()
    assert.equal(g.auxiliaryTarget('tower'),null)
  }
})

test('drawing a health bar and selecting a last hit share one forecast without affecting live input',()=>{
  const g=match(),u=g.player
  Object.assign(u,{x:50,y:50})
  const m=g.add(1,'minion',{x:53,y:50},40,0,0)
  const other=g.add(1,'minion',{x:53,y:51},45,0,0)
  const tower=g.defenses.find(t=>!t.team&&t.kind==='tower')
  const shot={u:tower,v:m,x:52,y:50,speed:30,damage:1000,life:m.life}
  g.shots.push(shot)
  const previews=new Map()
  assert.equal(lastHitHint(g,m,previews),false)
  assert.equal(lastHitHint(g,other,previews),true)
  const attackReach=g.attackReach
  g.attackReach=()=>{throw Error('Repeated a forecast from the same draw')}
  assert.equal(g.auxiliaryTarget('minion',u.range,1,previews),other)
  assert.equal(lastHitHint(g,other,previews),true)
  g.attackReach=attackReach
  assert.deepEqual(g.shots,[shot])
  shot.damage=0
  g.input.attackMode='minion'
  assert.equal(g.attackTarget(u.range),m)
  previews.clear()
  assert.equal(lastHitHint(g,m,previews),true)
})

function lane(id=152){
  const g=new Match(heroes.find(h=>h.id===id),{autoAttack:false}),u=g.player
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:50,y:50})
  const creep=(hp=40)=>Object.assign(g.add(1,'minion',{x:53,y:50},600,0,0),{
    hp,skin:'archer1',lane:2,reward:{gold:49,xp:40}
  })
  const m=creep()
  const guide=()=>lastHitGuide(g,g.attackReach(),new Map())
  const press=()=>{
    Object.assign(g.input,{attack:true,attackMode:'minion',attackPressed:true})
    g.tick(1/30)
    Object.assign(g.input,{attack:false,attackMode:null})
  }
  return {g,u,m,guide,press,creep}
}

test('a white bar during recovery counts down to the first tap that can queue a swing',()=>{
  for(const gate of ['next','busy']){
    const {g,u,m,press,guide}=lane()
    u[gate]=.7
    assert.ok(lastHitHint(g,m))
    assert.deepEqual(guide(),{wait:'0.6s'})
    u[gate]=.19
    assert.deepEqual(guide(),{wait:'0.1s'})
    press()
    assert.ok(!g.input.bufferedAttack)
    assert.deepEqual(guide(),{unit:m,gold:73})
    press()
    assert.equal(g.input.bufferedAttack.target,m)
    assert.equal(guide(),undefined)
    for(let i=0;i<24;i++)g.tick(1/30)
    assert.equal(m.hp,0)
    assert.equal(g.fx.find(f=>f.lastHit)?.text,'+73g')
  }
})

test('the exact buffer boundary never shows 0.0s or drops a valid tap due to clock rounding',()=>{
  for(const tick of [11,23,90,1755]){
    const {g,u,m,guide,press}=lane()
    g.time=tick/30
    u.next=(tick+1)/30+.15
    assert.equal(guide()?.unit,m)
    press()
    assert.equal(g.input.bufferedAttack?.target,m)
  }
})

test('a skill preview prevents early reservations but allows immediate minion taps and precision aiming',()=>{
  for(const key of ['aiming','preview','precision']){
    const {g,u,m,guide,press}=lane()
    g.input[key]=true
    u.next=.18
    if(key==='precision'){
      assert.equal(guide().unit,m)
      press()
      assert.equal(g.input.bufferedAttack.target,m)
    }else{
      assert.deepEqual(guide(),{wait:'0.2s'})
      press()
      assert.ok(!g.input.bufferedAttack)
      u.next=g.time+1/30
      assert.equal(guide().unit,m)
      press()
      assert.equal(u.attackAt,g.time)
    }
  }
})

test('a queued cast takes the first tick out of stun before a Last Hit tap can fire',()=>{
  for(const id of [142,169]){
    const {g,u,m,guide,press}=lane(id)
    u.stun=1/30
    u.ranks[1]=1
    assert.equal(guide()?.gold,73)
    assert.ok(requestSkill(g,1,{x:-1,y:0,distance:5}))
    const request=g.input.bufferedSkill
    assert.ok(request)
    assert.equal(guide()?.gold,undefined)
    assert.equal(g.input.bufferedSkill,request)
    press()
    assert.ok(u.cd[1]>g.time)
    assert.ok(!g.input.bufferedAttack)
    for(let i=0;i<24;i++)g.tick(1/30)
    assert.equal(m.hp,40)
    assert.ok(u.attackAt==null)
  }
})

test('releasing aim into a queue and canceling it update the helmet between ticks',()=>{
  const {g,u,m}=lane(142)
  g.settings.advanced=true
  u.stun=1/30
  u.ranks[1]=1
  const minion={dataset:{},style:{setProperty(){}},classList:{toggle(key,on){minion[key]=on}}}
  const draw=bindAttackHints(g,{minion,tower:{style:minion.style}},null,()=>{})
  const aim={x:-1,y:0,distance:5}
  g.input.preview=aim
  assert.equal(draw(0,0,new Map()).lastHit?.unit,m)
  assert.equal(minion.dataset.lastHit,'Last hit ready · 73 gold')
  g.input.preview=null
  assert.ok(requestSkill(g,1,aim))
  assert.ok(!draw(0,0,new Map()).lastHit)
  assert.equal(minion.empowered,false)
  assert.equal(minion.dataset.lastHit,undefined)
  assert.ok(cancelCastRequest(g,g.input.bufferedSkill))
  g.input.preview=aim
  assert.equal(draw(0,0,new Map()).lastHit?.unit,m)
  assert.equal(minion.empowered,true)
})

test('the helmet respects channels, protected targets, attacks during spin and dash reservations',()=>{
  const {g,u,m,guide}=lane()
  for(const [object,props] of [
    [g,{replay:true,botPlayer:true,winner:0}],[g.portal,{channel:{u}}],
    [u,{hp:0,stun:1,moonUntil:1,chargingAt:0,teleport:{},beam:1,mechSpin:{},hurricane:{},lightningDash:{}}],
    [m,{teleportGuards:1,invulnerable:1,untargetableUntil:1,x:85}]
  ])for(const [key,value] of Object.entries(props)){
    const old=object[key]
    object[key]=value
    assert.equal(guide(),undefined,key)
    object[key]=old
  }
  m.teleportGuards=1
  assert.equal(lastHitHint(g,m),false)
  m.teleportGuards=0
  Object.assign(u,{mechSpin:{},slam:1,silence:1})
  assert.equal(guide().unit,m)
  Object.assign(u,{mechSpin:null,slam:0,next:.18,chargeDash:{end:.2}})
  assert.equal(guide(),undefined)
  u.chargeDash.end=.16
  assert.equal(guide().unit,m)
})

test('no countdown to an allied kill, and the guide follows the surviving target or explicit hover',()=>{
  const {g,u,m,guide,creep}=lane()
  u.next=.7
  g.shots.push({u:g.bases[0],v:m,life:m.life,x:50,y:50,speed:30,damage:500})
  assert.equal(guide(),undefined)
  const other=creep(45)
  other.reward.gold=42
  u.next=.18
  assert.deepEqual(guide(),{unit:other,gold:63})
  assert.equal(g.auxiliaryTarget('minion'),other)
  g.input.hover=m
  assert.equal(guide(),undefined)
  assert.equal(g.shots.length,1)
})

test('gold quotes match solo, shared, roaming and early jungle payouts without granting anything',()=>{
  for(const [gear,shared,amount] of [
    [null,false,73],[null,true,63],['roam',false,18],['roam',true,12],['jungle',false,36],['jungle',true,0]
  ]){
    const {g,u,m,guide}=lane()
    if(gear)u[gear]={tier:1}
    if(shared)Object.assign(g.heroes[1],{x:m.x,y:m.y,roam:null,jungle:null})
    const before=u.gold
    assert.equal(guide().gold,amount)
    assert.equal(u.gold,before)
    g.hurt(u,m,1000)
    assert.equal(u.gold-before,amount)
  }
})

test('a moving barrage predicts only launched rounds and offers a stop for a stationary finish',()=>{
  for(const speed of [0,80,180])for(const moving of [true,false]){
    const {g,u,m,guide,press}=lane(112)
    u.barrage=true
    u.bonus.speed=speed
    const shot=barragePower(u)
    m.hp=shot*1.8
    if(moving)g.input.move.x=-1
    const contacts=laneContacts(g,u,m,3)
    const rounds=moving?1:lubanActions.strafe.releases.length
    assert.equal(contacts.at.length,rounds)
    assert.equal(lastHitDamage(g,m),rounds*shot)
    assert.equal(lastHitHint(g,m),!moving)
    const state=guide()
    assert.equal(state.stop===m,moving)
    assert.equal(state.gold,moving?undefined:73)
    assert.ok(u.barrage&&!g.input.bufferedAttack&&!g.shots.length)
    press()
    for(let i=0;i<40;i++)g.tick(1/30)
    assert.ok(Math.abs(m.hp-(moving?shot*.8:0))<1e-6)
    assert.equal(g.fx.some(f=>f.lastHit),!moving)
  }
})

test('the stop cue respects incoming shots, protection, charge expiry and single-round kills',()=>{
  const {g,u,m,guide}=lane(112)
  u.barrage=true
  g.input.move.y=1
  const shot=barragePower(u)
  m.hp=shot
  assert.equal(guide().gold,73)
  m.hp=shot+1
  assert.equal(guide().stop,m)
  g.shots.push({u:g.bases[0],v:m,life:m.life,x:43,y:50,speed:30,damage:500})
  assert.equal(guide(),undefined)
  g.shots.length=0
  m.teleportGuards=1
  assert.equal(guide(),undefined)
  m.teleportGuards=0
  m.hp=shot*3+1
  assert.equal(guide(),undefined)
  m.hp=shot*2
  u.next=.14
  u.barrageUntil=.1
  assert.equal(guide(),undefined)
  u.barrageUntil=.3
  assert.equal(guide().stop,m)
  g.input.move.y=0
  assert.equal(guide().gold,73)
  assert.ok(u.barrage&&m.hp===shot*2)
})

test('a player steering never shortens a bot or replay volley',()=>{
  const {g,u,m}=lane(112)
  const other=Object.assign(g.heroes[1],{hero:u.hero,barrage:true})
  u.barrage=true
  g.input.move.x=1
  assert.equal(laneContacts(g,u,m,3).at.length,1)
  assert.equal(laneContacts(g,other,m,3).at.length,3)
  for(const key of ['botPlayer','replay']){
    g[key]=true
    assert.equal(laneContacts(g,u,m,3).at.length,3)
    assert.equal(lastHitDamage(g,m),3*barragePower(u))
    g[key]=false
  }
})

test('last-hit readiness accounts for retreating before recovery but preserves the ready tick',()=>{
  for(const id of [166,109,169,112])for(const kind of ['ready','late','near','stop','toward','locked']){
    const {g,u,m,guide,press}=lane(id)
    m.x=u.x+g.attackReach()-(kind==='near' ? .65 : .01)
    u.next=kind==='ready'?1/30:5/30
    if(kind==='locked')u.walkFrom=4/30
    g.input.move.x=kind==='toward'?1:-1
    const start=u.x,hint=guide()
    const leave=kind==='late'||kind==='stop'
    assert.equal(hint?.stop===m,leave,id+' '+kind)
    assert.equal(hint?.gold,leave?undefined:73)
    assert.equal(u.x,start)
    if(kind==='stop'){
      g.input.move.x=0
      assert.equal(guide().unit,m)
    }
    press()
    for(let i=0;i<25;i++)g.tick(1/30)
    assert.equal(m.hp===0,kind!=='late',id+' '+kind)
  }
})

test('a wall that holds the player in reach preserves the queued last hit',()=>{
  const {g,u,m,guide,press}=lane(109)
  Object.assign(u,{x:51,y:43,next:5/30})
  Object.assign(m,{x:u.x+g.attackReach()-.08,y:u.y,revealed:1})
  g.input.move.x=-1
  assert.equal(guide()?.unit,m)
  press()
  for(let i=0;i<24;i++)g.tick(1/30)
  assert.equal(m.hp,0)
  assert.equal(g.fx.find(f=>f.lastHit)?.text,'+73g')
})

test('a recovering helmet counts down to the finishing shot an incoming bolt sets up',()=>{
  const {g,u,m,guide,press}=lane(169)
  u.next=.4
  m.hp=lastHitDamage(g,m)+40
  const bolt={u:g.bases[0],v:m,life:m.life,x:42,y:50,speed:30,damage:50}
  g.shots.push(bolt)
  assert.deepEqual(guide(),{wait:'0.3s'})
  bolt.done=true
  assert.equal(guide(),undefined)
  bolt.done=false
  m.teleportGuards=1
  assert.equal(guide(),undefined)
  m.teleportGuards=0
  for(let i=0;i<7;i++)g.tick(1/30)
  assert.ok(m.hp>lastHitDamage(g,m))
  assert.deepEqual(guide(),{unit:m,gold:73})
  press()
  assert.ok(g.input.bufferedAttack?.target===m)
  for(let i=0;i<22;i++)g.tick(1/30)
  assert.equal(g.fx.find(f=>f.lastHit)?.text,'+73g')
})

test('the helmet prices the lethal icicle on either side of the early jungle reward cutoff',()=>{
  for(const first of [true,false]){
    const {g,u,m,guide,press}=lane(152)
    m.stun=250 // Hold the caster still through both contacts.
    Object.assign(u,{jungle:{tier:1},hits:2})
    const {at}=laneContacts(g,u,m,3)
    assert.equal(at.length,3)
    g.time=240-(1+at[1])/30
    m.hp=lastHitDamage(g,m)*(first?.2:.5)
    const gold=first?36:73
    assert.deepEqual(guide(),{unit:m,gold})
    press()
    for(let i=0;i<at[1];i++)g.tick(1/30)
    assert.equal(g.time,240)
    assert.equal(g.fx.find(f=>f.lastHit)?.text,'+'+gold+'g')
  }
})

test('the jungle share changes between a projectile and its queued item hit, but not a pre-queue slam',()=>{
  for(const id of [169,110,114,537])for(const item of [1128,1534,1234]){
    const {g,u,m,guide,press}=lane(id)
    u.gold=5000
    assert.ok(purchase(u,indexOf(item)))
    u.jungle={tier:1}
    if(id===114)u.slam=245
    m.speed=0
    m.x=id===537?51:id===114?52.5:53
    const n=laneContacts(g,u,m,m.x-u.x).at[0]
    g.time=240-(n+2)/30
    const gold=id===114||id===537?36:73
    m.hp=lastHitDamage(g,m)-1
    const name=u.hero.name+' '+item
    assert.equal(guide()?.gold,gold,name)
    press()
    for(let i=0;i<n;i++)g.tick(1/30)
    assert.equal(m.hp>0,gold===73,name)
    g.tick(1/30)
    assert.equal(g.time,240)
    assert.equal(g.fx.find(f=>f.lastHit)?.text,'+'+gold+'g',name)
  }
})

test('recovery dims a doomed bar and counts down for the surviving soldier before a tap can queue',()=>{
  const {g,u,m,creep,guide,press}=lane(169)
  const other=creep(65)
  const ally=g.heroes.find(a=>a.team===0&&a.hero.id===142)
  Object.assign(ally,{x:49,y:50,weapons:new Set([1128])})
  u.next=.7
  g.hurt(ally,m,1)
  assert.ok(m.hp>0)
  assert.equal(lastHitHint(g,m),false)
  assert.equal(lastHitHint(g,other),true)
  assert.ok(g.auxiliaryTarget('minion')===other)
  assert.deepEqual(guide(),{wait:'0.6s'})
  g.input.hover=m
  assert.equal(guide(),undefined)
  g.input.hover=null
  press()
  assert.ok(!g.input.bufferedAttack)
  assert.equal(m.hp,0)
  assert.equal(other.hp,65)
})

test('the first tap out of a stun highlights and reserves the surviving minion',()=>{
  const {g,u,m,guide,creep,press}=lane()
  const other=creep(45)
  g.shots.push({u:g.bases[0],v:m,life:m.life,x:50,y:50,speed:30,damage:500})
  u.next=.1
  u.stun=2/30
  assert.equal(guide(),undefined)
  u.stun=1/30
  assert.equal(lastHitHint(g,m),false)
  assert.equal(guide()?.unit,other)
  assert.equal(g.auxiliaryTarget('minion',g.attackReach(),0),m)
  press()
  assert.equal(g.input.bufferedAttack?.target,other)
})
