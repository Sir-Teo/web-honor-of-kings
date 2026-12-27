import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {dist} from '../web/kits.js'
import {houYiActions} from '../web/assets/hou-yi-actions.js'
import {groundWarning,groundProtected,spellLanding} from '../web/ground-danger.js'
import {blastLabel,sunTier} from '../web/blast-danger.js'
import {landingGuide} from '../web/flash-danger.js'
import {flashLanding} from '../web/common.js'
import {evadeSpell} from '../web/bot-combat.js'
import {tickRate} from '../web/match-clock.js'
import {projectIncoming,incomingHits} from '../web/team-aid.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},west={x:-1,y:0}
const {release,warning,inner,outer}=houYiActions.afterglow
const first=Math.ceil(release*tickRate/1000),last=Math.ceil((release+warning)*tickRate/1000)
const center=inner/1000,rim=outer/1000
function scene(d=0){
  const g=new Match(hero(167),{autoAttack:false},null,heroes,null,'Standard',null,hero(169))
  const [u,a]=g.heroes
  Object.assign(a,{x:44,y:50,revealed:30})
  Object.assign(u,{x:50+d,y:50,common:'flash'})
  g.bot=g.defend=()=>{}
  const cast=()=>assert.ok(g.cast(a,1,{...east,distance:6}))
  const step=(n=1)=>{while(n-->0)g.tick(1/tickRate)}
  cast()
  return {g,u,a,cast,step}
}

test('the visible circle warns only after release and includes both exact boundaries through impact',()=>{
  for(const [d,tier,scale] of [[0,'Center',1],[center,'Center',1],[center+.001,'Rim',.5],[rim,'Rim',.5],[rim+.001,'Clear',0]]){
    const {g,u,step}=scene(d)
    step(first-1)
    assert.equal(groundWarning(g),undefined)
    step()
    const [zone]=g.warnings
    assert.equal(sunTier(zone,u),tier)
    step(last-first-1)
    const w=groundWarning(g)
    if(scale){
      assert.equal(w.at,last/tickRate)
      assert.equal(w.exit,undefined)
      assert.equal(blastLabel(u,w,false),'Afterglow · '+tier)
    }else assert.equal(w,undefined)
    step()
    assert.equal(u.taken,576*scale)
    assert.equal(u.sunRate||0,.3*scale)
    assert.equal(groundWarning(g),undefined)
  }
})

test('walking warns on entry, changes tier on a turn and uses the last pre-impact position',()=>{
  for(const [d,dir,label,scale] of [
    [4,west,'Entering rim',.5],[3.1,west,'Entering center',1],[2,west,'Rim → Center',1],
    [0,east,'Center → Rim',.5],[2,east,'Rim → Clear',0],[4,east,null,0]
  ]){
    const {g,u,step}=scene(d)
    step(first)
    const before=[u.x,u.y,u.hp,g.seed,u.runDistance,g.warnings[0].seen.size]
    g.input.move=dir
    const w=groundWarning(g)
    if(label){
      assert.equal(blastLabel(u,w,false),'Afterglow · '+label)
      if(d>rim){
        assert.ok(w.entering&&!w.exit)
        g.input.move=east
        assert.equal(groundWarning(g),undefined)
        g.input.move=dir
      }
      if(dir===east)assert.equal(w.exit.x,1)
    }else assert.equal(w,undefined)
    assert.deepEqual([u.x,u.y,u.hp,g.seed,u.runDistance,g.warnings[0].seen.size],before)
    step(last-first-1)
    if(w)assert.ok(dist(w.route,u)<1e-8)
    step()
    assert.equal(u.taken,576*scale)
  }
})

test('a stun, short horizon or unavailable walking control cancels an entry forecast',()=>{
  const {g,u,step}=scene(3.1)
  step(first)
  g.input.move=west
  for(const [obj,key,value] of [[g.input,'attack',true],[g,'botPlayer',true],[u,'stun',2],[u,'windup',true],[u,'teleport',{}]]){
    const old=obj[key]
    obj[key]=value
    assert.equal(groundWarning(g),undefined,key)
    obj[key]=old
    assert.ok(groundWarning(g)?.entering)
  }
  g.input.move={x:0,y:0}
  step(last-first-1)
  g.input.move=west
  assert.equal(groundWarning(g),undefined)
  step()
  assert.equal(u.taken,0)
  assert.ok(u.x<50+rim)
})

test('Flash distinguishes a weaker hit, a return to the center and a landing-only countdown',()=>{
  for(const [d,dir,label,state,scale] of [
    [0,east,'Clears Afterglow','clear',0],
    [1,west,'Afterglow · Rim','partial',.5],
    [2,west,'Afterglow · Rim','danger',.5],
    [2.5,west,'Afterglow · Center','danger',1],
    [4,west,'Afterglow · Center · 0.03s','danger',1],
    [6,west,'Afterglow · Rim · 0.03s','danger',.5]
  ]){
    const {g,u,step}=scene(d)
    step(last-1)
    const point=flashLanding(u,dir)
    const w=groundWarning(g,point)
    assert.equal(!!w.landingOnly,d>rim)
    assert.ok(!w.route&&!w.exit)
    const landing=landingGuide(g,point)
    assert.equal(landing.state,state)
    assert.deepEqual(landing.labels,[label])
    assert.ok(g.useCommon(u,dir))
    step()
    assert.equal(u.taken,576*scale)
  }
})

