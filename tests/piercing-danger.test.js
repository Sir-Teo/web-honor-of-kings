import test from 'node:test'
import assert from 'node:assert/strict'
import {dist} from '../web/kits.js'
import {shroudThreat} from '../web/defensive-skills.js'
import {blastLabel} from '../web/blast-danger.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {bombAdvice,blastAllies,flashBomb} from '../web/bomb-safety.js'
import {flashPiercing,oakThreat,piercingDanger,projectileImpact} from '../web/piercing-danger.js'
import {flashLanding} from '../web/common.js'
import {evadeProjectile} from '../web/bot-combat.js'
import {inSight} from '../web/vision.js'
import {horizon} from '../web/skill-threats.js'
import {incomingHits,incomingFire} from '../web/team-aid.js'
import {groundWarning,spellLanding} from '../web/ground-danger.js'
import {clearLine} from '../web/nav.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},north={x:0,y:-1},dt=1/30

function scene(id,distance=8,side=0,slot=id===153||id===184?1:0){
  const g=new Match(hero(167),{auto:false},null,heroes,null,'Standard',null,hero(id))
  const [u,a]=g.heroes
  Object.assign(a,{x:50-distance,y:50-side,revealed:30})
  Object.assign(u,{x:50,y:50})
  // The mid tower would otherwise reveal the launch across the river.
  for(const d of g.defenses)if(!d.team&&d.kind==='tower')d.hp=0
  g.bot=g.defend=()=>{}
  assert.ok(g.cast(a,slot,east))
  function step(n=1){while(n-->0)g.tick(dt)}
  return {g,u,a,step,warning:()=>piercingDanger(g,u)}
}

for(const [id,first,end,side] of [[184,6,18,.8],[118,8,18,.55],[153,3,14,1],[109,11,21,1.8],[174,22,27,.7]]){
  const name=hero(id).skills[id===153||id===184?1:0][0]
  test(name+' is private until visible and clears on the one actual contact',()=>{
    const {g,u,step,warning}=scene(id)
    const taken=u.taken
    for(let i=0;i<first;i++){
      assert.ok(!warning(),i)
      step()
    }
    for(let i=first;i<end;i++){
      const seed=g.seed
      const {hits,exit}=warning()
      assert.equal(hits.length,1)
      assert.equal(hits[0].f.oak,id===174)
      assert.equal(hits[0].at,end/30)
      assert.equal(hits[0].at,incomingHits(g,u)[0].at)
      // An early sprint can outrun the tip even from the center.
      if(id===153&&i<=4)assert.ok(exit?.x>.99)
      else if(id===118&&i<=9||id===184&&i<=7)assert.ok(Math.abs(exit?.y)>.9)
      else assert.ok(!exit)
      assert.equal(g.seed,seed)
      assert.equal(u.taken,taken)
      step()
    }
    assert.ok(u.taken>taken)
    assert.ok(!warning())
    step(3)
    assert.ok(!warning())
  })

  test(name+' gives an exit only while an actual walk can still clear the side',()=>{
    const {g,u,step,warning}=scene(id,8,side)
    step(first)
    const {exit,hits}=warning()
    assert.ok(exit&&!exit.partial&&exit.y>.9)
    assert.ok(clearLine(u,{x:u.x+exit.x*exit.d,y:u.y+exit.y*exit.d}))
    u.stun=hits[0].at-dt
    assert.ok(!warning().exit)
    u.stun=0
    u.swingMotion={melee:true,start:u.attackAt,action:u.action,contact:hits[0].at}
    assert.ok(!warning().exit)
    u.swingMotion=null
    u.teleport={}
    assert.ok(!warning().exit)
    u.teleport=null
    g.input.move=exit
    const before=u.taken
    step(end-first-1)
    assert.ok(!warning())
    g.input.move={x:0,y:0}
    step(14)
    assert.equal(u.taken,before)
  })

  test(name+' uses team sight of the projectile without revealing or sampling the caster',()=>{
    const {g,u,a,step,warning}=scene(id)
    step(first)
    const landing=flashLanding(u,north)
    a.hiddenUntil=10
    a.revealed=0
    assert.ok(g.concealed(a,u.team))
    assert.equal(warning().hits[0].at,end/30)
    assert.ok(flashPiercing(g,landing).clear)
    assert.ok(!incomingHits(g,u))
    for(const [obj,key,value] of [[g.settings,'shotWarnings',false],[g,'replay',true],[g,'winner',1],
      [u,'hp',0],[u,'teleportGuards',1],[u,'invulnerable',3],[u,'untargetableUntil',3],
      [u,'shroud',3],[u,'recall',end/30-.001],[a,'retired',true],[a,'team',u.team]]){
      const saved=obj[key]
      obj[key]=value
      assert.equal(warning(),undefined,key)
      assert.equal(flashPiercing(g,landing),undefined,key)
      obj[key]=saved
    }
    g.practice.guard.add(u)
    assert.ok(!warning())
    assert.ok(!flashPiercing(g,landing))
    g.practice.guard.delete(u)
    u.recall=end/30
    assert.ok(warning())
    u.recall=0
    u.immune=3
    assert.equal(!!warning(),id===109||id===118||id===184)
    assert.equal(!!flashPiercing(g,landing),id===109||id===118||id===184)
    u.immune=0
    assert.ok(g.cast(u,0))
    assert.ok(!warning())
    step(end-first+7)
    assert.ok(!warning())
    assert.ok(u.shield>0)
    assert.equal(u.hp,u.max)
  })

  test(name+' compares an immediate Flash against standing still through the contact tick',()=>{
    for(const clear of [true,false]){
      const {g,u,step}=scene(id,8,clear?0:4)
      u.common='flash'
      const point=flashLanding(u,north)
      step(first-1)
      assert.equal(flashPiercing(g,point),undefined)
      step()
      assert.equal(flashPiercing(g,null),undefined)
      const {x,y,taken,commonReady}=u,seed=g.seed
      // Recall finishes before contact until Flash interrupts it.
      u.recall=g.time+dt
      if(clear){
        assert.equal(flashPiercing(g,point),undefined)
        u.recall=end/30
      }
      const expected={clear,label:id===184?(clear?'Clears throw':'In Earworm'):id===118?(clear?'Clears bomb':'In bomb path'):id===153?(clear?'Clears Sling':'In Sling'):clear?'Clears wave':'In wave path',at:end/30}
      assert.deepEqual(flashPiercing(g,point),expected)
      assert.deepEqual(flashPiercing(g,point),expected)
      assert.deepEqual([u.x,u.y,u.taken,u.commonReady,g.seed],[x,y,taken,commonReady,seed])
      assert.ok(u.recall)
      assert.ok(g.useCommon(u,north))
      assert.ok(!u.recall)
      step(end-first-1)
      assert.equal(u.taken,taken)
      step()
      assert.equal(u.taken>taken,!clear)
      assert.equal(flashPiercing(g,point),undefined)
    }
  })
}

test('an unseen Oak Bolt appears on entering sight and loses its forecast outside the strike box',()=>{
  const {g,u,step,warning}=scene(174,16)
  step(22)
  const bolt=g.oakBolts[0]
  assert.ok(bolt.flyAt<=g.time&&!inSight(g,bolt,u.team,u))
  assert.ok(!warning())
  const toward=flashLanding(u,{x:-1,y:0})
  assert.equal(flashPiercing(g,toward),undefined,'landing vision cannot reveal a projectile')
  g.scout(u,bolt,3,1)
  assert.ok(warning())
  assert.equal(flashPiercing(g,toward).clear,false)
  g.scouts=[]
  assert.ok(!warning())
  step(3)
  assert.ok(warning())
  u.x+=.001
  assert.ok(!warning())
  u.x-=.001
  u.y+=1.001
  assert.ok(!warning())
})

test('leaving through the far end works when neither sideline is reachable',()=>{
  for(const [id,d,first] of [[118,10.8,17],[153,9.3,3],[109,10.8,11],[174,15.9,25]]){
    const {g,u,step,warning}=scene(id,d)
    step(first)
    const {exit}=warning()
    assert.ok(exit&&exit.x>0)
    const before=u.taken
    g.input.move=exit
    step(4)
    g.input.move={x:0,y:0}
    assert.ok(!warning())
    step(20)
    assert.equal(u.taken,before)
  }
})

test('the last active Soul Impact tick can still catch a hero entering the stationary box',()=>{
  const {u,step,warning}=scene(109,11,2.26)
  step(27)
  assert.ok(!warning())
  u.y-=.02
  const {hits,exit}=warning()
  assert.equal(hits[0].at,28/30)
  assert.ok(!exit)
  step()
  assert.ok(u.hp<u.max)
  assert.ok(!warning())
})

test('Flash can enter the last stationary Soul Impact box from beyond walking range',()=>{
  const {g,u,step,warning}=scene(109,11,4)
  u.common='flash'
  step(27)
  assert.equal(warning(),undefined)
  assert.deepEqual(flashPiercing(g,flashLanding(u,north)),{clear:false,label:'In wave path',at:28/30})
  assert.ok(g.useCommon(u,north))
  step()
  assert.ok(u.hp<u.max)
})

