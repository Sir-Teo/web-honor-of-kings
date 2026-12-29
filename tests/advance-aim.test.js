import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {dashGuide} from '../web/dash.js'
import {advanceAim} from '../web/advance-aim.js'
import {rideNimbus} from '../web/wukong.js'
import {skillPath} from '../web/movement-preview.js'
import {observeMovement} from '../web/bot-combat.js'
import {requestSkill} from '../web/skill-buffer.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0}
function scene(d=5){
  const g=new Match(hero(167),{autoAttack:false,leadAim:true,arcana:{}},null,heroes,null,'Standard',null,hero(167))
  const [u,v]=g.heroes
  Object.assign(u,{x:44,y:50,ranks:[1,1,1],nextShop:100})
  Object.assign(v,{x:44+d,y:50,nextShop:100,revealed:10})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const hidden=new Set()
  const aim=()=>{
    const path=dashGuide(g,u,1,east,true)
    Object.assign(g.input,{shape:shape(u.hero,1),preview:east,dashPath:path})
    return {path,view:advanceAim(g,hidden)}
  }
  const add=(d,y=0)=>g.add(1,'minion',{x:44+d,y:50+y},10000,0,1)
  return {g,u,v,step,aim,add,hidden}
}

function compare(s,tick){
  const {g,u,v,step,aim}=s
  const state=()=>[u.x,u.y,v.hp,v.shield,v.shroud,g.seed,g.time,u.mana,...u.cd]
  const before=state(),{path,view}=aim()
  assert.deepEqual(state(),before)
  assert.equal(path.at,tick?tick/30:undefined)
  assert.equal(path.victim,view.target)
  assert.deepEqual(skillPath(g).end,path.end)
  assert.ok(requestSkill(g,1,east))
  if(tick){
    step(tick-1)
    assert.ok(!u.double)
    step()
    assert.deepEqual({x:u.double.x,y:u.double.y},path.contact)
    assert.ok(Math.abs(path.victim.hp-view.remaining)<1e-6,path.victim.hp+' vs '+view.remaining)
  }else assert.equal(view.hint,'Dash only')
  step(25)
  assert.deepEqual({x:u.x,y:u.y},path.end)
  return view
}

test('the guide waits for targetability and vaults only if the last box still reaches',()=>{
  for(const [expiry,tick] of [[0,7],[1,7],[4,7],[7,7],[8,8],[9,null]]){
    const s=scene()
    s.v.untargetableUntil=expiry/30
    const view=compare(s,tick)
    if(tick)assert.match(view.description,/Vault in .*Wukong · −\d+ HP/)
  }
  const s=scene(1)
  s.v.untargetableUntil=6/30
  compare(s,null)
})

test('the first visible body wins, including a soldier that becomes available during the dash',()=>{
  for(const [expiry,tick,first] of [[0,4,true],[6,6,true],[7,7,true],[8,7,false]]){
    const s=scene(),m=s.add(3.1)
    m.untargetableUntil=expiry/30
    const view=compare(s,tick)
    assert.equal(view.target,first?m:s.v)
    assert.equal(m.hp<10000,first)
    assert.equal(s.v.taken>0,!first)
  }
})

test('activation checks the strict execute threshold and the boss multiplier separately',()=>{
  for(const [boss,hp,expected] of [[false,1499,'Execute'],[false,1500,'−320 HP'],[true,1400,'−400 HP']]){
    const s=scene()
    const target=boss?s.g.bosses[0]:s.add(2)
    s.u.bonus={attack:0}
    Object.assign(target,{x:46,y:50,max:10000,hp})
    if(boss)Object.assign(target,{spawn:{x:46,y:50},lastFight:0,aggro:s.u})
    const {view}=s.aim()
    assert.equal(view.target,target)
    assert.equal(view.label,expected)
    assert.ok(requestSkill(s.g,1,east))
    s.step(3)
    assert.equal(target.hp,view.remaining)
    assert.equal(s.u.double.execute,expected==='Execute')
  }
})

test('Shroud, armor, shields and immunity change the hit without removing the jump',()=>{
  for(const [state,label] of [[{shroud:1},'Shroud'],[{immune:1},'Immune'],[{invulnerable:1},'Immune'],
    [{shield:1000,shieldUntil:1},'Shielded'],[{shield:45,shieldUntil:1},null],[{hp:10},'KO']]){
    const s=scene()
    Object.assign(s.v,state)
    const view=compare(s,7)
    if(label)assert.equal(view.label,label)
    if(state.shield===45)assert.ok(Math.abs(view.absorbed-45)<1e-6)
  }
  const s=scene()
  s.g.practice.guard.add(s.v)
  assert.equal(compare(s,7).label,'Guarded')
})

