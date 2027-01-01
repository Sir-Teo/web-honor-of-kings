import {linearFlight} from './flight-fixture.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {barAction} from '../web/bar-picker.js'
import {attackRisks,directAttackRisk,directAttackRisks,fireWarning} from '../web/attack-hints.js'
import {losesCover,provokesDefense} from '../web/tower-risk.js'
import {bowPreview} from '../web/bow-preview.js'
import {rideNimbus} from '../web/wukong.js'

function lane(id=166){
  const g=new Match(heroes.find(h=>h.id===id),{autoAttack:false,target:'absolute',advanced:true})
  g.bot=()=>{}
  g.wave=Infinity
  const u=g.player,h=g.heroes[5],d=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
  Object.assign(u,{x:50,y:50})
  Object.assign(h,{x:52,y:51,hp:4000,max:4000,revealed:5})
  Object.assign(d,{x:56,y:50})
  const cover=g.add(0,'minion',{x:54,y:48},4000,0,0)
  const m=g.add(1,'minion',{x:52.6,y:50},65,10,2)
  d.focus=cover
  const hints=()=>attackRisks(g,g.attackReach(),new Map())
  const hit=mode=>{
    Object.assign(g.input,{attack:true,attackMode:mode,attackPressed:true})
    g.tick(1/30)
    Object.assign(g.input,{attack:false,attackMode:null})
    for(let i=0;i<24;i++)g.tick(1/30)
    return d.focus===u
  }
  return {g,u,h,d,cover,m,hints,hit}
}

test('a defender right on the attack circle still warns of tower fire',()=>{
  const {g,u,h,d,cover,m,hit}=lane()
  u.x=10
  h.x=12.8
  h.y=u.y
  d.x=16
  cover.x=14
  m.hp=0
  assert.ok(h.x-u.x>u.range) // subtraction rounds up at this map position
  assert.ok(g.canTapAttack(h))
  assert.equal(directAttackRisk(g,h),'tower')
  assert.ok(losesCover(g,u,h)===d)
  h.x+=.001
  assert.equal(directAttackRisk(g,h),undefined)
  h.x=12.8
  assert.ok(hit('basic'))
})

test('the helmet and Attack warn independently and a manual attack can still provoke the defense',()=>{
  for(const mode of ['basic','minion'])for(const safe of [true,false]){
    const {h,m,hints,hit}=lane()
    if(safe)m.x=47.5
    assert.deepEqual(hints(),safe?{basic:'tower'}:{basic:'tower',minion:'tower'})
    assert.equal(hit(mode),mode==='basic'||!safe)
    assert.equal(h.hp<h.max,mode==='basic'||!safe)
    if(mode==='minion')assert.equal(m.hp,0)
  }
})

test('a fresh press can switch off a safe follow-up without changing the held target during the preview',()=>{
  const {g,m,hints,hit}=lane()
  m.x=47.5
  g.settings.autoAttack=true
  const pin=g.input.autoTarget={target:m,life:m.life}
  g.input.attack=true
  g.input.attackMode='basic'
  assert.equal(hints(),undefined)
  g.input.attack=false
  g.input.attackMode=null
  assert.deepEqual(hints(),{basic:'tower'})
  assert.equal(g.input.autoTarget,pin)
  assert.ok(hit('basic'))
})

test('overlapping tower and crystal ranges identify both sources before a single splash redirects them',()=>{
  const {g,u,d,cover,hints,hit}=lane()
  const base=Object.assign(g.bases[1],{x:d.x+1,y:d.y,focus:cover})
  const both={basic:'tower and crystal',minion:'tower and crystal'}
  assert.deepEqual(hints(),both)
  g.defenses.reverse()
  assert.deepEqual(hints(),both)
  d.stun=1
  assert.deepEqual(hints(),{basic:'crystal',minion:'crystal'})
  d.stun=0
  assert.ok(hit('minion'))
  assert.equal(base.focus,u)
})

test('do not mark hidden, protected or out-of-range defenders, even on the next input tick',()=>{
  const {g,u,h,d,cover,m,hints}=lane()
  const normal=hints()
  for(const [subject,patch] of [
    [g,{botPlayer:true,replay:true,winner:1}],[g.settings,{shotWarnings:false}],
    [g.input,{aiming:true,preview:{},movePreview:{},cancel:true,bufferedAttack:{}}],
    [u,{hp:0,stun:1,moonUntil:1,next:.19,busy:.2,recall:2,teleport:{},x:40}],
    [h,{teleportGuards:1,immune:2,invulnerable:2,untargetableUntil:2,hp:0,x:46}],
    [d,{hp:0,focus:g.heroes[1],stun:2}],[cover,{hp:0,x:17}]
  ])for(const [key,value] of Object.entries(patch)){
    const old=subject[key]
    subject[key]=value
    assert.equal(hints(),undefined,key)
    subject[key]=old
  }
  g.practice={guard:new Set([h])}
  assert.equal(hints(),undefined)
  g.practice=null
  Object.assign(h,{revealed:0,hiddenUntil:.02})
  assert.equal(hints(),undefined)
  h.hiddenUntil=0
  assert.deepEqual(hints(),normal)
  assert.ok(g.lockTarget(m))
  assert.equal(provokesDefense(g,u,m,d),h)
  g.settings.advanced=false
  assert.deepEqual(hints(),{basic:'tower'})
})

test('a shielded defender still redirects a tower, and hiding shot warnings does not change the attack',()=>{
  const {g,u,m,h,hints,hit}=lane()
  Object.assign(h,{shield:4000,shieldUntil:4})
  assert.equal(hints().minion,'tower')
  g.settings.shotWarnings=false
  assert.equal(hints(),undefined)
  assert.ok(!g.canAutoAttack(u,m))
  assert.ok(hit('minion'))
  assert.equal(h.hp,h.max)
})

