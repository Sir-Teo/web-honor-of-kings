import test from 'node:test'
import assert from 'node:assert/strict'
import {statusList} from '../web/status-list.js'
import {clearSlows} from '../web/slow-status.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {flashPiercing,piercingDanger} from '../web/piercing-danger.js'
import {shroudThreat,windsThreat} from '../web/defensive-skills.js'
import {incomingHits,incomingFire,utilityThreats} from '../web/team-aid.js'
import {flashLanding} from '../web/common.js'
import {drillRange} from '../web/practice-cast.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},south={x:0,y:1}
function scene(distance=8,side=0,armored=false,id=167,jump){
  const g=new Match(hero(id),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(193))
  const [h,u]=g.heroes
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.defenses=[]
  Object.assign(h,{x:50,y:50,hp:5000,max:5000,ranks:[1,1,1],common:'flash',nextShop:100})
  Object.assign(u,{x:50-distance,y:50-side,ranks:[1,1,1],armorUntil:armored?10:0,revealed:20,nextShop:100})
  if(jump!=null){
    assert.ok(g.cast(h,2,{x:-1,y:0,distance:2}))
    step(jump)
  }
  assert.ok(g.cast(u,0,east))
  const p=u.blade
  function step(n=1){while(n-->0)g.tick(1/30)}
  const add=(x,y=50)=>g.add(h.team,'minion',{x,y},5000,0,0)
  return {g,h,u,p,step,add,warning:()=>piercingDanger(g,h)}
}

for(const armored of [false,true]){
  const reach=armored?8.25:8,width=armored?1.75:1.5
  test('Vortex Brand '+(armored?'armored':'normal')+' edges, release, defense and first impact match live combat',()=>{
    for(const [x,y,hit] of [[reach,width,true],[reach+.001,0,false],[6,width+.001,false],[6,-width,true]]){
      const {g,h,u,p,step,warning}=scene(x,y,armored)
      step(2)
      assert.ok(!warning()&&!shroudThreat(g,h))
      step()
      const at=x===reach?14/30:11/30
      if(hit){
        const {seed}=g
        const first=warning().hits[0]
        assert.equal(first.at,at)
        assert.equal(first.f.width,width)
        assert.equal(first.f.end,reach)
        assert.equal(first.f.p,p)
        assert.equal(shroudThreat(g,h).source,p)
        assert.deepEqual(utilityThreats(g,h),{recall:at,recovery:at})
        const damage=incomingFire(g,h).damage
        assert.ok(damage>0)
        assert.equal(g.seed,seed)
        assert.equal(p.seen.size,0)
        while(g.time<at){
          assert.equal(h.taken,0)
          assert.equal(warning().hits[0].at,at)
          step()
        }
        assert.ok(Math.abs(h.taken-damage)<1e-6)
        assert.equal(h.brandPenalty,.9)
        assert.equal(p.target,u)
      }else{
        assert.ok(!warning()&&!incomingHits(g,h))
        step(12)
        assert.equal(h.taken,0)
        assert.equal(u.blade,null)
      }
      assert.ok(!warning()&&!shroudThreat(g,h))
    }
  })
}

test('the direct Brand slow shows its actual duration and disappears on cleanse',()=>{
  for(const boots of [0,1422]){
    const {g,h,step}=scene(6)
    h.boots=boots
    const slow=()=>statusList(g).find(s=>s.key==='brandSlow')
    step(10)
    assert.equal(slow(),undefined)
    step()
    assert.equal(h.brandPenalty,.9)
    const effect=slow()
    assert.equal(effect.negative,true)
    assert.equal(effect.timer,boots?'0.8s':'1.0s')
    assert.match(effect.icon,/kaizer/)
    assert.match(effect.detail,/90%/)
    assert.ok(Math.abs(effect.end-g.time-(boots?.75:1))<1e-8)
    assert.equal(clearSlows(h,g.time),1)
    assert.equal(slow(),undefined)
  }
})

test('a bounced Brand shows the rank-one slow through its final tick',()=>{
  const {g,step,add}=scene(6)
  add(47)
  const slow=()=>statusList(g).find(s=>s.key==='brandSlow')
  for(let n=0;n<30&&!slow();n++)step()
  assert.equal(slow().label,'Slow −15% · 2.0s')
  step(59)
  assert.equal(slow().label,'Slow −15% · 0.1s')
  step()
  assert.equal(slow(),undefined)
})

test('Practice uses the armor state at cast time when measuring the direct hit',()=>{
  const {g,u}=scene(8.2)
  u.armorUntil=1
  assert.deepEqual(drillRange(g,0,false),{action:'Direct hit',reach:8,closer:.2})
  u.armorUntil=1.01
  assert.deepEqual(drillRange(g,0,false),{action:'Direct hit',reach:8.25,closer:0})
  u.armorUntil=0
  u.summoning=.5
  assert.equal(drillRange(g,0,false).reach,8.25)
})