test('queued casts check the delayed contact tick and begin at the staff landing',()=>{
  const s=scene()
  s.u.silence=.3
  s.v.untargetableUntil=.5
  compare(s,16)
  const q=scene(),{g,u,v,aim,step}=q
  u.empowered=5
  g.attack(u,v)
  const {path,view}=aim()
  assert.equal(path.origin,u.staffDash.to)
  assert.equal(view.at,11/30)
  assert.ok(requestSkill(g,1,east))
  step(10)
  assert.ok(!u.double)
  step()
  assert.deepEqual({x:u.double.x,y:u.double.y},path.contact)
  step(22)
  assert.deepEqual({x:u.x,y:u.y},path.end)
})

test('Lead Aim checks visible movement before each scan for both heroes and soldiers',()=>{
  for(const soldier of [false,true]){
    const {g,u,v,step,add,aim}=scene(5.9)
    const target=soldier?add(5):v
    for(let n=1;n<=3;n++){
      g.time=n/30
      target.y=52.5-.2*n
      target.moving=true
      observeMovement(g,1/30)
    }
    const {view,path}=aim()
    assert.equal(view.target,target)
    assert.ok(path.point.y<51.25)
    g.settings.leadAim=false
    assert.equal(aim().view.target,soldier?v:undefined)
    assert.ok(requestSkill(g,1,east))
    for(let n=0;n<8;n++){
      step()
      target.y-=.2
    }
    assert.ok(Math.abs(target.hp-view.remaining)<1e-6)
    assert.deepEqual({x:u.double.x,y:u.double.y},path.contact)
  }
})

test('a completed recall leaves the next visible body to intercept',()=>{
  for(const end of [6,7]){
    const s=scene(),m=s.add(5.8)
    s.v.recall=end/30
    const view=compare(s,end===6?8:7)
    assert.equal(view.target,end===6?m:s.v)
  }
})

test('lost sight, canceled input and unavailable casts remove the forecast',()=>{
  const {g,u,v,aim,hidden}=scene()
  assert.ok(aim().view.target)
  hidden.add(v)
  assert.ok(!advanceAim(g,hidden))
  Object.assign(v,{revealed:0,hiddenUntil:5})
  assert.equal(aim().view.hint,'Dash only')
  g.input.cancel=true
  assert.ok(!aim().view)
  g.input.cancel=false
  u.mana=0
  assert.ok(!aim().view)
})

function crossing(y,{lead=false,dash=false,first=false,wait=0,toward=false,gap=5,opponent=167}={}){
  const g=new Match(hero(167),{autoAttack:false,dashAim:'target',leadAim:lead},null,heroes,null,'Standard',null,hero(dash?193:opponent))
  const [u,v]=g.heroes
  g.time=20
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:46,y:44,level:4,ranks:[1,1,1],silence:g.time+wait/30})
  Object.assign(v,{x:46+gap,y:44+y,level:4,ranks:[1,1,1],revealed:50,hp:10000,max:10000})
  if(first)g.heroes.reverse()
  if(dash)assert.ok(g.cast(v,1,toward?{x:-1,y:0}:{x:0,y:1}))
  const step=n=>{while(n-->0)g.tick(1/30)}
  function view(aim=east){
    const {v:dir}=g.resolveCast(u,1,aim)
    const path=dashGuide(g,u,1,dir,!!aim)
    Object.assign(g.input,{shape:shape(u.hero,1),preview:dir,dashPath:path})
    return advanceAim(g,new Set())
  }
  function check(aim=east){
    const before=[u.x,u.y,v.x,v.y,v.hp,g.time,g.seed],held=view(aim),{path}=held
    assert.deepEqual(skillPath(g).end,path.end)
    assert.deepEqual([u.x,u.y,v.x,v.y,v.hp,g.time,g.seed],before)
    assert.ok(requestSkill(g,1,aim))
    g.input.preview=g.input.shape=g.input.dashPath=null
    if(wait){
      const queued=advanceAim(g,new Set())
      assert.ok(queued.queued)
      assert.deepEqual(queued.path.end,path.end)
      assert.deepEqual(skillPath(g).end,path.end)
      step(wait)
    }
    const launch=u.sweepDash
    assert.ok(launch)
    assert.ok(Math.hypot(held.dir.x-launch.dir.x,held.dir.y-launch.dir.y)<1e-8)
    if(path.origin)assert.ok(Math.hypot(launch.wave.p.x-path.origin.x,launch.wave.p.y-path.origin.y)<1e-8)
    g.input.move={x:0,y:0}
    step(30)
    assert.equal(!!u.double,!!path.victim)
    if(path.victim)assert.ok(Math.abs(v.hp-held.remaining)<1e-6)
    assert.ok(Math.hypot(u.x-path.end.x,u.y-path.end.y)<1e-8)
    return held
  }
  return {g,u,v,view,check,step}
}

test('the last walk before Furious Advance moves the whole box and recomputes a queued smart tap',()=>{
  for(const lead of [false,true])for(const y of [0,1.8])for(const tap of [false,true]){
    const {g,v,check}=crossing(y,{lead,wait:12})
    g.input.move.y=1
    const view=check(tap?null:east)
    assert.equal(view.target===v,tap||y>0)
    assert.ok(view.path.origin.y>45.25)
    assert.equal(view.dir.y===0,!tap)
  }
})

