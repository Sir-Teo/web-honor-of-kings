import {lateFlight,linearFlight} from './flight-fixture.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {incomingHits,incomingFire,utilityThreats} from '../web/team-aid.js'
import {piercingDanger,flashPiercing} from '../web/piercing-danger.js'
import {flashLanding} from '../web/common.js'
import {blastLabel} from '../web/blast-danger.js'
import {groundWarning,spellLanding} from '../web/ground-danger.js'
import {landingGuide} from '../web/flash-danger.js'
import {evadeSpell} from '../web/bot-combat.js'
import {shroudThreat} from '../web/defensive-skills.js'
import {rideNimbus} from '../web/wukong.js'
import {channelRisk} from '../web/recall-hud.js'
const hero=id=>heroes.find(h=>h.id===id),east={x:1,y:0},dt=1/30
function setup(d,side,v,id=167){
  const g=new Match(hero(id),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(110))
  const [u,a]=g.heroes
  Object.assign(a,{x:50-v.x*d,y:50-v.y*d,revealed:30,nextShop:Infinity})
  Object.assign(u,{x:50-side*v.y,y:50+side*v.x,hp:15000,max:15000,common:'flash',nextShop:Infinity})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  for(const t of g.defenses)if(t.team===u.team&&t.kind==='tower')t.hp=0
  const step=(n=1)=>{while(n-->0)g.tick(dt)}
  return {g,u,a,step,warning:()=>piercingDanger(g,u),flash:v=>flashPiercing(g,flashLanding(u,v))}
}

function scene(d=8,side=0,burst=false,v=east){
  const match=setup(d,side,v)
  const {g,a,step}=match
  g.cast(a,2,burst?{x:-v.y,y:v.x}:v)
  if(burst){step(30);g.cast(a,2)}
  return match
}

const ticks=hits=>hits?.map(h=>Math.round(h.at*30))??[]
function observe(g,u,step,n){
  const landed=[],hurt=g.hurt
  g.hurt=function(source,target,...args){
    const before=u.taken-u.shield
    const result=hurt.call(this,source,target,...args)
    if(target===u&&u.taken-u.shield>before)landed.push(Math.round(g.time*30))
    return result
  }
  step(n)
  return landed
}

test('Wings counts released arrows only and projects their actual magic damage',()=>{
  const {g,u,a,step,warning,flash}=scene()
  step(25)
  assert.ok(!warning()&&!incomingHits(g,u)&&!flash(east))
  step()
  assert.deepEqual(ticks(warning().hits),[34])
  assert.equal(warning().exit.partial,false)
  step(4)
  assert.deepEqual(ticks(warning().hits),[34,36,37,39])
  assert.equal(warning().exit.partial,true)
  step(3)
  a.volley=null
  const expected=[34,36,37,39,40,42]
  assert.deepEqual(ticks(warning().hits),expected)
  assert.deepEqual(ticks(incomingHits(g,u)),expected)
  assert.ok(incomingHits(g,u).every(h=>h.magic))
  const forecast=incomingFire(g,u)
  assert.deepEqual(observe(g,u,step,12),expected)
  assert.ok(Math.abs(forecast.damage-u.taken)<1e-6)
  assert.ok(!warning()&&!incomingHits(g,u))
})

test('soldier interception respects trailing edges, invulnerability and diagonal ties',()=>{
  for(const until of [0,33,34]){
    const {g,u,a,step,warning}=scene()
    const m=g.add(u.team,'minion',{x:46,y:50},5000,0,0)
    m.untargetableUntil=until/30
    if(!until)m.invulnerable=3
    step(26)
    a.volley=null
    const expected=until===34?[34]:[]
    assert.deepEqual(ticks(warning()?.hits),expected)
    assert.deepEqual(ticks(incomingHits(g,u)),expected)
    assert.deepEqual(observe(g,u,step,12),expected)
    assert.equal(m.hp<5000,until===33)
  }
  // A unit level with the player across a diagonal strip loses the
  // tie by spawn order. A soldier even 0.001 units closer wins it.
  for(const gap of [1e-13,.001]){
    const {g,u,a,step,warning}=scene(8,0,false,{x:Math.SQRT1_2,y:Math.SQRT1_2})
    step(26)
    a.volley=null
    const {x,y}=g.feathers[0].v
    g.add(u.team,'minion',{x:u.x-x*gap+y*.5,y:u.y-y*gap-x*.5},5000,0,0)
    const expected=gap===.001?[]:[34]
    assert.deepEqual(ticks(warning()?.hits),expected)
    assert.deepEqual(observe(g,u,step,10),expected)
  }
})

test('Shroud absorbs the first group and leaves the tail of the volley exposed',()=>{
  const {g,u,a,step,warning}=scene()
  step(33)
  a.volley=null
  assert.ok(g.cast(u,0))
  assert.deepEqual(ticks(warning().hits),[40,42])
  assert.deepEqual(observe(g,u,step,10),[40,42])
})

test('visible arrows retain the warning when the shooter disappears',()=>{
  const {g,u,a,step,warning,flash}=scene()
  step(26)
  a.revealed=0
  a.hiddenUntil=10
  assert.deepEqual(ticks(warning().hits),[34])
  assert.ok(!incomingHits(g,u))
  g.settings.shotWarnings=false
  assert.ok(!warning()&&!flash(east))
})

test('Burst stacks three released waves on a bearing with a gap between rays',()=>{
  for(const angle of [0,Math.PI/12]){
    const {g,u,step,warning}=scene(8,0,true,{x:Math.cos(angle),y:Math.sin(angle)})
    step(14)
    assert.ok(!warning())
    step(5)
    const expected=angle?[]:[52,52,52,54,54,56,56,56]
    assert.deepEqual(ticks(warning()?.hits),expected)
    assert.ok(!warning()?.exit)
    assert.deepEqual(ticks(incomingHits(g,u)),expected)
    assert.deepEqual(observe(g,u,step,12),expected)
  }
})

test('walk guides escape a single arrow and the far edge of a radial stack',()=>{
  for(const burst of [false,true]){
    const {u,a,step,warning,g}=scene(burst?11:8,0,burst)
    step(burst?19:26)
    a.volley=null
    const {exit}=warning()
    assert.equal(exit.partial,false)
    g.input.move=exit
    step(20)
    assert.equal(u.taken,0)
  }
})

