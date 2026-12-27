import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {targetMarker} from '../web/target-rings.js'
import {pendingSkillTarget} from '../web/aim.js'
import {requestSkill} from '../web/skill-buffer.js'
import {pursuitGuide} from '../web/pursuit-guide.js'

test('a tap keeps its marker briefly after release and stop clears it immediately',()=>{
  const g=new Match(heroes[0]),u=g.player,v=g.heroes[5]
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50})
  Object.assign(v,{x:52,y:50})
  g.attack(u,v)
  g.tick(.1)
  assert.equal(targetMarker(g).target,v)
  assert.equal(targetMarker(g).mode,'normal')
  g.tick(.26)
  assert.equal(targetMarker(g),undefined)
  g.time=2
  g.attack(u,v)
  assert.equal(targetMarker(g).target,v)
  g.stopAttacks()
  assert.equal(targetMarker(g),undefined)
})

test('holding hero attack never paints a minion hover as a valid target',()=>{
  const g=new Match(heroes[0])
  const creep=g.add(1,'minion',g.player,500,10,2)
  Object.assign(g.input,{attackMode:'hero',hover:creep})
  assert.equal(targetMarker(g),undefined)
  g.input.hover=g.heroes[5]
  assert.equal(targetMarker(g).target,g.heroes[5])
})
test('a held skill keeps the cursor from marking a bystander even after losing its target',()=>{
  const g=new Match(heroes.find(h=>h.id===109))
  const [marked,other]=g.heroes.slice(5)
  const input=g.input
  Object.assign(input,{hover:other,preview:{x:1,y:0},castTarget:marked})
  assert.equal(targetMarker(g),undefined)
  assert.equal(targetMarker(g,marked).target,marked)
  input.castTarget=null
  input.castError='Target lost · Aim again'
  assert.equal(targetMarker(g),undefined)
  input.order={target:other}
  assert.equal(targetMarker(g).target,other)
  input.order=null
  input.cancel=true
  assert.equal(targetMarker(g).target,other)
  input.cancel=false
  input.preview=null
  assert.equal(targetMarker(g).target,other)
})

test('a precision drag supersedes a lock and never falls through to a different target',()=>{
  const g=new Match(heroes[0]),v=g.heroes[5],tower=g.defenses.find(d=>d.team&&d.tier===3)
  g.input.hover=v
  assert.equal(targetMarker(g,tower).target,tower)
  g.input.precision={target:v}
  assert.equal(targetMarker(g,tower).target,v)
  assert.equal(targetMarker(g,tower).mode,'precise')
  g.input.precision.target=null
  assert.equal(targetMarker(g,tower),undefined)
  g.input.precision=null
  g.input.hover=null
  g.player.lastStrike={target:v,life:v.life,until:1}
  v.life++
  assert.equal(targetMarker(g),undefined)
})

test('a minion tap keeps its own ring through windup alongside a portrait lock',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{x:52,y:50})
  const creep=g.add(1,'minion',{x:49,y:50},500,10,2)
  assert.ok(g.lockHero(e))
  Object.assign(g.input,{attack:true,attackMode:'minion'})
  g.playerActions(1/30)
  const marker=()=>targetMarker(g,g.lockedTarget())
  assert.equal(marker().target,e)
  assert.equal(marker().mode,'precise')
  assert.equal(marker().engagement.target,creep)
  assert.equal(marker().engagement.style,'Minion')
  assert.equal(marker().engagement.mode,'normal')
  Object.assign(g.input,{attack:false,attackMode:null,focus:null})
  assert.equal(marker().engagement.target,creep)
  assert.equal(targetMarker(g,e,e).engagement,undefined)
  g.input.precision={target:creep}
  assert.equal(marker().engagement,undefined)
  g.input.precision=null
  g.time=.36
  assert.equal(marker().engagement,undefined)
  assert.equal(marker().target,e)
})

