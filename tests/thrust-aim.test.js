import {linearFlight} from './flight-fixture.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {rideNimbus} from '../web/wukong.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {thrustGuide} from '../web/thrust-aim.js'
import {castAreas} from '../web/ground-aim.js'
import {flashLanding} from '../web/common.js'
import {requestSkill} from '../web/skill-buffer.js'
import {open,travel} from '../web/nav.js'
import {coversStrike} from '../web/strike-shapes.js'
import {slashArea} from '../web/lu-bu.js'

const east={x:1,y:0},west={x:-1,y:0}
const close=(a,b)=>assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-7)
function scene(x=51.5){
  const g=new Match(heroes.find(h=>h.id===123),{leadAim:true,autoAttack:false,portraits:true})
  const u=g.player,e=g.heroes[5]
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.time=30
  Object.assign(u,{x:50,y:48,ranks:[1,1,1],nextShop:99,common:'flash'})
  Object.assign(e,{x,y:48,hp:5000,max:5000,revealed:99,nextShop:99})
  const guide=(hidden=new Set(),blink)=>thrustGuide(g,hidden,blink)
  const hold=(aim,portrait)=>{
    const {v,target}=g.resolveCast(u,0,aim,portrait)
    Object.assign(g.input,{shape:shape(u.hero,0),preview:v,castTarget:target})
    return guide()
  }
  const cast=aim=>{
    g.input.preview=g.input.castTarget=null
    assert.ok(requestSkill(g,0,aim))
  }
  const step=n=>{while(n-->0)g.tick(1/30)}
  function run(v=e,dir=west,speed=5){
    v.observed={x:v.x,y:v.y,at:g.time,speed,life:v.life,dx:dir.x,dy:dir.y}
    g.bot=(h,dt)=>{if(h===v){travel(v,dir,speed*dt);v.moving=true}}
  }
  return {g,u,e,run,guide,hold,cast,step}
}

test('the 200-degree arc catches a crossing hero and still hits if they stop',()=>{
  for(const stop of [false,true]){
    const {g,u,e,run,guide,hold,cast,step}=scene()
    run()
    const view=hold(),hit=view.contacts.get(e)
    assert.ok(coversStrike(slashArea,u,view.plan.dir,e))
    assert.ok(coversStrike(slashArea,u,view.plan.dir,view.trails[0].p))
    assert.equal(view.trails[0].inside,true)
    assert.equal(hit.label,'−600 HP')
    assert.equal(hit.at,30+20/30)
    cast()
    if(stop)g.bot=()=>{}
    step(19)
    assert.equal(e.hp,5000)
    assert.equal(guide().contacts.get(e).remaining,hit.remaining)
    step(1)
    assert.equal(e.hp,hit.remaining)
    assert.ok(u.enchant>g.time)
    assert.equal(guide(),undefined)
  }
})

test('a lock can lead, while a portrait, a drag or lack of recent sight keeps the bearing',()=>{
  const {g,u,e,run,guide,hold}=scene()
  run()
  assert.ok(g.lockHero(e))
  assert.ok(hold().contacts.has(e))
  assert.ok(!hold(null,e).contacts.has(e))
  assert.equal(hold(east).trails[0].inside,false)
  assert.equal(guide(new Set([e])).contacts.size,0)
  assert.equal(guide(new Set([e])).trails.length,0)
  assert.deepEqual(g.resolveCast(u,0,east).v,east)
  e.observed.at-=.2
  assert.equal(g.resolveCast(u,0).v.x,1)
  run()
  g.settings.leadAim=false
  assert.equal(g.resolveCast(u,0).v.x,1)
  g.input.cancel=true
  assert.equal(guide(),undefined)
})

test('a runner leaving the radius loses the hit label and gets a miss trail',()=>{
  const {e,run,hold,cast,step}=scene(54)
  run(e,east,4)
  const view=hold()
  assert.equal(view.contacts.size,0)
  assert.equal(view.trails[0].inside,false)
  assert.match(view.hint,/No visible hero hit/)
  cast()
  step(20)
  assert.equal(e.hp,5000)
})

test('steering and buffered taps use the walk before the impact tick, even if the target passes behind',()=>{
  for(const wait of [0,6])for(const control of ['silence','stun']){
    const {g,u,e,guide,hold,cast,step}=scene()
    if(wait)u[control]=g.time+wait/30
    g.input.move=east
    const held=hold()
    assert.ok(held.plan.dir.x<0)
    const [arc]=castAreas(g,undefined,undefined,undefined,undefined,undefined,undefined,held.plan)
    assert.equal(arc.point,held.plan.frame.origin)
    assert.equal(arc.radius,5.25)
    cast()
    if(wait){
      const queued=guide()
      assert.ok(queued.plan.queued)
      close(queued.plan.dir,held.plan.dir)
      step(wait)
    }
    close(u.halberdSlash.dir,held.plan.dir)
    step(19)
    close(u,arc.point)
    step(1)
    assert.equal(e.hp,held.contacts.get(e).remaining)
  }
})