test('Flash distinguishes moving along the fan from crossing it or leaving Burst range',()=>{
  for(const [burst,dir,label,n] of [[false,east,'In volley',40],[false,{x:0,y:-1},'Clears arrows',34],
    [true,{x:0,y:-1},'In Burst',53],[true,east,'Clears arrows',52]]){
    const {g,u,a,step,flash}=scene(8,0,burst)
    step(burst?19:30)
    a.volley=null
    const clear=label==='Clears arrows'
    assert.deepEqual(flash(dir),{clear,label,at:n/30})
    assert.ok(g.useCommon(u,dir))
    assert.equal(observe(g,u,step,20)[0],clear?undefined:n)
  }
})

test('Dread forecasts fear on the first Burst tick and warns of damage interrupting Recovery',()=>{
  for(const d of [5,5.001]){
    const {g,u,a,step}=scene(d,0,true)
    const power=150+.3*a.magic
    const predicted=incomingFire(g,u)?.damage??0
    for(let i=0;i<15;i++){
      const w=groundWarning(g)
      if(d>5)assert.ok(!w&&!shroudThreat(g,u)&&!utilityThreats(g,u))
      else{
        assert.equal(w.name,'Fear')
        assert.ok(Math.abs(w.zone.radius-5)<1e-7)
        assert.equal(w.at,1.5)
        assert.equal(shroudThreat(g,u).at,1.5)
        assert.deepEqual(utilityThreats(g,u),{recall:1.5,recovery:1.5})
        assert.equal(incomingHits(g,u)[0].power,power)
      }
      step()
    }
    assert.ok(!groundWarning(g))
    assert.equal(predicted>0,d===5)
    assert.ok(Math.abs(u.taken-predicted)<1e-6)
    assert.equal(u.fearUntil,d===5?2:undefined)
    assert.equal(u.dread,d===5?3.5:undefined)
  }
})

test('the visible windup follows Garuda and disappears on loss of vision or caster life',()=>{
  const {g,u,a,step}=scene(4,0,true)
  const w=groundWarning(g)
  assert.equal(w.zone.x,a.x)
  a.x-=2
  assert.ok(!groundWarning(g))
  a.x+=1
  assert.equal(groundWarning(g).zone.x,a.x)
  a.hiddenUntil=10
  a.revealed=0
  assert.ok(!groundWarning(g)&&!spellLanding(g,a)&&!shroudThreat(g,u))
  a.revealed=30
  assert.ok(groundWarning(g))
  a.hp=0
  assert.ok(!groundWarning(g)&&!shroudThreat(g,u))
  a.hp=a.max
  a.life++
  assert.ok(!groundWarning(g)&&!spellLanding(g,a)&&!shroudThreat(g,u))
  step(15)
  assert.ok(!u.dread)
})

test('the walk guide expires when too few movement steps remain to clear fear',()=>{
  for(const walk of [true,false]){
    const {g,u,step}=scene(4,0,true)
    const {exit}=groundWarning(g)
    assert.ok(exit&&!exit.partial)
    if(walk)g.input.move=exit
    step(14)
    if(walk)assert.ok(!groundWarning(g))
    else assert.ok(!groundWarning(g).exit)
    step()
    assert.equal(!!u.dread,!walk)
  }
})

test('Flash can enter or leave fear, with a ring at the unsafe landing only',()=>{
  for(const [d,sign] of [[4,1],[4,-1],[6,-1]]){
    const {g,u,step}=scene(d,0,true)
    step(9)
    const v={x:sign,y:0},point=flashLanding(u,v)
    const risk=landingGuide(g,point)
    assert.equal(risk.state,sign===1?'clear':'danger')
    assert.deepEqual(risk.labels,[sign===1?'Clears fear':d>5?'In fear radius · 0.20s':'In fear radius'])
    assert.equal(!!groundWarning(g,point)?.landingOnly,d>5)
    assert.ok(g.useCommon(u,v))
    step(6)
    assert.equal(!!u.dread,sign===-1)
  }
})

test('control immunity, untargetability and spell block expire on the real fear tick',()=>{
  for(const key of ['indomitable','untargetableUntil','invulnerable','shroud'])for(const until of [1.5,1.51]){
    const {g,u,step}=scene(4,0,true)
    u[key]=until
    assert.equal(!!groundWarning(g),until===1.5,key)
    assert.equal(!!spellLanding(g,u),until===1.5,key)
    step(15)
    assert.equal(!!u.dread,until===1.5,key)
  }
})

test('an earlier visible arrow can consume Shroud, including on a Flash landing',()=>{
  const {g,u,a,step}=scene(4.9)
  step(30)
  assert.ok(g.cast(u,0))
  assert.ok(g.cast(a,2))
  assert.ok(groundWarning(g))
  assert.ok(!spellLanding(g,u).clear)
  const shroud=u.shroud
  assert.equal(spellLanding(g,{x:u.x-3,y:u.y+3}).clear,true)
  assert.equal(u.shroud,shroud)
  step()
  assert.equal(u.shroud,0)
  step(14)
  assert.ok(u.dread)
})

test('bots respect the reaction delay and never dodge an unseen windup',()=>{
  for(const hide of [true,false]){
    const {g,u,a,step}=scene(4.6,0,true)
    if(hide){a.hiddenUntil=10;a.revealed=0}
    for(let n=0;n<15;n++){
      const reacted=evadeSpell(g,u,dt)
      if(hide||n<5)assert.equal(reacted,false)
      if(!hide&&n===5)assert.ok(reacted)
      step()
    }
    assert.equal(!!u.dread,hide)
  }
})

test('a diagonal Flash at exactly five units stays inside the inclusive fear radius',()=>{
  const v={x:Math.SQRT1_2,y:Math.SQRT1_2}
  for(const d of [1,1.001]){
    const {g,u,step}=scene(d,0,true,v)
    assert.equal(spellLanding(g,flashLanding(u,v)).clear,d>1)
    assert.ok(g.useCommon(u,v))
    assert.equal(!!groundWarning(g),d===1)
    step(15)
    assert.equal(!!u.dread,d===1)
  }
})

