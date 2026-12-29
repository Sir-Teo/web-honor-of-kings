import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {areaHighlights} from '../web/area-aim.js'
import {blastGuide,blastPreview} from '../web/blast-aim.js'
import {globalGuide} from '../web/global-aim.js'
import {globalSplashes} from '../web/global-splash.js'
import {shotContact,shotWarning,flashShot,exposedToShot} from '../web/shot-danger.js'
import {shotCaption,judgmentForecast} from '../web/shot-forecast.js'
import {judgmentPreview} from '../web/devara.js'
import {judgmentImpact,judgmentReach} from '../web/judgment.js'
import {requestSkill} from '../web/skill-buffer.js'
import {devaraActions} from '../web/assets/devara-actions.js'
import {combatAim} from '../web/bot-combat.js'
import {groundWarning} from '../web/ground-danger.js'
import {timeGuide,timeCaption} from '../web/time-guide.js'
import {piercingDanger,flashPiercing} from '../web/piercing-danger.js'
import {sunBinActions} from '../web/assets/sun-bin-actions.js'
import {supportAim} from '../web/support-aim.js'
import {incomingHits} from '../web/team-aid.js'
import {tickRate} from '../web/match-clock.js'
import {houYiActions} from '../web/assets/hou-yi-actions.js'
import {lubanActions} from '../web/assets/luban-actions.js'
import {luBuActions} from '../web/assets/lu-bu-actions.js'
import {wuyanActions} from '../web/assets/wuyan-actions.js'

const hero=id=>heroes.find(h=>h.id===id)
const ticks=ms=>Math.ceil(ms*tickRate/1000)
const {grenade,air}=lubanActions,{afterglow}=houYiActions,{slam}=wuyanActions
const land=ticks(luBuActions.leap.landing)
const east={x:1,y:0}
function scene(id,leadAim,gap,leap,direction=east){
  const g=new Match(hero(id),{leadAim,groupAim:true},null,heroes,null,'Standard',null,hero(123))
  g.bot=g.defend=g.playerActions=()=>{}
  g.time=17/tickRate
  const [u,v]=g.heroes
  Object.assign(u,{x:46,y:50,revealed:10})
  Object.assign(v,{x:46+gap,y:50,hp:10000,max:10000,revealed:10})
  const step=n=>{while(n-->0)g.tick(1/tickRate)}
  assert.ok(g.cast(v,2,{...direction,distance:leap}))
  const guide=(hidden=new Set())=>blastGuide(g,hidden,blastPreview(g))
  function hold(slot,distance){
    const aim={...east,distance}
    Object.assign(g.input,{preview:aim,shape:shape(u.hero,slot),castTarget:v})
    return ()=>{
      g.input.preview=g.input.castTarget=null
      assert.ok(g.cast(u,slot,aim))
    }
  }
  return {g,u,v,step,guide,hold}
}

for(const [id,slot,delay,release,gap,jump] of [
  [169,1,afterglow.release+afterglow.warning,afterglow.release,5,4],
  [112,0,grenade.release+grenade.flight,grenade.release,5,4],
  [117,1,slam.release+slam.impact,0,2,3]
])test(hero(id).name+' checks takeoff and the first vulnerable landing tick on both teams',()=>{
  const frames=ticks(delay),draw=ticks(release)
  for(const lead of [false,true])for(const n of [0,land-frames-1,land-frames]){
    const {g,u,v,step,guide,hold}=scene(id,lead,gap,jump)
    step(n)
    const hits=n+frames===land
    const cast=hold(slot,gap+(n?jump:0))
    const view=guide(),hit=view.contacts.get(v),marks=[]
    areaHighlights(g,g.input.shape,view.plan.center,new Set(),e=>marks.push(e))
    assert.equal(hit?.point,hits?v.halberd.to:undefined)
    assert.deepEqual(marks,hits?[v]:[])
    assert.ok(!guide(new Set([v])).description.includes('Lu Bu'))
    assert.deepEqual(guide(new Set([v])).dodges,[])
    if(hits)assert.match(view.hint,/Landing/)
    else{
      assert.deepEqual(view.dodges,[v])
      assert.match(view.hint,/Lu Bu dodges/)
      assert.equal(combatAim(g,u,v,slot,v.x-u.x),null)
    }
    cast()
    step(draw)
    assert.equal(guide().contacts.get(v)?.remaining,hit?.remaining)
    g.player=v
    assert.equal(groundWarning(g)?.at,hit?.at)
    assert.equal(incomingHits(g,v)?.find(h=>h.u===u)?.at,hit?.at)
    g.player=u
    step(frames-draw)
    assert.equal(v.hp,hit?.remaining??v.max)
    assert.equal(v.hp<v.max,hits)
  }
})