test('a later hit at the Flash landing takes priority over escaping the first wave',()=>{
  const {g,u,step,warning}=scene(174)
  u.common='flash'
  const mage=g.makeHero(hero(109),1,1)
  Object.assign(mage,{x:42,y:46,puppet:true,ranks:[1,1,1]})
  g.heroes.push(mage)
  g.units.push(mage)
  step(11)
  assert.ok(g.cast(mage,0,east))
  step(11)
  assert.equal(warning().hits[0].at,27/30)
  const point=flashLanding(u,north)
  assert.deepEqual(flashPiercing(g,point),{clear:false,label:'In wave path',at:32/30})
  assert.ok(g.useCommon(u,north))
  step(9)
  assert.equal(u.hp,u.max)
  step()
  assert.ok(u.hp<u.max)
})

test('a tower ring or visible second warning can close the only safe flank',()=>{
  const {g,u,step,warning}=scene(109,8,1.8)
  step(11)
  assert.ok(warning().exit)
  const circle={x:u.x,y:u.y+2.15,radius:2,team:1}
  g.warnings.push(circle)
  assert.ok(!warning().exit)
  g.warnings=[]
  const tower=g.defenses.find(d=>d.team===1&&d.kind==='tower')
  Object.assign(tower,circle,{range:2})
  assert.ok(!warning().exit)
  tower.stun=g.time+2
  assert.ok(warning().exit)
})

test('two crossing projectiles share one route and consume Shroud in impact order',()=>{
  const {g,u,step,warning}=scene(174,12,.74)
  const mage=g.makeHero(hero(109),1,1)
  Object.assign(mage,{x:48.06,y:41.6,puppet:true,ranks:[1,1,1]})
  g.heroes.push(mage)
  g.units.push(mage)
  step(11)
  assert.ok(g.cast(mage,0,{x:0,y:1}))
  step(11)
  const {hits,exit}=warning()
  assert.equal(hits.length,2)
  assert.ok(hits[0].at<=hits[1].at)
  assert.ok(exit&&!exit.partial&&exit.x>0&&exit.y>0)
  const clear=flashLanding(u,{x:0,y:1}),cross=flashLanding(u,{x:-1,y:0})
  assert.deepEqual(flashPiercing(g,clear),{clear:true,label:'Clears wave',at:hits[0].at})
  assert.deepEqual(flashPiercing(g,cross),{clear:false,label:'In wave path',at:27/30})
  u.shroud=hits[0].at+.01
  assert.ok(!warning())
  assert.equal(flashPiercing(g,clear),undefined)
  assert.deepEqual(flashPiercing(g,cross),{clear:false,label:'In wave path',at:hits[1].at})
  assert.equal(u.shroud,hits[0].at+.01)
  u.shroud=0
  const taken=u.taken
  g.input.move=exit
  step(15)
  assert.equal(u.taken,taken)
})

test('bot reaction waits for sight, ignores the local preference and respects a blocked hit',()=>{
  const {g,u,step}=scene(174,16,.8)
  g.settings.shotWarnings=false
  step(22)
  const bolt=g.oakBolts[0]
  g.scout(u,bolt,3,1)
  const evade=()=>evadeProjectile(g,u,dt)
  assert.ok(!evade())
  step()
  g.scouts=[]
  assert.ok(!evade())
  step(2)
  for(let i=0;i<5;i++){assert.ok(!evade());step()}
  u.shroud=4
  assert.ok(!evade())
  u.shroud=0
  assert.ok(evade())
  assert.ok(u.y>50)
})

test('a near miss beside the only open flank rules out an otherwise safe sidestep',()=>{
  const {g,u,step,warning}=scene(174,12,-1.1)
  const mage=g.makeHero(hero(109),1,1)
  Object.assign(mage,{x:42,y:48.1,puppet:true,ranks:[1,1,1]})
  g.heroes.push(mage)
  g.units.push(mage)
  step(11)
  assert.ok(g.cast(mage,0,east))
  step(11)
  assert.equal(warning().hits.length,1)
  assert.ok(!warning().exit)
  g.oakBolts.length=0
  assert.ok(warning().exit)
})

test('an amber route can evade the second projectile when the first is unavoidable',()=>{
  const {g,u,step,warning}=scene(174,5.5)
  const mage=g.makeHero(hero(109),1,1)
  Object.assign(mage,{x:42,y:48.1,puppet:true,ranks:[1,1,1]})
  g.heroes.push(mage)
  g.units.push(mage)
  step(11)
  assert.ok(g.cast(mage,0,east))
  step(11)
  const {exit,hits}=warning()
  assert.equal(hits.length,2)
  assert.ok(hits[0].f.oak)
  assert.ok(exit?.partial)
  g.input.move=exit
  step(4)
  const taken=u.taken
  assert.ok(taken>0)
  step(12)
  assert.equal(u.taken,taken)
  assert.ok(!u.stacksMagic)
})

test('point-blank launches resolve without an advance warning or a stale hit',()=>{
  for(const [id,start] of [[109,11],[174,22]]){
    const {u,step,warning}=scene(id,2.5)
    for(let i=0;i<start;i++){
      assert.ok(!warning())
      assert.equal(u.hp,u.max)
      step()
    }
    assert.ok(u.hp<u.max)
    assert.ok(!warning())
  }
})

test('a bot requires clearance beyond the edge before spending the last two steps on a dodge',()=>{
  const {g,u,step}=scene(174,10.1,.8)
  u.speed=4.4
  step(22)
  for(let i=0;i<5;i++){assert.ok(!evadeProjectile(g,u,dt));step()}
  // Two steps cover 0.293 units. The 0.2 gap can be crossed but
  // leaves less than the margin used for other projectile dodges.
  const before=u.y
  assert.ok(!evadeProjectile(g,u,dt))
  assert.equal(u.y,before)
  u.speed=7
  assert.ok(evadeProjectile(g,u,dt))
  assert.ok(u.y>before)
})

function interceptor(g,u,x){
  const ally=g.makeHero(hero(166),u.team,1)
  Object.assign(ally,{x,y:u.y,puppet:true})
  g.units.push(ally)
  g.heroes.push(ally)
  return ally
}

test('Sling pierces soldiers but stops at the first targetable hero, including same-tick ties',()=>{
  // The hero at x=47 can reappear behind the center but inside the
  // rear half of the box on tick 13 or 14. By tick 15 it has passed.
  for(const [x,until,blocked,tick=14] of [[49.9,14,true],[49.9,15,false],[50,0,false],[50.1,0,false],
    [47,13,true,13],[47,14,true],[47,15,false]]){
    const {g,u,step,warning}=scene(153)
    const ally=interceptor(g,u,x)
    ally.untargetableUntil=until/30
    const soldier={kind:'minion',team:u.team,hp:2000,max:2000,x:45,y:50}
    g.units.push(soldier)
    step(3)
    assert.equal(!!warning(),!blocked)
    assert.equal(!!incomingHits(g,u),!blocked)
    assert.equal(!!piercingDanger(g,ally),blocked)
    assert.equal(piercingDanger(g,blocked?ally:u).hits[0].at,tick/30)
    step(tick-4)
    assert.ok(soldier.dagger)
    assert.ok(!ally.dagger)
    assert.equal(u.taken,0)
    step()
    assert.equal(!!u.dagger,!blocked)
    assert.equal(!!ally.dagger,blocked)
    assert.equal(g.daggers.length,0)
  }
})

test('a protected ally intercepts Sling until Flash crosses in front of them',()=>{
  for(const move of [false,true]){
    const {g,u,step,warning}=scene(153)
    const ally=interceptor(g,u,48)
    ally.immune=2
    ally.shroud=2
    u.common='flash'
    const west={x:-1,y:0},point=flashLanding(u,west)
    step(3)
    assert.ok(!warning()&&!incomingHits(g,u)&&!incomingHits(g,ally))
    const {hits,landing}=piercingDanger(g,u,undefined,point)
    assert.deepEqual(hits,[])
    assert.equal(landing.f.end,6)
    assert.deepEqual(flashPiercing(g,point),{clear:false,label:'In Sling',at:landing.at})
    if(move)assert.ok(g.useCommon(u,west))
    step(14)
    assert.equal(!!u.dagger,move)
    assert.equal(ally.shroud,2)
    assert.equal(ally.taken,0)
  }
})

test('a bot keeps moving normally behind a Sling interceptor and reacts if that hero steps out',()=>{
  const {g,u,step}=scene(153,8,1.25)
  const ally=interceptor(g,u,49.9)
  step(3)
  for(let n=0;n<6;n++){
    assert.ok(!evadeProjectile(g,u,dt))
    step()
  }
  ally.y+=2
  assert.ok(evadeProjectile(g,u,dt))
  assert.ok(u.y>50)
})

test('Sling reaches past a hero who only becomes targetable on a later sweep',()=>{
  const {g,u,step,warning}=scene(153,7.5)
  const ally=interceptor(g,u,49.5)
  ally.untargetableUntil=14/30
  step(3)
  const [hit]=warning().hits
  assert.equal(hit.at,13/30)
  assert.equal(hit.f.end,7.5)
  step(10)
  assert.ok(u.dagger&&!ally.dagger)
})

