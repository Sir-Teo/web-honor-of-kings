import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {open} from '../web/nav.js'
import {shroudThreat,windsThreat} from '../web/defensive-skills.js'
import {dist} from '../web/kits.js'
import {lianPoActions} from '../web/assets/lian-po-actions.js'
import {groundWarning,spellLanding,flashZones} from '../web/ground-danger.js'
import {flashLanding} from '../web/common.js'
import {landingGuide} from '../web/flash-danger.js'
import {incomingHits,projectIncoming} from '../web/team-aid.js'
import {evadeSpell} from '../web/bot-combat.js'
import {drillRange} from '../web/practice-cast.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},west={x:-1,y:0}
// The two inner tracks each add 162 + 32 per rank, including at the edge.
const damage=(rank,scale)=>scale?325+65*rank+(scale-1)*2*(162+32*rank):0
const ticks=lianPoActions.magma.contact*30/1000
const [rim,middle,center]=lianPoActions.magma.radii.map(r=>r/1000)
function scene(d=3,id=166){
  const g=new Match(hero(id),{autoAttack:false},null,heroes,null,'Standard',null,hero(105))
  const [u,a]=g.heroes
  Object.assign(a,{x:50,y:48,revealed:30})
  Object.assign(u,{x:50+d,y:48,common:'flash'})
  g.bot=g.defend=()=>{}
  assert.ok(g.cast(a,1))
  function step(n=1){while(n-->0)g.tick(1/30)}
  return {g,u,a,step}
}

test('each exported ring includes its boundary and resolves as one physical spell on the advertised tick',()=>{
  for(const [distance,scale] of [[center,2],[center+.001,1.5],[middle,1.5],[middle+.001,1],[rim,1],[rim+.001,0]]){
    const {g,u,a,step}=scene(distance)
    const power=damage(a.magma.rank,scale)
    const hp=u.hp
    step(ticks-1)
    assert.equal(u.hp,hp)
    const danger=groundWarning(g),hits=incomingHits(g,u)
    if(scale){
      assert.equal(danger.at,ticks/30)
      assert.equal(danger.exit,undefined)
      assert.equal(hits.length,1)
      assert.equal(hits[0].source,danger.zone.strike)
      assert.equal(hits[0].magic,false)
      assert.equal(hits[0].power,power)
      assert.equal(projectIncoming(g,u,hits)[0].hp,hp-power)
    }else{
      assert.equal(danger,undefined)
      assert.ok(!hits?.length)
    }
    step()
    assert.equal(hp-u.hp,power)
    assert.equal(groundWarning(g),undefined)
    assert.equal(g.warnings.length,0)
  }
})

test('walking on the first frame includes the pending slow and selects the lowest reachable tier',()=>{
  for(const [d,until,scale] of [[0,0,1.5],[.6,0,1],[1.8,0,1],[1.8,.2,1],[1.8,1,0],[2,0,0]]){
    const {g,u,a,step}=scene(d)
    u.indomitable=until
    const seed=g.seed,slow=u.slamSlow
    const {exit,zone}=groundWarning(g)
    assert.equal(exit.partial,!!scale)
    assert.equal(exit.scale,scale||undefined)
    assert.equal(u.slamSlow,slow)
    assert.equal(g.seed,seed)
    assert.equal(zone.seen.size,0)
    const power=damage(a.magma.rank,scale)
    g.input.move=exit
    step(ticks-1)
    const gap=dist(u,zone)
    assert.equal(gap>rim?0:gap>middle?1:gap>center?1.5:2,scale)
    step()
    assert.equal(u.taken,power)
  }
})

test('Flash compares the reachable landing with the current ring, including entry and an exact rim hit',()=>{
  for(const [d,v,state,label,scale] of [
    [1,east,'partial','Magma 1×',1],[1,west,'partial','Magma ≈1.5×',1.5],
    [1.1,east,'clear','Clears Magma Slam',0],[2,west,'danger','Magma ≈1.5×',1.5],
    [3,west,'danger','Magma ≈2×',2],[6,west,'danger','Magma ≈1.5× · 0.03s',1.5]
  ]){
    const {g,u,a,step}=scene(d)
    const power=damage(a.magma.rank,scale)
    step(ticks-1)
    const point=flashLanding(u,v)
    const warning=groundWarning(g,point)
    assert.equal(!!warning.landingOnly,d>rim)
    assert.equal(warning.exit,undefined)
    const landing=landingGuide(g,point)
    assert.equal(landing.state,state)
    assert.deepEqual(landing.labels,[label])
    assert.ok(g.useCommon(u,v))
    step()
    assert.equal(u.taken,power)
  }
})