test('a projected hit respects shields, physical immunity, Shroud expiry and the original attack bonus',()=>{
  for(const mode of ['shield','immune','shroud','expires','recall']){
    const {u,e,hold,guide,cast,step}=scene(54)
    u.bonus={attack:100}
    if(mode==='shield')Object.assign(e,{shield:350,shieldUntil:31})
    if(mode==='immune')e.immune=31
    if(mode==='shroud'||mode==='expires')e.shroud=mode==='expires'?30.6:31
    if(mode==='recall')e.recall=30.3
    const blocked=mode==='shroud'||mode==='recall'
    const view=hold()
    assert.equal(view.contacts.has(e),!blocked,mode)
    if(mode==='shroud')assert.equal(e.shroud,31)
    cast()
    u.bonus.attack=0
    if(!blocked){
      const result=view.contacts.get(e)
      assert.equal(result.absorbed,mode==='shield'?350:0)
      assert.equal(result.remaining,mode==='shield'?4550:4200)
      assert.equal(guide().contacts.get(e).remaining,result.remaining)
    }
    step(20)
    assert.equal(e.hp,view.contacts.get(e)?.remaining??5000,mode)
  }
})

test('Flash keeps the original bearing and remaining clock, then follows the landing walk',()=>{
  const {g,u,e,guide,cast,step}=scene(58)
  cast(east)
  step(12)
  g.input.move=east
  Object.assign(g.input,{preview:east,shape:shape(u.hero,3,'flash')})
  const blink=flashLanding(u,east),view=guide(new Set(),blink)
  assert.equal(view.plan.slot,3)
  assert.equal(view.plan.dir,u.halberdSlash.dir)
  assert.equal(view.plan.frame.at,30+20/30)
  assert.ok(view.plan.frame.origin.x>blink.x)
  g.input.preview=null
  assert.ok(g.useCommon(u,east))
  step(7)
  close(u,view.plan.frame.origin)
  step(1)
  assert.equal(e.hp,view.contacts.get(e).remaining)
})

test('Group aim can add a hero running into reach without turning for hidden or locked targets',()=>{
  for(const mode of ['group','hidden','locked','single']){
    const {g,e,run,hold,cast,step}=scene(52)
    const other=g.heroes[6]
    Object.assign(other,{x:44,y:48,hp:6000,max:6000,revealed:99,nextShop:99})
    run(other,east,4)
    g.settings.groupAim=mode!=='single'
    if(mode==='locked')assert.ok(g.lockHero(e))
    if(mode==='hidden')g.concealed=v=>v===other
    const view=hold()
    assert.equal(view.plan.target,e)
    assert.ok(view.contacts.has(e))
    assert.equal(view.contacts.has(other),mode==='group',mode)
    cast()
    step(20)
    assert.equal(e.hp,4400)
    assert.equal(other.hp,mode==='group'?5400:6000,mode)
  }
})

if(process.env.THRUST_SWEEP)test('Thrust previews match contact across crossing angles, banks and joystick directions',()=>{
  let hits=0,misses=0
  for(const [x,y] of [[50,48],[46,52],[43,41]])for(let i=0;i<24;i++){
    const a=i*Math.PI/12,dx=Math.cos(a),dy=Math.sin(a)
    for(const d of [1.5,4.9])for(const dir of [{x:-dx,y:-dy},{x:-dy,y:dx},{x:dx,y:dy}]){
      if(!open(x,y)||!open(x+d*dx,y+d*dy))continue
      for(const move of [null,east,west]){
        const {g,u,e,run,hold,cast,step}=scene()
        Object.assign(u,{x,y})
        Object.assign(e,{x:x+d*dx,y:y+d*dy})
        if(move)g.input.move=move
        run(e,dir)
        assert.ok(g.lockHero(e))
        const view=hold(),hit=view.contacts.get(e)
        cast()
        step(19)
        close(u,view.plan.frame.origin)
        step(1)
        assert.equal(e.hp,hit?.remaining??5000,JSON.stringify({x,y,i,d,dir,move}))
        if(hit)hits++
        else misses++
      }
    }
  }
  assert.ok(hits>200&&misses>100)
  console.log({hits,misses})
})