test('Time Bomb checks unit protection on every sweep, including a late catch inside the box',()=>{
  for(const [until,tick] of [[18,18],[19,19],[22,22],[23,null]]){
    const {g,u,step,warning}=scene(118)
    u.invulnerable=until/30
    step(8)
    assert.equal(warning()?.hits[0].at,tick?tick/30:undefined)
    assert.equal(incomingHits(g,u)?.[0].at,tick?tick/30:undefined)
    step((tick??23)-9)
    assert.ok(!u.bomb)
    step()
    assert.equal(!!u.bomb,!!tick)
    assert.ok(!warning())
  }
})

test('Time Bomb skips protected blockers and stops on a soldier that reappears in time',()=>{
  for(const key of ['untargetableUntil','invulnerable']){
    for(const until of [18,19]){
      const {g,u,step,warning}=scene(118)
      const soldier=g.add(u.team,'minion',{x:49.5,y:50},5000,0,0)
      soldier[key]=until/30
      step(8)
      const blocked=until===18
      assert.equal(!!warning(),!blocked)
      assert.equal(!!incomingHits(g,u),!blocked)
      step(10)
      assert.equal(!!soldier.bomb,blocked)
      assert.equal(!!u.bomb,!blocked)
    }
  }
})

test('Time Bomb preserves unit order when two protected targets reappear inside the same tip',()=>{
  for(const first of [false,true]){
    const {g,u,step,warning}=scene(118)
    const ally=interceptor(g,u,49.8)
    if(first)g.units.unshift(g.units.pop())
    ally.invulnerable=u.invulnerable=19/30
    step(8)
    assert.equal(!!warning(),!first)
    step(11)
    assert.equal(!!ally.bomb,first)
    assert.equal(!!u.bomb,!first)
  }
})

test('Time Lapse Flash distinguishes the moving box, the field beyond it and a safe landing',()=>{
  for(const [distance,v,label,tick] of [[8,north,'Lapse splash',33],[6,north,'Clears Time Lapse',33],
    [8,east,'In Time Lapse',null]]){
    const {g,u,a,step,warning}=scene(118,distance,0,2)
    u.common='flash'
    const point=flashLanding(u,v)
    step(7)
    assert.ok(!warning()&&!flashPiercing(g,point))
    step()
    const {hits,landing}=piercingDanger(g,u,undefined,point)
    assert.equal(hits[0].center,u)
    assert.equal(hits[0].at,incomingHits(g,u)[0].at)
    const clear=label==='Clears Time Lapse'
    assert.equal(!landing,clear)
    const seed=g.seed
    assert.deepEqual(flashPiercing(g,point),{label,clear,at:clear?hits[0].at:landing.at})
    assert.equal(g.seed,seed)
    assert.ok(g.useCommon(u,v))
    const end=tick??Math.round(landing.at*30)
    step(end-9)
    assert.equal(g.timeFields.length,0)
    assert.equal(u.taken,0)
    step()
    assert.equal(u.taken>0,!clear)
    assert.equal(u.silence>g.time,!clear)
    assert.equal(g.timeFields[0].x,tick?a.x+11:point.x)
    assert.equal(!!groundWarning(g),!clear)
    assert.ok(!warning())
  }
})

test('a Time Lapse interception can create splash where the endpoint would miss',()=>{
  const {g,u,a,step,warning}=scene(118,6,4,2)
  const soldier=g.add(u.team,'minion',{x:49.5,y:a.y},5000,0,0)
  step(8)
  const [hit]=warning().hits
  assert.equal(hit.center,soldier)
  assert.ok(hit.splash)
  assert.equal(hit.at,16/30)
  assert.equal(incomingHits(g,u)[0].at,hit.at)
  soldier.invulnerable=17/30
  assert.equal(warning().hits[0].at,17/30)
  soldier.invulnerable=30/30
  assert.ok(!warning()&&!incomingHits(g,u))
  soldier.invulnerable=0
  const concealed=g.concealed.bind(g)
  g.concealed=(e,...args)=>e===soldier||concealed(e,...args)
  assert.ok(!warning()&&!incomingHits(g,u))
  g.concealed=concealed
  step(8)
  assert.equal(g.timeFields[0].x,soldier.x)
  assert.ok(u.silence>g.time)
})

test('a Time Lapse escape clears the eventual opening as well as the projectile',()=>{
  for(const [d,side,exit] of [[6,1,true],[8,0,true],[11,0,false],[11,4.5,true]]){
    const {g,u,step,warning}=scene(118,d,side,2)
    step(8)
    const plan=warning()
    assert.equal(!!plan.exit,exit)
    if(exit)g.input.move=plan.exit
    step(25)
    assert.equal(u.taken===0,exit)
    assert.equal(!!groundWarning(g),!exit)
  }
})

test('Time Lapse needs projectile sight and updates when a visible blocker leaves the path',()=>{
  const {g,u,a,step,warning}=scene(118,16,0,2)
  step(8)
  assert.ok(!warning())
  assert.ok(!flashPiercing(g,flashLanding(u,north)))
  g.scout(u,a,20,2)
  assert.equal(warning().hits[0].at,33/30)
  const ally=interceptor(g,u,43)
  assert.ok(!warning())
  ally.y+=2
  assert.ok(warning().hits[0].splash)
  Object.assign(a,{hiddenUntil:10,revealed:0})
  assert.ok(g.concealed(a,u.team))
  assert.ok(warning()&&!incomingHits(g,u))
  g.settings.shotWarnings=false
  assert.ok(!warning()&&!flashPiercing(g,flashLanding(u,north)))
})

test('Shroud can cover either Time Lapse hit without deleting the five-second field',()=>{
  for(const opening of [false,true]){
    const {g,u,step,warning}=scene(118,6,0,2)
    step(8)
    if(opening)assert.ok(g.cast(u,0))
    assert.equal(!!warning(),!opening)
    step(9)
    assert.equal(!!u.silence,!opening)
    assert.equal(groundWarning(g).at,167/30)
    step(149)
    const before=u.taken
    if(!opening)assert.ok(g.cast(u,0))
    assert.equal(!!groundWarning(g),opening)
    assert.equal(!!spellLanding(g,flashLanding(u,north)),opening)
    step()
    assert.equal(u.taken>before,opening)
    assert.ok(!groundWarning(g))
  }
})

test('Time Lapse keeps the same center across a diagonal tie on every frame',()=>{
  const k=Math.SQRT1_2
  for(const offset of [0,-.0001]){
    const g=new Match(hero(167),{auto:false},null,heroes,null,'Standard',null,hero(118))
    const [u,a]=g.heroes
    g.bot=g.defend=()=>{}
    Object.assign(a,{x:50,y:50,revealed:10})
    Object.assign(u,{x:50+11*k,y:50+13*k})
    const ally=interceptor(g,u,50+(12+offset)*k)
    ally.y=ally.x
    const first=offset?ally:u
    g.scout(u,a,20,2)
    assert.ok(g.cast(a,2,{x:k,y:k}))
    for(let i=0;i<32;i++){
      if(i>=8)assert.equal(piercingDanger(g,u).hits[0].center===first,true,'tick '+i)
      g.tick(dt)
    }
    assert.equal(g.timeFields[0].x,first.x)
    assert.equal(g.timeFields[0].y,first.y)
  }
})

function relayScene(gap=4){
  const s=scene(184,4+gap)
  const m=s.g.add(s.u.team,'minion',{x:50-gap,y:50},5000,0,0)
  s.step(6)
  return {...s,m,n:s.g.notes[0]}
}

test('Earworm counts down to selection before locking, with no early shield prompt or futile sidestep',()=>{
  const {g,u,m,n,step,warning}=relayScene()
  const {hits:[risk],exit}=warning()
  assert.equal(risk.choice.from,m)
  assert.equal(risk.choice.at,11/30)
  assert.equal(risk.at,31/30)
  assert.equal(exit,undefined)
  assert.ok(!incomingHits(g,u))
  assert.equal(n.contacts,0)
  assert.equal(n.visits.size,0)
  u.common='flash'
  const point=flashLanding(u,east)
  assert.equal(flashPiercing(g,point).label,'Out of bounce')
  step(5)
  assert.equal(n.target,u)
  assert.ok(warning().hits[0].locked)
  assert.ok(!warning().exit)
  assert.equal(incomingHits(g,u)[0].at,risk.at)
  const after=flashPiercing(g,point)
  assert.equal(after.label,'Still targeted')
  assert.ok(after.locked&&after.at>risk.at)
  assert.ok(g.useCommon(u,east))
  assert.equal(warning().hits[0].at,after.at)
  step(Math.round((after.at-g.time)*30)-1)
  assert.equal(u.taken,0)
  step()
  assert.ok(u.taken>0)
  assert.ok(!warning())
})

test('Earworm checks both a return selection and the limit on repeat visits',()=>{
  const {u,n,step,warning}=relayScene()
  step(25)
  const full=u.taken
  assert.ok(full>0)
  const [risk]=warning().hits
  assert.equal(risk.choice.at,51/30)
  assert.equal(risk.at,71/30)
  assert.equal(n.visits.get(u),1)
  step(20)
  assert.ok(warning().hits[0].locked)
  assert.equal(warning().hits[0].at,risk.at)
  step(20)
  assert.ok(Math.abs(u.taken-full*1.25)<1e-6)
  assert.ok(!warning())
})

