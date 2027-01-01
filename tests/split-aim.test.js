import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {splitGuide} from '../web/split-aim.js'
import {requestSkill} from '../web/skill-buffer.js'

const east={x:1,y:0}
function scene(pick=heroes.find(h=>h.id===129)){
  const g=new Match(heroes.find(h=>h.id===153),{leadAim:true,autoAttack:false})
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  const u=g.player
  function enemy(i,hero,x){
    const v=g.makeHero(hero,1,i-5)
    g.units[g.units.indexOf(g.heroes[i])]=g.heroes[i]=v
    return Object.assign(v,{x,y:50,hp:2000,max:5000,revealed:30,nextShop:100})
  }
  const a=enemy(5,pick,53),b=enemy(6,heroes.find(h=>h.id===129),60)
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],nextShop:100})
  const guide=(hidden=new Set())=>splitGuide(g,hidden)
  const hold=()=>{
    Object.assign(g.input,{preview:east,shape:shape(u.hero,0)})
    return guide()
  }
  const cast=()=>{
    g.input.preview=null
    assert.ok(requestSkill(g,0,east))
  }
  const step=n=>{while(n-->0)g.tick(1/30)}
  return {g,u,a,b,guide,hold,cast,step}
}

test('Split uses HP after the cut, breaks ties in spawn order and follows the selected life',()=>{
  const {g,a,b,guide,hold,cast,step}=scene()
  b.x=47
  assert.equal(hold().contacts.get(a).count,2)
  Object.assign(a,{shield:500,shieldUntil:1,hp:1950})
  const view=guide()
  assert.equal(view.contacts.get(a).label,'Shielded')
  assert.equal(view.contacts.get(b).count,2)
  assert.equal(view.hint,'Hit in 0.20s')
  assert.equal(guide(new Set([b])).contacts.get(a).count,2)
  assert.equal(a.shield,500)
  cast()
  const open=g.queue.find(j=>j.fn.field.kind==='split').fn.field
  assert.equal(guide().contacts.get(b).loss,view.contacts.get(b).loss)
  assert.equal(open.seen.size,0)
  step(6)
  assert.equal(guide().hint,'Shadow in 0.3s')
  assert.ok(!guide().contacts.has(a))
  step(2)
  const before=guide().contacts.get(b).at
  b.x=65
  const after=guide().contacts.get(b).at
  assert.ok(after>before)
  assert.equal(after,17/30)
  assert.equal(guide().hint,'Shadow in 0.3s')
  assert.equal(guide(new Set([b])),undefined)
  b.life++
  assert.equal(guide(),undefined)
  b.life--
  step(8)
  assert.ok(b.hp>view.contacts.get(b).remaining)
  step(1)
  assert.equal(b.hp,view.contacts.get(b).remaining)
  assert.equal(guide(),undefined)
})

test('a late entrant can receive a retried shadow, but the cut closes and cannot repeat',()=>{
  for(const n of [9,11,12]){
    const {a,guide,hold,cast,step}=scene()
    a.untargetableUntil=n/30
    const hit=hold().contacts.get(a)
    assert.equal(hit?.count,n<12?2:undefined)
    cast()
    step(n-1)
    assert.equal(guide()?.contacts.get(a)?.remaining,hit?.remaining)
    step(1)
    assert.equal(guide()?.contacts.get(a)?.count,n<12?1:undefined)
    step(5)
    assert.equal(a.hp,hit?.remaining??2000)
  }
})

test('Split never draws a random choice, spends a mark or mutates a queued order',()=>{
  const {g,u,a,hold,guide,cast,step}=scene()
  a.x=60
  const minion=x=>({x,y:50,hp:1500,max:1500,team:1,kind:'minion'})
  const one=minion(51),two=minion(52)
  g.units.push(one,two)
  g.sample=()=>assert.fail('preview sampled the combat RNG')
  assert.equal(hold().hint,'Random shadow')
  assert.equal(guide().contacts.get(one).count,1)
  assert.equal(guide(new Set([two])).contacts.get(one).count,2)
  g.units.splice(-2)
  delete g.sample
  a.x=53
  a.dagger={owner:u,life:u.life,until:2,base:140,rate:.12,heal:10}
  u.silence=.2
  assert.equal(hold().hint,'Stun in 0.4s')
  cast()
  const q=g.input.bufferedSkill
  q.life--
  assert.equal(guide(),undefined)
  q.life++
  assert.equal(guide().contacts.get(a).at,.4)
  assert.ok(!a.dagger.triggered)
  assert.equal(g.input.bufferedSkill,q)
  step(12)
  assert.ok(a.stun>g.time)
  assert.ok(!guide().contacts.get(a).stun)
  u.life++
  assert.equal(guide(),undefined)
})

test('a buffered Split centers on the Strike landing and spends its shield only once',()=>{
  const {g,u,a,guide,hold,cast,step}=scene()
  a.x=56
  Object.assign(a,{shield:900,shieldUntil:2,hp:5000})
  assert.ok(g.cast(u,2,east))
  step(7)
  const view=hold(),hit=view.contacts.get(a)
  assert.equal(view.plan.center.x,55)
  assert.equal(hit.count,2)
  assert.ok(hit.loss>0)
  cast()
  assert.ok(guide().plan.queued)
  step(10)
  assert.equal(u.x,55)
  assert.equal(guide().contacts.get(a).loss,hit.loss)
  step(13)
  assert.equal(a.hp,hit.remaining)
})