function relay(offset=0,armored=false){
  const s=scene(8,0,armored)
  const m=s.add(46.5,50+offset)
  s.step(3)
  return {...s,m}
}

for(const armored of [false,true]){
  test('off-center '+(armored?'armored':'normal')+' bounce measures selection from the unit and travel from the blade',()=>{
    const {g,h,u,m,p,step,warning}=relay(1.4,armored)
    const risk=warning().hits[0]
    assert.equal(risk.choice.from,m)
    assert.equal(risk.choice.radius,4)
    assert.equal(risk.choice.at,(armored?8:9)/30)
    assert.equal(risk.at,(armored?23:22)/30)
    assert.ok(!shroudThreat(g,h)&&!incomingHits(g,h))
    assert.equal(flashPiercing(g,flashLanding(h,east)).label,'Out of bounce')
    step(armored?5:6)
    assert.equal(p.target,h)
    assert.equal(p.seen.size,1)
    assert.ok(p.seen.has(m))
    assert.equal(warning().hits[0].at,risk.at)
    assert.equal(shroudThreat(g,h).at,risk.at)
    assert.ok(!warning().exit)
    while(g.time<risk.at){assert.equal(h.taken,0);step()}
    assert.ok(h.taken>0)
    assert.equal(h.brandPenalty,.15)
    assert.equal(u.blade.target,u)
    assert.ok(!warning()&&!incomingHits(g,h))
  })
}

test('Flash before selection can escape the bounce, while Flash after selection only changes arrival',()=>{
  for(const locked of [false,true]){
    const {g,h,p,step,warning}=relay()
    if(locked)step(6)
    const point=flashLanding(h,east),landing=flashPiercing(g,point)
    assert.equal(landing.clear,!locked)
    if(locked){
      assert.equal(landing.label,'Still targeted')
      assert.ok(landing.at>warning().hits[0].at)
    }
    assert.ok(g.useCommon(h,east))
    if(locked){
      assert.equal(p.target,h)
      assert.equal(warning().hits[0].at,landing.at)
      while(g.time<landing.at){assert.equal(h.taken,0);step()}
      assert.ok(h.taken>0)
    }else{
      assert.ok(!warning())
      step(40)
      assert.equal(h.taken,0)
    }
  }
})

test('a closer competitor, the unit-order tie and the fourth contact limit all affect selection',()=>{
  const {g,h,p,add,m,step,warning}=relay()
  const other=add(m.x,m.y+3.5)
  assert.equal(warning().hits[0].choice.radius,3.5)
  other.y-=.01
  assert.ok(!warning())
  other.invulnerable=9/30+.01
  assert.ok(warning())
  other.invulnerable=9/30
  assert.ok(!warning())
  other.y+=.01
  g.units.splice(g.units.indexOf(other),1)
  g.units.unshift(other)
  assert.ok(!warning())
  step(6)
  assert.equal(p.target,other)
  assert.ok(!warning())
  assert.ok(!p.seen.has(h))
  const chain=scene(10)
  for(const x of [42,44,46,48])chain.add(x)
  for(let i=0;i<40;i++){
    assert.ok(!chain.warning())
    chain.step()
  }
  assert.equal(chain.p.seen.size,4)
  assert.equal(chain.h.taken,0)
})

test('a locked leg can forecast the next selection without committing a defensive skill',()=>{
  const {g,h,add,p,step,warning}=scene(10)
  add(44)
  const second=add(47)
  step(8)
  assert.equal(p.target,second)
  const risk=warning().hits[0]
  assert.equal(risk.choice.from,second)
  assert.equal(risk.choice.at,20/30)
  assert.equal(risk.at,29/30)
  assert.ok(!incomingHits(g,h))
  g.input.move={x:-1,y:0}
  assert.ok(warning().hits[0].choice)
  assert.ok(!incomingHits(g,h)&&!shroudThreat(g,h))
  g.input.move={x:0,y:0}
  step(12)
  assert.equal(p.target,h)
  assert.equal(shroudThreat(g,h).at,risk.at)
  step(9)
  assert.ok(h.taken>0)
})

test('first-contact immunity stops the bounce, while untargetable units let the blade pass',()=>{
  for(const key of ['immune','untargetableUntil']){
    const {h,g,p,m,warning,step}=relay()
    m[key]=1
    const pass=key==='untargetableUntil'
    assert.equal(!!warning(),pass)
    assert.equal(!!shroudThreat(g,h),pass)
    step(15)
    assert.equal(h.taken>0,pass)
    assert.equal(p.seen.has(m),false)
  }
})

test('Winds and Shroud cancel physical contact and the return reward on the first throw',()=>{
  for(const id of [167,174]){
    const {g,h,u,warning,step}=scene(7,0,false,id)
    step(3)
    if(id===174)assert.equal(windsThreat(g,h).saved,Math.round(incomingFire(g,h).damage))
    else assert.equal(shroudThreat(g,h).at,.4)
    assert.ok(g.cast(h,id===174?1:0))
    assert.ok(!warning())
    step(24)
    assert.ok(!h.taken&&!h.brandSlow&&!u.brand&&!u.blade)
  }
})