test('Earworm chooses the nearest eligible unit on the impact tick, including a diagonal tie',()=>{
  const {g,m,u,n,warning,step}=relayScene(6)
  const saved=m.x
  const other=g.add(u.team,'minion',{x:saved+6/Math.sqrt(2),y:50+6/Math.sqrt(2)},900,0,0)
  assert.equal(warning().hits[0].choice.from,m)
  other.x-=.1
  assert.ok(!warning())
  other.invulnerable=11/30+.001
  assert.ok(warning().hits[0].choice)
  other.invulnerable=11/30
  assert.ok(!warning())
  other.x+=.1
  const {exit}=warning()
  assert.ok(exit?.x>.9)
  step(5)
  assert.equal(n.target,u)
  assert.equal(warning().hits[0].at,41/30)
})

test('walking out of the next selection prevents the bounce, including on the diagonal radius',()=>{
  for(const k of [0,1,2]){
    const {g,m,u,step,warning}=relayScene(6)
    const a=k*Math.PI/8
    Object.assign(u,{x:m.x+6*Math.cos(a),y:m.y+6*Math.sin(a)})
    const {exit,hits}=warning()
    assert.equal(hits[0].choice.at,11/30)
    assert.ok(exit)
    g.input.move=exit
    step(5)
    assert.equal(g.notes.length,0)
    assert.equal(u.taken,0)
    assert.ok(m.hp<5000)
  }
})

test('Earworm respects protection expiry and the real life and deadline of a locked bounce',()=>{
  const {g,u,m,n,step,warning}=relayScene()
  m.invulnerable=1
  assert.equal(warning().hits[0].at,18/30)
  assert.equal(incomingHits(g,u)[0].at,18/30)
  m.invulnerable=11/30
  assert.ok(!incomingHits(g,u))
  m.shroud=1
  assert.ok(!warning())
  m.shroud=0
  step(5)
  const point=flashLanding(u,east)
  n.chainEnd=31/30
  assert.equal(flashPiercing(g,point).label,'Outlasts note')
  n.chainEnd-=.001
  assert.ok(!warning())
  assert.ok(!incomingHits(g,u))
  n.chainEnd+=.001
  u.life++
  assert.ok(!warning())
  assert.ok(!incomingHits(g,u))
  step()
  assert.equal(g.notes.length,0)
})

test('Time Lapse follows late entry and exit without projecting five seconds of steering',()=>{
  for(const [d,dir,caption,hit] of [
    [5.5,-1,'Entering',true],[4.5,1,'Moving clear',false],[5.5,1,null,false],[2,-1,'',true]
  ]){
    const {g,u,step}=scene(118,6,0,2)
    step(17)
    const [zone]=g.warnings
    g.input.move=east
    assert.equal(groundWarning(g).route,undefined)
    g.input.move={x:0,y:0}
    step(135)
    u.x=zone.x+d
    g.input.move={x:dir,y:0}
    const before=[u.x,u.y,u.taken,g.seed]
    const w=groundWarning(g)
    if(caption==null)assert.equal(w,undefined)
    else{
      assert.equal(blastLabel(u,w),'Lapse blast'+(caption?' · '+caption:''))
      assert.equal(w.at,zone.at)
    }
    assert.equal(!!incomingHits(g,u),hit)
    assert.equal(!!shroudThreat(g,u),hit)
    assert.deepEqual([u.x,u.y,u.taken,g.seed],before)
    step(15)
    assert.equal(u.taken>before[2],hit)
    assert.equal(groundWarning(g),undefined)
  }
})

test('Time Lapse Flash shows the deadline on entry and cannot clear a blast while locked',()=>{
  const {g,u,step}=scene(118,6,0,2)
  step(166)
  const [zone]=g.warnings
  u.x=zone.x+6
  u.common='flash'
  const v={x:-1,y:0}
  const landing=()=>spellLanding(g,flashLanding(u,v))
  assert.deepEqual(landing(),{clear:false,label:'In Time Lapse · 0.03s'})
  u.x=zone.x-3
  u.stun=zone.at
  assert.deepEqual(landing(),{clear:false,label:'Flash locked · Time Lapse'})
  u.stun=0
  assert.deepEqual(landing(),{clear:true,label:'Clears Time Lapse'})
  const before=u.taken
  assert.ok(g.useCommon(u,v))
  step()
  assert.equal(u.taken,before)
})

if(process.env.LAPSE_ROUTES)test('720 approaches to the final Time Lapse blast match both the guide and combat',()=>{
  for(const left of [6,15,24])for(const d of [0,2.1,3.5,4.5,4.9,5,5.2,5.5,6,7]){
    for(const sign of [-1,1])for(let i=0;i<12;i++){
      const x=Math.cos(i*Math.PI/6),y=Math.sin(i*Math.PI/6)
      const {g,u,step}=scene(118,6,0,2)
      step(17)
      const [zone]=g.warnings
      step(Math.round((zone.at-g.time)/dt)-left)
      Object.assign(u,{x:zone.x+d*x,y:zone.y+d*y})
      g.input.move={x:sign*x,y:sign*y}
      const w=groundWarning(g),expected=incomingFire(g,u).damage,before=u.taken
      const warned=!!w&&blastLabel(u,w)!=='Lapse blast · Moving clear'
      step(left)
      const path=[left,d,sign,i].join('/')
      assert.equal(u.taken-before,expected,path)
      assert.equal(warned,u.taken>before,path)
    }
  }
})

test('Sling catches side entries through the rear corners and Flash reads the same edge',()=>{
  for(const [x,y,hit] of [[43.5,51.5,true],[43.499,51.5,false],[43.5,51.501,false],[44,48.5,true]]){
    const {g,u,step,warning}=scene(153)
    step(8)
    const landing={x,y}
    assert.equal(flashPiercing(g,landing)?.label,hit?'In Sling':'Clears Sling')
    Object.assign(u,landing)
    assert.equal(!!warning(),hit)
    assert.equal(!!incomingHits(g,u),hit)
    step()
    assert.equal(!!u.dagger,hit)
  }
})

test('Sling cannot clip a hero behind the release point',()=>{
  const {u,step,warning}=scene(153)
  u.x=41.999
  step(3)
  assert.ok(!warning())
  step(14)
  assert.ok(!u.dagger)
})

for(const [id,slot,release,side,tick] of [
  [184,1,6,1.6,18],[109,0,11,2.5,21],[153,1,3,1.6,14],[118,0,8,1.6,18],[174,0,22,1.15,27],[118,2,8,5,33]
]){
  test(hero(id).skills[slot][0]+' follows the defending stick through entry, reversal and impact',()=>{
    const {g,u,a,step,warning}=scene(id,8,side,slot)
    g.settings.leadAim=false
    step(release)
    assert.ok(!warning()&&!incomingHits(g,u))
    const seed=g.seed,start={x:u.x,y:u.y},safe=flashLanding(u,{x:0,y:1})
    g.input.move=north
    const {hits:[hit],exit}=warning()
    assert.equal(hit.at,tick/30)
    assert.ok(hit.entering&&hit.route.y<u.y&&!exit)
    assert.equal(!!hit.splash,slot===2)
    assert.equal(incomingHits(g,u)[0].at,hit.at)
    assert.ok(flashPiercing(g,safe).clear)
    g.input.move={x:0,y:1}
    assert.ok(!warning()&&!incomingHits(g,u)&&!flashPiercing(g,safe))
    g.input.move=north
    g.botPlayer=true
    assert.ok(!warning()&&!incomingHits(g,u))
    g.botPlayer=false
    Object.assign(a,{hiddenUntil:10,revealed:0})
    assert.equal(warning().hits[0].at,hit.at)
    assert.ok(!incomingHits(g,u))
    assert.equal(g.seed,seed)
    assert.equal(dist(start,u),0)
    step(tick-release-1)
    assert.equal(u.taken,0)
    assert.ok(dist(hit.route,u)<1e-7)
    step()
    assert.ok(u.taken>0)
  })
}

test('Time Lapse centers the opening on the projected interception and checks the fixed Flash separately',()=>{
  const {g,u,step,warning}=scene(118,8,0,2)
  step(8)
  g.input.move=east
  const {hits:[direct]}=warning()
  assert.ok(!direct.splash&&direct.center.x>u.x)
  const point=flashLanding(u,north)
  const {landing}=piercingDanger(g,u,undefined,point)
  // Four units sideways and three short of the endpoint is exactly
  // the inclusive splash radius, even while running down the lane.
  assert.ok(landing.splash)
  assert.equal(dist(point,landing.center),5)
  assert.deepEqual(flashPiercing(g,point),{label:'Lapse splash',clear:false,at:33/30})
  step(Math.round((direct.at-g.time)/dt))
  const [zone]=g.timeFields
  assert.ok(dist(zone,direct.center)<1e-7)
  assert.ok(u.silence>g.time)
})