test('attack-move can mark an alternate target without duplicating a lock or leaking fog',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5],other=g.heroes[6]
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{x:57,y:50})
  Object.assign(other,{x:51,y:50})
  assert.ok(g.lockHero(e))
  g.order({x:55,y:50},null,false,true)
  g.playerActions(1/30)
  const marker=()=>targetMarker(g,g.lockedTarget())
  assert.equal(marker().engagement.target,other)
  other.hiddenUntil=10
  assert.equal(marker().engagement,undefined)
  other.hiddenUntil=0
  g.input.focus=null
  assert.ok(g.lockHero(other))
  assert.ok(g.lockHero(e))
  assert.equal(marker().engagement,undefined)
  g.input.focus=e
  assert.equal(marker().engagement,undefined)
})

test('attack-move preview preserves a distant lock, tracks reach and excludes fog and idle camps',()=>{
  const g=new Match(heroes[0]),p=g.player,lock=g.heroes[5],near=g.heroes[6],camp=g.camps[0]
  Object.assign(p,{x:50,y:50})
  Object.assign(lock,{x:56,y:50})
  Object.assign(near,{x:52,y:50})
  Object.assign(camp,{x:51,y:50,hp:camp.max,aggro:null})
  assert.ok(g.lockHero(lock))
  g.input.hover=camp
  function preview(){
    g.input.movePreview=g.attackMoveScan()
    return targetMarker(g,g.lockedTarget())
  }
  assert.equal(preview().target,near)
  assert.equal(preview().mode,'precise')
  assert.equal(g.input.movePreview.range,p.range)
  p.empowered=g.time+1
  assert.equal(preview().target,lock)
  assert.equal(g.input.movePreview.range,7)
  g.time+=2
  near.hiddenUntil=g.time+2
  assert.equal(preview(),undefined)
  assert.equal(g.lockedTarget(),lock)
  assert.ok(!g.input.order&&!p.lastStrike)
  camp.aggro=p
  const first=preview().target
  assert.equal(first,camp)
  g.input.movePreview=null
  assert.equal(targetMarker(g,g.lockedTarget()).target,lock)
  g.order({x:54,y:50},null,false,true)
  g.playerActions(1/30)
  assert.equal(g.input.focus,first)
  assert.equal(p.lastStrike.target,first)
})

function tracking(id,mode='basic'){
  const g=new Match(heroes.find(h=>h.id===id),{autoAttack:false,target:'near'})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  const {player:p,input}=g,hero=g.heroes[5]
  Object.assign(p,{x:50,y:50})
  Object.assign(hero,{x:52,y:50})
  const target=x=>g.add(1,'minion',{x,y:50},5000,1,2)
  const a=target(51),b=target(51.5)
  Object.assign(input,{attack:true,attackMode:mode,hover:a})
  return {g,p,input,a,b,hero,tick:()=>g.tick(1/30),marker:()=>targetMarker(g,g.lockedTarget())}
}

for(const {id} of heroes)test('held '+id+' follows the strike through contact, then previews the next hover',()=>{
  const {g,p,input,a,b,tick,marker}=tracking(id)
  g.sample=()=>false
  tick()
  const m=p.swingMotion
  assert.equal(p.lastStrike.target,a)
  input.hover=b
  for(let i=0;i<30;i++){
    tick()
    assert.equal(input.focus,b)
    assert.equal(marker().target,a)
    if(m.fired!=null||m.landed!=null)break
  }
  assert.ok(m.fired!=null||m.landed!=null)
  tick()
  assert.equal(marker().target,b)
})

test('a marked skill owns the ring through its queue and approach without changing the attack lock',()=>{
  for(const [id,slot] of [[109,1],[174,2]]){
    const {g,p,input,a,hero,tick,marker}=tracking(id)
    g.settings.skillIndicator='precise'
    Object.assign(input,{attack:false,attackMode:null})
    Object.assign(p,{stun:.1,ranks:[1,1,1]})
    Object.assign(hero,{x:63,revealed:10})
    assert.ok(g.lockTarget(a))
    const lock=input.lock
    assert.ok(requestSkill(g,slot,{x:1,y:0,distance:13}))
    assert.equal(input.bufferedSkill.selection.target,hero)
    let walking=false
    for(let i=0;i<90&&(input.bufferedSkill||input.order);i++){
      assert.equal(pendingSkillTarget(g),hero)
      const ring=marker()
      assert.equal(ring.target,hero)
      assert.equal(ring.skill,slot)
      assert.equal(ring.mode,'precise')
      assert.equal(ring.engagement,undefined)
      assert.equal(input.lock,lock)
      const plan=pursuitGuide(g)
      if(plan){
        walking=true
        assert.equal(plan.target,ring.target)
      }
      tick()
    }
    assert.ok(walking&&p.cd[slot]>g.time)
    assert.equal((p.vault||g.dajiShots[0]).target,hero)
    assert.equal(pendingSkillTarget(g),undefined)
    assert.equal(marker().target,a)
    assert.equal(input.lock,lock)
  }
})

