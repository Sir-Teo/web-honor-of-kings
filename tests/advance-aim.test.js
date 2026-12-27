import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {dashGuide} from '../web/dash.js'
import {advanceAim} from '../web/advance-aim.js'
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
