import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {judgmentPreview} from '../web/devara.js'
import {judgmentForecast} from '../web/shot-forecast.js'
import {requestSkill,castOrigin} from '../web/skill-buffer.js'
import {observeMovement} from '../web/bot-combat.js'
import {travel} from '../web/nav.js'
import {shape} from '../web/aim.js'

const east={x:1,y:0},close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
function duel(range,speed=0,dash=false,opponent){
  const hero=id=>heroes.find(h=>h.id===id)
  const g=new Match(hero(537),{leadAim:true,autoAttack:false},null,heroes,null,'Standard',null,hero(opponent))
  const u=g.player,e=g.heroes[opponent?1:5],hidden=new Set()
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  g.time=20
  Object.assign(u,{x:43,y:48,ranks:[1,1,1],level:4})
  Object.assign(e,{x:u.x+range,y:u.y,hp:5000,max:5000,exposed:30})
  const track=()=>e.observed={x:e.x,y:e.y,dx:0,dy:1,speed,at:g.time,life:e.life}
  track()
  if(dash)assert.ok(g.cast(u,0,east))
  const preview=(aim=east)=>{
    Object.assign(g.input,{shape:shape(u.hero,1),preview:aim??g.resolveCast(u,1).v})
    const plan=judgmentPreview(g,hidden)
    return {...plan,...judgmentForecast(g,u,plan)}
  }
  function cast(aim=east){
    const plan=preview(aim),hp=e.hp
    assert.equal(g.judgments.length,0)
    assert.equal(g.warnings.length,0)
    assert.ok(requestSkill(g,1,aim))
    assert.equal(!!g.input.bufferedSkill,dash||u.stun>g.time)
    for(let n=0;n<30;n++){
      g.tick(1/30)
      const blast=g.fx.find(f=>f.judgment)
      if(blast){
        close(g.time,plan.at)
        close(blast.p.x,plan.center.x)
        close(blast.p.y,plan.center.y)
        const hit=plan.splash.get(e)
        close(e.hp,hit?.remaining??hp)
        if(hit)close(Math.max(0,e.stun-g.time),hit.stun)
        return plan
      }
      if(speed)travel(e,{x:0,y:1},speed/30)
      track()
    }
    assert.fail('Orb never detonated')
  }
  return {g,u,e,hidden,preview,cast}
}

test('Judgment starts at the dash endpoint, including the last tick of the dash and its damage',()=>{
  for(const elapsed of [0,1,5]){
    const {g,u,e,preview,cast}=duel(7,0,true)
    for(let i=0;i<elapsed;i++)g.tick(1/30)
    const hp=e.hp,seen=u.lightningDash.seen.size
    const plan=preview()
    close(plan.origin.x,46.52)
    assert.equal(plan.at,20.5)
    assert.equal(plan.target,e)
    assert.equal(plan.splash.get(e).remaining,4520)
    assert.match(plan.hint,/0\.35s stun/)
    assert.equal(e.hp,hp)
    assert.equal(u.lightningDash.seen.size,seen)
    cast()
  }
})

test('a stun stopping the dash moves the preview back, and the dash cannot spend a shield twice',()=>{
  const {g,u,e,preview,cast}=duel(7,0,true)
  e.shroud=21
  u.stun=g.time+.1
  assert.equal(castOrigin(u,1,g.time),u)
  const stopped=preview()
  close(stopped.at,20.6)
  assert.equal(stopped.splash.get(e).protection,'Shroud')
  assert.equal(e.shroud,21)
  cast()
  const fresh=duel(7,0,true)
  fresh.e.shield=300;fresh.e.shieldUntil=22
  assert.equal(fresh.cast().splash.get(fresh.e).remaining,4820)
})

test('a moving interceptor can leave before either blast and a later runner can enter',()=>{
  for(const [range,speed,blast] of [[4,6,.3],[6,5,.5]]){
    const {e,cast}=duel(range,speed)
    const plan=cast()
    assert.equal(plan.target,e)
    assert.equal(plan.blast,blast)
    assert.equal(plan.splash.size,0)
    assert.equal(plan.trails[0].inside,false)
    assert.match(plan.hint,/^Blast in/)
  }
  const {e,cast}=duel(8,6)
  e.y-=3
  e.observed.y=e.y
  const plan=cast()
  assert.equal(plan.target,undefined)
  assert.equal(plan.trails[0].inside,true)
  assert.equal(plan.splash.get(e).remaining,4760)
})

test('automatic Judgment covers a running hero beyond the travel limit and during a queued dash',()=>{
  for(const dash of [false,true]){
    const {g,u,e,preview,cast}=duel(dash?10:8,5,dash)
    assert.equal(preview().splash.size,0)
    assert.equal(g.resolveCast(u,1).target,e)
    assert.ok(g.resolveCast(u,1).v.y>.1)
    assert.equal(g.resolveCast(u,1,east).v.y,0)
    assert.equal(g.resolveCast(u,1,null,e).v.y,0)
    g.settings.leadAim=false
    assert.equal(g.resolveCast(u,1).v.y,0)
    assert.equal(preview().trails.length,0)
    g.settings.leadAim=true
    const plan=cast(null)
    assert.equal(plan.trails[0].inside,true)
    assert.equal(plan.splash.get(e).remaining,4760)
  }
})