test('a buffered tap leads to touchdown only when Lead moving targets is on',()=>{
  for(const lead of [true,false])for(const [id,slot,delay] of [
    [169,1,afterglow.release+afterglow.warning],[112,0,grenade.release+grenade.flight]
  ]){
    const {g,u,v,step,guide}=scene(id,lead,5,4)
    step(16)
    u.silence=g.time+(land-16-ticks(delay))/tickRate
    const tap=g.resolveCast(u,slot,null)
    assert.equal(tap.target,v)
    assert.equal(tap.range,lead?9:5)
    Object.assign(g.input,{shape:shape(u.hero,slot),castTarget:v,preview:{...tap.v,distance:tap.range}})
    const view=guide()
    assert.equal(view.plan.at,(17+land)/tickRate)
    assert.equal(view.contacts.has(v),lead)
  }
})

test('Air Support draws before lift or on landing and checks again when the shell lands',()=>{
  const lift=ticks(luBuActions.leap.windup)
  for(const lead of [false,true])for(const [n,jump,selected] of [
    [lift-2,1,true],[lift-1,1,false],[land-2,1,false],[land-1,1,true],[land-1,4,false]
  ]){
    const {g,v,guide,hold,step}=scene(112,lead,4,jump)
    step(n)
    const cast=hold(2,4),seed=g.seed
    assert.equal(supportAim(g,new Set()).pool.includes(v),selected)
    assert.equal(supportAim(g,new Set([v])).pool.length,0)
    assert.equal(g.seed,seed)
    cast()
    step(1)
    assert.equal(g.bombs.length,Number(selected))
    if(!selected)continue
    const shell=guide(),hit=shell.contacts.get(v)
    if(n<lift)assert.match(shell.description,/Lu Bu dodges/)
    else assert.ok(hit.slow)
    g.player=v
    assert.equal(groundWarning(g)?.at,hit?.at)
    step(ticks(air.delay))
    assert.equal(v.hp,hit?.remaining??v.max)
  }
})

