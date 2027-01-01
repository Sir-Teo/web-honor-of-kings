import assert from 'node:assert/strict'
import test from 'node:test'
import {fitCombatBars} from '../web/crowd-bars.js'
import {placeBars} from '../web/health.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {globalGuide} from '../web/global-aim.js'
import {globalSplashes} from '../web/global-splash.js'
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
const dashes=[537,166,167]
const length=kaizerActions.tempest.steps.reduce((n,s)=>n+s.distance,0)/1000
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)
function scene(id,slot,leadAim,gap=6,offset=0,wait=0,direction=south,other=193){
  const g=new Match(hero(id),{leadAim,groupAim:false},null,heroes,null,'Standard',null,hero(other))
  g.bot=g.defend=g.playerActions=()=>{}
  g.time=17/tickRate
  const [u,v]=g.heroes
  Object.assign(u,{x:46,y:50,revealed:10,silence:g.time+wait/tickRate})
  Object.assign(v,{x:46+gap,y:50+offset,hp:10000,max:10000,revealed:10})
  const step=n=>{while(n-->0)g.tick(1/tickRate)}
  if(other===117)v.earth=100
  if(other===193||other===537||other===117)assert.ok(g.cast(v,other===193?1:0,direction))
  else if(direction){
    const d=other===167?4.6:5.5 // Both weapons land four units ahead.
    const target=g.add(0,'minion',{x:v.x+direction.x*d,y:v.y+direction.y*d},5000,1,1)
    v[other===166?'charge':'empowered']=g.time+4
    g.attack(v,target)
    assert.ok(v.staffDash||v.chargeDash)
  }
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
  for(const other of [193,...dashes])for(const lead of [true,false])for(const hidden of [true,false]){
    const {g,u,v}=scene(169,1,lead,14,0,0,{x:-1,y:0},other)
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

const {ice,winter}=zhaojunActions
const {slam,spin}=wuyanActions
for(const [id,slot,delay,gap=6,wait=0] of [
  [169,1,afterglow.release+afterglow.warning],[112,0,grenade.release+grenade.flight],
  [106,1,wind.release+wind.delay],[110,0,garudaActions.gold.contact],[110,1,0,3,6],
  [152,0,ice.release],[152,1,prison.release+prison.delay],[152,2,winter.release+winter.delay],
  [117,1,slam.release+slam.impact,2.5],[117,2,spin.interval,2.5]
])test(hero(id).name+' skill '+(slot+1)+' samples Thunderblaze, charge and staff on the contact tick',()=>{
  for(const other of dashes)for(const enters of [true,false]){
    const offset=enters?-4:id===117?0:2
    const {g,v,drag,hold,release,guide,step,entry}=scene(id,slot,false,gap,offset,wait,south,other)
    const hp=v.hp,shield=v.shield,y=v.y
    const held=hold(drag),hit=entry(held)
    assert.equal(!!hit,enters||id===117&&slot===1)
    assert.match(held.description,hit?/Dash path/:/dashes clear/)
    const hidden=guide(new Set([v]))
    assert.equal(hidden.description.includes(v.hero.name),false)
    assert.equal(hidden.trails.length,0)
    assert.equal(v.y,y)
    assert.equal(v.shield,shield)
    release(drag)
    assert.equal(!!entry(guide()),!!hit)
    step(wait+ticks(delay)-1)
    assert.equal(v.hp,hp)
    assert.equal(v.shield,shield)
    step(1)
    assert.equal(v.hp<hp||v.shield<shield,!!hit)
    if(hit){
      near(v.y,hit.position.y)
      near(v.hp,hit.remaining??hp-hit.hpLoss)
    }
  }
})

test('queued Afterglow separates release and impact, updating when a dash stops',()=>{
  for(const other of dashes)for(const lead of [true,false])for(const stop of [true,false]){
    const {g,v,step,hold,release,guide,entry}=scene(169,1,lead,6,0,3,south,other)
    const held=hold(null)
    assert.ok(held.plan.center.y>50)
    release(null)
    const q=g.input.bufferedSkill
    near(guide().plan.center.y,held.plan.center.y)
    if(stop){
      if(v.lightningDash)v.stun=g.time+.1
      else (v.staffDash?.target??v.chargeDash.shot.v).life++
    }
    const queued=guide(),hit=entry(queued),center=queued.plan.center
    assert.equal(q,g.input.bufferedSkill)
    if(stop){
      assert.equal(queued.trails.length,0)
      near(center.y,50)
    }
    step(3)
    near(guide().plan.center.y,center.y)
    if(!lead)near(center.y,v.y)
    step(ticks(afterglow.release+afterglow.warning))
    if(lead)near(center.y,v.y)
    near(v.hp,hit?.remaining??v.max)
  }
})

test('Air Support counts only visible candidates after the dash step without spending a scan',()=>{
  for(const other of dashes)for(const enters of [true,false]){
    const {g,v,hold,step,release}=scene(112,2,false,3,enters?-6:4,6,south,other)
    hold(east)
    const seed=g.seed,scan=supportAim(g,new Set())
    assert.equal(scan.pool.includes(v),enters)
    assert.equal(scan.trails.length,1)
    assert.equal(supportAim(g,new Set([v])).trails.length,0)
    assert.equal(g.seed,seed)
    release(east)
    step(7)
    assert.equal(g.bombs.length,Number(enters))
    near(scan.trails[0].p.y,v.y)
  }
})

test('a queued Afterglow tap forgets a crossing hidden before release',()=>{
  for(const other of dashes){
    const {g,u,v,step,hold,release,guide}=scene(169,1,true,6,0,5,south,other)
    assert.match(hold(null).description,/Dash path/)
    release(null)
    step(1)
    v.revealed=0
    v.hiddenUntil=g.time+2
    assert.ok(g.concealed(v,u.team))
    const visible=guide(new Set([v]))
    assert.equal(visible.description.includes(v.hero.name),false)
    assert.equal(visible.trails.length,0)
    assert.notEqual(g.resolveCast(u,1).target,v)
  }
})

test('a queued staff lunge keeps the level dial between the silenced player and the enemy portrait',()=>{
  for(const lock of [false,true]){
    const player={team:0,hp:3000,max:3000,silence:62}
    const self={u:player,x:160,y:206,width:69.565,screenBottom:568}
    const enemy={u:{team:1,hp:5000,max:5000},x:244,y:225,width:self.width,screenBottom:568}
    if(lock)Object.assign(enemy,{selection:'Battle_bgHp_Select2',barLock:true})
    const portrait={left:281.26,right:313.61,top:209.36,bottom:241.7,enemyPortrait:true}
    const cancel={left:198,right:255,top:239,bottom:297}
    const hud=[portrait,cancel],placed=[]
    const order=placeBars([self,enemy],player,60,placed,'off',null,320,player,hud)
    fitCombatBars(order,[],placed,hud,null,320,568)
    assert.ok(enemy.bounds.left>=self.bounds.right)
    assert.ok(enemy.bounds.right<=portrait.left)
    assert.ok(enemy.bounds.bottom<=cancel.top)
  }
})

test('Ice Prison follows Storm and Stress through terrain and a cancelled slide',()=>{
  for(const interrupted of [true,false])for(const lead of [true,false]){
    const {g,u,v,guide,hold,release,step,entry}=scene(152,1,lead,6,0,6,east,117)
    Object.assign(u,{x:38,y:41})
    Object.assign(v,{x:44,y:41})
    if(interrupted)v.stun=g.time+.15
    const held=hold(null),hit=entry(held)
    assert.ok(hit)
    assert.equal(entry(guide(new Set([v]))),undefined)
    release(null)
    const queued=entry(guide())
    near(queued.hpLoss,hit.hpLoss)
    step(6+ticks(prison.release+prison.delay))
    near(v.hp,v.max-hit.hpLoss)
    if(interrupted)near(v.x,44)
    else{
      near(hit.position.x,v.x)
      near(hit.position.y,v.y)
      assert.ok(v.x>44&&v.x<44+wuyanActions.dash.distance/1000-.1)
    }
  }
})

for(const [id,slot] of [[112,1],[169,2]]){
  test(hero(id).name+' tracks committed crossings through windup, flight and the first visible blocker',()=>{
    for(const other of [193,117,...dashes])for(const lead of [true,false])for(const enters of [true,false]){
      const {g,u,v,step,release}=scene(id,slot,lead,8,enters?-4:0,0,south,other)
      const back=g.makeHero(hero(109),v.team,1)
      Object.assign(back,{x:u.x+15,y:u.y,revealed:10})
      g.heroes.push(back)
      g.units.push(back)
      Object.assign(g.input,{preview:east,shape:shape(u.hero,slot)})
      const before=[g.seed,v.x,v.y,v.hp,back.hp]
      const {hit,trails}=globalGuide(g,new Set())
      const name=[id,other,lead,enters].join(' ')
      assert.ok(hit.target===(enters?v:back),name)
      assert.equal(trails.find(t=>t.target===v)?.inside,enters,name)
      const hidden=globalGuide(g,new Set([v]))
      assert.ok(hidden.hit.target===back)
      assert.ok(!hidden.trails?.some(t=>t.target===v))
      assert.deepEqual(before,[g.seed,v.x,v.y,v.hp,back.hp])
      release(east)
      const frames=Math.round((hit.at-g.time)*tickRate)
      const draw=slot===1?6:9
      step(draw)
      const [blast]=globalSplashes(g,u.team,g.time+2)
      assert.equal(blast?.at,hit.at,name)
      near(blast.center.y,hit.center.y)
      step(frames-draw-1)
      assert.equal(v.hp,before[3])
      assert.equal(back.hp,before[4])
      step(1)
      assert.equal(g.time,hit.at)
      near(hit.forecast.remaining,hit.target.hp)
      const impact=g.fx.find(f=>f.mapHit)
      near(hit.center.x,impact.p.x)
      near(hit.center.y,impact.p.y)
    }
  })
}

test('A tap leads Blade Tempest while a swipe keeps its bearing, including during a reservation',()=>{
  for(const [id,slot] of [[112,1],[169,2]])for(const wait of [0,3]){
    const {g,u,v,release,step}=scene(id,slot,true,8,0,wait)
    Object.assign(g.input,{preview:east,shape:shape(u.hero,slot)})
    assert.ok(!globalGuide(g,new Set()).hit)
    const tap=g.resolveCast(u,slot)
    assert.ok(tap.v.y>0)
    Object.assign(g.input,{preview:tap.v,castTarget:v,autoAim:true})
    const held=globalGuide(g,new Set())
    assert.ok(held.hit?.target===v)
    release(null)
    const queued=globalGuide(g,new Set())
    assert.equal(queued.hit?.at,held.hit.at)
    step(Math.round((held.hit.at-g.time)*tickRate))
    near(v.hp,held.hit.forecast.remaining)
  }
})

test('Shark Cannon follows a shoved hammer slide and the next absolute Tempest step',()=>{
  for(const other of [117,193]){
    const {g,u,v,step,release}=scene(112,1,true,2,-3.5,0,south,other)
    Object.assign(g.input,{preview:east,shape:shape(u.hero,1)})
    const {hit}=globalGuide(g,new Set())
    assert.ok(hit?.victims[0].pushed)
    release(east)
    step(Math.round((hit.at-g.time)*tickRate))
    near(v.hp,hit.forecast.remaining)
    near(v.x,hit.victims[0].x)
    near(v.y,hit.victims[0].y)
  }
})

test('Furious Advance can vault into either long-range shot',()=>{
  for(const [id,slot] of [[112,1],[169,2]])for(const lead of [true,false]){
    const {g,u,v,step,release}=scene(id,slot,lead,8,-3.4,0,null,167)
    const minion=g.add(u.team,'minion',{x:v.x,y:v.y+1.7},5000,0,1)
    minion.speed=0
    assert.ok(g.cast(v,1,south))
    Object.assign(g.input,{preview:east,shape:shape(u.hero,slot)})
    const {hit}=globalGuide(g,new Set())
    assert.ok(hit?.target===v)
    release(east)
    step(3)
    assert.ok(v.leap)
    step(Math.round((hit.at-g.time)*tickRate))
    near(hit.forecast.remaining,v.hp)
    near(hit.center.y,g.fx.find(f=>f.mapHit).p.y)
  }
})