test('the incoming attack is forecast with its actual launch buffs without advancing any counters',()=>{
  for(const ending of [.16,.25]){
    const {g,u,h,hints,hit}=lane(169)
    h.y=53
    Object.assign(u,{next:.18,chastise:3,chastiseUntil:2,multi:ending})
    const seed=g.seed,crit=u.critCharge
    const expected=ending>.2
    for(let i=0;i<3;i++){
      const risk=hints()
      assert.ok(risk.basic)
      assert.equal(!!risk.tower,expected)
      assert.equal(!!risk.minion,expected)
    }
    assert.equal(g.seed,seed)
    assert.equal(u.critCharge,crit)
    assert.equal(u.chastise,3)
    assert.equal(g.shots.length,0)
    assert.equal(hit('tower'),expected)
  }
})

test('forecast the contact position of a lunge and both sides of the firing circle',()=>{
  for(const to of [52,55]){
    const {g,u,h,d,hints,hit}=lane()
    Object.assign(d,{x:60,y:50})
    Object.assign(h,{x:to,y:50})
    u.charge=2
    assert.ok(g.lockHero(h))
    assert.equal(!!hints()?.basic,to===55)
    assert.equal(hit('basic'),to===55)
  }
})

test('physical immunity can still draw fire from a magical pierce or a chain bounce',()=>{
  for(const id of [110,169]){
    const {g,u,m,h,d,hints,hit}=lane(id)
    Object.assign(h,{x:54,y:50,immune:5})
    if(id===169)Object.assign(u,{weapons:new Set([1135]),sparks:2})
    assert.equal(losesCover(g,u,m),d)
    assert.equal(hints().minion,'tower')
    assert.ok(hit('minion'))
  }
})

test('a moving Suppressive Fire burst can cross either side of the tower perimeter before impact',()=>{
  for(const direction of [-1,1]){
    const {g,u,d,h,hints}=lane(112)
    Object.assign(h,{x:55,y:50})
    u.barrage=true
    d.x=u.x+d.range+.2*direction
    g.input.move.x=direction
    const risk=hints()
    assert.equal(risk?.basic,direction>0?'tower':undefined)
    assert.equal(u.x,50)
    assert.ok(u.barrage)
    g.attack(u,h)
    for(let i=0;i<5;i++)g.tick(1/30)
    assert.ok(h.hp<h.max)
    assert.equal(d.focus===u,direction>0)
  }
})

function perimeter(id,heading,offset,delay=0,bonus={}){
  const state=lane(id)
  const {g,u,d,h,hints}=state
  // Freeze ordinary target acquisition. A hit on the defender is the
  // only way to pull the tower off the covering minion in this test.
  g.defend=()=>{}
  Object.assign(u,{next:delay},bonus)
  Object.assign(h,{x:u.x+Math.min(6,g.attackReach()-1),y:u.y})
  d.x=u.x+d.range+heading*offset
  g.input.move.x=heading
  assert.ok(g.lockHero(h))
  function attack(){
    Object.assign(g.input,{attack:true,attackMode:'basic',attackPressed:true})
    g.tick(1/30)
    Object.assign(g.input,{attack:false,attackMode:null})
    const queued=g.input.bufferedAttack?!!hints()?.basic:null
    for(let i=0;i<30;i++)g.tick(1/30)
    assert.ok(h.hp<h.max)
    return {queued,drew:d.focus===u}
  }
  return {...state,attack}
}

test('tower warnings use the firing step and movement between release and impact for the full roster',()=>{
  for(const hero of heroes)for(const heading of [-1,1])for(const delay of [0,.16]){
    const {g,u,hints,attack}=perimeter(hero.id,heading,.29,delay)
    // Check the guaranteed branch here. The random bolt is tested below.
    if(hero.id===174)u.nextBolt=3
    const before=[u.x,u.y,g.seed,g.input.lock,u.attackAt,u.swingMotion]
    const predicted=!!hints()?.basic
    assert.deepEqual([u.x,u.y,g.seed,g.input.lock,u.attackAt,u.swingMotion],before)
    const {queued,drew}=attack(),name=[hero.name,heading,delay].join(' ')
    assert.equal(predicted,drew,name)
    assert.equal(queued,delay?drew:null,name)
  }
})

test('the moving archer crosses the perimeter after the 200 ms release',()=>{
  for(const heading of [-1,1])for(const offset of [.7,1.1]){
    const {u,hints,attack}=perimeter(169,heading,offset)
    const expected=heading>0?offset<1:offset>1
    assert.equal(!!hints()?.basic,expected)
    assert.equal(attack().drew,expected)
    assert.equal(u.attackAt,1/30)
  }
})

test('the Dryad warning covers either bolt schedule without revealing or advancing the roll',()=>{
  for(const heading of [-1,1])for(const double of [false,true]){
    const {g,u,h,hints,attack}=perimeter(174,heading,.7)
    let rolls=0
    g.sample=()=>{rolls++;return double}
    const original=u.nextBolt
    assert.equal(hints().basic,'tower')
    assert.equal(fireWarning(g,directAttackRisk(g,h)),'May draw tower fire')
    assert.equal(rolls,0)
    assert.equal(u.nextBolt,original)
    assert.equal(attack().drew,heading>0?!double:double)
    assert.ok(rolls>0)
  }
})