for(const [id,slot,release,early,late] of [
  [112,1,lubanActions.cannon.release,11,22],
  [169,2,houYiActions.sunRelease,6,9]
]){
  const rocket=id===112,draw=ticks(release)
  const weapon=rocket?'Shark Cannon':'Burning Sun Arrow'
  const projectile=g=>(rocket?g.rockets:g.sunArrows)[0]
  test(weapon+' can punish windup, pass through takeoff or catch the landing',()=>{
    for(const lead of [false,true])for(const n of [-1,0,late]){
      const gap=n<0?early:12
      const {g,u,v,step,hold}=scene(id,lead,gap,5)
      if(n>0)step(n)
      const cast=hold(slot,gap),before=[v.x,v.y,v.invulnerable,v.untargetableUntil]
      const view=globalGuide(g,new Set()),hidden=globalGuide(g,new Set([v]))
      assert.ok(!hidden.hit&&!hidden.dodge&&!hidden.trails?.length)
      assert.deepEqual([v.x,v.y,v.invulnerable,v.untargetableUntil],before)
      const hit=view.hit
      if(!n){
        assert.ok(view.dodge===v)
        assert.ok(!hit)
        assert.equal(combatAim(g,u,v,slot,gap),null)
      }else{
        assert.ok(hit.target===v)
        assert.equal(hit.at,(17+(n<0?ticks(luBuActions.leap.windup)-1:land))/tickRate)
        assert.equal(shotCaption(hit.forecast).includes('Landing'),n>0)
        assert.ok(!view.dodge)
        if(n>0)assert.equal(view.trails[0].p.x,v.halberd.to.x)
      }
      cast()
      if(lead)assert.equal(globalGuide(g,new Set()).hit?.at,hit?.at)
      step(draw)
      const shot=projectile(g)
      assert.equal(shotContact(g,shot,rocket,v)?.at,hit?.at)
      assert.equal(globalSplashes(g,u.team,g.time+2,new Set())[0]?.at,hit?.at)
      step(3)
      g.player=v
      if(n>0){
        // The leaper is out of vision range of the projectile until it closes.
        assert.equal(shotWarning(g),undefined)
        step(6)
      }
      assert.equal(shotWarning(g)?.at,hit?.at)
      assert.equal(incomingHits(g,v)?.find(h=>h.u===u)?.at,hit?.at)
      g.player=u
      step(hit?Math.round((hit.at-g.time)*tickRate):land-draw-3)
      assert.equal(v.hp,hit?.forecast.remaining??v.max)
      assert.equal(v.stun>g.time,!rocket&&n>0)
    }
  })

  test(weapon+' passes a leaping front hero and warns the exposed teammate',()=>{
    const {g,u,v,step,hold}=scene(id,true,12,5)
    const back=Object.assign(g.makeHero(hero(167),1,1),{x:59,y:50,hp:10000,max:10000,revealed:10})
    g.heroes.push(back)
    g.units.push(back)
    const cast=hold(slot,12)
    back.x=51
    assert.ok(!globalGuide(g,new Set()).dodge)
    back.x=59
    const {hit,dodge}=globalGuide(g,new Set())
    assert.ok(hit.target===back&&dodge===v&&!hit.splash?.has(v))
    cast()
    step(draw+5)
    const shot=projectile(g)
    const impact=shotContact(g,shot,rocket,back)
    assert.ok(impact.first===back&&!exposedToShot(v,impact))
    assert.equal(impact.at,hit.at)
    g.player=v
    assert.equal(shotWarning(g),undefined)
    g.player=back
    assert.equal(shotWarning(g)?.at,hit.at)
    assert.equal(incomingHits(g,back)?.find(h=>h.u===u)?.at,hit.at)
    assert.equal(flashShot(g,{x:back.x,y:54})?.clear,true)
    g.player=u
    step(Math.round((hit.at-g.time)*tickRate))
    assert.equal(back.hp,hit.forecast.remaining)
    assert.equal(v.hp,v.max)
  })

  test(weapon+' checks control immunity when a landing coincides with release',()=>{
    for(const immune of [false,true]){
      const {g,u,v,step,hold}=scene(id,true,2,2)
      step(land-draw)
      if(immune)u.indomitable=g.time+1
      const cast=hold(slot,4)
      const view=globalGuide(g,new Set())
      assert.equal(!!view.interrupted,!immune)
      assert.equal(!!view.hit,immune)
      assert.ok(!globalGuide(g,new Set([v])).interrupted)
      cast()
      step(draw)
      assert.equal(u.stun>g.time,!immune)
      assert.equal(!!projectile(g),immune)
      step(6)
      assert.equal(v.hp,view.hit?.forecast.remaining??v.max)
    }
  })
}

