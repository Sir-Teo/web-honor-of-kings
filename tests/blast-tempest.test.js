import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {areaHighlights} from '../web/area-aim.js'
import {blastGuide,blastPreview} from '../web/blast-aim.js'
import {iceGuide} from '../web/ice-forecast.js'
import {requestSkill} from '../web/skill-buffer.js'
import {supportAim} from '../web/support-aim.js'
import {tickRate} from '../web/match-clock.js'
import {houYiActions} from '../web/assets/hou-yi-actions.js'
import {lubanActions} from '../web/assets/luban-actions.js'
import {qiaoActions} from '../web/assets/qiao-actions.js'
import {garudaActions} from '../web/assets/garuda-actions.js'
import {zhaojunActions} from '../web/assets/zhaojun-actions.js'
import {wuyanActions} from '../web/assets/wuyan-actions.js'
import {kaizerActions} from '../web/assets/kaizer-actions.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},south={x:0,y:1}
const {afterglow}=houYiActions,{grenade}=lubanActions,{wind}=qiaoActions,{prison}=zhaojunActions
const ticks=ms=>Math.ceil(ms*tickRate/1000)
const length=kaizerActions.tempest.steps.reduce((n,s)=>n+s.distance,0)/1000
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)
function scene(id,slot,leadAim,gap=6,offset=0,wait=0,direction=south){
  const g=new Match(hero(id),{leadAim,groupAim:false},null,heroes,null,'Standard',null,hero(193))
  g.bot=g.defend=g.playerActions=()=>{}
  g.time=17/tickRate
  const [u,v]=g.heroes
  Object.assign(u,{x:46,y:50,revealed:10,silence:g.time+wait/tickRate})
  Object.assign(v,{x:46+gap,y:50+offset,hp:10000,max:10000,revealed:10})
  const step=n=>{while(n-->0)g.tick(1/tickRate)}
  assert.ok(g.cast(v,1,direction))
  const drag={...east,distance:gap}
  const guide=(hidden=new Set())=>id===152?iceGuide(g,hidden):blastGuide(g,hidden,blastPreview(g))
  function hold(aim,portrait){
    const cast=g.resolveCast(u,slot,aim,portrait)
    Object.assign(g.input,{preview:aim??{...cast.v,distance:cast.range},shape:shape(u.hero,slot),castTarget:cast.target})
    return guide()
  }
  function release(aim,portrait){
    g.input.preview=g.input.castTarget=null
    assert.ok(requestSkill(g,slot,aim,portrait))
  }
  const entry=view=>id===152?view.contacts.find(h=>h.target===v):view.contacts.get(v)
  return {g,u,v,drag,step,hold,release,guide,entry}
}

for(const [id,slot,delay] of [
  [169,1,afterglow.release+afterglow.warning],[112,0,grenade.release+grenade.flight],
  [106,1,wind.release+wind.delay],[110,0,garudaActions.gold.contact],
  [152,1,prison.release+prison.delay]
])test(hero(id).name+' checks dash exits, entries and reserved smart taps on the actual impact tick',()=>{
  for(const lead of [true,false])for(const mode of ['exit','entry','tap']){
    const wait=mode==='tap'?6:0,offset=mode==='entry'?-length:0
    const {g,v,drag,guide,hold,step,release,entry}=scene(id,slot,lead,6,offset,wait)
    const aim=wait?null:drag
    const state=()=>[v.x,v.y,v.hp,v.tempestDash,g.time,g.seed,g.input.bufferedSkill]
    const before=state(),view=hold(aim),hit=entry(view),marks=[]
    const center=view.plan?.center??view.center
    areaHighlights(g,g.input.shape,center,new Set(),v=>marks.push(v))
    assert.equal(marks.includes(v),!!hit)
    assert.equal(guide(new Set([v])).description.includes('Kaizer'),false)
    assert.deepEqual(guide(new Set([v])).trails,[])
    assert.deepEqual(state(),before)
    assert.equal(!!hit,mode!=='exit'&&(mode!=='tap'||lead||id!==106),[id,lead,mode].join(' '))
    if(mode==='exit')assert.match(view.description,/Kaizer dashes clear/)
    if(hit){
      assert.match(view.description,/Dash path/)
      near(hit.position.y,50+offset+(id===106&&!wait?3.75:length))
    }
    release(aim)
    const shown=guide()
    assert.equal(!!entry(shown),!!hit)
    if(wait){
      assert.ok(g.input.bufferedSkill)
      step(wait)
      const live=guide()
      near((live.plan?.center??live.center).y,center.y)
    }
    step(ticks(delay)-1)
    assert.equal(v.hp,v.max)
    step(1)
    near(v.hp,hit?.remaining??v.max-(hit?.hpLoss??0))
  }
})