test('a released Last Hit keeps its own warning until the attack, cancellation or loss of sight',()=>{
  const {g,u,h,m,hints}=lane()
  u.next=.16
  assert.ok(g.lockHero(h))
  Object.assign(g.input,{attack:true,attackMode:'minion',attackPressed:true})
  g.tick(1/30)
  Object.assign(g.input,{attack:false,attackMode:null,hover:h})
  const pending=g.input.bufferedAttack
  assert.equal(pending.target,m)
  assert.deepEqual(hints(),{minion:'tower'})
  for(const [subject,key,value] of [[g.input,'aiming',true],[g.input,'bufferedSkill',{}],
    [g.settings,'shotWarnings',false],[h,'invulnerable',1],[m,'life',m.life+1]]){
    const saved=subject[key]
    subject[key]=value
    assert.equal(hints(),undefined,key)
    subject[key]=saved
  }
  h.revealed=0
  h.hiddenUntil=2
  assert.equal(hints(),undefined)
  assert.equal(g.input.bufferedAttack,pending)
  assert.equal(g.input.lock.target,h)
  h.hiddenUntil=0
  g.input.hover=null
  assert.deepEqual(hints(),{minion:'tower'})
  for(let i=0;i<4;i++)g.tick(1/30)
  assert.equal(hints(),undefined)
  assert.equal(u.lastStrike.target,m)
})

test('chase while moving holds the last step only if the attack button is still down',()=>{
  for(const held of [false,true]){
    const {g,u,d,hints}=perimeter(166,1,.2,2/30)
    Object.assign(g.settings,{chaseWhenMove:true,chase:'long'})
    Object.assign(g.input,{attack:true,attackMode:'basic',attackPressed:true})
    g.tick(1/30)
    assert.ok(g.input.bufferedAttack)
    if(!held)Object.assign(g.input,{attack:false,attackMode:null})
    assert.equal(!!hints()?.basic,!held)
    g.tick(1/30)
    assert.equal(u.attackAt,2/30)
    Object.assign(g.input,{attack:false,attackMode:null})
    for(let i=0;i<16;i++)g.tick(1/30)
    assert.equal(d.focus===u,!held)
  }
})

test('a bar slide forecasts the new enemy without replacing a safe or risky reservation until release',()=>{
  for(const danger of [true,false])for(const delay of [0,.15]){
    const {g,u,h,d,hints}=lane(169)
    g.settings.tapHealthBars=true
    g.defend=()=>{}
    const safe=Object.assign(g.heroes[6],{x:44,y:50,revealed:5})
    const [first,selected]=danger?[safe,h]:[h,safe]
    u.next=delay
    assert.ok(g.tapLock(first,'bar'))
    assert.equal(hints()?.basic,danger?undefined:'tower')
    const {lock,bufferedAttack}=g.input
    assert.ok(g.canTapAttack(selected))
    const action=barAction(g,selected,true)
    assert.equal(action.text,danger?(delay?'Queue · Tower risk':'Attack · Tower risk'):
      (delay?'Queue attack':'Attack on release'))
    assert.equal(!!action.warning,danger)
    assert.equal(g.input.lock,lock)
    assert.equal(g.input.bufferedAttack,bufferedAttack)
    assert.ok(g.tapLock(selected,'bar'))
    let hit
    for(let i=0;i<25;i++){
      g.tick(1/30)
      hit??=u.lastStrike?.target
    }
    assert.ok(hit===selected)
    assert.equal(d.focus===u,danger)
  }
})

test('the bar picker keeps timing and incoming shot warnings independent',()=>{
  const {g,u,h,d,cover}=lane(169)
  Object.assign(g.bases[1],{x:d.x+1,y:d.y,focus:cover})
  assert.equal(barAction(g,h,true).text,'Attack · Tower + crystal risk')
  d.stun=1
  g.settings.attackTiming=false
  assert.deepEqual(barAction(g,h,true),{text:'Crystal risk',warning:true})
  g.settings.shotWarnings=false
  assert.equal(barAction(g,h,true).text,'Release to lock')
  g.settings.attackTiming=true
  assert.equal(barAction(g,h,true).text,'Attack on release')
  g.settings.shotWarnings=true
  u.next=.25
  assert.equal(barAction(g,h,g.canTapAttack(h)).text,'Lock only · Recovering')
  u.next=0
  u.stun=.25
  assert.equal(barAction(g,h,g.canTapAttack(h)).text,'Lock only')
})

test('a queued bar choice checks movement before the shot and after the exported release frame',()=>{
  for(const heading of [-1,1])for(const delay of [0,.16])for(const offset of [.7,1.1,1.6]){
    const {g,u,h,d}=perimeter(169,heading,offset,delay)
    g.settings.tapHealthBars=true
    g.lockTarget(null)
    const before=[u.x,u.y,g.seed,g.input.lock,g.input.bufferedAttack]
    const risk=directAttackRisk(g,h)
    assert.deepEqual([u.x,u.y,g.seed,g.input.lock,g.input.bufferedAttack],before)
    assert.ok(g.tapLock(h,'bar'))
    for(let i=0;i<30;i++)g.tick(1/30)
    assert.ok(h.hp<h.max)
    assert.equal(risk,d.focus===u?'tower':undefined,[heading,delay,offset].join(' '))
  }
})

test('a portrait or bar tap takes the firing step unless Attack is also held while chasing',()=>{
  for(const [id,offset] of [[166,.02],[169,.82],[112,.46]]){
    for(const heading of [-1,1])for(const held of [false,true])for(const source of ['portrait','bar']){
      const {g,u,h,d,hints}=perimeter(id,heading,offset)
      Object.assign(g.settings,{portraits:true,tapHealthBars:true,chaseWhenMove:true,chase:'long'})
      g.lockTarget(null)
      if(held)Object.assign(g.input,{attack:true,attackMode:'basic'})
      const danger=heading>0?!held:held
      const risk=source==='bar'?barAction(g,h,g.canTapAttack(h)).warning:directAttackRisks(g,[h],new Set())?.[0]
      assert.equal(!!risk,danger,[id,heading,held,source].join(' '))
      assert.ok(g.tapLock(h,source))
      assert.equal(!!hints()?.basic,danger)
      g.tick(1/30)
      Object.assign(g.input,{attack:false,attackMode:null})
      for(let i=0;i<30;i++)g.tick(1/30)
      assert.ok(h.hp<h.max)
      assert.equal(d.focus===u,danger)
    }
  }
})

