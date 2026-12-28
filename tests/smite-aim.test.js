import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {smitePreview} from '../web/common.js'
import {idleSmiteWindow,smitePress,smiteExpired,smiteBarTarget} from '../web/smite-aim.js'

function pit(){
  const g=new Match(heroes.find(h=>h.id===167),{autoAttack:false})
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.time=245-1/30
  g.tick(1/30)
  const u=g.player,b=g.bosses[0],near=g.camps[0]
  Object.assign(u,{x:b.x+6,y:b.y,common:'smite'})
  Object.assign(near,{x:u.x+1,y:u.y,hp:500})
  assert.ok(g.lockTarget(b,'objective'))
  return {g,u,b,near}
}

test('only a valid monster lock in range reserves the stationary press',()=>{
  const {g,u,b,near}=pit()
  const mark=smitePress(g)
  assert.equal(mark.target,b)
  assert.equal(mark.lock,g.input.lock)
  assert.equal(smiteExpired(g,mark),false)
  u.x+=2
  assert.equal(g.lockedTarget(),b)
  assert.equal(smitePress(g),undefined)
  assert.equal(smitePreview(g,u).target,near)
  u.x-=2
  b.invulnerable=g.time+1
  assert.equal(smitePress(g),undefined)
  b.invulnerable=0
  g.lockTarget(null)
  assert.equal(smitePress(g),undefined)
  assert.equal(smiteExpired(g,null),false)
})

test('losing one tick of validity expires both the press and the painted ring',()=>{
  for(const reason of ['range','death','newLife','immune','concealed']){
    const {g,u,b}=pit()
    const tap=smitePress(g),drag={target:b,life:b.life}
    const saved={hp:b.hp,x:b.x,life:b.life,invulnerable:b.invulnerable},concealed=g.concealed
    if(reason==='range')b.x-=2
    if(reason==='death')b.hp=0
    if(reason==='newLife')b.life++
    if(reason==='immune')b.invulnerable=g.time+1
    if(reason==='concealed')g.concealed=v=>v===b
    for(const mark of [tap,drag])assert.equal(smiteExpired(g,mark),true,reason)
    Object.assign(b,saved)
    g.concealed=concealed
    assert.equal(smitePreview(g,u).target,b)
    for(const mark of [tap,drag])assert.equal(smiteExpired(g,mark),true,reason)
    assert.equal(smiteExpired(g,smitePress(g)),false)
  }
})

test('replacing a tap lock does not transfer the press or invalidate a separate drag',()=>{
  const {g,b,near}=pit()
  const tap=smitePress(g),drag={target:b,life:b.life}
  assert.ok(g.lockTarget(near))
  assert.equal(smiteExpired(g,tap),true)
  assert.equal(smiteExpired(g,drag),false)
  assert.equal(smitePress(g).target,near)
})

test('idle hints follow one tap target, omit ordinary HP gaps and defer to manual controls',()=>{
  const {g,u,b,near}=pit()
  const cue=()=>idleSmiteWindow(g,smitePreview(g,u))
  assert.equal(cue(),undefined,'nearby lethal golem does not override a healthy locked boss')
  b.hp=1500
  assert.equal(cue().text,'Smite now')
  for(const [obj,key,val] of [[g.settings,'lastHitHints',false],[g,'botPlayer',true],[g,'replay',true],
    [u,'recall',{}],[u,'teleport',{}],[g.portal,'channel',{u}],[u,'moonUntil',246],[u,'commonReady',246],
    ...['aiming','preview','cancel','precision','movePreview','camera','inspectRoam'].map(k=>[g.input,k,true])]){
    const prev=obj[key]
    obj[key]=val
    assert.equal(cue(),undefined,key)
    obj[key]=prev
  }
  g.input.attack=true
  g.settings.monsterHealth='hide'
  assert.equal(cue().text,'Smite now')
  g.lockTarget(null)
  assert.equal(smitePreview(g,u).target,near)
  assert.equal(cue().text,'Smite now')
  near.kind='small'
  assert.equal(cue(),undefined)
})

test('a held Smite chooses one sword even with hints off and never restores the tap marker during a drag',()=>{
  const {g,u,b,near}=pit()
  const idle=smitePreview(g,u),other=smitePreview(g,u,{smiteUnit:near})
  assert.equal(smiteBarTarget(g,null,idle),b)
  assert.equal(smiteBarTarget(g,other,idle),near)
  const minion=g.add(1,'minion',{x:u.x+1,y:u.y},900,0,1)
  const tap=smitePreview(g,u,{smiteUnit:minion})
  assert.equal(smiteBarTarget(g,null,tap),undefined)
  assert.equal(smiteBarTarget(g,tap,idle),minion)
  assert.equal(smiteBarTarget(g,{target:g.heroes[5]},idle),undefined)
  for(const key of ['aiming','preview','cancel','precision','movePreview','camera','inspectRoam']){
    const saved=g.input[key]
    g.input[key]=true
    assert.equal(smiteBarTarget(g,null,idle),undefined,key)
    g.input[key]=saved
  }
  g.settings.lastHitHints=false
  assert.equal(smiteBarTarget(g,null,idle),undefined)
  assert.equal(smiteBarTarget(g,other,idle),near)
  for(const key of ['botPlayer','replay']){
    g[key]=true
    assert.equal(smiteBarTarget(g,other,idle),undefined)
    g[key]=false
  }
})