test('steering across Wings updates the count without promising that stopping clears every arrow',()=>{
  const {g,u,a,step,warning,flash}=scene(8,1.5)
  step(30)
  a.volley=null
  assert.deepEqual(ticks(warning().hits),[37])
  g.input.move={x:0,y:-1}
  const {hits}=warning()
  assert.deepEqual(ticks(hits),[36,37,39])
  assert.ok(hits[0].route.y<u.y&&!hits[0].entering)
  assert.deepEqual(ticks(incomingHits(g,u)),ticks(hits))
  assert.equal(flash({x:0,y:1}).label,'Clears arrows')
  g.input.move={x:0,y:1}
  assert.ok(!warning()&&!incomingHits(g,u))
  g.input.move={x:0,y:-1}
  assert.deepEqual(observe(g,u,step,15),ticks(hits))
})

test('Burst checks each ray along a walk, including late entry through the trailing edge',()=>{
  const {g,u,step,warning}=scene(8,1.5,true)
  step(19)
  assert.ok(!warning()&&!incomingHits(g,u))
  const {seed}=g
  g.input.move={x:0,y:-1}
  const {hits,exit}=warning()
  assert.ok(hits[0].entering&&hits[0].route.y<u.y&&!exit)
  assert.deepEqual(ticks(hits),[54,54,54,54,54,56,56,56])
  assert.deepEqual(ticks(incomingHits(g,u)),ticks(hits))
  g.input.move={x:0,y:1}
  assert.ok(!warning()&&!incomingHits(g,u))
  assert.equal(g.seed,seed)
  g.input.move={x:0,y:-1}
  assert.deepEqual(observe(g,u,step,12),ticks(hits))
})

test('Dread follows steering through entry, reversal and the last walk before Burst',()=>{
  const {g,u,step}=scene(6,0,true)
  const west={x:-1,y:0},safe=flashLanding(u,east),inside=flashLanding(u,west)
  assert.ok(!groundWarning(g)&&!incomingHits(g,u))
  const {seed}=g
  g.input.move=west
  const entry=groundWarning(g)
  assert.equal(blastLabel(u,entry,false),'Fear · Entering')
  assert.ok(entry.route.x<u.x&&!entry.exit)
  assert.equal(entry.at,1.5)
  assert.equal(shroudThreat(g,u).at,entry.at)
  assert.deepEqual(utilityThreats(g,u),{recall:entry.at,recovery:entry.at})
  assert.deepEqual(landingGuide(g,safe).labels,['Clears fear'])
  assert.deepEqual(landingGuide(g,inside).labels,['In fear radius · 0.5s'])
  assert.ok(groundWarning(g,inside).landingOnly)
  g.input.move=east
  assert.ok(!groundWarning(g)&&!shroudThreat(g,u)&&!spellLanding(g,safe))
  g.input.move=west
  g.botPlayer=true
  assert.ok(!groundWarning(g)&&!incomingHits(g,u))
  g.botPlayer=false
  assert.equal(seed,g.seed)
  step(14)
  assert.equal(entry.route.x,u.x)
  assert.ok(!u.dread)
  g.input.move=east
  assert.equal(blastLabel(u,groundWarning(g),false),'Fear')
  step()
  assert.equal(u.fearUntil,2)
})

test('Dread stops prompting Shroud once walking clears the ring and still checks the exact Flash point',()=>{
  const {g,u,step}=scene(4,0,true)
  g.input.move=east
  const leaving=groundWarning(g)
  assert.equal(blastLabel(u,leaving,false),'Fear · Moving clear')
  assert.ok(leaving.route.x>u.x&&!shroudThreat(g,u)&&!incomingHits(g,u))
  assert.ok(!spellLanding(g,flashLanding(u,east)))
  assert.deepEqual(landingGuide(g,flashLanding(u,{x:-1,y:0})).labels,['In volley · 0.03s','In fear radius'])
  step(14)
  assert.equal(leaving.route.x,u.x)
  step()
  assert.ok(!u.dread)
})

test('Dread catches committed dash entries and clears the reverse heading before Burst releases',()=>{
  for(const id of [193,537])for(const entry of [false,true]){
    const {g,u,a,step}=setup(5,0,east,id)
    Object.assign(a,{x:51,y:50})
    Object.assign(u,{x:51,y:entry?55.75:54.85})
    assert.ok(g.cast(a,2,east))
    step(30)
    assert.ok(g.cast(a,2))
    assert.ok(g.cast(u,id===193?1:0,{x:0,y:entry?-1:1}))
    const state=()=>[g.seed,u.x,u.y,u.stun,u.dread,u.hp,g.feathers.map(p=>p.left)]
    const before=state()
    const hit=()=>incomingHits(g,u)?.find(h=>h.stun&&h.slot===2)
    const landing={x:51,y:59}
    const warning=groundWarning(g)
    assert.equal(blastLabel(u,warning,false),entry?'Fear · Entering':'Fear · Moving clear')
    assert.equal(warning.at,1.5)
    assert.ok(!warning.exit)
    assert.equal(hit()?.at,entry?1.5:undefined)
    assert.equal(spellLanding(g,landing)?.label,entry?'Clears fear':undefined)
    assert.equal(spellLanding(g,{x:51,y:50}).clear,false)
    a.hiddenUntil=9
    a.revealed=0
    assert.ok(!groundWarning(g)&&!hit()&&!spellLanding(g,landing))
    a.revealed=30
    assert.deepEqual(state(),before)
    step(14)
    assert.ok(!u.dread)
    step()
    assert.equal(!!u.dread,entry)
  }
})