test('five portrait choices share the painted sight pass and keep separate cover warnings',()=>{
  const {g,h,d,cover}=lane(169)
  const [safe,hidden,immune,shielded]=g.heroes.slice(6)
  for(const e of [safe,hidden,immune,shielded])Object.assign(e,{x:53,y:50,revealed:10})
  safe.x=44
  immune.immune=2
  Object.assign(shielded,{shield:4000,shieldUntil:2})
  const fog=new Set([hidden])
  g.concealed=()=>assert.fail('recomputed vision for a painted portrait')
  const choices=[safe,h,hidden,immune,shielded]
  assert.deepEqual(directAttackRisks(g,choices,fog),{1:'tower',4:'tower'})
  Object.assign(g.bases[1],{x:d.x,y:d.y,focus:cover})
  assert.deepEqual(directAttackRisks(g,choices.reverse(),fog),{0:'tower and crystal',3:'tower and crystal'})
  d.stun=2
  assert.deepEqual(directAttackRisks(g,[shielded,safe],fog),{0:'crystal'})
  g.settings.shotWarnings=false
  assert.equal(directAttackRisks(g,choices,fog),undefined)
})

test('the portrait warning follows the selected shot through release without changing the saved target',()=>{
  for(const danger of [false,true])for(const delay of [0,.15]){
    const {g,h,d,u}=lane(169)
    g.defend=()=>{}
    const safe=Object.assign(g.heroes[6],{x:44,y:50,revealed:10})
    const targets=[safe,h]
    const selected=targets[Number(danger)]
    u.next=delay
    assert.ok(g.tapPortrait(targets[Number(!danger)]))
    const {lock,bufferedAttack}=g.input
    assert.equal(fireWarning(g,directAttackRisks(g,[selected],new Set())?.[0]),danger?'Draws tower fire':undefined)
    assert.equal(g.input.lock,lock)
    assert.equal(g.input.bufferedAttack,bufferedAttack)
    assert.ok(g.tapPortrait(selected))
    for(let i=0;i<25;i++)g.tick(1/30)
    assert.equal(d.focus===u,danger)
    assert.ok(selected.hp<selected.max)
  }
})

test('precision lift restores chase movement for the firing step, including during retreat',()=>{
  for(const [id,edge] of [[166,.02],[169,.82],[112,.46],[174,.5]]){
    for(const heading of [-1,1])for(const chaseWhenMove of [true,false])for(const delay of [0,.15]){
      for(const offset of [edge,edge+.12]){
        const {g,u,h,d,hints}=perimeter(id,heading,offset,delay)
        if(id===174)u.nextBolt=3
        Object.assign(g.settings,{chaseWhenMove,chase:'long',preciseAttack:'precise',precisionCast:'lift'})
        g.lockTarget(null)
        const wheel=g.input.precision={target:h,life:h.life,pending:false}
        const risk=hints()?.basic
        assert.equal(g.input.precision,wheel)
        assert.equal(g.input.lock,null)
        g.input.precision=null
        assert.ok(g.lockTarget(h))
        Object.assign(g.input,{attack:true,attackMode:'basic',attackPressed:true,tapReleased:true})
        g.tick(1/30,{target:h,life:h.life,lock:g.input.lock})
        Object.assign(g.input,{attack:false,attackMode:null})
        for(let i=0;i<30;i++)g.tick(1/30)
        assert.ok(h.hp<h.max)
        assert.equal(risk,d.focus===u?'tower':undefined,[id,heading,chaseWhenMove,delay,offset].join(' '))
      }
    }
  }
})

test('a Tap opening warns for the original target until the first sample',()=>{
  const {g,h,hints}=lane(169)
  const safe=Object.assign(g.heroes[6],{x:44,y:50,revealed:5})
  assert.ok(g.lockHero(h))
  const wheel=g.input.precision={target:safe,life:safe.life,opening:true}
  assert.equal(hints()?.basic,'tower')
  wheel.opening=false
  assert.equal(hints()?.basic,undefined)
  assert.ok(g.lockHero(safe))
  Object.assign(wheel,{target:h,life:h.life,opening:true})
  assert.equal(hints()?.basic,undefined)
  wheel.opening=false
  assert.equal(hints()?.basic,'tower')
})

test('Attack and Last Hit on the same minion can land on opposite sides of tower range',()=>{
  for(const mode of ['basic','minion'])for(const heading of [-1,1]){
    const {g,u,h,m,d,hints}=perimeter(166,heading,.02)
    Object.assign(g.settings,{chaseWhenMove:true,chase:'long'})
    g.lockTarget(null)
    g.input.precision={target:m,life:m.life,pending:false}
    const risk=hints()
    assert.deepEqual(risk,heading>0?{minion:'tower'}:{basic:'tower'})
    let direct
    if(mode==='basic'){
      g.input.precision=null
      g.lockTarget(m)
      direct={target:m,life:m.life,lock:g.input.lock}
    }
    Object.assign(g.input,{attack:true,attackMode:mode,attackPressed:true,tapReleased:true})
    g.tick(1/30,direct)
    Object.assign(g.input,{attack:false,attackMode:null})
    for(let i=0;i<20;i++)g.tick(1/30)
    assert.ok(h.hp<h.max)
    assert.equal(d.focus===u,!!risk[mode])
  }
})

// Put the defender on the far side of a covered tower. At the time
// of the press, positive headings are inside and negative are outside.
function crossing(id,heading,margin,ticks=1,distance=5.5,speed=4.5){
  const state=lane(id),{g,u,h,d,cover}=state
  const dt=1/30,x=u.x+distance
  g.settings.leadAim=true
  g.defend=()=>{}
  u.y=h.y=d.y=48
  h.x=x-heading*speed/10
  d.x=x-d.range+heading*margin
  Object.assign(cover,{x:d.x,y:d.y,speed:0})
  g.walkSpeed=()=>speed
  g.bot=e=>{if(e===h)g.walk(h,{x:heading,y:0},dt)}
  for(let i=0;i<3;i++)g.tick(dt)
  assert.ok(h.observed.speed)
  u.next=g.time+ticks*dt
  const fire=()=>{
    assert.ok(g.tapPortrait(h))
    const cue=state.hints()?.basic
    for(let i=0;i<48;i++)g.tick(dt)
    return {cue,drew:d.focus===u,hit:h.hp<h.max}
  }
  return {...state,fire}
}