test('only a leading tap turns Sun Arrow toward a sideways landing',()=>{
  for(const lead of [false,true]){
    const {g,u,v,step}=scene(169,lead,15,5,{x:0,y:1})
    step(10)
    const tap=g.resolveCast(u,2,null)
    assert.ok(tap.target===v)
    assert.equal(tap.v.y>0,lead)
    Object.assign(g.input,{shape:shape(u.hero,2),castTarget:v,preview:tap.v,autoAim:true})
    const view=globalGuide(g,new Set())
    assert.equal(!!view.hit,lead)
    assert.equal(!!view.dodge,!lead)
    const bot=combatAim(g,u,v,2,15)
    assert.ok(bot?.y>0)
    g.input.preview=g.input.castTarget=null
    assert.ok(g.cast(u,2))
    step(land-10)
    assert.equal(v.hp,view.hit?.forecast.remaining??v.max)
  }
})

test('a queued tap reranks visible heroes if the closest takes off on the cast tick',()=>{
  const {g,u,v,step}=scene(169,true,6,5)
  const other=Object.assign(g.makeHero(hero(167),1,1),{x:46,y:58,revealed:10})
  g.heroes.push(other)
  g.units.push(other)
  g.settings.target='near'
  step(ticks(luBuActions.leap.windup)-2)
  u.silence=g.time+2/tickRate
  const tap=g.resolveCast(u,2,null)
  assert.ok(tap.target===v)
  Object.assign(g.input,{shape:shape(u.hero,2),castTarget:v,preview:tap.v,autoAim:true})
  const view=globalGuide(g,new Set())
  assert.ok(view.hit?.target===other)
  step(2)
  assert.ok(g.resolveCast(u,2,null).target===other)
})

for(const [slot,name,path] of [[0,'Time Bomb',sunBinActions.bomb],[2,'Time Lapse',sunBinActions.lapse]]){
  const draw=ticks(path.release)
  const view=g=>timeGuide(g,null,()=>false)
  test(name+' checks windup, takeoff and landing from aim through flight',()=>{
    for(const lead of [false,true])for(const n of [-1,0,slot?12:22]){
      const gap=n<0?5:8
      const {g,u,v,step,hold}=scene(118,lead,gap,slot?5:3)
      if(n>0)step(n)
      const cast=hold(slot,gap)
      const before=[v.x,v.y,v.hp,v.untargetableUntil,g.seed]
      const guide=view(g),hit=guide.victims[0]?.hit
      assert.deepEqual([v.x,v.y,v.hp,v.untargetableUntil,g.seed],before)
      const hidden=timeGuide(g,null,e=>e===v)
      assert.ok(!hidden.target&&!hidden.victims.length&&!hidden.dodges.length&&!hidden.description.includes('Lu Bu'))
      if(!n){
        assert.equal(guide.dodges[0],v)
        assert.equal(hit,undefined)
        assert.match(guide.hint,/Lu Bu dodges/)
        assert.equal(combatAim(g,u,v,slot,gap),null)
      }else{
        assert.ok(guide.description.includes(timeCaption(hit)))
        assert.equal(hit.silence,!!slot&&n>0)
        if(n>0){
          assert.match(guide.hint,/Landing/)
          assert.equal(guide.at,(17+land)/tickRate)
          assert.equal(guide.trails[0].p.x,v.halberd.to.x)
          // The clock opens at full range and catches the landing in its rim.
          if(slot)assert.ok(!guide.target&&guide.center.x===57)
        }
      }
      cast()
      if(lead)assert.equal(view(g).description,guide.description)
      step(draw)
      assert.equal(g.timeShots[0].drawing,false)
      if(lead)assert.deepEqual(view(g).victims[0]?.hit,hit)
      g.player=v
      const warning=piercingDanger(g,v)?.hits[0]
      assert.equal(warning?.at,hit&&guide.at)
      if(n>0&&slot)assert.ok(warning.splash)
      assert.equal(incomingHits(g,v)?.find(h=>h.u===u)?.at,hit&&guide.at)
      g.player=u
      step(Math.round((guide.at-g.time)*tickRate))
      assert.equal(g.timeShots.length,0)
      if(slot){
        assert.equal(g.timeFields[0].x,guide.center.x)
        assert.equal(v.silence>g.time,!!hit?.silence)
      }else{
        assert.equal(!!v.bomb,!!hit)
        step(3*tickRate)
      }
      // A five-second recovery tick can fall between attachment and blast.
      const damage=g.practice.recentHits.filter(h=>h.cause===name).reduce((sum,h)=>sum+h.hp,0)
      assert.equal(damage,hit?.loss??0)
    }
  })

  test(name+' retargets the next visible hero behind a leaping blocker',()=>{
    const {g,u,v,step,hold}=scene(118,true,8,4)
    const back=Object.assign(g.makeHero(hero(167),1,1),{x:56,y:50,hp:10000,max:10000,revealed:10})
    g.heroes.push(back)
    g.units.push(back)
    const cast=hold(slot,8)
    const guide=view(g)
    assert.ok(guide.target===back&&guide.dodges[0]===v)
    assert.ok(guide.victims.length===1&&guide.victims[0].target===back)
    assert.ok(!timeGuide(g,null,e=>e===back).target)
    cast()
    step(draw)
    assert.ok(!piercingDanger(g,v))
    g.player=back
    assert.equal(piercingDanger(g,back)?.hits[0].at,guide.at)
    assert.equal(flashPiercing(g,{x:back.x,y:56})?.clear,true)
    g.player=u
    step(Math.round((guide.at-g.time)*tickRate))
    assert.equal(v.hp,v.max)
    assert.ok(back.hp<back.max)
  })

  test(name+' cancels the draw on a tied knockup but can Flash clear',()=>{
    const {g,u,v,step,hold}=scene(118,true,2,2)
    step(land-draw)
    const cast=hold(slot,4)
    assert.equal(view(g).interrupted.target,v)
    assert.ok(!timeGuide(g,null,e=>e===v).interrupted)
    cast()
    const escaped=timeGuide(g,{x:u.x-4,y:u.y},()=>false)
    assert.ok(!escaped.interrupted&&escaped.target===v)
    step(draw)
    assert.ok(u.stun>g.time&&!g.timeShots.length)
    assert.equal(v.hp,v.max)
  })
}