test('a claw can stop a dash or a held walk inside Dread before the ring resolves',()=>{
  for(const movement of ['Tempest','Thunderblaze','walk','immune','hidden','indomitable']){
    const thunder=movement==='Thunderblaze',walk=movement==='walk'
    const {g,u,a,step}=setup(5,0,east,thunder?537:193)
    const mech=g.makeHero(hero(114),a.team,1)
    Object.assign(mech,{x:51,y:51,ranks:[1,1,1],revealed:30})
    g.heroes.push(mech)
    g.units.push(mech)
    Object.assign(a,{x:51,y:50})
    Object.assign(u,{x:51,y:walk?53.7:52.25})
    assert.ok(g.cast(a,2,east))
    const south={x:0,y:1}
    step(thunder?23:30)
    assert.ok(g.cast(mech,1,south))
    if(thunder)step(7)
    assert.ok(g.cast(a,2))
    if(walk)g.input.move=south
    else assert.ok(g.cast(u,thunder?0:1,south))
    if(movement==='hidden')Object.assign(mech,{hiddenUntil:10,revealed:0})
    if(movement==='immune'||movement==='indomitable')u[movement]=1.36
    const stopped=walk||thunder||movement==='Tempest'
    const warning=groundWarning(g)
    assert.equal(blastLabel(u,warning,false),stopped?'Fear':'Fear · Moving clear',movement)
    assert.equal(incomingHits(g,u)?.find(h=>h.u===a&&h.stun)?.at,stopped?1.5:undefined)
    assert.equal(spellLanding(g,{x:51,y:59})?.label,stopped?'Clears fear':undefined)
    assert.ok(!u.stun&&!u.dread)
    step(14)
    if(stopped)assert.equal(warning.route.y,u.y)
    step()
    assert.equal(!!u.dread,stopped||movement==='hidden')
  }
})

test('a claw landing on the return tick interrupts Recall before Dread',()=>{
  for(const recall of [1.2,1.3,1.4]){
    const {g,u,a,step}=setup(5,0,east)
    Object.assign(a,{x:51,y:50})
    Object.assign(u,{x:51,y:54})
    const mech=g.makeHero(hero(114),a.team,1)
    Object.assign(mech,{x:51,y:51,ranks:[1,1,1],revealed:30})
    g.heroes.push(mech)
    g.units.push(mech)
    assert.ok(g.cast(a,2,east))
    step(30)
    assert.ok(g.cast(mech,1,{x:0,y:1})&&g.cast(a,2))
    u.recall=recall
    const caught=recall>=1.3
    assert.equal(!!groundWarning(g),caught)
    assert.equal(!!incomingHits(g,u)?.some(h=>h.u===a&&h.stun),caught)
    assert.equal(u.recall,recall)
    step(15)
    assert.equal(!!u.dread,caught)
  }
})

test('an arrow spent on Shroud can still protect the walk one tick before the claw',()=>{
  for(const early of [true,false]){
    const {g,u,a,step}=scene(4,1.2)
    const mech=g.makeHero(hero(114),a.team,1)
    Object.assign(mech,{x:50,y:48,ranks:[1,1,1],revealed:30})
    g.heroes.push(mech)
    g.units.push(mech)
    step(early?29:30)
    assert.ok(g.cast(mech,1,{x:0,y:1}))
    if(early)step()
    assert.ok(g.cast(u,0)&&g.cast(a,2))
    g.input.move={x:0,y:-1}
    const warning=groundWarning(g)
    assert.equal(warning.at,1.5)
    assert.ok(u.shroud)
    step(14)
    assert.equal(!!u.stun,!early)
    assert.equal(warning.route.y,u.y)
    step()
    assert.equal(u.dread,3.5)
  }
})

test('only an earlier unblocked arrow can ground a rider inside Dread',()=>{
  for(const aim of ['wide','direct','protected']){
    const {g,u,a,step}=setup(5,0,east)
    Object.assign(a,{x:51,y:50})
    Object.assign(u,{x:51,y:54.85})
    assert.ok(g.cast(a,2,aim==='wide'?east:{x:0,y:1}))
    step(21)
    if(aim==='protected')u.shroud=2
    u.spawn={x:51,y:80}
    u.recall=6
    lateFlight(u,g.time+.65)
    step(9)
    assert.ok(g.cast(a,2))
    const {shroud,recall}=u,safe={...u.nimbus.safe}
    const warning=groundWarning(g)
    assert.equal(blastLabel(u,warning,false),aim==='direct'?'Fear':'Fear · Moving clear')
    assert.equal(!!incomingHits(g,u)?.some(hit=>hit.stun),aim==='direct')
    assert.equal(!!spellLanding(g,{x:51,y:59}),aim==='direct')
    assert.deepEqual(u.nimbus.safe,safe)
    assert.equal(u.recall,recall)
    assert.equal(u.shroud,shroud)
    step(15)
    assert.equal(!!u.dread,aim==='direct')
    assert.equal(!!u.nimbus,aim!=='direct')
  }
})

test('an arrow absorbed by a shield slows Sprint before the Dread check',()=>{
  const {g,u,a,step}=setup(5,0,east)
  Object.assign(a,{x:51,y:50})
  Object.assign(u,{x:51,y:52.6,invulnerable:1.01,shield:3000,shieldUntil:10})
  assert.ok(g.cast(a,2,{x:0,y:1}))
  step(30)
  assert.ok(g.cast(a,2))
  u.sprintUntil=4
  g.input.move={x:0,y:1}
  const warning=groundWarning(g)
  assert.equal(blastLabel(u,warning,false),'Fear')
  assert.equal(incomingHits(g,u).find(hit=>hit.stun).at,1.5)
  assert.equal(spellLanding(g,{x:51,y:59}).label,'Clears fear')
  assert.equal(u.shield,3000)
  step(14)
  assert.equal(warning.route.y,u.y)
  assert.ok(u.shield<3000&&!u.taken&&!u.dread)
  step()
  assert.equal(u.dread,3.5)
})

test('a single pending flick crosses only a nearby Dread boundary',()=>{
  for(const d of [5.05,6]){
    const {g,u,step}=scene(d,0,true)
    g.input.flick={x:-1,y:0}
    assert.equal(!!groundWarning(g)?.entering,d===5.05)
    assert.equal(!!shroudThreat(g,u),d===5.05)
    g.input.move=g.input.flick
    g.input.flick=undefined
    step()
    g.input.move={x:0,y:0}
    step(14)
    assert.equal(!!u.dread,d===5.05)
  }
})