test('a moving defender can enter or leave tower range during a homing shot, even on an immediate tap',()=>{
  for(const id of [106,109,112,118,142,152,169,174,184])for(const heading of [1,-1])for(const ticks of [1,5]){
    const {g,u,h,fire}=crossing(id,heading,.4,ticks,id===109?5.25:5.5)
    if(id===174)u.nextBolt=3
    const before=[g.seed,h.x,h.y,{...h.observed},u.nextBolt,u.hits]
    g.settings.leadAim=false
    assert.equal(directAttackRisk(g,h),heading===1?'tower':undefined)
    g.settings.leadAim=true
    const expected=heading===-1?'tower':undefined
    assert.equal(directAttackRisk(g,h),expected)
    assert.equal(!!barAction(g,h,true).warning,!!expected)
    assert.deepEqual([g.seed,h.x,h.y,h.observed,u.nextBolt,u.hits],before)
    assert.deepEqual(fire(),{cue:expected,hit:true,drew:!!expected},[id,heading,ticks].join('/'))
  }
})

test('the impact check follows both sides of the perimeter up to the exported contact tick',()=>{
  // The shot takes longer to catch a fleeing hero and reaches an
  // approaching one earlier. Both change which side of the rim wins.
  for(const [heading,margin,expected] of [[1,3.5,false],[-1,2.7,false],[-1,1.8,true]]){
    const {g,h,fire}=crossing(106,heading,margin)
    assert.equal(!!directAttackRisk(g,h),expected)
    assert.deepEqual(fire(),{cue:expected?'tower':undefined,hit:true,drew:expected})
  }
})

test('a reservation lost before windup and a melee miss at contact cannot draw fire',()=>{
  for(const [id,distance,started] of [[169,7.9,false],[166,1.73,true]]){
    const {g,u,h,d,cover,fire}=crossing(id,1,5,5,distance,id===166?7:4.5)
    d.x=cover.x=u.x+4
    assert.ok(g.canTapAttack(h))
    assert.equal(directAttackRisk(g,h),undefined)
    assert.deepEqual(fire(),{cue:undefined,hit:false,drew:false})
    assert.equal(u.attackAt!=null,started)
  }
})

test('portrait projections use painted sight and discard stale steps without exposing hidden heroes',()=>{
  const {g,h}=crossing(169,-1,.4,5)
  g.concealed=()=>assert.fail('rechecked a painted sight pass')
  const risk=hidden=>directAttackRisks(g,[h],new Set(hidden))
  assert.deepEqual(risk([]),{0:'tower'})
  assert.equal(risk([h]),undefined)
  h.observed.at-=.2
  assert.equal(risk([]),undefined)
})

test('a swept feather and a steering lightning bolt check the tower on their own arrival tick',()=>{
  for(const [id,margin] of [[110,1.6],[537,2.3]]){
    const {g,h,fire}=crossing(id,1,margin)
    assert.equal(directAttackRisk(g,h),undefined)
    assert.deepEqual(fire(),{cue:undefined,hit:true,drew:false})
  }
})

test('a delayed hand can draw fire after the first projectile lands outside the circle',()=>{
  for(const [id,margin] of [[174,.85],[152,1.45]]){
    const {g,u,h,d,cover}=crossing(id,-1,margin)
    if(id===174)u.nextBolt=3
    else u.hits=2
    assert.equal(directAttackRisk(g,h),'tower')
    assert.ok(g.tapPortrait(h))
    for(let i=0;i<24&&h.hp===h.max;i++)g.tick(1/30)
    assert.ok(h.hp<h.max)
    assert.equal(d.focus,cover)
    for(let i=0;i<12;i++)g.tick(1/30)
    assert.equal(d.focus,u)
  }
})

test('idle attacks and attack-move preserve cover against a closing defender even with the HUD off',()=>{
  for(const mode of ['idle','move','tap','chase'])for(const kind of ['tower','base']){
    const {g,u,h,d,cover}=crossing(169,-1,1.3)
    const defense=kind==='tower'?d:Object.assign(g.bases[1],{x:d.x,y:d.y,focus:cover})
    if(defense!==d)d.hp=0
    const direct=mode==='tap'||mode==='chase'
    g.settings.shotWarnings=false
    g.settings.autoAttack=mode==='idle'
    assert.ok(g.lockHero(h))
    assert.equal(losesCover(g,u,h),defense)
    assert.notEqual(g.attackMoveScan().target,h)
    if(mode==='move')g.order({x:48,y:48},null,false,true)
    if(mode==='chase')g.order(null,h)
    if(mode==='tap')Object.assign(g.input,{attack:true,attackMode:'basic',attackPressed:true})
    g.tick(1/30)
    assert.equal(u.lastStrike?.target===h,direct,mode)
    Object.assign(g.input,{attack:false,attackMode:null,order:null})
    g.settings.autoAttack=false
    for(let i=0;i<30;i++)g.tick(1/30)
    assert.equal(defense.focus===u,direct,mode)
  }
})

test('automatic shots stay conservative on a potential stop but still fire outside the tower',()=>{
  for(const [dir,margin,lead,safe] of [[1,.4,true,false],[-1,3.5,true,true],[-1,.4,false,true]]){
    const {g,u,h}=crossing(169,dir,margin)
    g.settings.leadAim=lead
    g.settings.autoAttack=true
    assert.ok(g.lockHero(h))
    assert.equal(g.canAutoAttack(u,h),safe)
    g.tick(1/30)
    assert.equal(u.lastStrike?.target===h,safe)
  }
})

