import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {barContacts} from '../web/health.js'
import {smitePreview,smiteTarget} from '../web/common.js'
import {walkSite,objectiveTrip} from '../web/objective-walk.js'
import {objectiveFocus,useObjectiveFocus,startObjectiveWalk} from '../web/objective-progress.js'
import {openingWalk} from '../web/route-stop.js'
import {planStops} from '../web/map-route.js'

const dt=1/30
function arena(time=245){
  const g=new Match(heroes.find(h=>h.id===169),{autoAttack:false,target:'absolute',tapHealthBars:true})
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.time=time-dt
  g.tick(dt)
  return g
}

function approach(g,b=g.bosses[0],queue=false){
  const trip=objectiveTrip(g,walkSite(g,b))
  assert.ok(trip)
  startObjectiveWalk(g,trip)
  if(queue)g.mapOrder(planStops(g,[g.player.spawn],true,false,true).stops,true)
  for(let n=0;n<900&&g.input.order?.objectiveWalk;n++)g.tick(dt)
  assert.ok(!g.input.order?.objectiveWalk)
}

test('opt-in health bar targeting accepts each major objective, including with portraits disabled',()=>{
  for(const key of ['boss','storm','golem','falcon','sprite']){
    const g=arena(key==='storm'?1201:245),p=g.player
    const b=key==='golem'?g.camps[0]:g[key]??g.bosses[0]
    Object.assign(p,{x:b.x+2,y:b.y})
    g.settings.portraits=false
    g.settings.tapHealthBars=false
    assert.equal(g.tapLock(b,'bar'),false)
    assert.equal(g.lockedTarget(),null)
    g.settings.tapHealthBars=true
    assert.equal(g.tapPortrait(b),false)
    assert.ok(g.tapLock(b,'bar'),key)
    assert.equal(g.lockedTarget(),b)
    assert.equal(g.lockedHero(),null)
    g.tick(dt)
    assert.equal(p.lastStrike.target,b)
    assert.equal(g.tapLock(b,'bar'),false)
    assert.equal(g.lockedTarget(),null)
  }
})

test('touch overlap keeps heroes over eligible monsters and excludes minions, structures and small camps',()=>{
  const g=arena(),b=g.bosses[0],e=g.heroes[5],u=g.player
  Object.assign(u,b.spawn)
  Object.assign(e,b.spawn,{revealed:300})
  const contacts=barContacts(g),box=u=>({u,life:u.life,left:0,top:5,right:100,bottom:16})
  const other=[g.defenses.find(d=>d.team),g.camps.find(m=>m.wild),g.add(1,'minion',b.spawn,500,5,2)]
  for(const unit of other){
    Object.assign(unit,b.spawn)
    assert.equal(g.tapLock(unit,'bar'),false)
  }
  contacts.save([b,...other,e,u].map(box),new Set(),10)
  const hit=contacts.pick(45,10,15,20)
  assert.equal(hit.target,e)
  assert.deepEqual(hit.stack.map(c=>c.target),[e,b])
  contacts.save([box(e)],new Set([b]),30)
  contacts.save([box(b),box(e)],new Set(),40)
  assert.ok(hit.valid())
  assert.equal(hit.stack[1].valid(),false)
  assert.ok(contacts.pick(45,10,45,50).stack[1].valid())
})

test('a reserved bar strike is not handed to a weaker neighbor after losing the original target',()=>{
  for(const change of ['defeat','life','fog','range','reset','option']){
    const g=arena(),b=g.camps[0],u=g.player
    Object.assign(u,{x:b.x+2,y:b.y})
    Object.assign(g.heroes[5],{x:u.x,y:u.y,hp:400,revealed:300})
    assert.ok(g.tapLock(b,'bar'))
    if(change==='defeat')g.hurt(g.heroes[5],b,1e6)
    if(change==='life')b.life++
    if(change==='fog'){
      const concealed=g.concealed.bind(g)
      g.concealed=(v,...args)=>v===b||concealed(v,...args)
    }
    if(change==='range')b.x+=25
    if(change==='reset'){b.x+=2;b.returning=true}
    if(change==='option')g.settings.tapHealthBars=false
    g.tick(dt)
    assert.ok(!g.lockedTarget()&&!g.input.bufferedAttack&&!u.lastStrike,change)
  }
})

test('a walk offers a deliberate lock and one strike even with bar taps off and a closer enemy',()=>{
  for(const key of ['boss','falcon','sprite','golem']){
    const g=arena(),u=g.player
    const b=key==='boss'?g.bosses[0]:key==='golem'?g.camps[0]:g[key]
    g.settings.tapHealthBars=false
    g.scout(u,b,3,40)
    approach(g,b)
    assert.ok(!u.lastStrike&&!g.input.lock&&!g.input.bufferedAttack&&!g.input.order)
    const e=g.heroes[5]
    Object.assign(e,{x:u.x,y:u.y,hp:200,revealed:300})
    assert.equal(g.attackTarget(),e)
    const offer=objectiveFocus(g)
    assert.ok(offer&&useObjectiveFocus(g,offer),key)
    assert.equal(g.input.bufferedAttack.target,b)
    assert.equal(g.input.lock.source,'objective')
    g.tick(dt)
    assert.equal(u.lastStrike.target,b)
    const unlock=objectiveFocus(g)
    assert.equal(unlock,g.input.lock)
    assert.equal(useObjectiveFocus(g,offer),false)
    assert.ok(useObjectiveFocus(g,unlock))
    assert.equal(g.lockedTarget(),null)
  }
})