test('walking into a visible volley can spend the block that would have stopped Dread',()=>{
  for(const cross of [true,false]){
    const {g,u,a,step}=scene(4,1.5)
    step(30)
    assert.ok(g.cast(u,0)&&g.cast(a,2))
    const {shroud}=u
    assert.ok(!groundWarning(g))
    g.input.move={x:0,y:-1}
    assert.equal(groundWarning(g).at,1.5)
    assert.equal(spellLanding(g,flashLanding(u,east)).label,'Clears fear')
    assert.equal(u.shroud,shroud)
    if(!cross)g.input.move={x:0,y:0}
    step(5)
    assert.equal(u.shroud===0,cross)
    step(10)
    assert.equal(!!u.dread,cross)
  }
})

function behindSoldier(burst,hp,x=46,y=50){
  const sceneWithArrows=scene(10,0,burst)
  const {g,u,a,step}=sceneWithArrows
  step(burst?19:32)
  a.volley=null
  const soldier=g.add(u.team,'minion',{x,y},hp,0,0)
  return {...sceneWithArrows,soldier}
}

test('A defeated soldier exposes the hero to later arrows, even within one Burst tick',()=>{
  for(const burst of [false,true])for(const [index,hp] of [10,65,120,5000].entries()){
    const {g,u,step,warning,soldier}=behindSoldier(burst,hp)
    const all=burst?[54,54,54,56,56,58,58,58]:[36,38,39,41,42]
    const expected=hp===5000?[]:all.slice(index+1)
    const positions=g.feathers.map(p=>[p.x,p.y,p.left])
    assert.deepEqual(ticks(warning()?.hits),expected)
    assert.deepEqual(ticks(incomingHits(g,u)),expected)
    const damage=incomingFire(g,u)?.damage??0
    assert.equal(soldier.hp,hp)
    assert.deepEqual(g.feathers.map(p=>[p.x,p.y,p.left]),positions)
    assert.deepEqual(observe(g,u,step,16),expected)
    assert.ok(Math.abs(u.taken-damage)<1e-6)
    assert.equal(soldier.hp>0,hp===5000)
  }
})

test('A soldier can walk into or out of the strip before a forward or radial sweep',()=>{
  for(const [burst,x,y,expected] of [
    [false,46,49.5,[]],[false,48,49,[38,39,41,42]],
    [true,48,51.5,[54,54,54]],[true,46,51,[56,56,58,58,58]]
  ]){
    const {g,u,step,warning,soldier}=behindSoldier(burst,5000,x,y)
    Object.assign(soldier,{speed:3.5,lane:1,step:5})
    g.bot=function(e,dt){if(e.kind==='minion')Match.prototype.bot.call(this,e,dt)}
    assert.deepEqual(ticks(warning()?.hits),expected)
    assert.deepEqual(ticks(incomingHits(g,u)),expected)
    assert.deepEqual([soldier.x,soldier.y,soldier.step],[x,y,5])
    assert.deepEqual(observe(g,u,step,16),expected)
    assert.notEqual(soldier.x,x)
  }
})

test('Walking past cover can save the soldier for a later wave',()=>{
  const {g,u,step,warning,soldier}=behindSoldier(true,10,50.75)
  g.input.move=east
  const hits=warning().hits
  assert.equal(hits[0].end,6.75)
  const expected=[55,55,55,57,59,59,59]
  assert.deepEqual(ticks(hits),expected)
  assert.deepEqual(ticks(incomingHits(g,u)),expected)
  assert.deepEqual(observe(g,u,step,6),[55,55,55])
  assert.equal(soldier.hp,10)
  assert.deepEqual(observe(g,u,step,6),expected.slice(3))
  assert.equal(soldier.hp,0)
})

test('Flash checks the remaining arrows behind broken cover at the actual landing',()=>{
  for(const direction of [east,{x:0,y:1}]){
    const {g,u,step,flash,soldier}=behindSoldier(false,10)
    const result=flash(direction)
    assert.equal(result.clear,direction!==east)
    assert.equal(result.label,result.clear?'Clears arrows':'In volley')
    assert.equal(soldier.hp,10)
    assert.ok(g.useCommon(u,direction))
    const actual=observe(g,u,step,18)
    assert.equal(actual[0],result.clear?undefined:Math.round(result.at*30))
  }
})

test('Shroud lasts until Dread only if the soldier intercepts the entire group',()=>{
  for(const hp of [10,5000]){
    const {g,u,a,step}=scene(4.9)
    step(30)
    const m=g.add(u.team,'minion',{x:48,y:50},hp,0,0)
    assert.ok(g.cast(u,0)&&g.cast(a,2))
    const exposed=hp===10
    assert.equal(!!groundWarning(g),exposed)
    assert.equal(spellLanding(g,u)?.label,exposed?'In fear radius':undefined)
    assert.equal(m.hp,hp)
    step(14)
    assert.equal(u.shroud===0,exposed)
    step(1)
    assert.equal(!!u.dread,exposed)
  }
})

test('Sprint and Divine Wind slow on the first unblocked arrow even through a shield',()=>{
  for(const sprint of [true,false])for(const shield of [0,2000]){
    const {g,u,a,step,warning}=scene(10,sprint?-.6:0)
    step(32)
    a.volley=null
    if(sprint)u.sprintUntil=10
    else u.boots=1426
    Object.assign(u,{shield,shieldUntil:4})
    g.input.move=sprint?{x:0,y:1}:{x:-.5,y:Math.sqrt(.75)}
    const before=[u.x,u.y,u.hp,u.shield,u.lastFight,u.combatUntil]
    const expected=sprint?[36,38,39,41,42]:[37,39,40,42]
    assert.deepEqual(ticks(warning().hits),expected)
    assert.deepEqual(ticks(incomingHits(g,u)).sort((a,b)=>a-b),expected)
    assert.deepEqual([u.x,u.y,u.hp,u.shield,u.lastFight,u.combatUntil],before)
    const actual=observe(g,u,step,expected[0]-32)
    assert.deepEqual(actual,[expected[0]])
    assert.deepEqual(ticks(warning().hits),expected.slice(1))
    assert.deepEqual(observe(g,u,step,12),expected.slice(1))
    if(shield)assert.ok(u.hp===u.max&&u.shield<shield)
  }
})