test('moving minion samples change the contact branch only while visible',()=>{
  const {g,u,e,hidden,preview}=duel(8)
  const m=g.add(1,'minion',{x:u.x+4,y:u.y-2.8},2000,0,0)
  for(let i=0;i<3;i++){
    g.time+=1/30
    m.moving=true
    m.y+=.15
    observeMovement(g,1/30)
  }
  assert.ok(g.projectileTracks.get(m)?.speed)
  assert.equal(preview().target,m)
  assert.equal(preview().blast,.3)
  hidden.add(m)
  assert.equal(preview().target,undefined)
  assert.equal(preview().blast,.5)
  assert.deepEqual(preview().victims,[e])
  assert.equal(preview().trails.length,0)
  g.settings.leadAim=false
  observeMovement(g,1/30)
  assert.equal(g.projectileTracks,null)
})

test('a clear orb previews everyone at the rim and respects separate spell guards',()=>{
  const {g,e,preview,hidden}=duel(8)
  const ally=g.heroes[6]
  Object.assign(ally,{x:e.x,y:e.y+.4,shroud:21,exposed:30})
  e.immune=21
  const plan=preview()
  assert.match(plan.hint,/2 heroes/)
  assert.equal(plan.splash.get(ally).protection,'Shroud')
  assert.equal(plan.splash.get(e).remaining,4760)
  hidden.add(ally)
  assert.equal(preview().splash.size,1)
  e.recall=20.2
  assert.match(preview().hint,/Recall before impact/)
  g.input.cancel=true
  assert.equal(judgmentPreview(g,hidden),undefined)
})

function crossing(id,gap,offset=0){
  const scene=duel(gap,0,false,id)
  const {g,u,e}=scene
  Object.assign(e,{y:u.y+offset,ranks:[1,1,1],revealed:30})
  if(id===193||id===537)assert.ok(g.cast(e,id===193?1:0,{x:0,y:1}))
  else{
    if(id===166)e.charge=g.time+5
    else e.empowered=g.time+5
    g.attack(e,g.add(u.team,'minion',{x:e.x,y:e.y+4},5000,0,1))
    assert.ok(e.chargeDash||e.staffDash)
  }
  return scene
}

test('Judgment taps follow committed dashes while manual and portrait casts keep their heading',()=>{
  for(const id of [166,167,193,537]){
    const {g,u,e,preview,cast}=crossing(id,7)
    const direct=preview()
    assert.equal(direct.splash.size,0)
    assert.equal(direct.misses[0].target,e)
    assert.match(direct.hint,/dashes clear/)
    assert.equal(g.resolveCast(u,1,east).v.y,0)
    assert.equal(g.resolveCast(u,1,null,e).v.y,0)
    assert.ok(g.resolveCast(u,1).v.y>.25)
    const hit=cast(null)
    assert.equal(hit.trails[0].inside,true)
    assert.equal(hit.misses,undefined)
    if(id===537)assert.equal(hit.splash.get(e).protection,'Shielded')
  }
})

test('an early Judgment contact can dash clear even with walking lead off, or leave before a queued throw',()=>{
  for(const queued of [false,true]){
    const {g,u,e,cast}=crossing(166,4)
    g.settings.leadAim=false
    if(queued)u.stun=g.time+.1
    assert.equal(g.resolveCast(u,1,east).v.y,0)
    close(g.resolveCast(u,1).v.y,g.resolveCast(u,1,null,e).v.y)
    const plan=cast()
    assert.equal(plan.target,queued?undefined:e)
    assert.equal(plan.at,queued?20.6:20.3)
    assert.equal(plan.splash.size,0)
    assert.equal(plan.misses[0].target,e)
  }
})

test('a staff dash can intercept Judgment early, but a hidden or interrupted dash cannot',()=>{
  for(const interrupted of [false,true]){
    const {g,e,hidden,preview,cast}=crossing(167,4,-3)
    hidden.add(e)
    assert.equal(preview().target,undefined)
    assert.equal(preview().trails.length,0)
    hidden.clear()
    if(interrupted)e.stun=g.time+.2
    const plan=cast()
    assert.equal(plan.target,interrupted?undefined:e)
    assert.equal(plan.blast,interrupted?.5:.3)
    assert.equal(plan.splash.has(e),!interrupted)
  }
})

test('a queued Judgment tap uses the dash position at unlock for its bearing and blast branch',()=>{
  for(const lead of [true,false]){
    const {g,u,e,hidden,preview}=crossing(537,4)
    g.settings.leadAim=lead
    g.input.autoAim=true
    u.stun=g.time+.1
    const held=preview(null)
    assert.ok(held.dir.y>0)
    g.input.preview=null
    assert.ok(requestSkill(g,1))
    const queued=judgmentPreview(g,hidden)
    close(held.dir.y,queued.dir.y)
    close(held.at,queued.at)
    for(let i=0;i<Math.round((queued.at-20)*30);i++)g.tick(1/30)
    const blast=g.fx.find(f=>f.judgment)
    close(blast.p.x,queued.center.x)
    close(blast.p.y,queued.center.y)
    assert.equal(e.stun>g.time,held.splash.has(e))
  }
})