test('a queued portrait or marked leap overrides a different hero lock without predicting a basic swing',()=>{
  for(const mode of ['portrait','leap','lock']){
    const {g,p,input,hero,marker,tick}=tracking(166)
    const old=Object.assign(g.heroes[6],{x:50,y:52})
    Object.assign(input,{attack:false,attackMode:null})
    Object.assign(p,{stun:.1,ranks:[1,1,1]})
    assert.ok(g.lockHero(mode==='lock'?hero:old))
    const lock=input.lock
    const aim=mode==='leap'?{x:1,y:0,distance:2}:null
    assert.ok(requestSkill(g,2,aim,mode==='portrait'?hero:null))
    const q=input.bufferedSkill
    assert.equal(pendingSkillTarget(g),hero)
    assert.equal(marker().target,hero)
    assert.equal(marker().sweep,undefined)
    assert.equal(marker().engagement,undefined)
    assert.equal(pendingSkillTarget(g,new Set([hero])),undefined)
    assert.equal(input.bufferedSkill,q)
    assert.equal(input.lock,lock)
    tick();tick();tick()
    assert.equal(p.excalibur.target,hero)
    assert.equal(input.lock,lock)
  }
})

test('a committed spell outlives an unrelated attack lock but manual changes take precedence',()=>{
  for(const event of ['hidden','dead','release','unlock','replace']){
    const {g,p,input,hero,a,b,tick,marker}=tracking(109)
    Object.assign(input,{attack:false,attackMode:null})
    Object.assign(p,{stun:.1,ranks:[1,1,1]})
    assert.ok(g.lockTarget(a))
    assert.ok(requestSkill(g,1,{x:1,y:0,distance:2}))
    assert.equal(input.bufferedSkill.selection.target,hero)
    const manual=event==='unlock'||event==='replace'
    if(manual)g.lockTarget(event==='unlock'?null:b)
    if(event==='dead')a.hp=0
    if(event==='hidden')a.untargetableUntil=.05
    if(event==='release')g.later(null,.1,()=>{a.hp=0})
    assert.equal(pendingSkillTarget(g),manual?undefined:hero)
    tick()
    if(!manual)assert.equal(marker().target,hero)
    tick();tick()
    assert.equal(g.dajiShots[0]?.target,manual?undefined:hero)
    assert.ok(!g.pursuitHint)
  }
})

test('invalid marks never become a new skill target, and a queued ground spell keeps the ordinary lock',()=>{
  for(const id of [109,152]){
    const {g,p,input,hero,a,marker}=tracking(id)
    Object.assign(input,{attack:false,attackMode:null})
    Object.assign(p,{stun:.1,ranks:[1,1,1]})
    assert.ok(g.lockTarget(a))
    assert.ok(requestSkill(g,1,{x:1,y:0,distance:2}))
    if(id===152){
      assert.equal(pendingSkillTarget(g),undefined)
      assert.equal(marker().target,a)
      continue
    }
    assert.equal(pendingSkillTarget(g),hero)
    const q=input.bufferedSkill
    for(const [key,value] of Object.entries({x:48,life:hero.life+1,hp:0,untargetableUntil:2,invulnerable:2})){
      const saved=hero[key]
      hero[key]=value
      assert.equal(pendingSkillTarget(g),undefined,key)
      assert.equal(marker()?.skill,undefined,key)
      assert.equal(input.bufferedSkill,q)
      hero[key]=saved
    }
  }
})