test('Only an exposed hit changes the predicted stride and a flick stays one step',()=>{
  for(const mode of ['shroud','cover','flick']){
    const {g,u,a,step,warning}=scene(10,-.6)
    step(32)
    a.volley=null
    u.sprintUntil=10
    const down={x:0,y:1}
    if(mode==='flick')g.input.flick=down
    else g.input.move=down
    if(mode==='shroud')u.shroud=1.3
    if(mode==='cover')g.add(u.team,'minion',{x:46,y:50},10,0,0)
    const expected=mode==='shroud'?[42]:mode==='cover'?[38,39,41,42]:[36,38,41]
    assert.deepEqual(ticks(warning()?.hits),expected)
    if(mode==='shroud'){
      // The damage forecast needs the blocked contacts to spend Shroud.
      assert.deepEqual(ticks(incomingHits(g,u)),[36,38,39,42])
      assert.equal(u.shroud,1.3)
    }
    if(mode==='flick'){
      g.input.move=down
      g.input.flick=null
      step()
      g.input.move={x:0,y:0}
    }
    assert.deepEqual(observe(g,u,step,16),expected)
  }
})

test('Dodge candidates reuse combat movement only within one forecast',()=>{
  const {g,u,a,step,warning}=scene(10,-.6)
  step(32)
  a.volley=null
  u.sprintUntil=10
  g.input.move={x:0,y:1}
  const speed=g.walkSpeed
  let samples=0
  g.walkSpeed=function(...args){samples++;return speed.apply(this,args)}
  assert.equal(warning().hits.length,5)
  // Replaying all 20 steps for each candidate used over 10,000 samples.
  assert.ok(samples<500,samples)
  g.input.move={x:0,y:-1}
  const predicted=ticks(warning()?.hits)
  assert.ok(predicted.length<5)
  assert.deepEqual(observe(g,u,step,16),predicted)
})

test('a recalling ally screens only the arrows that arrive before the return completes',()=>{
  for(const burst of [false,true])for(const mode of ['early','tie','immune','shield']){
    const {g,u,a,step,warning,flash}=scene(10,0,burst)
    step(burst?19:32)
    a.volley=null
    const ally=g.makeHero(hero(166),u.team,1)
    const first=burst?52:34,recall=(first-(mode==='early'?1:0))/30
    Object.assign(ally,{x:48,y:50,recall,nextShop:Infinity})
    if(mode==='immune')ally.invulnerable=(first+1)/30
    if(mode==='shield')Object.assign(ally,{shield:3000,shieldUntil:10})
    g.heroes.push(ally)
    g.units.push(ally)
    // Flight runs first on a tie. An invulnerable ally intercepts a
    // whole wave and still returns. A normal shield won't save Recall.
    const all=burst?[54,54,54,56,56,58,58,58]:[36,38,39,41,42]
    const expected=mode==='early'?all:mode==='immune'?all.slice(burst?3:1):[]
    const before=[ally.x,ally.y,ally.hp,ally.shield,ally.recall]
    assert.deepEqual(ticks(warning()?.hits),expected)
    assert.deepEqual(ticks(incomingHits(g,u)),expected)
    assert.equal(flash({x:0,y:1})?.label,expected.length?'Clears arrows':undefined)
    assert.deepEqual([ally.x,ally.y,ally.hp,ally.shield,ally.recall],before)
    assert.deepEqual(observe(g,u,step,16),expected)
    assert.equal(ally.returnedAt,expected.length?recall:undefined)
    if(mode==='shield')assert.ok(ally.shield<3000&&ally.taken===0)
  }
})

function riding(burst,x,y,teammate=false){
  const match=scene(10,0,burst)
  const {g,u,a,step}=match
  step(burst?19:32)
  a.volley=null
  const rider=teammate?g.makeHero(hero(167),u.team,1):u
  if(teammate){g.heroes.push(rider);g.units.push(rider)}
  Object.assign(rider,{x,y,recall:g.time+6,nextShop:Infinity})
  linearFlight(rider,g.time)
  return {...match,rider}
}

test('a Nimbus crossing changes cover before the walk, including a forced landing over a wall',()=>{
  for(const [burst,x,y,mode,expected] of [
    [false,48,50,'leaving',[36,38,39,41,42]],
    [false,48,48,'shield',[38,39,41,42]],
    [false,48,48,'soldier',[]],
    [false,45,47,'wall',[36,38,39,42]],
    [true,48,48,'entering',[]],
    [true,48,48,'immune',[58,58,58]],
    [true,48,48,'ko',[54,54,56,56,58,58,58]]
  ]){
    const {g,u,rider,step,warning}=riding(burst,x,y,true)
    if(mode==='shield')Object.assign(rider,{shield:5000,shieldUntil:10})
    if(mode==='immune')rider.invulnerable=g.time+.14
    if(mode==='ko')rider.hp=10
    if(mode==='soldier')g.add(u.team,'minion',{x:46,y:50},65,0,0)
    const state=()=>[rider.x,rider.y,rider.hp,rider.shield,rider.recall,{...rider.nimbus.safe},
      g.feathers.map(p=>[p.x,p.y,p.left])]
    const before=state()
    assert.deepEqual(ticks(warning()?.hits),expected)
    assert.deepEqual(ticks(incomingHits(g,u)),expected)
    assert.deepEqual(state(),before)
    assert.deepEqual(observe(g,u,step,16),expected)
    if(mode==='wall')assert.ok(Math.abs(rider.x-43.575948)<1e-5&&Math.abs(rider.y-48.588454)<1e-5)
    if(mode==='shield')assert.ok(!rider.nimbus&&rider.shield<5000&&rider.taken===0)
  }
})

