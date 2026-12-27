import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {dist} from '../web/kits.js'
import {luBuActions} from '../web/assets/lu-bu-actions.js'
import {tickRate} from '../web/match-clock.js'
import {blastLabel} from '../web/blast-danger.js'
import {flashLanding} from '../web/common.js'
import {incomingHits,incomingFire} from '../web/team-aid.js'
import {shroudThreat,windsThreat} from '../web/defensive-skills.js'
import {groundWarning,spellLanding,unsafeWalk} from '../web/ground-danger.js'
import {evadeSpell} from '../web/bot-combat.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},west={x:-1,y:0}
const thrustTick=Math.ceil(luBuActions.slash.contact*tickRate/1000)
const thrustRadius=luBuActions.slash.radius/1000
function thrustScene(angle,r=4,defender=166,heading=0,x=50,y=50){
  const g=new Match(hero(defender),{auto:false},null,heroes,null,'Standard',null,hero(123))
  const [u,a]=g.heroes
  g.bot=g.defend=()=>{}
  const step=(n=1)=>{while(n-->0)g.tick(1/tickRate)}
  const direction=degrees=>({x:Math.cos(degrees*Math.PI/180),y:Math.sin(degrees*Math.PI/180)})
  const v=direction(heading+angle)
  Object.assign(u,{x:x+v.x*r,y:y+v.y*r})
  Object.assign(a,{x,y,revealed:30})
  assert.ok(g.cast(a,0,direction(heading)))
  return {g,u,a,step}
}

test('Thrust covers both APK edges and the exact reach, enchants on contact and expires on the hit tick',()=>{
  const edge=luBuActions.slash.degrees/2
  for(const [angle,r,hit] of [[0,thrustRadius,true],[0,thrustRadius+1e-6,false],
    [edge,4,true],[-edge,4,true],[edge+.01,4,false],[-edge-.01,4,false],[180,0,true],[180,1,false]]){
    const {g,u,a,step}=thrustScene(angle,r)
    u.immune=2
    const hp=u.hp
    a.ranks[0]++
    for(let i=0;i<thrustTick;i++){
      const w=groundWarning(g)
      assert.equal(!!w,hit)
      assert.equal(!!incomingHits(g,u),hit)
      if(hit){
        assert.equal(blastLabel(u,w),'Thrust · True damage')
        assert.equal(w.at,thrustTick/tickRate)
        assert.equal(w.zone.follow,a)
        assert.equal(w.zone.seen.size,0)
        assert.equal(incomingFire(g,u).damage,720)
        if(i===thrustTick-1)assert.equal(w.exit,undefined)
      }
      assert.equal(u.hp,hp)
      step()
    }
    assert.equal(hp-u.hp,hit?720:0)
    assert.equal(groundWarning(g),undefined)
    assert.equal(incomingHits(g,u),undefined)
  }
})

test('a rear exit can beat the arc even when its outer boundary is unreachable',()=>{
  for(const angle of [-90,90]){
    const {g,u,a,step}=thrustScene(angle,2)
    const w=groundWarning(g)
    assert.ok(w.exit&&!w.exit.partial&&w.exit.x<0)
    const before=[g.seed,u.x,u.y,u.runDistance,a.x,a.y]
    g.input.move=w.exit
    const leaving=groundWarning(g)
    assert.equal(blastLabel(u,leaving),'Thrust · Moving clear')
    assert.ok(dist(leaving.route,a)<thrustRadius)
    assert.equal(incomingHits(g,u),undefined)
    assert.deepEqual([g.seed,u.x,u.y,u.runDistance,a.x,a.y],before)
    step(thrustTick-1)
    assert.ok(dist(u,leaving.route)<1e-8)
    step()
    assert.equal(u.taken,0)
  }
})

test('steering into the rear edge updates spell protection without suggesting physical immunity',()=>{
  for(const id of [167,174]){
    const {g,u,step}=thrustScene(110,3,id)
    assert.equal(groundWarning(g),undefined)
    g.input.move=east
    const entry=groundWarning(g)
    assert.equal(blastLabel(u,entry),'Thrust · Entering')
    assert.ok(!entry.exit&&incomingHits(g,u)[0].pure)
    assert.equal(windsThreat(g,u),undefined)
    g.input.move=west
    assert.equal(groundWarning(g),undefined)
    assert.equal(shroudThreat(g,u),undefined)
    g.input.move=east
    if(id===167){
      assert.equal(shroudThreat(g,u).at,entry.at)
      assert.ok(g.cast(u,0))
      assert.equal(groundWarning(g),undefined)
    }else assert.ok(g.cast(u,1))
    const hp=u.hp
    step(thrustTick)
    assert.equal(hp-u.hp,id===167?0:720)
  }
})