test('a late side entry into Oak Bolt retains earlier visits even behind an immune soldier',()=>{
  const {g,u,a,step,warning}=scene(174,7,1.4)
  const first=g.add(u.team,'minion',{x:a.x+2,y:a.y},9000,0,0)
  const soldier=g.add(u.team,'minion',{x:49.75,y:a.y},9000,0,0)
  soldier.immune=4
  step(22)
  const [p]=g.oakBolts
  assert.ok(p.seen.has(first)&&!p.seen.has(soldier))
  g.input.move={x:-Math.SQRT1_2,y:-Math.SQRT1_2}
  const [hit]=incomingHits(g,u)
  assert.equal(hit.at,28/30)
  assert.equal(hit.power,p.damage*.7)
  assert.ok(warning().hits[0].route.x<soldier.x)
  assert.equal(p.seen.size,1)
  const visible=g.concealed.bind(g)
  g.concealed=(e,...args)=>e===soldier||visible(e,...args)
  assert.equal(incomingHits(g,u)[0].power,p.damage*.85)
  g.concealed=visible
  step(5)
  assert.ok(p.seen.has(soldier)&&!p.seen.has(u))
  assert.equal(incomingHits(g,u)[0].power,hit.power)
  step()
  assert.ok(p.seen.has(u))
})

test('a held walk clears Sling while a Flash into the same lane keeps the original collision order',()=>{
  const {g,u,step,warning}=scene(153,8,1)
  step(3)
  assert.ok(warning())
  g.input.move={x:0,y:1}
  assert.ok(!warning()&&!shroudThreat(g,u))
  const point=flashLanding(u,{x:-1,y:0})
  assert.equal(flashPiercing(g,point).label,'In Sling')
  assert.equal(piercingDanger(g,u,undefined,point).landing.at,flashPiercing(g,point).at)
  assert.ok(!flashPiercing(g,flashLanding(u,{x:0,y:1})))
  step(15)
  assert.equal(u.taken,0)
})

test('walking into Earworm selection range predicts a bounce without committing a shield',()=>{
  const {g,u,n,step,warning}=relayScene(6.2)
  assert.ok(!warning())
  g.input.move={x:-1,y:0}
  const {hits:[risk],exit}=warning()
  assert.ok(risk.entering&&risk.route.x<u.x&&!exit)
  assert.equal(risk.choice.at,11/30)
  assert.ok(!incomingHits(g,u)&&!shroudThreat(g,u))
  assert.equal(n.visits.size,0)
  g.input.move=east
  assert.ok(!warning())
  g.input.move={x:-1,y:0}
  step(5)
  assert.equal(n.target,u)
  const lock=warning().hits[0]
  assert.ok(lock.locked&&!lock.entering)
  assert.equal(lock.at,risk.at)
  assert.equal(shroudThreat(g,u).at,lock.at)
  step(Math.round((lock.at-g.time)*30)-1)
  assert.equal(u.taken,0)
  step()
  assert.ok(u.taken>0)
})

test('a locked Earworm can expire in pursuit or reach a player running toward it before expiry',()=>{
  for(const toward of [false,true]){
    const {g,u,n,step,warning}=relayScene()
    step(5)
    assert.equal(n.target,u)
    n.chainEnd=g.time+(toward?.5:.9)
    assert.equal(!!warning(),!toward)
    g.input.move=toward?{x:-1,y:0}:east
    assert.equal(!!warning(),toward)
    assert.equal(!!incomingHits(g,u),toward)
    if(toward){
      const at=warning().hits[0].at
      assert.equal(flashPiercing(g,flashLanding(u,east)).label,'Outlasts note')
      step(Math.round((at-g.time)*30)-1)
      assert.equal(u.taken,0)
      step()
    }else{
      assert.equal(flashPiercing(g,flashLanding(u,{x:-1,y:0})).label,'Still targeted')
      step(30)
    }
    assert.equal(u.taken>0,toward)
  }
})

function leapingNote(delay,role){
  const self=role==='direct'||role==='relay'
  const g=new Match(hero(self?123:167),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(184))
  const [u,a]=g.heroes
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(a,{x:42,y:50,revealed:30,nextShop:99})
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],nextShop:99})
  const jumper=self?u:g.makeHero(hero(123),u.team,1)
  if(!self){
    Object.assign(jumper,{x:47,y:role==='competitor'?52:50,hp:6000,max:6000,ranks:[1,1,1],nextShop:99})
    g.heroes.push(jumper)
    g.units.push(jumper)
  }
  if(role==='relay'||role==='competitor')g.add(u.team,'minion',{x:46,y:50},5000,0,0)
  const step=(n=1)=>{while(n-->0)g.tick(dt)}
  assert.ok(g.cast(jumper,2,{...east,distance:1}))
  step(delay)
  assert.ok(g.cast(a,1,east))
  const n=g.notes[0]
  step(6)
  return {g,u,jumper,n,step,risk:()=>piercingDanger(g,u)?.hits[0],
    shield:()=>incomingHits(g,u)?.find(hit=>hit.source===n)}
}

test('Earworm warnings and shield prompts respect takeoff, a broken lock and the landing tick',()=>{
  for(const role of ['direct','relay'])for(const delay of [0,6,7,18,24,27,33,34,38]){
    const {g,u,n,step,risk,shield}=leapingNote(delay,role)
    const predicted=risk()?.at
    let locked=false
    for(let i=0;i<65&&g.notes.length&&!u.taken;i++){
      const hit=risk()
      assert.equal(hit?.at,predicted)
      assert.equal(shield()?.at,hit?.choice||predicted>g.time+horizon+1e-8?undefined:predicted)
      if(n.target===u)locked=true
      step()
    }
    if(role==='relay'&&delay===0)assert.ok(locked&&!predicted)
    assert.equal(u.taken?g.time:undefined,predicted,role+' at tick '+delay)
  }
})

test('Earworm selects around a visible landing only while the box still covers it',()=>{
  for(const delay of [28,29]){
    const {g,u,jumper,step,risk,shield}=leapingNote(delay,'intercept')
    const hit=risk()
    if(delay===28){
      // The rear edge has already passed when Lu Bu lands.
      assert.ok(!hit.choice)
      assert.equal(shield().at,hit.at)
    }else{
      assert.deepEqual(hit.choice.from,jumper.halberd.to)
      assert.ok(!shield())
    }
    while(g.time<hit.at){assert.equal(u.taken,0);step()}
    assert.ok(u.taken>0)
  }
})

test('Earworm ignores hidden and airborne competitors but a visible landing can steal the next bounce',()=>{
  for(const delay of [6,7,33,34]){
    const {g,u,jumper,n,step,risk,shield}=leapingNote(delay,'competitor')
    const visible=delay===6||delay===34
    assert.equal(!!risk(),!visible)
    const concealed=g.concealed.bind(g)
    g.concealed=(e,team)=>e===jumper||concealed(e,team)
    assert.equal(risk().choice.radius,6)
    g.concealed=concealed
    assert.equal(n.visits.size,0)
    assert.ok(!shield())
    step(5)
    assert.equal(n.target,visible?jumper:u)
    if(delay===6){
      // The note chose Lu Bu, but loses him before reaching his center.
      assert.ok(!risk())
      step()
      assert.equal(g.notes.length,0)
    }
  }
})

function tempestNote(role,y){
  const self=role==='direct'||role==='relay'
  const g=new Match(hero(self?193:167),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(184))
  const [u,a]=g.heroes
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(a,{x:44,y:50,revealed:30,nextShop:99})
  Object.assign(u,{x:51,y:50,ranks:[1,1,1],nextShop:99})
  const k=self?u:g.makeHero(hero(193),u.team,1)
  if(!self){
    Object.assign(k,{x:49,hp:6000,max:6000,ranks:[1,1,1],nextShop:99})
    g.heroes.push(k)
    g.units.push(k)
  }
  k.y=(y===1?50:54)+(role==='competitor'?2:0)
  const relay=role==='relay'||role==='competitor'
  if(relay)g.add(u.team,'minion',{x:46,y:50},5000,0,0)
  const step=(n=1)=>{while(n-->0)g.tick(dt)}
  assert.ok(g.cast(k,1,{x:0,y}))
  assert.ok(g.cast(a,1,east))
  const n=g.notes[0]
  step(6)
  return {g,u,k,n,step,risk:()=>piercingDanger(g,u)?.hits[0],
    shield:()=>incomingHits(g,u)?.find(hit=>hit.source===n)}
}

test('Earworm follows Blade Tempest into and out of the sweep and through a locked chase',()=>{
  for(const role of ['direct','relay','intercept'])for(const y of [1,-1]){
    const {g,u,k,n,step,risk,shield}=tempestNote(role,y)
    const before=[k.x,k.y,k.tempestDash,n.x,n.y,n.visits.size]
    const predicted=risk()?.at
    assert.equal(!!predicted,role!=='direct'||y<0)
    assert.equal(!!risk()?.choice,role==='relay'||role==='intercept'&&y<0)
    assert.deepEqual([k.x,k.y,k.tempestDash,n.x,n.y,n.visits.size],before)
    for(let i=0;i<50&&g.notes.length&&!u.taken;i++){
      const hit=risk()
      assert.equal(hit?.at,predicted)
      assert.equal(shield()?.at,hit?.choice||predicted>g.time+horizon+1e-8?undefined:predicted)
      step()
    }
    assert.equal(u.taken?g.time:undefined,predicted)
  }
})

