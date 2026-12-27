import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {wuyanActions} from '../web/assets/wuyan-actions.js'
import {devaraActions} from '../web/assets/devara-actions.js'
import {tickRate} from '../web/match-clock.js'
import {groundWarning,spellLanding} from '../web/ground-danger.js'
import {blastLabel} from '../web/blast-danger.js'
import {incomingHits,incomingFire} from '../web/team-aid.js'
import {flashLanding} from '../web/common.js'
import {flashThreat,landingGuide} from '../web/flash-danger.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},west={x:-1,y:0}
const {slam}=wuyanActions,{judgment}=devaraActions
const hammer=Math.ceil((slam.release+slam.impact)*tickRate/1000)
const [early,late]=judgment.contacts.map(c=>c.blast*tickRate/1000)
function scene(id,d=id===117?slam.forward/1000:6){
  const g=new Match(hero(166),{autoAttack:false},null,heroes,null,'Standard',null,hero(id))
  const [u,a]=g.heroes
  Object.assign(a,{x:44,y:50,revealed:30})
  Object.assign(u,{x:44+d,y:50,common:'flash'})
  g.bot=g.defend=()=>{}
  assert.ok(g.cast(a,1,{...east,distance:d}))
  const step=(n=1)=>{while(n-->0)g.tick(1/tickRate)}
  return {g,u,a,step}
}

test('Shock and Awe forecasts the center bonus or a full dodge without rolling petrification',()=>{
  for(const [d,move,label,damage] of [
    [0,east,'Center → Rim',840],[2,west,'Rim → Center',1260],[2,east,'Rim → Clear',0],
    [4.2,west,'Entering rim',840],[5.5,east,null,0]
  ]){
    const {g,u,step}=scene(117)
    u.x+=d
    g.input.move=move
    const state=()=>[u.x,u.y,u.hp,g.seed,g.warnings[0].seen.size]
    const before=state(),w=groundWarning(g)
    assert.equal(w&&blastLabel(u,w),label?'Slam · '+label:undefined)
    assert.equal(incomingFire(g,u).damage,damage)
    assert.deepEqual(state(),before)
    step(hammer)
    assert.equal(u.taken,damage)
    assert.equal(groundWarning(g),undefined)
  }
})

test('the last tick counts the exact center and outer boundaries before walking',()=>{
  for(const [d,damage] of [[slam.center/1000,1260],[slam.center/1000+.001,840],[slam.radius/1000,840],[slam.radius/1000+.001,0]]){
    const {g,u,step}=scene(117)
    u.x+=d
    step(hammer-1)
    g.input.move=damage?east:west
    assert.equal(incomingFire(g,u).damage,damage)
    step()
    assert.equal(u.taken,damage)
  }
})

test('walking before orb contact can change the blast tick, avoid a hit or enter at full range',()=>{
  for(const [d,move,tick,damage] of [
    [6,null,late,240],[6,west,early,240],[5.4,east,late,0],[4,east,early,0],[9,west,late,240],[9,east,late,0]
  ]){
    const {g,u,step}=scene(537,d)
    step()
    if(move)g.input.move=move
    const [p]=g.judgments,copy={...p}
    const hits=incomingHits(g,u)
    assert.equal(hits?.length??0,damage?1:0)
    if(damage)assert.equal(hits[0].at,tick/tickRate)
    assert.equal(groundWarning(g),undefined)
    assert.deepEqual(p,copy)
    step(tick-2)
    assert.equal(p.detonate,tick/tickRate)
    assert.equal(u.taken,0)
    step()
    assert.equal(u.taken,damage)
    assert.equal(u.stun>g.time,!!damage)
  }
})

test('Flash changes interception before the orb locks and never duplicates the locked warning',()=>{
  for(const [dir,label,tick,damage] of [[west,'In Judgment · 0.3s',early,240],[east,'Clears Judgment',late,0]]){
    const {g,u,step}=scene(537)
    const point=flashLanding(u,dir)
    assert.equal(flashThreat(g,point),undefined)
    step()
    assert.deepEqual(landingGuide(g,point).labels,[label])
    assert.ok(g.useCommon(u,dir))
    step(tick-2)
    assert.equal(flashThreat(g,point),undefined)
    assert.equal(!!groundWarning(g),!!damage)
    if(damage)assert.equal(incomingHits(g,u).length,1)
    step()
    assert.equal(u.taken,damage)
  }
})

test('immunity removes only the effects it prevents and Shroud must last past impact',()=>{
  for(const [id,tick] of [[117,hammer],[537,late]])for(const effect of ['immune','indomitable','shroud','expired']){
    const {g,u,step}=scene(id)
    step(tick-1)
    if(effect==='expired')u.shroud=tick/tickRate
    else u[effect]=1
    const w=groundWarning(g)
    const blocked=effect==='shroud'||id===117&&effect==='immune'
    assert.equal(!!w,!blocked)
    if(w&&id===537)assert.equal(blastLabel(u,w),effect==='indomitable'?'Judgment · Damage':'Judgment · Knockback')
    const x=u.x
    step()
    assert.equal(!!u.taken,!blocked)
    if(id===537)assert.equal(u.x!==x,!blocked&&effect!=='indomitable')
  }
})

test('a locked Flash cannot promise escape on the impact tick',()=>{
  for(const [id,tick] of [[117,hammer],[537,late]]){
    const {g,u,step}=scene(id)
    step(tick-1)
    u.stun=tick/tickRate
    const point={x:u.x+5,y:u.y}
    assert.deepEqual(spellLanding(g,point),{clear:false,label:'Flash locked · '+(id===117?'Slam':'Judgment')})
  }
})

if(process.env.BLAST_ROUTES)test('held paths agree with actual damage around the center, rim and orb',()=>{
  for(const [id,start,end,radii] of [
    [117,0,hammer,[0,1,1.5,2,3,3.8,4,4.2,5.5]],
    [537,7,late,[0,1,1.5,1.9,2,2.1,2.4,3]]
  ])for(const d of radii)for(let i=0;i<24;i++)for(const sign of [-1,1]){
    const {g,u,step}=scene(id)
    step(start)
    const [zone]=g.warnings
    const x=Math.cos(i*Math.PI/12),y=Math.sin(i*Math.PI/12)
    Object.assign(u,{x:zone.x+d*x,y:zone.y+d*y})
    g.input.move={x:sign*x,y:sign*y}
    const forecast=incomingFire(g,u).damage
    step(end-start)
    assert.equal(forecast,u.taken,[id,d,i,sign].join('/'))
  }
})