test('another escape guide can cross the rear wedge but cannot cut through Thrust',()=>{
  const {g,u}=thrustScene(180,2)
  assert.equal(unsafeWalk(g,u,null,west,{x:42,y:50},false),false)
  assert.equal(unsafeWalk(g,u,null,east,{x:57,y:50},false),true)
  Object.assign(u,{x:52,y:44})
  assert.equal(unsafeWalk(g,u,null,{x:0,y:1},{x:52,y:56},false),true)
})

test('Thrust keeps its cast heading when Lu Bu turns or Flashes',()=>{
  for(const entering of [false,true]){
    const {g,u,a,step}=thrustScene(0,entering?7:2)
    a.common='flash'
    step(thrustTick-1)
    a.face=west
    assert.equal(!!groundWarning(g),!entering)
    assert.ok(g.useCommon(a,east))
    assert.equal(!!groundWarning(g),entering)
    assert.equal(!!incomingHits(g,u),entering)
    step()
    assert.equal(u.taken>0,entering)
  }
})

test('a held Flash shows the safe back of Thrust and warns of entry on the last tick',()=>{
  for(const entering of [false,true]){
    const {g,u,step}=thrustScene(entering?180:0,2)
    u.common='flash'
    step(thrustTick-1)
    const move=entering?east:west,point=flashLanding(u,move)
    assert.deepEqual(spellLanding(g,point),entering?
      {clear:false,label:'In Thrust · 0.03s'}:{clear:true,label:'Clears Thrust'})
    assert.equal(!!groundWarning(g,point).landingOnly,entering)
    assert.ok(g.useCommon(u,move))
    step()
    assert.equal(u.taken>0,entering)
  }
})

test('defeat, replacement, cover and player preferences remove Thrust advice',()=>{
  const {g,u,a,step}=thrustScene(0,2)
  const w=groundWarning(g)
  const point=flashLanding(u,west)
  for(const [obj,key,value] of [[g,'replay',true],[g.settings,'shotWarnings',false],[u,'teleportGuards',1],
    [u,'invulnerable',.7],[u,'shroud',.7],[u,'untargetableUntil',.7]]){
    const old=obj[key]
    obj[key]=value
    assert.equal(groundWarning(g),undefined)
    assert.equal(spellLanding(g,point),undefined)
    obj[key]=old
  }
  a.revealed=0
  a.hiddenUntil=2
  assert.ok(g.concealed(a,u.team))
  assert.equal(groundWarning(g),undefined)
  assert.equal(spellLanding(g,point),undefined)
  assert.equal(incomingHits(g,u),undefined)
  a.hiddenUntil=0
  a.halberdSlash=null
  assert.equal(groundWarning(g),undefined)
  a.halberdSlash=w.zone.swing
  assert.equal(groundWarning(g).zone,w.zone)
  g.hurt(u,a,1e6,false,true)
  assert.equal(groundWarning(g),undefined)
  assert.equal(incomingHits(g,u),undefined)
  step(thrustTick)
  assert.equal(u.taken,0)
})

test('after reaction time a bot walks past the straight edge and stays behind Lu Bu',()=>{
  const {g,u,a,step}=thrustScene(90,2)
  for(let i=0;i<thrustTick;i++){
    const moved=evadeSpell(g,u,1/tickRate)
    if(i<5)assert.equal(moved,false)
    if(i===5)assert.equal(moved,true)
    step()
  }
  assert.ok(u.x<a.x&&dist(u,a)<thrustRadius)
  assert.equal(u.taken,0)
})

if(process.env.THRUST_ROUTES)test('Thrust guide, walks, Flash and defensive forecasts match contact across 1,440 routes',()=>{
  let exits=0,entries=0
  for(const [x,y] of [[50,50],[55,50]])for(const angle of [-110,-100,-90,0,90,100,110,180])
    for(const d of [1,3,5,5.25,6])for(let k=0;k<6;k++)for(const mode of ['walk','flash','guide']){
      const {g,u,step}=thrustScene(angle,d,166,k*60,x,y)
      const dir={x:Math.cos(k*Math.PI/3+angle*.03),y:Math.sin(k*Math.PI/3+angle*.03)}
      let expected
      if(mode==='flash'){
        u.common='flash'
        const point=flashLanding(u,dir)
        if(point){
          expected=spellLanding(g,point)?.clear===false
          assert.ok(g.useCommon(u,dir))
        }else expected=!!groundWarning(g)
      }else if(mode==='guide'){
        const w=groundWarning(g)
        if(w?.exit){g.input.move=w.exit;exits++}
        expected=!!w&&!w.exit
      }else{
        g.input.move=dir
        const w=groundWarning(g)
        if(w?.entering)entries++
        expected=!!w&&!blastLabel(u,w).includes('Moving clear')
      }
      const hit=incomingHits(g,u)?.[0]
      step(thrustTick)
      const where=JSON.stringify({x,y,angle,d,k,mode})
      assert.equal(u.taken>0,expected,where)
      assert.equal(hit?.at,expected?g.time:undefined,where)
    }
  assert.ok(entries>0&&exits>0)
})