test('the Hammer edge and Slam damage tier use different dash samples even with Lead disabled',()=>{
  const {slam,spin}=wuyanActions
  for(const [slot,delay,y,tier] of [
    [2,spin.interval,-4,'Inner'],[2,spin.interval,-.25,'Edge'],[2,spin.interval,0,null],
    [1,slam.release+slam.impact,-4,'Center'],[1,slam.release+slam.impact,0,'Rim']
  ]){
    const {v,drag,hold,release,step,entry}=scene(117,slot,false,2.5,y)
    const view=hold(drag),hit=entry(view)
    if(tier){
      assert.ok(hit.label.startsWith(tier))
      near(hit.position.y,50+y+(slot===2?2.5:length))
    }else assert.match(view.description,/Kaizer dashes clear/)
    release(drag)
    step(ticks(delay))
    near(v.hp,hit?.remaining??v.max)
  }
})

test('a late Breeze scan catches the last step and a stunned Kaizer loses the path',()=>{
  const {v,hold,drag,step,entry,release}=scene(106,1,false,6,-6.25)
  const view=hold(drag),hit=entry(view)
  assert.ok(hit)
  near(hit.position.y,47.75)
  release(drag)
  step(ticks(wind.release+wind.delay))
  assert.equal(v.hp,v.max)
  step(1)
  near(v.hp,hit.remaining)
  const stopped=scene(169,1,true)
  stopped.v.stun=2
  const held=stopped.hold(null)
  assert.equal(held.trails.length,0)
  assert.ok(stopped.entry(held))
  stopped.release(null)
  stopped.step(ticks(afterglow.release+afterglow.warning))
  near(stopped.v.hp,stopped.entry(held).remaining)
})

test('a queued portrait follows the target only to release, even with Lead enabled',()=>{
  const {g,v,step,hold,release,guide,entry}=scene(169,1,true,6,0,6)
  g.settings.portraits=true
  const held=hold(null,v)
  release(null,v)
  const queued=guide()
  near(queued.plan.center.y,held.plan.center.y)
  assert.ok(queued.plan.center.y>50&&queued.plan.center.y<52)
  step(6)
  near(v.y,queued.plan.center.y)
  near(guide().plan.center.y,queued.plan.center.y)
  step(ticks(afterglow.release+afterglow.warning))
  near(v.hp,entry(queued).remaining)
})

test('Air Support samples the dash before the first search and before its marked shell lands',()=>{
  for(const lead of [true,false])for(const enters of [true,false]){
    const {g,v,hold,step,release,guide}=scene(112,2,lead,3,enters?-6:4,6)
    hold(east)
    const shown=supportAim(g,new Set()),seed=g.seed
    assert.equal(shown.pool.includes(v),enters)
    assert.equal(shown.trails[0].inside,enters)
    assert.equal(supportAim(g,new Set([v])).pool.length,0)
    assert.equal(g.seed,seed)
    release(east)
    step(7)
    assert.equal(g.bombs.length,Number(enters))
    if(!enters)continue
    near(v.y,shown.trails[0].p.y)
    assert.match(guide().description,/Kaizer dashes clear/)
    step(ticks(lubanActions.air.delay))
    assert.equal(v.hp,v.max)
  }
})

test('a dash entering beyond the normal cast search can be acquired only with Lead and vision',()=>{
  for(const lead of [true,false])for(const hidden of [true,false]){
    const {g,u,v}=scene(169,1,lead,13,0,0,{x:-1,y:0})
    if(hidden){v.hiddenUntil=5;v.revealed=0}
    const tap=g.resolveCast(u,1)
    assert.equal(tap.target===v,lead&&!hidden)
  }
})

test('instant Blessing and the first Ice and Winter contacts use their own clocks',()=>{
  const {ice,winter}=zhaojunActions
  for(const [id,slot,delay,gap,offset,wait] of [
    [110,1,0,3,2,6],[152,0,ice.release,6,1,0],[152,2,winter.release+winter.delay,6,2,0]
  ]){
    const {drag,hold,release,step,entry,v}=scene(id,slot,false,gap,offset,wait)
    const shown=hold(drag)
    assert.ok(!entry(shown))
    assert.match(shown.description,/Kaizer dashes clear/)
    release(drag)
    step(wait+ticks(delay))
    assert.equal(v.hp,v.max)
  }
})
