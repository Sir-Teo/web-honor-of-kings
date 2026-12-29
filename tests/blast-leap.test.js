import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {areaHighlights} from '../web/area-aim.js'
import {blastGuide,blastPreview} from '../web/blast-aim.js'
import {combatAim} from '../web/bot-combat.js'
import {groundWarning} from '../web/ground-danger.js'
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
function scene(id,leadAim,gap,leap){
  const g=new Match(hero(id),{leadAim,groupAim:true},null,heroes,null,'Standard',null,hero(123))
  g.bot=g.defend=g.playerActions=()=>{}
  g.time=17/tickRate
  const [u,v]=g.heroes
  Object.assign(u,{x:46,y:50,revealed:10})
  Object.assign(v,{x:46+gap,y:50,hp:10000,max:10000,revealed:10})
  const step=n=>{while(n-->0)g.tick(1/tickRate)}
  assert.ok(g.cast(v,2,{...east,distance:leap}))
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