test('an objective offer uses the same first tap window and rounding as a portrait',()=>{
  const g=arena(),u=g.player,b=g.bosses[0]
  approach(g,b)
  u.next=g.time+.184
  assert.equal(objectiveFocus(g),undefined)
  u.next=g.time+.18
  assert.ok(useObjectiveFocus(g,objectiveFocus(g)))
  for(let j=0;j<5;j++)g.tick(dt)
  assert.ok(!u.lastStrike)
  g.tick(dt)
  assert.equal(u.lastStrike.target,b)
})

test('a queued leg, early arrival, expired offer or user takeover cannot trigger an objective strike',()=>{
  const g=arena(210),u=g.player
  Object.assign(u,{x:50,y:50})
  approach(g)
  assert.ok(g.time<240)
  assert.equal(objectiveFocus(g),undefined)
  g.time=240-dt
  g.tick(dt)
  const offer=objectiveFocus(g)
  assert.ok(offer)
  g.time=245-dt
  g.tick(dt)
  assert.ok(!useObjectiveFocus(g,offer)&&!u.lastStrike&&!g.input.lock)
  const queued=arena()
  approach(queued,queued.bosses[0],true)
  assert.ok(queued.input.order)
  assert.equal(objectiveFocus(queued),undefined)
})

test('a pointer held across a change of target, life, attack state or user intent cannot fire',()=>{
  for(const change of ['new life','kill','stop','order','lock','cooldown','stun','movement','aim','range','recall','new route','reappear','valid']){
    const g=arena(),u=g.player,b=g.bosses[0]
    Object.assign(u,{x:50,y:50})
    approach(g)
    const orders={available:()=>false},nodes={strong:{},time:{},svg:{style:{}}}
    const el={hidden:true,querySelector:key=>nodes[key],setAttribute(){}}
    let press,release
    const update=openingWalk(el,g,orders,(_,activate,read)=>{press=read;release=activate},()=>{
      if(change==='new life')b.life++
      if(change==='kill')g.hurt(g.heroes[5],b,1e6)
      if(change==='stop')g.stopAttacks()
      if(change==='order')g.order({x:50,y:50})
      if(change==='lock')g.lockTarget(b)
      if(change==='cooldown')u.next=g.time+1
      if(change==='stun')u.stun=g.time+1
      if(change==='movement')g.input.move.x=1
      if(change==='aim')g.input.aiming=true
      if(change==='range')u.x+=30
      if(change==='recall')u.recall=g.time+5
      if(change==='new route')g.walkResult={...g.walkResult}
      return true
    },()=>true)
    update(false)
    assert.equal(update.focusLabel(),'Hit Overlord')
    const down=press()
    assert.ok(down)
    if(change==='reappear'){
      b.untargetableUntil=g.time+1
      update(false)
      assert.ok(el.hidden)
      b.untargetableUntil=0
      update(false)
      assert.notEqual(down,press())
    }
    release({},down)
    assert.equal(!!g.input.bufferedAttack,change==='valid',change)
    if(change==='lock')assert.equal(g.input.lock.source,'precise')
    if(change==='order')assert.ok(g.input.order)
  }
})

test('Smite taps and their preview favor a locked objective within reach, while dragging can choose another target',()=>{
  for(const source of ['precise','bar','objective']){
    const g=arena(),u=g.player,b=g.bosses[0],near=g.camps[0]
    Object.assign(u,{x:b.x+6,y:b.y,common:'smite'})
    Object.assign(near,{x:u.x+1,y:u.y})
    const drag={x:1,y:0,distance:1}
    assert.equal(smiteTarget(g,u),near)
    assert.ok(g.lockTarget(b,source))
    const preview=smitePreview(g,u)
    assert.equal(preview.target,b)
    assert.equal(smiteTarget(g,u,drag),near)
    assert.equal(smitePreview(g,u,{smiteUnit:near}).target,near)
    assert.ok(g.useCommon(u))
    assert.equal(b.hp,b.max-preview.damage)
    assert.equal(near.hp,near.max)
  }
})

test('an outdated, protected or distant monster lock confers no Smite priority and preview leaves input intact',()=>{
  for(const change of ['life','blocked','range','lost','disabled']){
    const g=arena(),u=g.player,b=g.bosses[0],near=g.camps[0]
    Object.assign(u,{x:b.x+6,y:b.y,common:'smite'})
    Object.assign(near,{x:u.x+1,y:u.y})
    g.lockTarget(b,'bar')
    const lock=g.input.lock
    if(change==='life')b.life++
    if(change==='blocked')b.invulnerable=g.time+1
    if(change==='range')b.x-=2
    if(change==='lost')b.returning=true
    if(change==='disabled')g.settings.tapHealthBars=false
    assert.equal(smitePreview(g,u).target,near,change)
    assert.equal(g.input.lock,lock)
  }
})