test('the rider sees the interception point and remaining arrows after Nimbus is interrupted',()=>{
  for(const burst of [false,true])for(const mode of ['normal','shield','immune','shroud']){
    const {g,u,step,warning,flash}=riding(burst,48,48)
    if(mode==='shield')Object.assign(u,{shield:5000,shieldUntil:10})
    if(mode==='immune')u.invulnerable=g.time+.14
    if(mode==='shroud')u.shroud=g.time+.2
    const expected=mode==='shroud'?[]:mode==='immune'?(burst?[55,55,55]:[37]):
      burst?[52,52,52,53,53,55,55,55]:[34]
    const before={...u.nimbus.safe}
    const hits=warning()?.hits
    assert.deepEqual(ticks(hits),expected)
    assert.equal(channelRisk(g)?.recall,expected.length?expected[0]/30:undefined)
    if(expected.length){
      assert.ok(hits[0].entering&&hits[0].route.y>u.y)
      assert.equal(flash({x:0,y:-1})?.label,'Clears arrows')
      assert.deepEqual(ticks(incomingHits(g,u)).sort((a,b)=>a-b),expected)
    }
    assert.deepEqual(u.nimbus.safe,before)
    assert.deepEqual(observe(g,u,step,16),expected)
    assert.equal(!!u.nimbus,!expected.length)
    if(hits)assert.deepEqual([u.x,u.y],[hits[0].route.x,hits[0].route.y])
  }
})

test('a rider leaving the strip gets no stale warning, but a Flash back into it is unsafe',()=>{
  const {g,u,step,warning}=riding(false,48,50)
  assert.equal(warning(),undefined)
  assert.equal(channelRisk(g)?.recall,undefined)
  assert.equal(incomingHits(g,u),undefined)
  const landing={x:49,y:50}
  assert.equal(flashPiercing(g,landing).label,'In volley')
  assert.deepEqual(observe(g,u,step,14),[])
  assert.ok(u.nimbus)
})

test('the last Nimbus tick resolves the arrow before landing even for a fractional deadline',()=>{
  for(const x of [47,48]){
    const {g,u,a,step,warning}=scene(10)
    step(32)
    a.volley=null
    Object.assign(u,{x,recall:g.time+.025})
    assert.ok(rideNimbus(u,g.time))
    const expected=x===47?[33,34,36,37,39]:[]
    assert.deepEqual(ticks(warning()?.hits),expected)
    assert.equal(channelRisk(g)?.recall,x===47?1.1:undefined)
    assert.deepEqual(observe(g,u,step,12),expected)
    assert.equal(u.landedAt,x===48?1.1:undefined)
  }
})

function walkingCover(burst,y,mode){
  const match=scene(10,0,burst)
  const {g,u,a,step}=match
  step(burst?16:29)
  const ally=g.makeHero(hero(166),u.team,1)
  if(['sprint','shield','shroud'].includes(mode))ally.sprintUntil=10
  if(mode==='boots')ally.boots=1426
  if(mode==='hidden')ally.hiddenUntil=10
  let dir={x:0,y:1}
  Object.assign(ally,{x:48,y:y-3*g.walkSpeed(ally,dir)*dt,nextShop:Infinity})
  g.heroes.push(ally)
  g.units.push(ally)
  g.practice.ai=true
  g.bot=(e,t)=>{if(e===ally)g.walk(e,dir,t)}
  step(2)
  if(mode==='turn')dir={x:0,y:-1}
  if(mode==='stop')dir=null
  step()
  a.volley=null
  if(mode==='shield')Object.assign(ally,{shield:5000,shieldUntil:10})
  if(mode==='shroud')ally.shroud=g.time+.12
  return {...match,ally}
}

test('friendly cover follows a walk, stop or turn without using enemy sight',()=>{
  for(const [burst,y,mode,expected] of [
    [false,48.4,'walk',[38,39,42]],
    [false,48.4,'hidden',[38,39,42]],
    [false,50.75,'walk',[36,41]],
    [false,50.75,'stop',[36]],
    [false,50.75,'turn',[39,42]],
    [true,48.4,'hidden',[54,54,54]],
    [true,50.75,'walk',[56,56,58,58,58]],
    [true,50.75,'stop',[]]
  ]){
    const {g,u,ally,step,warning}=walkingCover(burst,y,mode)
    assert.ok(!g.settings.leadAim&&!g.healingTracks)
    if(mode==='hidden')assert.ok(!ally.observed&&g.concealed(ally,1-u.team))
    const state=()=>[ally.x,ally.y,ally.hp,ally.lastFight,{...g.coverTracks.get(ally)}]
    const before=state()
    assert.deepEqual(ticks(warning()?.hits),expected)
    assert.deepEqual(ticks(incomingHits(g,u)),expected)
    assert.deepEqual(state(),before)
    assert.deepEqual(observe(g,u,step,16),expected)
    step(30)
    assert.equal(g.coverTracks,null)
  }
})

test('walking cover slows after a shielded hit but retains its speed through Shroud',()=>{
  for(const [mode,y,expected] of [
    ['sprint',48.75,[39]],['shield',48.75,[39]],['shroud',48.75,[]],['boots',50.75,[36,38,41]]
  ]){
    const {g,u,ally,step,warning}=walkingCover(false,y,mode)
    const before=[ally.lastFight,ally.shroud,ally.shield]
    assert.deepEqual(ticks(warning()?.hits),expected)
    assert.deepEqual([ally.lastFight,ally.shroud,ally.shield],before)
    assert.deepEqual(observe(g,u,step,16),expected)
    if(mode==='shield')assert.ok(ally.shield<5000&&ally.taken===0)
  }
})

test('a dashing teammate intercepts only the Volley or Burst arrows that cross before defeat',()=>{
  for(const [burst,side,hp,expected] of [
    [false,0,10000,[36,38,39,41]],
    [false,2.5,10000,[36]],
    [false,2.5,10,[36,39,41]],
    [true,0,10000,[56,56,58,58,58]],
    [true,1.5,10000,[]],
    [true,1.5,10,[54,54,56,56,58,58,58]]
  ]){
    const {g,u,a,step,warning,flash}=scene(10,0,burst)
    step(burst?19:30)
    a.volley=null
    const blade=Object.assign(g.makeHero(hero(193),u.team,1),{
      x:48,y:50+side,hp,max:10000,ranks:[1,1,1],nextShop:Infinity
    })
    g.heroes.push(blade)
    g.units.push(blade)
    assert.ok(g.cast(blade,1,{x:0,y:side?-1:1}))
    const state=()=>[g.seed,g.time,u.hp,blade.x,blade.y,blade.hp,blade.tempestDash.end,
      g.feathers.map(p=>[p.x,p.y,p.left])]
    const before=state()
    const concealed=g.concealed
    g.concealed=e=>e===blade
    assert.deepEqual(ticks(warning()?.hits),burst?[54,54,54,56,56,58,58,58]:[36,38,39,41])
    g.concealed=concealed
    assert.deepEqual(ticks(warning()?.hits),expected)
    assert.deepEqual(ticks(incomingHits(g,u)).sort((a,b)=>a-b),expected)
    if(burst)assert.equal(flash(east)?.label,expected.length?'Clears arrows':undefined)
    assert.deepEqual(state(),before)
    assert.deepEqual(observe(g,u,step,16),expected)
    assert.equal(blade.hp===0,hp===10)
  }
})