test('Earworm ranks a dashing competitor at selection, then follows its moving center to the next choice',()=>{
  for(const y of [1,-1]){
    const {g,u,k,n,step,risk,shield}=tempestNote('competitor',y)
    assert.equal(!!risk(),y>0)
    const concealed=g.concealed.bind(g)
    g.concealed=(e,team)=>e===k||concealed(e,team)
    assert.equal(risk().choice.radius,6)
    g.concealed=concealed
    step(2)
    assert.equal(n.target,y>0?u:k)
    const hit=risk()
    if(y<0){
      assert.deepEqual(hit.choice.from,k.tempestDash.to)
      assert.ok(!shield())
    }else assert.equal(shield().at,hit.at)
    while(g.time<hit.at){
      assert.equal(u.taken,0)
      assert.equal(risk().at,hit.at)
      step()
    }
    assert.ok(u.taken>0)
  }
})

function tempestClock(slot){
  const g=new Match(hero(193),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(118))
  const [u,a]=g.heroes
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(a,{x:44,y:50,revealed:10,ranks:[1,1,1],nextShop:99})
  Object.assign(u,{x:51,y:50,ranks:[1,1,1],nextShop:99})
  const step=(n=1)=>{while(n-->0)g.tick(dt)}
  assert.ok(g.cast(a,slot,east))
  const shot=g.timeShots[0]
  const hit=(h=u)=>incomingHits(g,h)?.find(e=>e.u===a&&e.slot===slot)
  return {g,u,step,shot,hit,risk:()=>piercingDanger(g,u)?.hits[0]}
}

test('a dying soldier exposes a hero off the Time Bomb line, while a surviving one keeps the fuse',()=>{
  for(const [hp,side,inside] of [[100,2.9,true],[100,3.01,false],[3000,2.9,false]]){
    const {g,u,a,step,warning}=scene(118,8,side)
    const m=g.add(u.team,'minion',{x:50,y:50-side},hp,0,0)
    step(8)
    const shot=g.timeShots[0],before=[g.seed,m.hp,u.hp,shot.left]
    const risk=warning()?.hits[0],incoming=incomingHits(g,u)?.find(h=>h.shot===shot)
    assert.equal(!!risk,inside)
    assert.equal(!!incoming,inside)
    if(inside){
      assert.ok(risk.splash)
      assert.equal(incoming.at,risk.at)
      assert.equal(incoming.power,575+115*shot.rank+.6*shot.magic)
      assert.equal(flashPiercing(g,{x:50,y:50}).label,'Bomb blast')
      assert.equal(flashPiercing(g,{x:50,y:51}).label,'Clears blast')
      assert.ok(warning().exit)
    }
    assert.deepEqual([g.seed,m.hp,u.hp,shot.left],before)
    while(g.timeShots.length)step()
    assert.equal(!!u.taken,inside)
    if(inside){
      assert.equal(g.time,risk.at)
      assert.ok(u.timeSlow>g.time)
    }
    assert.equal(!!m.bomb,hp===3000)
  }
})

test('Time Bomb and Time Lapse follow both Blade Tempest steps but keep a supplied Flash point fixed',()=>{
  for(const slot of [0,2])for(const wait of [0,6])for(const enter of [false,true]){
    const {g,u,step,shot,hit,risk}=tempestClock(slot)
    u.y=enter?54:50
    step(wait)
    assert.ok(g.cast(u,1,{x:0,y:enter?-1:1}))
    step(8-wait)
    const before=[u.x,u.y,u.tempestDash,shot.x,shot.y,shot.left,g.seed]
    const predicted=risk()?.at
    assert.equal(!!predicted,enter)
    const point={x:51,y:enter?54:50}
    const fixed=projectileImpact(g,u,shot,slot?'lapse':'bomb',()=>point)
    assert.equal(!!fixed,!enter)
    assert.equal(flashPiercing(g,point).clear,enter)
    assert.deepEqual([u.x,u.y,u.tempestDash,shot.x,shot.y,shot.left,g.seed],before)
    while(g.time<1.2&&g.timeShots.length){
      assert.equal(risk()?.at,predicted)
      assert.equal(hit()?.at,predicted)
      step()
    }
    assert.equal(u.taken?g.time:undefined,predicted)
    if(enter&&slot)assert.deepEqual([g.timeFields[0].x,g.timeFields[0].y],[u.x,u.y])
  }
})

test('a visible Blade Tempest crossing changes the clock interceptor and field center',()=>{
  for(const slot of [0,2])for(const enter of [false,true]){
    const {g,u,step,risk,hit}=tempestClock(slot)
    const ally=g.makeHero(hero(193),u.team,1)
    Object.assign(ally,{x:49,y:enter?54:50,ranks:[1,1,1],nextShop:99})
    g.heroes.push(ally)
    g.units.push(ally)
    step(2)
    assert.ok(g.cast(ally,1,{x:0,y:enter?-1:1}))
    step(6)
    const predicted=risk()
    assert.equal(predicted?.at,hit()?.at)
    assert.equal(!!predicted,!!slot||!enter)
    if(slot)assert.equal(!!predicted.splash,enter)
    const concealed=g.concealed.bind(g)
    g.concealed=(e,team)=>e===ally||concealed(e,team)
    assert.ok(risk()&&!risk().splash)
    g.concealed=concealed
    while(g.time<1.2&&g.timeShots.length)step()
    assert.equal(u.taken?g.time:undefined,predicted?.at)
    if(slot)assert.deepEqual([g.timeFields[0].x,g.timeFields[0].y],[predicted.center.x,predicted.center.y])
    else assert.ok((enter?ally:u).bomb)
  }
})

test('the delayed Time Lapse blast tracks a dash crossing the rim in either direction',()=>{
  for(const enter of [false,true]){
    const {g,u,step,hit}=tempestClock(2)
    step(20)
    const field=g.timeFields[0]
    step(132)
    u.y=field.y+(enter?6:3)
    const before=u.taken
    assert.ok(g.cast(u,1,{x:0,y:enter?-1:1}))
    const warning=groundWarning(g)
    assert.equal(warning.at,field.until)
    assert.equal(!!warning.entering,enter)
    assert.equal(blastLabel(u,warning),enter?'Lapse blast · Entering':'Lapse blast · Moving clear')
    assert.equal(!!hit(),enter)
    step(18)
    assert.equal(u.taken>before,enter)
  }
})

test('attached Time Bomb checks a dashing carrier and a dashing ally at detonation',()=>{
  for(const carrying of [false,true])for(const enter of [false,true]){
    const {g,u,step,hit}=tempestClock(0)
    const ally=g.makeHero(hero(167),u.team,1)
    Object.assign(ally,{x:51,y:carrying?55:50,nextShop:99})
    g.heroes.push(ally)
    g.units.push(ally)
    const carrier=carrying?u:ally,other=carrying?ally:u
    other.y=55
    step(17)
    assert.ok(carrier.bomb)
    step(72)
    ally.y=50
    u.y=enter?55:51
    const before=other.taken
    assert.ok(g.cast(u,1,{x:0,y:enter?-1:1}))
    assert.equal(bombAdvice(g,carrier),enter?(carrying?'Spread out':'Move out'):undefined)
    assert.equal(!!hit(other),enter)
    assert.equal(!!hit(carrier),true)
    assert.equal(blastAllies(g,carrier,{x:51,y:50}).includes(other),carrying||enter)
    if(carrying){
      let flash
      flashBomb(g,ally,{x:51,y:50},false,info=>{flash=info})
      assert.equal(flash?.label,enter?'In bomb blast':undefined)
    }
    step(18)
    assert.equal(other.taken>before,enter)
  }
})

function brandCrossing(role,dashFirst){
  const ally=role==='blocker'||role==='competitor'
  const g=new Match(hero(ally?167:193),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(193))
  const [u,a]=g.heroes
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(a,{x:44,y:50,ranks:[1,1,1],revealed:10,nextShop:99})
  Object.assign(u,{x:51,y:50,ranks:[1,1,1],nextShop:99})
  const k=ally?g.makeHero(hero(193),u.team,1):u
  Object.assign(k,{x:46.5,y:50,ranks:[1,1,1],nextShop:99})
  if(ally){g.heroes.push(k);g.units.push(k)}
  // Change the movement pass only. Spawn order for bounce ties is stable.
  if((g.heroes.indexOf(k)<g.heroes.indexOf(a))!==dashFirst)g.heroes.reverse()
  if(role==='relay'||role==='competitor')g.add(u.team,'minion',{x:46,y:50},5000,0,0)
  if(role==='competitor')Object.assign(k,{x:47,y:52})
  const step=(n=1)=>{while(n-->0)g.tick(dt)}
  assert.ok(g.cast(a,0,east))
  assert.ok(g.cast(k,1,role==='competitor'?east:{x:0,y:1}))
  const p=a.blade
  step(3)
  return {g,u,a,k,p,step,risk:()=>piercingDanger(g,u)?.hits[0],
    shield:()=>incomingHits(g,u)?.find(hit=>hit.source===p)}
}