test('the countdown stays on the cast point after Burst Ram and ends with the caster’s life',()=>{
  for(const cancel of [true,false]){
    const {g,u,a,step}=scene(2)
    assert.ok(g.cast(a,0,west))
    step(15)
    const {zone,at}=groundWarning(g)
    assert.equal(at,1)
    assert.equal(zone.x,50)
    assert.equal(a.x,45)
    assert.equal(incomingHits(g,u)[0].source,zone.strike)
    if(cancel){
      g.hurt(u,a,1e6,false,true)
      assert.equal(a.hp,0)
      assert.equal(groundWarning(g),undefined)
      assert.ok(!incomingHits(g,u)?.length)
    }
    step(15)
    assert.equal(u.taken,cancel?0:584)
  }
})

test('protection must outlast the strike and Shroud is spent only by the real hit',()=>{
  for(const id of [167,174]){
    const {g,u,step}=scene(2,id)
    step(ticks-8)
    const hit=id===167?shroudThreat(g,u):windsThreat(g,u).hit
    assert.equal(hit.source,groundWarning(g).zone.strike)
    assert.equal(hit.at,1)
    assert.ok(g.cast(u,id===167?0:1))
    assert.equal(groundWarning(g),undefined)
    step(8)
    assert.equal(u.taken,0)
    if(id===167)assert.ok(u.shield>0&&!u.shroud)
  }
  for(const key of ['immune','invulnerable','untargetableUntil','shroud']){
    const {g,u,step}=scene(2,key==='shroud'?167:166)
    step(ticks-1)
    u[key]=1
    assert.equal(groundWarning(g).zone.kind,'magma')
    u[key]=1.1
    assert.equal(groundWarning(g),undefined)
    assert.deepEqual(flashZones(g,u),[])
    assert.equal(u[key],1.1)
    step()
    assert.equal(u.taken,0)
    if(key==='shroud')assert.equal(u.shroud,0)
  }
})

test('visibility, practice guard, recall and warning preferences gate advice',()=>{
  const {g,u,a,step}=scene(3)
  step(5)
  const point=flashLanding(u,east)
  const visible=g.concealed
  g.concealed=e=>e===a
  assert.equal(groundWarning(g),undefined)
  assert.equal(drillRange(g,1),undefined)
  assert.ok(!incomingHits(g,u)?.length)
  assert.equal(evadeSpell(g,u,1/30),false)
  assert.equal(g.warnings[0].seen.size,0)
  g.concealed=visible
  assert.deepEqual(drillRange(g,1),{action:'Magma Slam',reach:rim,closer:0})
  for(const disable of [()=>g.settings.shotWarnings=false,()=>g.practice.guard.add(u),()=>u.recall=.8]){
    disable()
    assert.equal(groundWarning(g),undefined)
    assert.equal(spellLanding(g,point),undefined)
    g.settings.shotWarnings=true
    g.practice.guard.delete(u)
    u.recall=0
    assert.equal(spellLanding(g,point).clear,true)
  }
})

test('bots react after first sight, take the best available ring and hold it through the blast',()=>{
  for(const [d,damage] of [[0,584],[1,390],[3,0]]){
    const {g,u,step}=scene(d)
    for(let i=0;i<ticks;i++){
      assert.equal(evadeSpell(g,u,1/30),i>=5)
      step()
    }
    assert.equal(u.taken,damage)
  }
})

if(process.env.MAGMA_SWEEP==='1')test('held escape directions reach the indicated ring or better around the river banks',()=>{
  let checked=0
  for(const d of [.05,.6,1.5,1.8,2,2.5,3,3.2,3.5,4,4.75]){
    for(let i=0;i<24;i++)for(const wait of [0,6,15]){
      const angle=i*Math.PI/12,x=50+Math.cos(angle)*d,y=48+Math.sin(angle)*d
      if(!open(x,y))continue
      const {g,u,a,step}=scene(d)
      Object.assign(u,{x,y})
      step(wait)
      const exit=groundWarning(g)?.exit
      if(!exit)continue
      g.input.move=exit
      step(ticks-wait-1)
      const gap=dist(u,a)
      const actual=gap>rim?0:gap>middle?1:gap>center?1.5:2
      assert.ok(actual<=(exit.scale||0),JSON.stringify({d,i,wait,exit,actual}))
      checked++
    }
  }
  assert.ok(checked>650)
})