test('a stale queued target cannot paint a ring on another life or switch to the latest hover',()=>{
  for(const locked of [true,false])for(const loss of ['life','reach','fog','defeat']){
    const {g,p,input,a,b,hero,tick}=tracking(166,'minion')
    if(locked)assert.ok(g.lockHero(hero))
    p.next=.14
    input.attackPressed=true
    tick()
    Object.assign(input,{attack:false,attackMode:null,hover:b})
    const mark=hidden=>targetMarker(g,g.lockedTarget(hidden),null,hidden)
    const active=mark(),reserved=input.bufferedAttack
    assert.equal(reserved.target,a)
    assert.equal((active.engagement||active).target,a)
    assert.ok(active.sweep)
    if(loss==='life')a.life++
    if(loss==='reach')a.x=p.x+g.attackReach()+.1
    if(loss==='defeat')a.hp=0
    const after=mark(loss==='fog'?new Set([a]):undefined)
    assert.equal(after?.target,locked?hero:undefined,loss)
    assert.equal(after?.engagement,undefined,loss)
    assert.equal(after?.sweep,undefined,loss)
    assert.equal(input.bufferedAttack,reserved)
    assert.equal(input.focus,a)
  }
})

test('a slowed tap outlives the short marker timeout through the actual contact sample',()=>{
  const {g,p,input,a,b,tick,marker}=tracking(114)
  p.baseSpeed=-60
  tick()
  const {contact}=p.swingMotion
  assert.ok(contact>p.lastStrike.until)
  Object.assign(input,{attack:false,attackMode:null,hover:b})
  while(g.time<contact-1e-8){
    tick()
    assert.equal(marker().target,a)
  }
  assert.equal(p.swingMotion.landed,g.time)
  tick()
  assert.equal(marker().target,b)
})

test('a held last hit pins its own ring under a hero lock and honors changed intent and vision',()=>{
  const {g,p,input,a,b,hero,tick,marker}=tracking(166,'minion')
  g.lockHero(hero)
  tick()
  input.hover=b
  tick()
  assert.equal(marker().target,hero)
  assert.equal(marker().engagement.target,a)
  assert.equal(input.focus,b)
  input.precision={target:b}
  assert.equal(marker().target,b)
  input.precision=null
  a.x=95
  assert.equal(marker().engagement.target,b)
  tick()
  assert.equal(p.lastStrike,null)
  a.x=51
  assert.equal(marker().engagement.target,b)
  g.stopAttacks()
  assert.equal(marker().engagement,undefined)
})

for(const mode of ['minion','tower'])for(const delay of [0,.14]){
  test(`a ${mode} tap during a precision drag marks its own swing at ${delay}s recovery`,()=>{
    const {g,p,input,a,b,hero,tick,marker}=tracking(169,mode)
    const tower=g.defenses.find(d=>d.team&&d.tier===3)
    Object.assign(tower,{x:51,y:51})
    a.stun=b.stun=2
    const target=mode==='minion'?a:tower
    assert.ok(g.lockHero(hero))
    const aim={target:b,pending:false}
    Object.assign(input,{precision:aim,attackPressed:true})
    p.next=delay
    tick()
    Object.assign(input,{attack:false,attackMode:null})
    if(delay)assert.equal(input.bufferedAttack?.target,target)
    for(let i=0;i<25;i++){
      assert.equal(marker().target,b)
      assert.equal(marker().engagement?.target,target)
      if(p.swingMotion?.fired!=null)break
      tick()
    }
    assert.equal(p.swingMotion.fired,g.time)
    assert.equal(p.lastStrike.target,target)
    assert.equal(g.lockedTarget(),hero)
    assert.equal(input.precision,aim)
    // A released tap leaves its brief confirmation after projectile launch.
    const until=p.lastStrike.until
    tick()
    while(g.time<until)tick()
    assert.equal(marker().engagement,undefined)
  })
}