test('Vortex Brand checks a crossing dash in hero order for both the observer and a blocker',()=>{
  for(const role of ['direct','blocker'])for(const dashFirst of [false,true]){
    const {g,u,a,k,p,step,risk,shield}=brandCrossing(role,dashFirst)
    const before=[k.x,k.y,k.tempestDash,p.x,p.y,p.seen.size,g.seed]
    const predicted=role==='direct'?(dashFirst?undefined:6/30):(dashFirst?12/30:undefined)
    assert.equal(risk()?.at,predicted)
    assert.equal(shield()?.at,predicted)
    if(role==='direct'){
      assert.equal(projectileImpact(g,u,p,'brand',()=>({x:46.5,y:50})),6/30)
      assert.equal(projectileImpact(g,u,p,'brand',()=>({x:46.5,y:54})),undefined)
    }else{
      const concealed=g.concealed.bind(g)
      g.concealed=(e,team)=>e===k||concealed(e,team)
      assert.equal(risk().at,12/30)
      g.concealed=concealed
    }
    assert.deepEqual([k.x,k.y,k.tempestDash,p.x,p.y,p.seen.size,g.seed],before)
    while(g.time<1&&a.blade&&p.target!==a&&!u.taken){
      assert.equal(risk()?.at,predicted)
      assert.equal(shield()?.at,predicted)
      step()
    }
    assert.equal(u.taken?g.time:undefined,predicted)
  }
})

test('a Brand bounce tracks Blade Tempest after selection without prompting an early shield',()=>{
  for(const dashFirst of [false,true]){
    const {g,u,p,step,risk,shield}=brandCrossing('relay',dashFirst)
    const at=(dashFirst?18:16)/30
    assert.equal(risk().at,at)
    assert.ok(risk().choice&&!shield())
    step(2)
    assert.equal(p.target,u)
    while(g.time<at){
      assert.equal(risk().at,at)
      assert.equal(shield().at,at)
      assert.equal(u.taken,0)
      step()
    }
    assert.ok(u.taken>0)
  }
})

test('a dashing Brand relay carries the next selection center and the remaining travel time',()=>{
  for(const dashFirst of [false,true]){
    const {g,u,k,p,step,risk,shield}=brandCrossing('competitor',dashFirst)
    assert.ok(!risk())
    step(2)
    assert.equal(p.target,k)
    const {at,choice}=risk()
    assert.deepEqual(choice.from,k.tempestDash.to)
    assert.equal(choice.at,24/30)
    assert.equal(at,1)
    while(g.time<at){
      assert.equal(risk().at,at)
      assert.equal(shield()?.at,p.target===u?at:undefined)
      assert.equal(u.taken,0)
      step()
    }
    assert.ok(u.taken>0)
  }
})

function crossingSweep(id,actor=193,blocker=false){
  const g=new Match(hero(blocker?167:actor),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(id))
  const [u,a]=g.heroes
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(a,{x:44,y:50,ranks:[1,1,1],revealed:10,nextShop:99})
  Object.assign(u,{x:52,y:50,nextShop:99})
  const k=blocker?g.makeHero(hero(actor),u.team,1):u
  Object.assign(k,{x:51,y:50,ranks:[1,1,1],nextShop:99})
  if(blocker){g.heroes.push(k);g.units.push(k)}
  const step=(n=1)=>{while(n-->0)g.tick(dt)}
  const shots=()=>id===153?g.daggers:id===174?g.oakBolts:id===118?g.timeShots:id===184?g.notes:g.dajiShots
  function fire(slot=id===153?1:0){
    assert.ok(g.cast(a,slot,east))
    return shots()[0]
  }
  function check(at,power){
    assert.ok(shots().length)
    const health=u.taken-u.shield
    while(g.time<3&&shots().length&&u.taken-u.shield===health){
      assert.equal(piercingDanger(g,u)?.hits[0]?.at,at)
      const hit=incomingHits(g,u)?.find(hit=>hit.source===shots()[0])
      assert.equal(hit?.at,at)
      if(power!=null)assert.equal(hit.power,power)
      step()
    }
    const damage=u.taken-u.shield-health
    assert.equal(damage?g.time:undefined,at)
    return damage
  }
  return {g,u,k,step,fire,check}
}

function dashAcross(g,actor,enter){
  actor.y=enter?53.4:50
  const dir=enter?north:{x:0,y:1}
  if(actor.hero.id===537){
    assert.ok(g.cast(actor,0,dir))
    return
  }
  const target=g.add(1,'minion',{x:actor.x,y:actor.y+dir.y*(actor.hero.id===167?3.1:4)},5000,1,1)
  if(actor.hero.id===167)actor.empowered=g.time+4
  else actor.charge=g.time+4
  g.attack(actor,target)
  assert.ok(actor.chargeDash||actor.staffDash)
  return target
}

test('Furious Advance clears incoming spells before the first step, but a stun cancels the escape',()=>{
  for(const lost of [false,true]){
    const {g,u,step,fire,check}=crossingSweep(118,167)
    fire()
    step(8)
    assert.ok(g.cast(u,1,{x:0,y:1}))
    if(lost)u.stun=g.time+.2
    const damage=incomingFire(g,u).damage
    assert.equal(damage>0,lost)
    assert.equal(check(lost?17/30:undefined),damage)
    assert.equal(!!u.bomb,lost)
  }
})

test('a visible vault changes the bomb tick without disclosing a hidden blocker or moving a fixed Flash',()=>{
  const {g,u,step,fire,check}=crossingSweep(118,167)
  fire()
  step(8)
  u.y=53.4
  const minion=g.add(1,'minion',{x:u.x,y:51.7},5000,0,1)
  assert.ok(g.cast(u,1,north))
  const concealed=g.concealed.bind(g)
  g.concealed=(e,...args)=>e===minion||concealed(e,...args)
  assert.equal(piercingDanger(g,u).hits[0].at,17/30)
  g.concealed=concealed
  const [risk]=piercingDanger(g,u).hits
  assert.equal(risk.at,19/30)
  assert.equal(flashPiercing(g,{x:u.x,y:u.y}).clear,true)
  assert.equal(u.sweepDash.covered,0)
  const damage=incomingFire(g,u).damage
  assert.ok(Math.abs(check(risk.at)-damage)<1e-6)
  assert.ok(u.bomb)
})

test('Earworm and Sling see the vault before its walk even with the stick held',()=>{
  for(const [id,delay,tick] of [[184,6,16],[153,3,13]]){
    const {g,u,step,fire,check}=crossingSweep(id,167)
    fire(1)
    step(delay)
    u.y=53.4
    g.add(1,'minion',{x:u.x,y:51.7},5000,0,1)
    assert.ok(g.cast(u,1,north))
    g.input.move.y=1
    const damage=incomingFire(g,u).damage
    assert.ok(Math.abs(check(tick/30)-damage)<1e-6)
  }
})

test('an allied vault can move the Time Lapse opening even if its starting point would miss',()=>{
  const {g,u,k,step,fire,check}=crossingSweep(118,167,true)
  u.x=51
  Object.assign(k,{x:49,y:53.4})
  fire(2)
  step(8)
  g.add(1,'minion',{x:k.x,y:51.7},5000,0,1)
  assert.ok(g.cast(k,1,north))
  const concealed=g.concealed.bind(g)
  g.concealed=(e,...args)=>e===k||concealed(e,...args)
  assert.equal(piercingDanger(g,u).hits[0].at,20/30)
  g.concealed=concealed
  const [risk]=piercingDanger(g,u).hits
  assert.equal(risk.at,18/30)
  assert.ok(risk.splash)
  check(risk.at)
  assert.equal(g.timeFields[0].y,risk.center.y)
})

test('released sweeps track Thunderblaze, charge and staff movement through the actual contact tick',()=>{
  // The late staff and charge entries meet the back of Oak Bolt.
  for(const [id,actor,slot,delay,tick] of [
    [118,537,0,8,17],[118,166,2,8,20],[109,167,0,11,19],
    [174,166,0,22,28],[174,167,0,22,29]
  ]){
    const {g,u,fire,step,check}=crossingSweep(id,actor)
    fire(slot)
    step(delay)
    dashAcross(g,u,true)
    const before=[u.x,u.y,u.taken,g.seed]
    const risk=piercingDanger(g,u).hits[0]
    const damage=incomingFire(g,u).damage
    assert.equal(risk.at,tick/30)
    assert.equal(flashPiercing(g,{x:u.x,y:u.y}).clear,true)
    assert.equal(projectileImpact(g,u,risk.f.p,risk.f.kind,()=>({x:u.x,y:u.y})),undefined)
    assert.deepEqual([u.x,u.y,u.taken,g.seed],before)
    assert.ok(Math.abs(check(risk.at)-damage)<1e-6)
  }
})

test('a charge leaving Time Lapse can still take the endpoint splash, unless its lock drops',()=>{
  for(const lost of [false,true]){
    const {g,u,fire,step,check}=crossingSweep(118,166)
    fire(2)
    step(8)
    const target=dashAcross(g,u,false)
    if(lost)target.hp=0
    const risk=piercingDanger(g,u).hits[0]
    assert.equal(!!risk.splash,!lost)
    check((lost?20:33)/30)
    assert.deepEqual([g.timeFields[0].x,g.timeFields[0].y],[risk.center.x,risk.center.y])
  }
})

