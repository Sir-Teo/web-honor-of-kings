import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {dashGuide} from '../web/dash.js'
import {gaoGuide} from '../web/gao-aim.js'
import {requestSkill} from '../web/skill-buffer.js'
import {skillPath} from '../web/movement-preview.js'
import {travel,open} from '../web/nav.js'

const east={x:1,y:0}
function scene(d=6){
  const g=new Match(heroes.find(h=>h.id===153),{leadAim:true,autoAttack:false})
  const u=g.player,e=g.heroes[5]
  g.time=30
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],nextShop:100})
  Object.assign(e,{x:50+d,y:50,hp:5000,max:5000,shield:0,revealed:100,nextShop:100})
  const guide=(hidden=new Set())=>gaoGuide(g,hidden)
  const hold=aim=>{
    const {v,target}=g.resolveCast(u,2,aim)
    Object.assign(g.input,{preview:v,castTarget:target,shape:shape(u.hero,2),dashPath:dashGuide(g,u,2,v,!!aim)})
    return guide()
  }
  const cast=aim=>{
    g.input.preview=null
    assert.ok(requestSkill(g,2,aim))
  }
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  return {g,u,e,hold,guide,cast,step}
}

function runner(g,e,dir,speed){
  e.observed={life:e.life,x:e.x,y:e.y,at:g.time,speed,dx:dir.x,dy:dir.y}
}

test('Strike measures the swept corners from the retreat through the overhang and hits once',()=>{
  for(const [x,y,n] of [[-1.25,-2.5,14],[-1.251,0,0],[6,0,16],[8.25,2.5,17],[8.251,0,0],[7,-2.501,0]]){
    const {u,e,hold,guide,cast,step}=scene(x)
    e.y+=y
    const view=hold(east)
    assert.equal(view.plan.dash.origin.x,48.75)
    assert.equal(view.plan.to.x,55)
    assert.equal(view.frames.at(-1).n,20)
    const hit=view.contacts.get(e)
    assert.equal(hit?.at,n?30+n/30:undefined)
    assert.equal(guide(new Set([e])).contacts.size,0)
    cast(east)
    const start={...u.strike}
    for(let i=0;i<3;i++)assert.equal(guide()?.contacts.get(e)?.at,hit?.at)
    assert.deepEqual(u.strike,start)
    assert.equal(u.strike.seen.size,0)
    if(n){
      step(n-1)
      assert.equal(e.hp,5000)
      assert.equal(guide().contacts.get(e).at,hit.at)
      step()
      assert.equal(guide(),undefined)
    }
    step(21-n)
    assert.equal(e.hp,hit?.remaining??5000)
    assert.equal(u.x,55)
  }
})

test('the last stationary scan follows a visible stride and stays at the landing after displacement',()=>{
  const {g,u,e,hold,guide,cast,step}=scene(7)
  const dir={x:0,y:-1}
  e.y=56.25
  runner(g,e,dir,6)
  const view=hold(east),hit=view.contacts.get(e)
  assert.equal(hit.at,30+20/30)
  assert.ok(view.trails[0].inside)
  cast(east)
  let latest=hit
  for(let n=1;n<=19;n++){
    step()
    travel(e,dir,.2)
    runner(g,e,dir,6)
    if(n===17){
      assert.ok(!u.strike)
      Object.assign(u,{x:53,y:46,stun:31})
    }
    const current=guide()
    latest=current.contacts.get(e)
    assert.equal(latest.at,hit.at)
    if(n>=17){
      assert.ok(latest.remaining>hit.remaining)
      assert.equal(current.frames.at(-1).area.origin.x,55)
    }
  }
  assert.equal(e.hp,5000)
  step()
  assert.equal(e.hp,latest.remaining)
  assert.equal(guide(),undefined)
})

test('Sling can stun through damage shields and Ice Armor, while a block consumes the contact',()=>{
  for(const mode of ['live','spent','indomitable','ice','shield','shroud','immune','invulnerable','untargetable']){
    const {g,u,e,hold,cast,step,guide}=scene()
    const mark=e.dagger={owner:u,life:u.life,base:140,rate:.12,until:32,heal:10}
    if(mode==='spent')mark.triggered=true
    if(mode==='ice')e.iceArmor=true
    if(mode==='shield')Object.assign(e,{shield:2000,shieldUntil:32})
    if(mode==='indomitable'||mode==='shroud'||mode==='immune'||mode==='invulnerable')e[mode]=31
    if(mode==='untargetable')e.untargetableUntil=30+17/30
    const view=hold(east),hit=view.contacts.get(e)
    const stun=['live','ice','shield','untargetable'].includes(mode)
    assert.equal(hit.stun,stun,mode)
    assert.equal(view.hint.startsWith('Stun in'),stun,mode)
    assert.equal(!!mark.triggered,mode==='spent')
    assert.equal(hit.at,30+(mode==='untargetable'?17:16)/30)
    cast(east)
    step(17)
    assert.equal(e.stun>g.time,stun,mode)
    assert.equal(e.hp,hit.remaining,mode)
    assert.equal(guide(),undefined)
  }
})