test('Thrust samples visible Nimbus flights beyond normal stride reach and drops an interrupted route',()=>{
  for(const lead of [false,true])for(const [x,y,age,inside] of [[51.5,48,.65,false],[37,61,.65,true],[47,51,.2,true]]){
    const {g,e,hold,cast,guide,step}=scene(x)
    g.settings.leadAim=lead
    Object.assign(e,{y,recall:g.time+6})
    linearFlight(e,g.time+.65-age)
    const flight=structuredClone(e.nimbus)
    const held=hold(east)
    assert.equal(held.contacts.has(e),inside)
    assert.equal(held.trails[0].inside,inside)
    assert.equal(guide(new Set([e])).trails.length,0)
    assert.equal(guide(new Set([e])).contacts.size,0)
    assert.deepEqual(e.nimbus,flight)
    cast(east)
    step(19)
    close(e,held.trails[0].p)
    assert.equal(guide().contacts.has(e),inside)
    step(1)
    assert.equal(e.hp,held.contacts.get(e)?.remaining??5000)
    assert.equal(!!e.nimbus,!inside)
  }
  const {g,e,guide,cast,step}=scene()
  e.recall=g.time+6
  assert.ok(rideNimbus(e,g.time-.65))
  cast(east)
  assert.ok(!guide().contacts.has(e))
  g.interruptRecall(e)
  const hit=guide()
  assert.equal(hit.trails.length,0)
  assert.ok(hit.contacts.has(e))
  step(20)
  assert.equal(e.hp,hit.contacts.get(e).remaining)
})

test('an assisted tap turns for a crossing Nimbus while a fixed bearing stays manual',()=>{
  for(const manual of [true,false]){
    const {g,e,hold,cast,step}=scene(47)
    Object.assign(e,{y:51,recall:g.time+6})
    assert.ok(rideNimbus(e,g.time-.2))
    assert.ok(g.lockHero(e))
    const dir=manual?west:undefined
    const view=hold(dir)
    assert.equal(view.contacts.has(e),!manual)
    cast(dir)
    step(20)
    assert.equal(e.hp,manual?5000:4400)
  }
})

test('a completed flick can cross the tip of a queued Thrust only on its original tick',()=>{
  for(const lock of ['silence','stun'])for(const wait of [0,1,5]){
    const {g,u,e,guide,hold,cast,step}=scene(55.35)
    u[lock]=g.time+wait/30
    g.input.flick=east
    const view=hold(east)
    const expected=!wait||lock==='silence'
    assert.equal(view.contacts.has(e),expected)
    cast(east)
    close(guide().plan.frame.origin,view.plan.frame.origin)
    g.input.move=east
    step(1)
    g.input.flick=undefined
    g.input.move={x:0,y:0}
    close(u,view.plan.frame.origin)
    step(18+wait)
    close(u,view.plan.frame.origin)
    step(1)
    assert.equal(e.hp,expected?view.contacts.get(e).remaining:5000)
  }
})

test('Thrust follows a committed Tempest through held drags, queued taps and the released swing',()=>{
  for(const lead of [false,true])for(const inward of [true,false])for(const tap of [false,true]){
    const {g,u,e,hold,guide,step}=scene()
    g.settings.leadAim=lead
    Object.assign(u,{x:46,y:44,silence:30.2})
    Object.assign(e,g.makeHero(heroes.find(h=>h.id===193),1,0),
      {x:49,y:44+(inward?5.5:2),ranks:[1,1,1],hp:5000,max:5000,nextShop:99,revealed:99})
    assert.ok(g.cast(e,1,{x:0,y:inward?-1:1}))
    const aim=tap?null:east
    const view=hold(aim)
    assert.equal(view.contacts.has(e),inward)
    assert.equal(guide(new Set([e])).trails.length,0)
    g.input.preview=g.input.castTarget=null
    assert.ok(requestSkill(g,0,aim))
    step(3)
    close(guide().plan.dir,view.plan.dir)
    step(3)
    close(u.halberdSlash.dir,view.plan.dir)
    assert.equal(guide().contacts.has(e),inward)
    step(20)
    assert.equal(e.hp,view.contacts.get(e)?.remaining??e.max)
    close(e,view.trails[0].p)
  }
})

test('Thrust follows visible takeoff and touchdown and keeps a swing released before launch',()=>{
  for(const age of [0,24,25,42])for(const queued of [false,true]){
    const {g,u,e,guide,hold,cast,step}=scene()
    Object.assign(u,{x:46,y:44})
    Object.assign(e,g.makeHero(heroes.find(h=>h.id===123),1,0),
      {x:age?54:49,y:44,ranks:[1,1,1],hp:5000,max:5000,revealed:99,nextShop:99})
    assert.ok(g.cast(e,2,{x:-1,y:0,distance:age?5:1}))
    step(age)
    const wait=queued?3:0
    u.silence=g.time+wait/30
    const view=hold(east),hit=view.contacts.get(e)
    const stopped=age===42&&queued
    assert.equal(!!view.interrupted,stopped)
    if(stopped)assert.equal(view.hint,'Lu Bu interrupts Thrust')
    else if(age+wait+20>=45){
      assert.equal(hit.label,'Landing · −600 HP')
      assert.deepEqual(hit.landing,e.halberd.to)
    }else assert.equal(view.hint,'Lu Bu dodges')
    assert.ok(!guide(new Set([e])).description.includes('Lu Bu'))
    cast(east)
    assert.equal(guide().hint,view.hint)
    step(wait+20)
    assert.equal(u.cd[0]>g.time,!stopped)
    assert.equal(e.hp,hit?.remaining??e.max)
  }
})