test('Flash cancels an earlier Recall without claiming a rescue and exposes late landings',()=>{
  const {g,u,step}=scene(1)
  step(first)
  u.recall=(last-1)/tickRate
  const away=flashLanding(u,east),across=flashLanding(u,west)
  assert.equal(groundWarning(g),undefined)
  assert.equal(spellLanding(g,away),undefined)
  assert.ok(groundWarning(g,across).landingOnly)
  assert.deepEqual(spellLanding(g,across),{clear:false,label:'Afterglow · Rim · 0.5s'})
  u.recall=last/tickRate
  assert.equal(spellLanding(g,away).clear,true)
  assert.equal(spellLanding(g,across).partial,true)
})

test('protection must last past impact and physical immunity cannot block a magic field',()=>{
  for(const [key,until,blocked] of [['shroud',last/tickRate,false],['shroud',1,true],['invulnerable',1,true],
    ['untargetableUntil',1,true],['immune',1,false],['indomitable',1,false]]){
    const {g,u,step}=scene()
    step(first)
    u[key]=until
    const p=flashLanding(u,east)
    assert.equal(!!groundWarning(g),!blocked,key)
    assert.equal(!!spellLanding(g,p),!blocked,key)
    if(blocked)assert.equal(evadeSpell(g,u,1/tickRate),false)
    assert.equal(u[key],until)
    step(last-first)
    assert.equal(u.taken,blocked?0:576,key)
    if(key==='indomitable')assert.ok(!u.sunRate)
  }
})

test('an earlier field spends Shroud exactly once even when the archer leaves sight',()=>{
  const {g,u,a,cast,step}=scene()
  step(first)
  a.cd[1]=0
  cast()
  step(first)
  a.revealed=0
  a.hiddenUntil=4
  u.shroud=2
  const w=groundWarning(g)
  assert.ok(g.concealed(a,u.team))
  assert.equal(w.zone,g.warnings[1])
  assert.equal(w.at,(first+last)/tickRate)
  assert.equal(u.shroud,2)
  assert.equal(spellLanding(g,flashLanding(u,east)).label,'Clears Afterglow')
  step(last-2*first)
  assert.equal(u.shroud,0)
  assert.ok(u.shield>0&&!u.sunRate)
  const shield=u.shield
  step(first)
  assert.equal(u.sunRate,.3)
  assert.equal(shield-u.shield,576)
})

test('an earlier visible ground strike spends Shroud at the actual landing and only protects for its guard window',()=>{
  const {g,u,a,step}=scene(4)
  step(first)
  u.shroud=2
  const [zone]=g.warnings,at=last/tickRate
  const prior=g.warn(a,zone,1,.1,'prison')
  prior.strike={u:a,slot:1,power:()=>200,stun:true}
  const p=flashLanding(u,west)
  assert.ok(groundProtected(g,u,zone,at))
  assert.ok(!groundProtected(g,u,zone,at,p))
  prior.at=at-.2
  assert.ok(!groundProtected(g,u,zone,at,p))
  prior.at=at-.2+1/tickRate
  assert.ok(groundProtected(g,u,zone,at,p))
  assert.equal(u.shroud,2)
  assert.equal(prior.seen.size,0)
})

test('guard, replay, settings and a hidden warning cannot disclose a projected entry',()=>{
  const {g,u,step}=scene(4)
  step(first)
  g.input.move=west
  g.practice.guard.add(u)
  assert.equal(groundWarning(g),undefined)
  g.practice.guard.delete(u)
  for(const [obj,key,value] of [[g,'replay',true],[g.settings,'shotWarnings',false],[u,'teleportGuards',1]]){
    const old=obj[key]
    obj[key]=value
    assert.equal(groundWarning(g),undefined)
    obj[key]=old
    assert.ok(groundWarning(g)?.entering)
  }
  g.warnings[0].x=95
  assert.equal(groundWarning(g,{x:95,y:50}),undefined)
})

// Sweep three starting points, including the banks above mid lane.
// Towers and the opposing jungle can both reduce the archer's damage.
if(process.env.AFTERGLOW_ROUTES)test('held walking directions reproduce the forecast in live combat',()=>{
  const outcomes=new Set()
  for(const [x,y] of [[50,50],[55,50],[57,48]])for(const offset of [0,1.4,2.8,3.2])for(let k=0;k<24;k++){
    const g=new Match(hero(166),{autoAttack:false},null,heroes,null,'Standard',null,hero(169))
    const [u,a]=g.heroes
    Object.assign(a,{x:x-offset-5,y,revealed:30})
    Object.assign(u,{x,y})
    g.bot=g.defend=()=>{}
    assert.ok(g.cast(a,1,{...east,distance:5}))
    const step=n=>{while(n-->0)g.tick(1/tickRate)}
    step(first)
    const [zone]=g.warnings,angle=k*Math.PI/12
    g.input.move={x:Math.cos(angle),y:Math.sin(angle)}
    const guide=groundWarning(g)
    const tier=guide?sunTier(zone,guide.route):'Clear'
    const scale=tier==='Clear'?0:tier==='Rim'?.5:1
    const at=last/tickRate,spell={u:a,spell:true,magic:true,at,power:576*scale}
    assert.equal(incomingHits(g,u)?.[0].power??0,spell.power)
    const [event]=projectIncoming(g,u,[spell])
    const budget=g.walkSpeed(u,g.input.move)*(last-first-1)/tickRate
    step(last-first-1)
    if(dist(u,{x,y})<budget-1e-6)outcomes.add('Wall')
    if(guide){
      assert.ok(dist(u,guide.route)<1e-8)
      if(guide.entering)outcomes.add('Entry')
    }
    assert.equal(tier,sunTier(zone,u))
    step(1)
    assert.ok(Math.abs(event.hpLoss-u.taken)<1e-8)
    assert.equal(u.sunRate||0,.3*scale)
    outcomes.add(tier)
  }
  assert.deepEqual(outcomes,new Set(['Wall','Entry','Center','Rim','Clear']))
})