test('a dagger expiring on the contact tick reduces projected HP before Strike, even under Shroud',()=>{
  for(const block of [true,false]){
    const {u,e,hold,cast,step}=scene()
    e.dagger={owner:u,life:u.life,base:140,rate:.12,until:30+16/30,heal:10}
    if(block)e.shroud=31
    const hit=hold(east).contacts.get(e)
    assert.equal(hit.stun,false)
    assert.equal(hit.label==='Shroud',block)
    assert.ok(hit.remaining<e.hp)
    cast(east)
    step(16)
    assert.equal(e.hp,hit.remaining)
    assert.ok(!e.stun)
  }
})

test('queued movement, auto aim and drags use the final steering step before silence ends',()=>{
  for(const mode of ['tap','drag','move']){
    const {g,u,e,hold,guide,cast,step}=scene()
    u.silence=30.2
    g.input.move={x:0,y:1}
    if(mode==='move')g.settings.dashAim='move'
    const aim=mode==='drag'?east:null
    const view=hold(aim)
    assert.ok(view.plan.origin.y>u.y)
    assert.deepEqual(skillPath(g).end,view.plan.to)
    cast(aim)
    for(let i=0;i<6;i++){
      assert.ok(dist(guide().plan.to,view.plan.to)<1e-7)
      assert.deepEqual(skillPath(g).end,guide().plan.to)
      step()
    }
    assert.ok(dist(u.strike.end,view.plan.to)<1e-7)
    assert.equal(guide()?.contacts.get(e)?.at,view.contacts.get(e)?.at)
    step(20)
    assert.equal(e.hp,view.contacts.get(e)?.remaining??5000)
  }
})

test('clipping, overlap, interruption and stale or canceled orders cannot invent contacts',()=>{
  const {g,u,e,hold,guide,cast,step}=scene()
  u.x=52
  e.x=59.25
  assert.equal(hold(east).plan.to.x,55.875)
  assert.equal(guide().contacts.size,0)
  e.x=u.x
  u.face=east
  assert.equal(hold().plan.to.x,55.875)
  g.input.cancel=true
  assert.equal(guide(),undefined)
  g.input.cancel=false
  u.silence=30.2
  cast(null)
  const q=g.input.bufferedSkill
  q.life--
  assert.equal(guide(),undefined)
  q.life++
  assert.equal(guide().plan.to.x,55.875)
  step(6)
  assert.ok(guide())
  u.stun=31
  assert.equal(guide(),undefined)
  step(20)
  assert.equal(e.hp,5000)
})

if(process.env.GAO_SWEEP==='1')test('Strike predictions agree with live casts along walls and across moving targets',()=>{
  let checked=0
  for(const [x,y] of [[50,50],[43,41],[56,46]])for(let i=0;i<12;i++){
    const dir={x:Math.cos(i*Math.PI/6),y:Math.sin(i*Math.PI/6)}
    for(const d of [-1,1,4,6.5,8,8.25,8.5])for(const speed of [0,6,-6]){
      const {g,u,e,hold,cast,step}=scene()
      Object.assign(u,{x,y})
      const side=speed<0?6:0
      Object.assign(e,{x:x+dir.x*d-dir.y*side,y:y+dir.y*d+dir.x*side})
      if(!open(e.x,e.y))continue
      const move={x:-dir.y*Math.sign(speed),y:dir.x*Math.sign(speed)}
      if(speed)runner(g,e,move,6)
      const predicted=hold(dir).contacts.get(e)
      cast(dir)
      let actual
      for(let n=1;n<=21;n++){
        step()
        if(e.hp<5000&&!actual)actual=g.time
        if(speed)travel(e,move,.2)
      }
      const name=JSON.stringify({x,y,i,d,speed})
      assert.equal(predicted?.at,actual,name)
      assert.equal(e.hp,predicted?.remaining??5000,name)
      checked++
    }
  }
  assert.ok(checked>600)
})

test('a wounded minion loses the missing-HP portion of Sling before Strike on the same tick',()=>{
  const {g,u,hold,cast,step}=scene()
  const m=g.add(1-u.team,'minion',{x:56,y:50},5000,1,0)
  Object.assign(m,{hp:3600,stun:40,dagger:{owner:u,life:u.life,base:140,rate:.12,until:30+16/30,heal:10}})
  const hit=hold(east).contacts.get(m)
  assert.equal(hit.label,'−750 HP')
  assert.equal(hit.remaining,3600-140-.12*1400-750)
  cast(east)
  step(16)
  assert.equal(m.hp,hit.remaining)
})