test('Tempest steps count only before the scan, and a later launch can cut a successful vault short',()=>{
  for(const lead of [false,true])for(const first of [false,true]){
    const {v,check}=crossing(-.4,{lead,first,dash:true})
    assert.equal(check().target===v,!first)
    const jump=crossing(-2.5,{lead,first,dash:true})
    const hit=jump.check()
    assert.ok(hit.target===jump.v&&hit.path.stop)
    assert.equal(hit.hint,'Vault interrupted')
  }
})

test('Furious Advance keeps a dragged ray but a lead tap can catch the same visible dash',()=>{
  for(const wait of [0,9]){
    const {g,v,view,check}=crossing(wait?-1.2:0,{wait,dash:true,lead:true})
    assert.equal(view().hint,'Dash only')
    const tap=check(null)
    assert.ok(tap.dir.y>0)
    assert.ok(tap.target===v)
  }
  const hidden=crossing(-2.5,{dash:true,lead:true})
  Object.assign(hidden.v,{revealed:0,hiddenUntil:50})
  assert.equal(hidden.view().hint,'Dash only')
})

test('a visible Nimbus crossing can trigger a vault with walk lead off',()=>{
  const {g,v,view,check}=crossing(-2.5)
  assert.equal(view().hint,'Dash only')
  Object.assign(v,{spawn:{x:51,y:49},recall:24})
  assert.ok(rideNimbus(v,g.time-.3))
  const hit=check()
  assert.ok(hit.target===v&&hit.path.point.y>43)
})

test('a queued Advance changes its landing when steering reverses and clears on cancellation',()=>{
  const {g,v,step}=crossing(1.8,{wait:12})
  g.input.move.y=-1
  assert.ok(requestSkill(g,1,east))
  const queued=()=>advanceAim(g,new Set())
  assert.equal(queued().hint,'Dash only')
  step(2)
  g.input.move.y=1
  const hit=queued()
  assert.ok(hit.target===v)
  assert.deepEqual(skillPath(g).end,hit.path.end)
  g.input.bufferedSkill=null
  assert.equal(queued(),undefined)
  assert.equal(skillPath(g),undefined)
})

test('Tempest can cancel the queue or stop the approach, but cannot undo contact on the same tick',()=>{
  const before=crossing(0,{dash:true,toward:true,wait:15})
  assert.equal(before.view().hint,'Launch before cast')
  assert.ok(requestSkill(before.g,1,east))
  before.step(16)
  assert.ok(!before.g.input.bufferedSkill&&!before.u.sweepDash&&!before.u.cd[1])
  const early=crossing(0,{dash:true,toward:true,wait:12,gap:6})
  assert.equal(early.check().hint,'Dash interrupted')
  const tied=crossing(0,{dash:true,toward:true,wait:12})
  const hit=tied.check()
  assert.equal(hit.at,hit.path.stop.at)
  assert.ok(hit.target===tied.v)
})

function advancing(id,first,wait,enter=false){
  const pair=crossing(enter?4:0,{lead:true,first,wait,gap:3,opponent:id})
  const {g,v}=pair,dy=enter?-1:1
  if(id===537)assert.ok(g.cast(v,0,{x:0,y:dy}))
  else{
    v[id===166?'charge':'empowered']=24
    g.attack(v,g.add(0,'minion',{x:v.x,y:v.y+dy*5.5},5000,1,1))
    assert.ok(v.staffDash||v.chargeDash)
  }
  return pair
}

test('Furious Advance follows visible Staff, Charge and Thunderblaze through the queued scan and landing',()=>{
  for(const id of [167,166,537])for(const first of [true,false])for(const wait of [0,3]){
    const {v,view,check}=advancing(id,first,wait)
    const manual=view()
    // The slower charge still crosses the first scan on a fresh cast.
    const connects=id===166&&!wait
    if(connects)assert.equal(manual.target,v)
    else{
      assert.equal(manual.hint,'Dash only')
      assert.equal(manual.misses[0].target,v)
      assert.match(manual.description,/dashes clear/)
    }
    const hit=check(null)
    assert.equal(hit.target,v)
    assert.equal(hit.position,hit.path.point)
    assert.match(hit.description,/Dash path/)
    assert.equal(hit.dir.y===0,connects)
    const drag=advancing(id,first,wait,true)
    drag.g.settings.leadAim=false
    const contact=drag.check()
    assert.equal(contact.target,drag.v)
    assert.equal(contact.dir,east)
  }
})

test('a hidden charge cannot trigger or advertise a vault and a visible replacement keeps first contact',()=>{
  const {g,v,view}=advancing(166,false,3)
  Object.assign(v,{revealed:0,hiddenUntil:50})
  const hidden=view()
  assert.equal(hidden.hint,'Dash only')
  assert.ok(!hidden.misses&&!hidden.path.miss)
  Object.assign(v,{revealed:50,hiddenUntil:0})
  const soldier=g.add(1,'minion',{x:50,y:44},5000,1,1)
  const hit=view()
  assert.equal(hit.target,soldier)
  assert.ok(!hit.misses&&!hit.path.miss)
})