test('Split reports a single block, immunity and lethal protections without a second damage claim',()=>{
  for(const [mode,label] of [['shroud','Shadow · Shielded'],['immune','Immune'],['weapons','Destiny'],['defenseItems','Revive'],['plain','KO']]){
    const {a,hold,cast,step}=scene()
    if(mode==='weapons'||mode==='defenseItems')a[mode]=new Set([mode==='weapons'?1127:1337])
    else if(mode!=='plain')a[mode]=1
    a.hp=10
    const hit=hold().contacts.get(a)
    assert.equal(hit.label,label)
    assert.ok(hit.count<=1)
    cast()
    step(13)
    assert.equal(a.hp,hit.remaining)
  }
})

test('Split follows a visible stride at the edge and retires canceled and unaffordable previews',()=>{
  const {g,u,a,hold,guide}=scene()
  a.x=54.4
  a.observed={life:a.life,x:a.x,y:a.y,at:g.time,speed:6,dx:-1,dy:0}
  const view=hold()
  assert.equal(view.contacts.get(a).at,.2)
  assert.equal(view.trails[0].target,a)
  g.settings.leadAim=false
  assert.equal(guide().hint,'No visible contact')
  a.x=53.5
  assert.equal(guide().contacts.size,1)
  a.x=53.5001
  assert.equal(guide().contacts.size,0)
  g.input.cancel=true
  assert.equal(guide(),undefined)
  g.input.cancel=false
  u.mana=0
  assert.equal(guide(),undefined)
})

test('refreshing Sling leaves Ice Armor for Split in both the preview and the match',()=>{
  const match=scene(),{g,u,a}=match
  a.iceArmor=true
  a.dagger={owner:u,life:u.life,until:2,base:140,rate:.12,heal:10}
  checkDamage(match,'refreshed mark',()=>assert.ok(g.cast(u,1,east)))
  assert.ok(a.dagger.triggered)
  assert.ok(a.iceReady>g.time)
})

test('a dagger in flight can flip the shadow target and apply a stun before Split hits',()=>{
  const {g,u,a,b,hold,guide,cast,step}=scene()
  b.x=47
  b.hp-=150
  assert.ok(g.cast(u,1,east))
  const view=hold()
  assert.equal(view.hint,'Stun in 0.3s')
  assert.equal(view.contacts.get(a).count,2)
  assert.equal(view.contacts.get(b).count,1)
  assert.ok(!a.dagger)
  assert.equal(g.daggers[0].seen.size,0)
  assert.equal(guide(new Set([a])).contacts.get(b).count,2)
  cast()
  assert.equal(guide().contacts.get(a).remaining,view.contacts.get(a).remaining)
  step(9)
  assert.ok(a.stun>g.time)
  step(7)
  assert.equal(a.hp,view.contacts.get(a).remaining)
  assert.equal(b.hp,view.contacts.get(b).remaining)
})

// Track just the skill damage. Between contacts a passive can heal
// the victim, or an unrelated Sling mark can burst.
function checkDamage({g,a,b,hold,cast,guide,step},context,prepare){
  const damage=new Map(),hurt=g.hurt.bind(g)
  g.hurt=(source,target,...args)=>{
    const hp=target.hp,result=hurt(source,target,...args)
    if(args[4]==='Split')damage.set(target,(damage.get(target)||0)+hp-target.hp)
    return result
  }
  const records=[]
  const check=(view,n)=>{
    for(const v of [a,b])records.push([n,v,(view?.contacts.get(v)?.loss??0)+(damage.get(v)||0)])
  }
  prepare?.()
  check(hold(),'held')
  cast()
  // Include buffered casts and a chase across the far side of the ring.
  for(let n=0;n<24;n++){
    check(guide(),n)
    step(1)
  }
  for(const [n,v,sum] of records)assert.ok(Math.abs((damage.get(v)||0)-sum)<1e-7,
    [context,n,v===a?'first':'second',damage.get(v),sum].join(' '))
}

if(process.env.SPLIT_SWEEP==='1')test('remaining Split damage matches both targets on every tick across the roster',()=>{
  let cases=0
  for(const pick of heroes)for(const mode of ['plain','shield','armor','Sling','late','Winds','Shroud','KO'])for(const diff of [-101,0,101]){
    const match=scene(pick),{u,a,b}=match
    Object.assign(b,{x:51,hp:2000+diff})
    if(mode==='Winds')a.immune=.21
    if(mode==='shield')Object.assign(a,{shield:100,shieldUntil:.22})
    if(mode==='armor')a.iceArmor=true
    if(mode==='armor'||mode==='Sling')a.dagger={owner:u,life:u.life,until:mode==='armor'?3:8/30,base:140,rate:.12,heal:10}
    if(mode==='late')b.untargetableUntil=8/30
    if(mode==='Shroud')a.shroud=.22
    if(mode==='KO')a.hp=10
    checkDamage(match,[pick.name,mode,diff].join(' '))
    cases++
  }
  assert.equal(cases,heroes.length*24)
})

if(process.env.SPLIT_SWEEP==='1')test('Split sees the dagger in hand, in flight and after it lands',()=>{
  let cases=0
  for(const mode of ['plain','shield','armor','block','shroud','KO','immune','late'])
    for(const diff of [-150,0,150])for(const d of [1.4,2,2.7,3.5])for(const wait of [0,2,3,4,5,6]){
      const match=scene(),{g,u,a,b,step}=match
      a.x=50+d
      b.x=47
      b.hp+=diff
      if(mode==='shield')Object.assign(a,{shield:250,shieldUntil:3})
      if(mode==='armor')a.iceArmor=true
      if(mode==='block')a.invulnerable=.18
      if(mode==='shroud')a.shroud=.25
      if(mode==='KO')a.hp=120
      if(mode==='immune')a.immune=.2
      if(mode==='late')a.untargetableUntil=.167
      checkDamage(match,[mode,diff,d,wait].join(' '),()=>{
        assert.ok(g.cast(u,1,east))
        step(wait)
      })
      cases++
    }
  assert.equal(cases,576)
})