// The soldier is the only intended target. The defender can cross
// either the line of fire or the edge of the defense before contact.
function bystander(id,edge,y,n=1,item=0){
  const scene=lane(id),{g,u,h,d,cover,m}=scene
  g.defend=()=>{}
  Object.assign(u,{x:46,y:50,barrage:true,baseSpeed:0,next:n/30,nextShop:Infinity})
  if(item===1135)Object.assign(u,{weapons:new Set([item]),sparks:2})
  else if(item===13310)Object.assign(u,{weapons:new Set([item]),master:{scar:true,until:5}})
  else if(id===109)Object.assign(u,{sunpool:true,daybreakUntil:5})
  Object.assign(m,{x:50,y:50,speed:0,hp:2000,max:2000})
  Object.assign(h,{x:50,y,hero:heroes.find(e=>e.id===167),nextShop:Infinity})
  Object.assign(d,{x:edge-d.range,y:50})
  Object.assign(cover,{x:d.x,y:49,speed:0})
  function fire(onTick){
    Object.assign(g.input,{attack:true,attackMode:'minion',attackPressed:true})
    g.tick(1/30)
    Object.assign(g.input,{attack:false,attackMode:null})
    let at
    for(let k=2;k<=45;k++){
      g.tick(1/30)
      onTick?.(k)
      if(!at&&h.hp<h.max)at=k
    }
    return {at,drew:d.focus===u}
  }
  return {...scene,fire}
}

test('Last Hit and direct taps check a Nimbus crossing on the actual piercing or Sunpool contact tick',()=>{
  for(const lead of [false,true])for(const [id,n,edge,elapsed,y,at,drew] of [
    [110,1,52,.35,52,11,true],[110,1,49,.35,52,11,false],[110,1,52,.5,50,undefined,false],
    [112,1,52,0,52,22,true],[112,5,55,.5,54,11,true],[112,5,55,.5,52,undefined,false],
    [109,1,55,.35,56,14,true],[109,1,52,.35,48,undefined,false]
  ]){
    const {g,u,h,m,hints,fire}=bystander(id,edge,y,n)
    h.recall=6
    linearFlight(h,.65-elapsed)
    g.settings.leadAim=lead
    const expected=drew?'tower':undefined
    const state=()=>structuredClone([h.x,h.y,h.nimbus,h.hp,u.barrage,u.next,g.seed,g.input.lock,g.queue.length])
    const before=state()
    assert.equal(hints()?.minion,expected)
    assert.equal(directAttackRisk(g,m),expected)
    assert.equal(directAttackRisks(g,[m],new Set([h])),undefined)
    assert.deepEqual(state(),before)
    g.settings.shotWarnings=false
    assert.equal(g.canAutoAttack(u,m),!drew)
    assert.deepEqual(fire(),{at,drew})
  }
})

test('a walking bystander can draw fire on a queued Strafe or dodge a feather by continuing to walk',()=>{
  for(const [id,y,at] of [[112,53,24],[110,50,undefined]]){
    const {g,u,h,m,hints,fire}=bystander(id,50.5,y,5)
    h.observed={x:h.x,y:h.y,at:g.time,life:h.life,dx:0,dy:-1,speed:4.5}
    g.walkSpeed=()=>4.5
    g.bot=e=>{if(e===h)g.walk(h,{x:0,y:-1},1/30)}
    g.settings.leadAim=false
    assert.equal(!!hints()?.minion,!at)
    g.settings.leadAim=true
    assert.equal(!!hints()?.minion,!!at)
    assert.ok(!g.canAutoAttack(u,m))
    assert.deepEqual(fire(),{at,drew:!!at})
  }
})

test('an idle Sunpool shot samples the same Nimbus step as a manual preview between ticks',()=>{
  for(const lead of [false,true])for(const y of [52,56])for(const elapsed of [.35,.65]){
    const {g,u,h,m}=bystander(109,55,y)
    h.recall=6
    linearFlight(h,.65-elapsed)
    g.settings.leadAim=lead
    g.settings.autoAttack=true
    assert.ok(g.lockTarget(m))
    const safe=elapsed===.65
    assert.equal(g.canAutoAttack(u,m),safe)
    g.tick(1/30)
    assert.equal(u.lastStrike?.target===m,safe)
  }
})

test('Frostscar and Spark check nearby defenders when the weapon actually triggers',()=>{
  for(const item of [1135,13310])for(const [heading,y] of [[1,item===1135?54:52],[-1,item===1135?56:54]]){
    const {g,u,h,m,hints,fire}=bystander(109,55,y,1,item)
    h.observed={x:h.x,y:h.y,at:0,life:h.life,dx:0,dy:heading,speed:4.5}
    g.walkSpeed=()=>4.5
    g.bot=e=>{if(e===h)g.walk(h,{x:0,y:heading},1/30)}
    g.settings.leadAim=true
    const drew=heading<0
    assert.equal(!!hints()?.minion,drew)
    assert.equal(!!directAttackRisk(g,m),drew)
    assert.equal(directAttackRisks(g,[m],new Set([h])),undefined)
    if(item===1135)assert.equal(u.sparks,2)
    else assert.equal(u.master.until,5)
    // The arrow hits on tick 14. Only Spark has a four-tick trip to the runner.
    assert.deepEqual(fire(),{at:drew?(item===1135?18:14):undefined,drew})
  }
})

test('a rider crossing Spark range can provoke a tower even with walking lead disabled',()=>{
  const {g,u,h,m,hints,fire}=bystander(109,55,56,1,1135)
  h.recall=6
  assert.ok(rideNimbus(h,-.35))
  g.settings.leadAim=false
  assert.equal(hints()?.minion,'tower')
  assert.equal(directAttackRisks(g,[m],new Set([h])),undefined)
  assert.ok(!g.canAutoAttack(u,m))
  assert.deepEqual(fire(),{at:19,drew:true})
})