test('a safe Flash can leave the lane, while a locked blade respects visibility and target life',()=>{
  const direct=scene()
  direct.step(3)
  assert.equal(flashPiercing(direct.g,flashLanding(direct.h,south)).label,'Clears Brand')
  const {g,h,u,step,warning}=relay()
  step(6)
  assert.ok(warning().hits[0].locked)
  g.settings.shotWarnings=false
  assert.ok(!warning()&&!flashPiercing(g,h))
  g.settings.shotWarnings=true
  u.revealed=0;u.hiddenUntil=5
  assert.ok(!warning()&&!incomingHits(g,h))
  u.hiddenUntil=0
  h.life++
  assert.ok(!warning()&&!incomingHits(g,h))
  step(30)
  assert.equal(h.taken,0)
})

test('the walk cue clears a selection at the edge and disappears once a bounce locks',()=>{
  const {g,h,p,add,step,warning}=scene()
  const m=add(46)
  step(3)
  const {exit,hits}=warning()
  assert.equal(hits[0].choice.from,m)
  assert.ok(exit?.x>.9&&!exit.partial)
  g.input.move={x:exit.x,y:exit.y}
  step(5)
  assert.equal(p.seen.size,1)
  assert.ok(p.seen.has(m))
  assert.ok(p.target!==h&&!warning())
})

test('Shroud on a locked bounce lets Kaizer collect his return without damaging the blocker',()=>{
  const {g,h,u,p,step,warning}=relay()
  step(6)
  assert.ok(warning().hits[0].locked)
  assert.ok(g.cast(h,0))
  assert.ok(!warning()&&!utilityThreats(g,h))
  step(40)
  assert.equal(h.taken,0)
  assert.ok(!h.brandSlow&&!h.shroud)
  assert.ok(u.brand>g.time&&!u.blade)
  assert.equal(p.seen.size,1)
})

test('steering into Brand range predicts the selection before any shield prompt and carries the contact tick into pursuit',()=>{
  const {g,h,p,add,step,warning}=scene(8.2)
  const m=add(45.8)
  step(3)
  assert.ok(!warning())
  const {seed}=g
  g.input.move={x:-1,y:0}
  const {hits:[risk],exit}=warning()
  assert.equal(risk.choice.from,m)
  assert.equal(risk.choice.at,8/30)
  assert.equal(risk.at,18/30)
  assert.ok(risk.entering&&risk.route.x<h.x&&!exit)
  assert.ok(!incomingHits(g,h)&&!shroudThreat(g,h))
  assert.equal(flashPiercing(g,flashLanding(h,east)).label,'Out of bounce')
  g.input.move=east
  assert.ok(!warning())
  assert.equal(g.seed,seed)
  assert.equal(p.seen.size,0)
  g.input.move={x:-1,y:0}
  step(5)
  assert.equal(p.target,h)
  const lock=warning().hits[0]
  assert.ok(lock.locked&&!lock.entering)
  assert.equal(lock.at,risk.at)
  assert.equal(shroudThreat(g,h).at,risk.at)
  g.input.move=east
  const away=warning().hits[0]
  assert.ok(away.locked&&away.at>lock.at)
  step(Math.round((away.at-g.time)*30)-1)
  assert.equal(h.taken,0)
  step()
  assert.ok(h.taken>0)
})

test('a committed leap clears a Brand warning on takeoff and restores it at the landing point',()=>{
  for(const jump of [0,6,7,8,10,18,32,35,36,38,41])for(const relay of [false,true]){
    const {g,h,u,p,step,add,warning}=scene(6,0,false,123,jump)
    if(relay)add(47)
    step(3)
    let first
    while(u.blade&&p.target!==u&&g.time<3){
      const risk=warning()?.hits[0]
      if(first==null)first=risk?.at??false
      assert.equal(risk?.at??false,first,JSON.stringify({jump,relay,t:g.time}))
      const hit=incomingHits(g,h)?.find(hit=>hit.source===p)
      assert.equal(hit?.at,risk?.choice?undefined:risk?.at)
      step()
      if(h.taken)break
    }
    assert.equal(h.taken?g.time:false,first,JSON.stringify({jump,relay,actual:h.taken}))
  }
})

test('a nearer airborne competitor cannot steal a bounce from the next visible unit',()=>{
  const {g,h,p,step,warning}=relay()
  const ally=g.makeHero(hero(123),h.team,1)
  Object.assign(ally,{x:47,y:51,hp:6000,max:6000,ranks:[1,1,1]})
  g.heroes.push(ally)
  g.units.push(ally)
  assert.ok(g.cast(ally,2,{...east,distance:2}))
  assert.ok(!warning())
  ally.halberd.start-=13/30
  const risk=warning().hits[0]
  assert.equal(risk.choice.radius,4)
  step(6)
  assert.equal(p.target,h)
  while(g.time<risk.at)step()
  assert.ok(h.taken>0)
})