test('a leading Time Lapse tap can aim across the line to cover a sideways landing',()=>{
  for(const lead of [true,false]){
    const {g,u,v,step}=scene(118,lead,10,6,{x:0,y:1})
    g.settings.groupAim=false
    step(12)
    const tap=g.resolveCast(u,2,null)
    assert.ok(tap.target===v)
    assert.equal(tap.v.y>0,lead)
    Object.assign(g.input,{shape:shape(u.hero,2),preview:tap.v,autoAim:true,castTarget:v})
    const view=timeGuide(g,null,()=>false)
    assert.equal(view.victims.length,Number(lead))
    assert.ok(combatAim(g,u,v,2,10)?.y>0)
    g.input.preview=g.input.castTarget=null
    assert.ok(g.cast(u,2))
    step(land-12)
    assert.equal(v.hp<v.max,lead)
    assert.equal(v.silence>g.time,lead)
  }
})

function judgmentView(g,hidden=new Set()){
  const plan=judgmentPreview(g,hidden)
  return {...plan,...judgmentForecast(g,g.player,plan)}
}

test('Divine Judgment checks slowing the orb and taking its blast on separate ticks',()=>{
  const [early,late]=devaraActions.judgment.contacts.map(c=>ticks(c.blast))
  const lift=ticks(luBuActions.leap.windup)
  for(const lead of [false,true])for(const [elapsed,delay,slowed,hit] of [
    [lift-early-1,early,true,true],[lift-early,early,true,false],[lift-4,late,false,false],
    [land-late-1,late,false,false],[land-late,late,false,true],[land-9,late,true,true]
  ]){
    const {g,u,v,step,hold}=scene(537,lead,5,2)
    step(elapsed)
    const cast=hold(1,5)
    const before=[v.hp,v.x,v.y,v.invulnerable,v.stun,g.seed]
    const plan=judgmentView(g)
    assert.deepEqual([v.hp,v.x,v.y,v.invulnerable,v.stun,g.seed],before)
    assert.equal(plan.target===v,slowed)
    assert.equal(plan.splash.has(v),hit)
    assert.equal(plan.at,(17+elapsed+delay)/tickRate)
    if(!slowed)assert.equal(plan.distance,judgmentReach)
    const hidden=judgmentView(g,new Set([v]))
    assert.ok(!hidden.target&&!hidden.dodges&&!hidden.splash.size&&!hidden.description.includes('Lu Bu'))
    if(!hit){
      assert.match(plan.hint,/Lu Bu dodges/)
      assert.equal(combatAim(g,u,v,1,v.x-u.x),null)
    }else if(elapsed+delay>=land){
      assert.match(plan.description,/Lu Bu.*Landing/)
      assert.equal(plan.trails[0].p.x,v.halberd.to.x)
    }
    cast()
    step(1)
    const shot=g.judgments[0]
    assert.equal(judgmentImpact(g,shot,v),hit?plan.at:undefined)
    g.player=v
    assert.equal(incomingHits(g,v)?.find(h=>h.source===shot)?.at,hit?plan.at:undefined)
    step(delay-2)
    assert.ok(shot.warning)
    assert.equal(groundWarning(g)?.at,hit?plan.at:undefined)
    g.player=u
    step(1)
    const fx=g.fx.find(f=>f.judgment)
    assert.ok(Math.abs(fx.p.x-plan.center.x)<1e-8)
    assert.equal(v.hp,plan.splash.get(v)?.remaining??v.max)
    assert.equal(v.stun>g.time,hit&&elapsed+delay>=land)
  }
})