for(const mode of ['minion','tower','hero'])for(const delay of [0,.14]){
  test(`a ${mode} tap over held Attack keeps its target through release at ${delay}s recovery`,()=>{
    const {g,p,input,a,hero,tick,marker}=tracking(169,mode)
    const tower=g.defenses.find(d=>d.team&&d.tier===3)
    Object.assign(tower,{x:51,y:51})
    a.stun=2
    const lock=mode==='hero'?a:hero
    const target=mode==='hero'?hero:mode==='minion'?a:tower
    const hp=target.hp
    g.lockTarget(lock)
    p.next=delay
    input.attackPressed=true
    tick()
    // The tapping finger lifted. The original Attack finger never did.
    input.attackMode='basic'
    input.hover=lock
    if(delay)assert.equal(input.bufferedAttack?.target,target)
    for(let i=0;i<25;i++){
      assert.equal(marker().target,lock)
      assert.equal(marker().engagement?.target,target)
      if(p.swingMotion?.fired!=null)break
      tick()
    }
    assert.equal(p.swingMotion.fired,g.time)
    assert.equal(p.lastStrike.mode,mode)
    assert.equal(p.lastStrike.target,target)
    tick()
    assert.equal(marker().engagement,undefined)
    for(let i=0;i<60&&p.lastStrike?.mode!=='basic';i++)tick()
    assert.ok(target.hp<hp)
    assert.equal(p.lastStrike?.target,lock)
    assert.equal(p.lastStrike.mode,'basic')
  })
}

for(const [mode,id] of [['minion',166],['tower',169]]){
  test('holding '+mode+' keeps the portrait lock but only previews damage from a valid attack',()=>{
    const g=new Match(heroes.find(h=>h.id===id),{autoAttack:false,chase:'off'})
    const {player:p,input}=g,lock=g.heroes[5],other=g.heroes[6]
    g.bot=g.defend=()=>{}
    g.wave=Infinity
    Object.assign(p,{x:50,y:50})
    if(id===169)Object.assign(p,{chastise:3,chastiseUntil:3,multi:4})
    Object.assign(lock,{x:51,y:50})
    Object.assign(other,{x:51.4,y:50})
    assert.ok(g.lockHero(lock))
    Object.assign(input,{attack:true,attackMode:mode,attackPressed:true})
    for(let n=0;n<8;n++)g.tick(1/30)
    const idle=targetMarker(g,g.lockedTarget())
    assert.ok(!g.attackTarget()&&!input.focus&&!p.lastStrike)
    assert.equal(idle.target,lock)
    assert.equal(idle.engagement,undefined)
    assert.equal(idle.filtered,true)
    assert.ok(!idle.sweep&&!idle.volley)

    const point={x:51.6,y:50}
    const target=mode==='minion'?g.add(1,'minion',point,5000,1,2):
      Object.assign(g.defenses.find(d=>d.team&&d.tier===3),point)
    g.tick(1/30)
    const live=targetMarker(g,g.lockedTarget())
    assert.equal(p.lastStrike.target,target)
    assert.equal(live.target,lock)
    assert.equal(live.engagement.target,target)
    assert.ok(!live.filtered)
    assert.ok((live.sweep?.targets??live.volley).includes(other))
  })
}

test('switching filters drops incompatible hover, focus and strike markers immediately',()=>{
  const {g,input,a,hero,tick,marker}=tracking(166)
  g.settings.autoAttack=true
  tick()
  assert.equal(input.autoTarget.target,a)
  assert.equal(marker().target,a)
  input.attackMode='hero'
  assert.equal(marker(),undefined)
  input.hover=hero
  assert.equal(marker().target,hero)
  input.attackMode='tower'
  assert.equal(marker(),undefined)
  const tower=g.defenses.find(d=>d.team&&d.tier===1)
  input.hover=tower
  assert.equal(marker().target,tower)
  input.attackMode='minion'
  input.focus=null
  g.player.lastStrike=null
  assert.equal(marker(),undefined)
  input.hover=Object.assign(g.camps[0],{hp:g.camps[0].max})
  assert.equal(marker().target,g.camps[0])
})

for(const id of [174,152])test('held '+id+' keeps one ring through every hand release',()=>{
  const {p,input,a,b,tick,marker}=tracking(id)
  if(id===174)p.nextBolt=1
  else p.hits=2
  tick()
  const m=p.swingMotion
  assert.ok(m.first<m.contact)
  input.hover=b
  const releases=new Set()
  for(let i=0;i<30;i++){
    assert.equal(marker().target,a)
    if(m.released!=null)releases.add(m.released)
    if(m.released===m.contact)break
    tick()
  }
  assert.deepEqual([...releases],id===174?[m.first,m.contact]:[m.first,m.middle,m.contact])
  tick()
  assert.equal(marker().target,b)
})