test('Spark can reach a moving defender on a second hop through a soldier',()=>{
  const {g,h,d,m,hints,fire}=bystander(109,55,60,1,1135)
  Object.assign(d,{x:53,y:53})
  g.add(1,'minion',{x:50,y:54},2000,0,0).speed=0
  h.observed={x:h.x,y:h.y,at:0,life:h.life,dx:0,dy:-1,speed:4.5}
  g.walkSpeed=()=>4.5
  g.bot=e=>{if(e===h)g.walk(h,{x:0,y:-1},1/30)}
  g.settings.leadAim=false
  assert.equal(hints()?.minion,undefined)
  g.settings.leadAim=true
  assert.equal(hints()?.minion,'tower')
  assert.equal(directAttackRisk(g,m),'tower')
  // Four units to the soldier, then four more ticks to reach the runner.
  assert.deepEqual(fire(),{at:22,drew:true})
})

test('Volley checks the sector at release and follows a separate flight path for each copy',()=>{
  for(const lead of [false,true])for(const [n,elapsed,picked,at] of [
    [1,0,true,14],[1,.35,true,undefined],[5,.65,false,undefined]
  ]){
    const {g,u,h,m,hints,fire}=bystander(169,55,n===5?48:54,n)
    Object.assign(u,{multi:5,chastise:3,chastiseUntil:5})
    h.recall=6
    linearFlight(h,.65-elapsed)
    g.settings.leadAim=lead
    assert.equal(!!bowPreview(g,u,m)?.targets.includes(h),picked)
    assert.equal(!!hints()?.minion,!!at)
    assert.equal(!!directAttackRisk(g,m),!!at)
    assert.equal(directAttackRisks(g,[m],new Set([h])),undefined)
    assert.equal(g.canAutoAttack(u,m),!at)
    const result=fire(k=>{
      if(k===n+1)assert.equal(u.lastStrike.volley.some(lock=>lock.v===h),picked)
    })
    assert.deepEqual(result,{at,drew:!!at})
  }
})

test('a Volley copy can hit a defender stepping into cover after the main arrow lands',()=>{
  const {g,u,h,m,hints,fire}=bystander(169,50.5,54)
  Object.assign(u,{multi:5,chastise:3,chastiseUntil:5})
  h.observed={x:h.x,y:h.y,at:0,life:h.life,dx:0,dy:-1,speed:4.5}
  g.walkSpeed=()=>4.5
  g.bot=e=>{if(e===h)g.walk(h,{x:0,y:-1},1/30)}
  g.settings.leadAim=false
  assert.equal(hints()?.minion,undefined)
  g.settings.leadAim=true
  assert.equal(hints()?.minion,'tower')
  assert.ok(!g.canAutoAttack(u,m))
  assert.deepEqual(fire(),{at:12,drew:true})
})

test('the Volley ring and tower warning agree when a primary earns the third stack on the queued tick',()=>{
  for(const [distance,ready] of [[6.6,true],[6.61,false]]){
    const {g,u,h,m,hints,fire}=bystander(169,55,52)
    Object.assign(u,{baseSpeed:200,multi:5,chastise:2,chastiseUntil:5,next:0})
    m.x=u.x+distance
    g.attack(u,m)
    for(let i=0;i<6;i++)g.tick(1/30)
    assert.equal(!!bowPreview(g,u,m)?.targets.includes(h),ready)
    assert.equal(!!hints()?.minion,ready)
    assert.equal(!!directAttackRisk(g,m),ready)
    assert.equal(g.canAutoAttack(u,m),!ready)
    assert.equal(u.chastise,2)
    const result=fire(k=>{
      if(k===4)assert.equal(u.lastStrike.volley.some(lock=>lock.v===h),ready)
    })
    assert.equal(result.drew,ready)
  }
})

test('a melee tap on a soldier warns only if a visible defender is in the swing at contact',()=>{
  for(const id of [114,117,129,166])for(const entering of [false,true]){
    const {g,u,h,d,m,hit}=lane(id)
    g.defend=()=>{}
    g.settings.leadAim=true
    g.walkSpeed=()=>5
    Object.assign(u,{empowered:id===129?4:0,slam:id===114?4:0,hammer:id===117?4:0,baseSpeed:0,nextShop:Infinity})
    u.ranks[0]=1
    Object.assign(m,{hp:1500,max:1500,stun:5})
    const dy=entering?-1:1
    // The axe can catch this defender on a later scan. A runner
    // already leaving must clear its edge before the first impact.
    const offset=id===129?(entering?5.6:3.6):(id===166?1.5:3)-dy*.6
    Object.assign(h,{y:50+offset,nextShop:Infinity})
    h.observed={x:h.x,y:h.y,life:h.life,at:0,dx:0,dy,speed:5}
    g.bot=e=>{if(e===h)g.walk(h,{x:0,y:dy},1/30)}
    assert.equal(directAttackRisk(g,m),entering?'tower':undefined)
    assert.equal(directAttackRisks(g,[m],new Set([h]))?.[0],undefined)
    assert.equal(hit('minion'),entering)
    assert.equal(d.focus===u,entering)
  }
})

test('a retreating soldier can cancel the entire melee arc before it draws tower fire',()=>{
  const {g,u,m,d}=lane()
  g.defend=()=>{}
  g.settings.leadAim=true
  m.x=u.x+u.range-.05
  g.projectileTracks=new WeakMap([[m,{x:m.x,y:m.y,life:m.life,at:0,dx:1,dy:0,speed:7}]])
  assert.equal(directAttackRisk(g,m),undefined)
  g.settings.leadAim=false
  assert.equal(directAttackRisk(g,m),'tower')
  m.speed=0
  g.attack(u,m)
  for(let n=0;n<8;n++){
    m.x+=7/30
    g.tick(1/30)
  }
  assert.ok(d.focus!==u)
})