test('an airborne blocker no longer hides a Judgment blast from the teammate behind him',()=>{
  const {g,u,v,step,hold}=scene(537,false,4,2)
  const back=Object.assign(g.makeHero(hero(167),1,1),{x:53,y:50,hp:10000,max:10000,revealed:10})
  g.heroes.push(back)
  g.units.push(back)
  step(16)
  const cast=hold(1,4),plan=judgmentView(g)
  assert.ok(plan.target===back&&plan.dodges[0]===v&&plan.splash.has(back))
  cast()
  step(1)
  assert.equal(judgmentImpact(g,g.judgments[0],back),plan.at)
  assert.equal(judgmentImpact(g,g.judgments[0],v),undefined)
  step(Math.round((plan.at-g.time)*tickRate))
  assert.equal(back.hp,plan.splash.get(back).remaining)
  assert.equal(v.hp,v.max)
})

test('a queued Judgment checks knockup at the dash position and the rim heal before the blast',()=>{
  for(const [remaining,gap,interrupted] of [[3,1,true],[3,5,false],[1,3,false]]){
    const {g,u,v,step,hold}=scene(537,true,gap,3)
    step(land-remaining)
    assert.ok(g.cast(u,0,east))
    hold(1,5)
    const plan=judgmentView(g)
    assert.equal(!!plan.interrupted,interrupted)
    g.input.preview=g.input.castTarget=null
    assert.ok(requestSkill(g,1,east))
    assert.ok(g.input.bufferedSkill)
    assert.equal(judgmentView(g).description,plan.description)
    if(interrupted){
      assert.match(plan.hint,/interrupts launch/)
      step(20)
      assert.ok(!g.fx.some(f=>f.judgment)&&!g.input.bufferedSkill)
      continue
    }
    const expected=plan.splash.get(v).remaining
    if(remaining===1){
      step(2)
      assert.ok(v.arena)
      assert.equal(judgmentView(g).splash.get(v).remaining,expected)
    }
    step(Math.round((plan.at-g.time)*tickRate))
    assert.ok(g.fx.some(f=>f.judgment))
    assert.equal(v.hp,expected)
  }
})