test('visible crossing allies change Time Bomb interception, Time Lapse opening and Oak Bolt attenuation',()=>{
  for(const [id,actor,slot,delay] of [[118,166,0,8],[118,167,2,8],[174,537,0,22]])for(const enter of [true,false]){
    const {g,u,k,fire,step,check}=crossingSweep(id,actor,true)
    u.x=51
    k.x=49
    fire(slot)
    step(delay)
    dashAcross(g,k,enter)
    const oak=g.oakBolts[0]
    const concealed=g.concealed.bind(g)
    g.concealed=(e,team)=>e===k||concealed(e,team)
    if(oak)assert.equal(oakThreat(g,u,oak).power,oak.damage)
    else assert.equal(piercingDanger(g,u).hits[0].at,(slot?20:17)/30)
    g.concealed=concealed
    const risk=piercingDanger(g,u)?.hits[0]
    const damage=incomingFire(g,u).damage
    if(oak)check(26/30,oak.damage*(enter ? .85 : 1))
    else if(slot){
      assert.equal(!!risk.splash,enter)
      check((enter?15:20)/30)
      assert.deepEqual([g.timeFields[0].x,g.timeFields[0].y],[risk.center.x,risk.center.y])
    }else{
      check(enter?undefined:17/30)
      assert.ok((enter?k:u).bomb)
    }
    assert.ok(Math.abs(damage-u.taken)<1e-6)
  }
})

test('Sling uses the pose before Thunderblaze, while Brand respects the hero order',()=>{
  for(const [id,first,tick] of [[153,false,6],[153,true,6],[193,false,6],[193,true,0]]){
    const {g,u,fire,step}=crossingSweep(id,537)
    u.x=id===153?47.1:46.5
    if(!first)g.heroes.reverse()
    fire(id===153?1:0)
    step(3)
    dashAcross(g,u,false)
    const predicted=piercingDanger(g,u)?.hits[0]?.at
    assert.equal(predicted,tick?tick/30:undefined)
    assert.equal(incomingHits(g,u)?.[0]?.at,predicted)
    const guard=u.shield
    for(let i=0;i<12&&u.shield===guard;i++)step()
    assert.equal(u.shield<guard?g.time:undefined,predicted)
  }
})

test('Sling sees a charging ally enter or leave its path without leaking a hidden blocker',()=>{
  for(const enter of [true,false]){
    const {g,u,k,fire,step,check}=crossingSweep(153,166,true)
    u.x=51
    k.x=49
    fire()
    step(3)
    dashAcross(g,k,enter)
    const concealed=g.concealed.bind(g)
    g.concealed=(e,team)=>e===k||concealed(e,team)
    assert.equal(piercingDanger(g,u).hits[0].at,13/30)
    g.concealed=concealed
    check(enter?undefined:13/30)
    assert.ok((enter?k:u).dagger)
  }
})

test('Earworm and Brand track a committed staff swing into or out of the first hit and relay',()=>{
  for(const id of [184,193])for(const ally of [true,false])for(const enter of [true,false]){
    const {g,u,k,fire,step}=crossingSweep(id,167,ally)
    u.x=51
    if(ally)k.x=49
    fire(id===184?1:0)
    step(id===184?6:3)
    dashAcross(g,k,enter)
    const risk=()=>piercingDanger(g,u)?.hits[0]
    const at=risk()?.at
    assert.equal(!!at,ally||enter)
    assert.equal(!!risk()?.choice,ally&&enter)
    for(let i=0;i<35&&!u.taken;i++){
      const hit=risk()
      assert.equal(hit?.at,at)
      assert.equal(incomingHits(g,u)?.[0]?.at,hit?.choice?undefined:at)
      step()
    }
    assert.equal(u.taken?g.time:undefined,at)
  }
})

test('a relay already locked onto Thunderblaze carries its remaining flight to the projected next choice',()=>{
  for(const id of [184,193]){
    const {g,u,k,fire,step}=crossingSweep(id,537,true)
    u.x=51
    Object.assign(k,{x:47.2,y:52})
    g.add(u.team,'minion',{x:46,y:50},5000,0,0)
    fire(id===184?1:0)
    step(id===184?8:5)
    const p=id===184?g.notes[0]:g.heroes[1].blade
    assert.equal(p.target,k)
    assert.ok(g.cast(k,0,east))
    const risk=()=>piercingDanger(g,u)?.hits[0]
    const {at,choice}=risk()
    assert.deepEqual(choice.from,k.lightningDash.end)
    for(let i=0;i<36&&!u.taken;i++){
      assert.equal(risk().at,at)
      const hit=incomingHits(g,u)?.find(e=>e.source===p)
      assert.equal(hit?.at,p.target===u?at:undefined)
      step()
    }
    assert.equal(u.taken?g.time:undefined,at)
  }
})

test('Sling checks the prior dash position and Soul Impact checks the current one through expiry',()=>{
  // At x=54 the trailing wave can still catch a dash on tick 28, but not on tick 29.
  for(const [id,delay,x,inward,outward] of [[153,0,51,13],[153,5,51,14],[109,9,51,19],[109,21,54,28,25],[109,22,54,0,25]]){
    for(const enter of [false,true]){
      const {g,u,step,fire,check}=crossingSweep(id)
      Object.assign(u,{x,y:enter?54:50})
      const p=fire()
      step(delay)
      assert.ok(g.cast(u,1,enter?north:{x:0,y:1}))
      step(Math.max(0,(id===153?3:11)-delay))
      const kind=id===153?'sling':'soul'
      assert.ok(projectileImpact(g,u,p,kind,()=>({x,y:50})))
      assert.equal(projectileImpact(g,u,p,kind,()=>({x,y:54})),undefined)
      const tick=enter?inward:outward
      check(tick?tick/30:undefined)
    }
  }
})

test('a moving hero stops Sling through immunity only if visible and in its swept box',()=>{
  for(const enter of [false,true]){
    const {g,u,k,step,fire,check}=crossingSweep(153,193,true)
    k.y=enter?54:50
    fire()
    assert.ok(g.cast(k,1,enter?north:{x:0,y:1}))
    k.invulnerable=1
    step(3)
    const concealed=g.concealed.bind(g)
    g.concealed=(e,team)=>e===k||concealed(e,team)
    assert.equal(piercingDanger(g,u).hits[0].at,14/30)
    g.concealed=concealed
    check(enter?undefined:14/30)
    assert.equal(k.taken,0)
  }
})

test('Sling and Soul Impact skip airborne heroes and catch a landing on its first targetable tick',()=>{
  for(const [id,delay,arrival] of [[153,6,0],[153,31,45],[109,0,0],[109,24,45]]){
    const {g,u,step,fire,check}=crossingSweep(id,123)
    assert.ok(g.cast(u,2,{...east,distance:1}))
    step(delay)
    fire()
    step(id===153?3:11)
    check(arrival?arrival/30:undefined)
  }
})

test('Oak Bolt tracks both steps of Blade Tempest from the child release but keeps Flash fixed',()=>{
  for(const enter of [false,true]){
    const {g,u,fire,step,check}=crossingSweep(174)
    const delay=enter?14:20
    Object.assign(u,{x:enter?50:53,y:enter?54:50})
    fire()
    step(delay)
    assert.ok(g.cast(u,1,enter?north:{x:0,y:1}))
    step(21-delay)
    const [p]=g.oakBolts
    assert.ok(p.flyAt>g.time&&!piercingDanger(g,u)&&!oakThreat(g,u,p))
    step()
    assert.equal(oakThreat(g,u,p,()=>({x:53,y:50})).at,28/30)
    assert.equal(oakThreat(g,u,p,()=>({x:53,y:54})),undefined)
    check(enter?28/30:undefined,enter?p.damage:undefined)
  }
})

test('Oak Bolt loses power to an earlier visible crossing even through physical immunity',()=>{
  for(const enter of [false,true]){
    const {g,u,k,fire,step,check}=crossingSweep(174,193,true)
    u.x=55
    const delay=enter?14:20
    Object.assign(k,{x:enter?50:53,y:enter?54:50})
    fire()
    step(delay)
    assert.ok(g.cast(k,1,enter?north:{x:0,y:1}))
    k.immune=2
    step(22-delay)
    const [p]=g.oakBolts
    const concealed=g.concealed.bind(g)
    g.concealed=(e,team)=>e===k||concealed(e,team)
    assert.equal(oakThreat(g,u,p).power,p.damage)
    g.concealed=concealed
    check(1,p.damage*(enter ? .85 : 1))
    assert.equal(k.taken,0)
    assert.equal(p.seen.has(k),enter)
  }
})

test('same-tick Oak Bolt visits use projected distance first and spawn order only on a tie',()=>{
  for(const [x,earlier,scale] of [[52.45,false,.85],[52.5,false,1],[52.5,true,.85],[52.55,true,1]]){
    const {g,u,k,fire,step,check}=crossingSweep(174,193,true)
    u.x=55
    k.x=x
    if(earlier)g.units.reverse()
    fire()
    step(22)
    const [p]=g.oakBolts
    assert.ok(g.cast(k,1,east))
    check(1,p.damage*scale)
    assert.equal([...p.seen][0],scale===1?u:k)
  }
})

test('a late landing can spend an Oak Bolt visit on the same tick as the next victim',()=>{
  for(const delay of [14,15]){
    const {g,u,k,fire,step,check}=crossingSweep(174,123,true)
    u.x=55
    k.x=52
    assert.ok(g.cast(k,2,{...east,distance:1}))
    step(delay)
    fire()
    step(22)
    const [p]=g.oakBolts
    check((delay+30)/30,p.damage*(delay===15 ? .85 : 1))
    assert.equal(p.seen.has(k),delay===15)
  }
})