test('staff and sword dashes check tower fire from the landing on a minion tap',()=>{
  for(const id of [167,193])for(const entering of [false,true]){
    const {g,u,h,d,m,hit}=lane(id)
    g.defend=()=>{}
    g.settings.leadAim=true
    g.walkSpeed=()=>5
    Object.assign(u,{empowered:4,nextShop:Infinity})
    u.ranks=[1,1,1]
    Object.assign(m,{x:54,hp:1500,max:1500,stun:5})
    const dy=entering?-1:1
    Object.assign(h,{x:54,y:51.5-dy,nextShop:Infinity})
    h.observed={x:h.x,y:h.y,life:h.life,at:0,dx:0,dy,speed:5}
    g.bot=e=>{if(e===h)g.walk(h,{x:0,y:dy},1/30)}
    assert.equal(directAttackRisk(g,m),entering?'tower':undefined)
    assert.equal(directAttackRisks(g,[m],new Set([h]))?.[0],undefined)
    assert.equal(hit('minion'),entering)
    assert.equal(d.focus===u,entering)
    assert.equal(u.x,id===167?53.4:53)
  }
})

test('Ying can steer an ordinary minion swing into or away from a tower defender',()=>{
  for(const dir of [-1,0,1])for(const y of [51.15,52.2,53]){
    const {g,h,m,hit}=lane(538)
    g.defend=()=>{}
    g.walkSpeed=()=>4.5
    g.settings.leadAim=false
    Object.assign(h,{x:52,y,nextShop:Infinity})
    Object.assign(m,{hp:1500,max:1500,stun:5})
    g.input.move.y=dir
    const contact=dir===0?y===51.15:dir===1&&y<53
    assert.equal(directAttackRisk(g,m),contact?'tower':undefined)
    assert.equal(hit('minion'),contact)
    assert.equal(h.hp<h.max,contact)
  }
})

test('Spear Will warns when a defender crosses a later pass or wave on a minion tap',()=>{
  for(const n of [1,2,3])for(const entering of [false,true]){
    const {g,u,h,d,m,hit}=lane(538)
    g.defend=()=>{}
    g.settings.leadAim=true
    g.walkSpeed=()=>5
    Object.assign(u,{stacks:n,willUntil:5,nextShop:Infinity})
    Object.assign(m,{hp:3500,max:3500,stun:5})
    const dy=entering?-1:1
    Object.assign(h,{x:52,y:!entering&&n===3?50.8:54.2,nextShop:Infinity})
    h.observed={x:h.x,y:h.y,life:h.life,at:0,dx:0,dy,speed:5}
    g.bot=e=>{if(e===h)g.walk(h,{x:0,y:dy},1/30)}
    assert.equal(directAttackRisk(g,m),entering?'tower':undefined,'form '+n)
    assert.equal(directAttackRisks(g,[m],new Set([h]))?.[0],undefined)
    hit('minion')
    for(let i=0;i<17;i++)g.tick(1/30)
    assert.equal(d.focus===u,entering,'form '+n)
    assert.equal(h.hp<h.max,entering)
  }
})

test('a soldier escaping Valiant Charge denies the item splash even after a queued press',()=>{
  for(const item of [1135,13310])for(const delay of [0,4])for(const speed of [5,9]){
    const {g,u,h,m,d,hints,hit}=lane()
    g.defend=()=>{}
    g.settings.leadAim=true
    Object.assign(u,{y:47,charge:4,next:delay/30,nextShop:Infinity,weapons:new Set([item])})
    if(item===1135)u.sparks=2
    else u.master={scar:true,until:5}
    Object.assign(m,{x:54,y:47,hp:3500,max:3500})
    Object.assign(h,{x:56,y:47,nextShop:Infinity})
    g.projectileTracks=new WeakMap([[m,{x:m.x,y:m.y,life:m.life,at:0,dx:1,dy:0,speed}]])
    g.bot=e=>{if(e===m)m.x+=speed/30}
    const lands=speed===5
    assert.equal(hints()?.minion,lands?'tower':undefined)
    assert.equal(hit('minion'),lands)
    assert.equal(m.hp<m.max,lands)
    assert.equal(h.hp<h.max,lands)
    assert.equal(d.focus===u,lands)
  }
})

test('Attack and Last Hit warn on the first tap that can draw tower fire after a stun',()=>{
  for(const mode of ['basic','minion'])for(const delay of [1,2]){
    const {g,u,h,hints,hit}=lane()
    u.stun=delay/30
    u.next=.1
    assert.equal(g.canTapAttack(h),delay===1)
    assert.equal(hints()?.[mode],delay===1?'tower':undefined)
    assert.equal(hit(mode),delay===1)
  }
})

test('Reign can redirect a tower after a lethal last hit, including a second jump via another soldier',()=>{
  for(const mode of ['direct','relay','out','spent','ending','invulnerable','magic']){
    const {g,u,h,d,m,hints,hit}=lane(169)
    Object.assign(u,{reign:mode==='ending'?.2:10,boltReady:mode==='spent'?2:0})
    Object.assign(h,{x:m.x+(mode==='relay'?7:mode==='out'?4.01:4),y:m.y})
    if(mode==='relay')g.add(1,'minion',{x:m.x+3,y:m.y},1000,0,0)
    if(mode==='invulnerable')h.invulnerable=2
    if(mode==='magic')h.immune=2
    const expected=['direct','relay','magic'].includes(mode)
    assert.equal(hints()?.minion,expected?'tower':undefined,mode)
    assert.equal(!!directAttackRisk(g,m),expected,mode)
    assert.equal(losesCover(g,u,m)===d,expected,mode)
    assert.equal(hit('minion'),expected,mode)
    assert.equal(m.hp,0)
    assert.equal(h.hp<h.max,expected,mode)
  }
})