test('the first occupied sweep follows either Tempest dash across the piercing and radial lanes',()=>{
  for(const [kind,side,follow,expected] of [
    ['basic',0,false,[]],['basic',4,true,[14]],
    ['volley',2.5,false,[38,38,39,41]],['volley',2.5,true,[36,41]],
    ['burst',0,false,[]],['burst',2.5,false,[55,55,55,56,56,58,58,58]]
  ]){
    const {g,u,a,step,warning,flash}=setup(10,0,east,193)
    const burst=kind==='burst'
    if(kind==='basic'){
      g.attack(a,u)
      step(6)
    }else{
      assert.ok(g.cast(a,2,burst?{x:0,y:1}:east))
      step(30)
      if(burst){assert.ok(g.cast(a,2));step(19)}
      a.volley=null
    }
    u.y+=side
    u.ranks[1]=1
    const dir={x:0,y:side?-1:1}
    if(follow){
      u.empowered=g.time+4
      g.attack(u,null,dir)
    }else assert.ok(g.cast(u,1,dir))
    assert.ok(u.tempestDash)
    const hits=warning()?.hits
    assert.deepEqual(ticks(hits),expected)
    if(expected.length)assert.ok(hits[0].entering&&hits[0].route)
    if(burst)assert.equal(flash(east)?.label,expected.length?'Clears arrows':undefined)
    assert.deepEqual(ticks(incomingHits(g,u)).sort((a,b)=>a-b),expected)
    const fire=incomingFire(g,u)
    assert.deepEqual(observe(g,u,step,16),expected)
    assert.ok(Math.abs(fire.damage-u.taken)<1e-6)
  }
})

test('a landing catches only the remaining Volley sweeps on its first targetable tick',()=>{
  for(const ally of [false,true]){
    const {g,u,a,step,warning}=setup(10,0,east,ally?167:123)
    const jumper=ally?g.makeHero(hero(123),u.team,1):u
    if(ally){g.heroes.push(jumper);g.units.push(jumper)}
    Object.assign(jumper,{x:ally?48:50,y:46,ranks:[1,1,1],nextShop:Infinity})
    assert.ok(g.cast(jumper,2,{x:0,y:1,distance:4}))
    step(8)
    assert.ok(g.cast(a,2,east))
    step(30)
    a.volley=null
    const expected=ally?[44]:[45,46,47,49]
    assert.deepEqual(ticks(warning()?.hits),expected)
    assert.deepEqual(ticks(incomingHits(g,u)).sort((a,b)=>a-b),expected)
    assert.deepEqual(observe(g,u,step,16),expected)
  }
})

test('Feathers, Volley and Burst count only rays that still reach a dash or its moving cover',()=>{
  for(const [kind,id,ally,expected,advance] of [
    ['basic',537,false,[14]],['volley',537,false,[36,38,41]],
    ['volley',166,true,[36,41]],['burst',537,true,[]],
    ['burst',167,false,[56,56,58,58,58]],['burst',167,true,[54,54,54]],
    ['burst',167,false,[55,55,55,56,56,58,58,58],'dash'],['burst',167,false,[],'vault'],
    ['volley',167,true,[36],'dash'],['volley',167,true,[36,38],'vault'],
    ['burst',167,true,[54,54,54],'dash'],['burst',167,true,[54,54,54,56,56,58,58,58],'vault']
  ]){
    const {g,u,a,step,warning}=setup(10,0,east,ally?167:id)
    const burst=kind==='burst'
    if(kind==='basic'){
      g.attack(a,u)
      step(6)
    }else{
      assert.ok(g.cast(a,2,burst?{x:0,y:1}:east))
      step(30)
      if(burst){assert.ok(g.cast(a,2));step(19)}
      a.volley=null
    }
    const actor=ally?g.makeHero(hero(id),u.team,1):u
    if(ally){
      Object.assign(actor,{x:48,y:50,hp:15000,max:15000,nextShop:Infinity})
      g.heroes.push(actor)
      g.units.push(actor)
    }
    actor.y=53.4
    actor.ranks=[1,1,1]
    if(advance){
      if(advance==='vault')g.add(a.team,'minion',{x:actor.x,y:actor.y-1.7},5000,0,1)
      assert.ok(g.cast(actor,1,{x:0,y:-1}))
    }else if(id===537)assert.ok(g.cast(actor,0,{x:0,y:-1}))
    else{
      const target=g.add(a.team,'minion',{x:actor.x,y:id===167?50.3:49.4},5000,1,1)
      if(id===166)actor.charge=g.time+4
      else actor.empowered=g.time+4
      g.attack(actor,target)
      assert.ok(actor.chargeDash||actor.staffDash)
    }
    if(ally){
      const concealed=g.concealed.bind(g)
      g.concealed=(e,team)=>e===actor||concealed(e,team)
      assert.equal(warning().hits.length,burst?8:4)
      g.concealed=concealed
    }
    const before=u.taken-u.shield
    const hits=warning()?.hits
    assert.deepEqual(ticks(hits),expected)
    if(!ally&&expected.length)assert.ok(hits[0].entering&&hits[0].route)
    assert.deepEqual(ticks(incomingHits(g,u)).sort((a,b)=>a-b),expected)
    const fire=incomingFire(g,u)
    assert.deepEqual(observe(g,u,step,16),expected)
    assert.ok(Math.abs(fire.damage-(u.taken-u.shield-before))<1e-6)
  }
})
