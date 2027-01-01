import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {incomingFire,incomingHits,utilityThreats} from '../web/team-aid.js'
import {dashDanger,dashStrips} from '../web/dash-danger.js'
import {purifyForecast} from '../web/purify-forecast.js'
import {flashThreat} from '../web/flash-danger.js'
import {flashLanding} from '../web/common.js'
import {shroudThreat,windsThreat} from '../web/defensive-skills.js'
import {evadeProjectile} from '../web/bot-combat.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},south={x:0,y:1},north={x:0,y:-1}
function scene(d=6,target=167,x=50,slot=2){
  const g=new Match(hero(target),{autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(153))
  const [h,u]=g.heroes
  Object.assign(h,{x:x+d,y:50,hp:5000,max:5000,nextShop:100,ranks:[1,1,1],common:'flash'})
  Object.assign(u,{x,y:50,revealed:10,ranks:[1,1,1],nextShop:100})
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  assert.ok(g.cast(u,slot,east))
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  return {g,h,u,step,warning:()=>dashDanger(g,h),flash:v=>flashThreat(g,flashLanding(h,v))}
}

test('Strike forecasts the first swept contact without consuming movement or damage',()=>{
  for(const [distance,tick] of [[1,14],[5,15],[6,16],[8.25,17]]){
    const {g,h,u,step,warning}=scene(distance)
    const source=u.strike,damage=incomingFire(g,h).damage
    assert.ok(damage>0)
    u.ranks[2]++
    for(let i=0;i<tick;i++){
      const {x,y,left}=source
      const {hits}=warning()
      assert.equal(hits.length,1)
      assert.equal(hits[0].path.source,source)
      assert.equal(hits[0].at,tick/30)
      assert.equal(dashStrips(hits[0].path.frames).length,1)
      assert.equal(incomingHits(g,h)[0].at,tick/30)
      assert.equal(utilityThreats(g,h).recall,tick/30)
      assert.equal(incomingFire(g,h).damage,damage)
      assert.deepEqual([source.x,source.y,source.left],[x,y,left])
      assert.ok(!source.seen.has(h))
      assert.equal(h.taken,0)
      step()
    }
    assert.ok(source.seen.has(h))
    assert.equal(h.taken,damage)
    assert.ok(!warning()&&!incomingHits(g,h))
    step(8)
    assert.equal(h.taken,damage)
  }
})

test('Strike keeps the last box fixed through tick 20, including after stun or displacement',()=>{
  for(const tick of [18,20,21]){
    const {g,h,u,step,warning}=scene()
    const source=u.strike
    h.y=53
    assert.ok(!warning())
    step(tick-1)
    assert.ok(!u.strike)
    u.x=51
    u.stun=2
    h.y=52.5
    const hit=warning()?.hits[0]
    if(tick<21){
      assert.equal(hit.path.source,source)
      assert.equal(hit.at,tick/30)
      assert.equal(hit.frame.origin.x,55)
      assert.equal(shroudThreat(g,h).at,hit.at)
    }else assert.ok(!hit)
    step()
    assert.equal(h.taken>0,tick<21)
    assert.ok(!warning())
  }
})

test('Strike respects terrain, visibility, cancellation and the warning setting',()=>{
  const clipped=scene(7.25,167,52)
  assert.equal(clipped.u.strike.end.x,55.875)
  assert.ok(!clipped.warning())
  clipped.step(21)
  assert.equal(clipped.h.taken,0)
  for(const delay of [0,17]){
    const {g,h,u,step,warning,flash}=scene()
    h.y=53
    step(delay)
    h.y=50
    assert.ok(warning())
    u.revealed=0
    u.hiddenUntil=2
    assert.ok(!warning()&&!flash(south)&&!incomingHits(g,h))
    u.hiddenUntil=0
    u.revealed=10
    g.settings.shotWarnings=false
    assert.ok(!warning()&&!flash(south)&&incomingHits(g,h))
    g.settings.shotWarnings=true
    if(delay)u.life++
    else u.stun=1
    assert.ok(!warning()&&!incomingHits(g,h))
    step(21)
    assert.equal(h.taken,0)
  }
})

test('untargetability postpones Strike while immunity, Winds or Shroud spends its one hit',()=>{
  const delayed=scene()
  delayed.h.untargetableUntil=20/30
  assert.equal(delayed.warning().hits[0].at,20/30)
  delayed.step(19)
  assert.equal(delayed.h.taken,0)
  delayed.step()
  assert.ok(delayed.h.taken>0)
  for(const guard of ['immune','invulnerable','winds','shroud']){
    const {g,h,u,step,warning}=scene(6,guard==='winds'?174:167)
    const source=u.strike
    if(guard==='winds'){
      assert.equal(windsThreat(g,h).hit.at,16/30)
      assert.ok(g.cast(h,1))
    }else if(guard==='shroud'){
      assert.equal(shroudThreat(g,h).at,16/30)
      assert.ok(g.cast(h,0))
    }else h[guard]=17/30
    assert.ok(!warning())
    step(21)
    assert.ok(source.seen.has(h))
    assert.equal(h.taken,0)
    if(guard==='shroud')assert.ok(h.shield>0)
  }
})

test('Flash checks both sides of the last box and walking exits allow time to clear',()=>{
  for(const clear of [true,false]){
    const {g,h,step,flash}=scene()
    h.y=53
    step(17)
    if(clear)h.y=50
    const v=clear?south:north
    assert.deepEqual(flash(v),{clear,at:18/30,label:clear?'Clears Strike':'In Strike'})
    assert.ok(g.useCommon(h,v))
    step(4)
    assert.equal(h.taken>0,!clear)
  }
  const {g,h,step,warning}=scene()
  assert.ok(!warning().exit)
  h.y+=1.5
  const {exit}=warning()
  assert.ok(exit)
  g.input.move=exit
  step(16)
  g.input.move={x:0,y:0}
  step(5)
  assert.equal(h.taken,0)
})

test('bots wait for their reaction delay before sidestepping Strike',()=>{
  const {g,h,step}=scene()
  h.y+=1.5
  for(let i=0;i<5;i++){
    assert.ok(!evadeProjectile(g,h,1/30))
    step()
  }
  assert.ok(evadeProjectile(g,h,1/30))
  assert.ok(h.y>51.5)
})

test('Strike spends a live Sling mark before damage so Ice Armor absorbs the same hit',()=>{
  for(const state of ['live','expired','spent','previous life','resisted']){
    const {g,h,u,step}=scene(6,174)
    const mark=h.dagger={owner:u,life:u.life,until:2,heal:10,base:140,rate:.12}
    h.iceArmor=true
    if(state==='spent')mark.triggered=true
    if(state==='previous life')mark.life--
    if(state==='expired')mark.until=16/30
    if(state==='resisted')h.indomitable=2
    const hit=incomingHits(g,h).find(hit=>hit.slot===2)
    assert.equal(!!hit.stun,state==='live'||state==='resisted')
    const before=h.hp,forecast=incomingFire(g,h)
    assert.equal(!!mark.triggered,state==='spent')
    step(16)
    assert.equal(h.stun>g.time,state==='live')
    assert.ok(Math.abs(before-h.hp-forecast.hpLoss)<1e-6,state)
  }
})

test('Sling detonation scales with HP after Strike, bypasses Shroud and can be guarded by Winds',()=>{
  for(const guard of ['none','shroud','winds','untargetable']){
    const {g,h,u,step}=scene(6,guard==='winds'?174:167)
    const mark=h.dagger={owner:u,life:u.life,until:19/30,heal:10,base:140,rate:.12,triggered:true}
    const forecast=incomingFire(g,h)
    const start=h.hp
    step(16)
    const before=h.hp
    assert.ok(start>before)
    assert.equal(incomingHits(g,h)[0].source,mark)
    assert.equal(incomingHits(g,h)[0].at,19/30)
    if(guard==='winds'){
      assert.equal(windsThreat(g,h).hit.dagger,mark)
      assert.ok(g.cast(h,1))
    }else if(guard==='shroud'){
      assert.ok(!shroudThreat(g,h))
      assert.ok(g.cast(h,0))
    }else if(guard==='untargetable')h.untargetableUntil=1
    const burst=incomingFire(g,h)
    step(3)
    assert.equal(h.hp===before,guard==='winds')
    assert.ok(Math.abs(before-h.hp-burst.hpLoss)<1e-6)
    if(guard!=='winds')assert.ok(Math.abs(start-h.hp-forecast.hpLoss)<1e-6)
    if(guard==='shroud')assert.ok(h.shroud>g.time)
    assert.ok(!incomingHits(g,h))
  }
})

test('Purify removes the projected mark stun and a lethal detonation together',()=>{
  const {g,h,u,step}=scene()
  h.common='cleanse'
  h.hp=900
  h.dagger={owner:u,life:u.life,until:19/30,heal:10,base:140,rate:.12}
  assert.equal(incomingFire(g,h).health,0)
  assert.deepEqual(purifyForecast(g,h),{at:16/30,kind:'stun'})
  assert.ok(g.useCommon(h))
  assert.ok(!h.dagger)
  const remaining=incomingFire(g,h).health
  assert.ok(remaining>0)
  step(19)
  assert.equal(h.hp,remaining)
  assert.ok(!(h.stun>g.time))
})

const split=(d=3.2,id=167)=>scene(d,id,50,0)

test('Split forecasts the opening hit, selection and shadow damage on separate ticks',()=>{
  const {g,h,u,step,warning}=split()
  const {hits}=warning()
  const [cut,shadow]=hits.map(hit=>hit.path.source)
  const power=incomingFire(g,h).damage
  u.ranks[0]++
  // The default shot crosses hypot(5, 5 - 3.2) at 40 units/s.
  const arrival=Math.ceil((.25+Math.hypot(5,1.8)/40)*30)
  assert.equal(arrival,12)
  for(let n=0;n<arrival;n++){
    const queue=g.queue.slice(),seed=g.seed
    const expected=n<6?[6/30,arrival/30]:[arrival/30]
    const now=warning()
    assert.deepEqual(now.hits.map(hit=>hit.at),expected)
    const last=now.hits.at(-1)
    assert.equal(last.path.source,shadow)
    assert.equal(!!last.path.locked,n>=8)
    if(n<8)assert.equal(last.frame.chooseAt,8/30)
    assert.equal(cut.seen.has(h),n>=6)
    assert.equal(shroudThreat(g,h).at,expected[0])
    assert.equal(utilityThreats(g,h).recall,expected[0])
    assert.equal(incomingFire(g,h).damage+h.taken,power)
    assert.deepEqual(g.queue,queue)
    assert.equal(g.seed,seed)
    step()
  }
  assert.equal(h.taken,power)
  assert.ok(!warning()&&!shroudThreat(g,h))
})

test('Flash can escape Split until selection, then the shadow follows outside the ring',()=>{
  for(const wait of [0,6,7,8,10,11]){
    const {g,h,step,warning,flash}=split()
    step(wait)
    const before=h.taken,locked=wait>=8
    const risk=flash(east)
    assert.equal(risk.clear,!locked)
    assert.equal(risk.label,locked?'Still targeted':'Clears Split')
    assert.ok(g.useCommon(h,east))
    if(locked){
      assert.ok(!warning().exit)
      // Flash just before impact makes the shadow turn back.
      const tick=wait===11?13:12
      assert.equal(risk.at,tick/30)
      assert.equal(utilityThreats(g,h).recall,risk.at)
      step(tick-wait-1)
      assert.equal(h.taken,before)
      step()
    }else{
      assert.ok(!warning())
      step(13-wait)
    }
    assert.equal(h.taken>before,locked)
  }
})

test('Flash inside Split checks protection at the new arrival while preserving the selection deadline',()=>{
  for(const [d,v,damaged] of [[3.2,{x:-1,y:0},true],[-1.8,east,false]]){
    const {g,h,step,warning,flash}=split(d)
    step(6)
    const before=h.taken
    h.immune=.44
    assert.equal(!!warning(),!damaged)
    const risk=flash(v)
    assert.equal(risk.clear,!damaged)
    assert.equal(risk.label,damaged?'In Split':'Clears Split')
    assert.equal(risk.at,damaged?8/30:14/30)
    assert.ok(g.useCommon(h,v))
    assert.equal(warning()?.hits[0].at,damaged?14/30:undefined)
    step(7)
    assert.equal(h.taken,before)
    step()
    assert.equal(h.taken>before,damaged)
    assert.ok(!warning())
  }
})

test('late entry can trigger both hits through the last open scan, including after untargetability',()=>{
  for(const n of [7,8,9,10,11,12]){
    const {g,h,u,step,warning}=split()
    h.untargetableUntil=n/30
    const times=n===12?[]:[n/30,(Math.max(n,8)+4)/30]
    assert.deepEqual(warning()?.hits.map(hit=>hit.at)??[],times)
    step(n-1)
    assert.equal(h.taken,0)
    step()
    assert.equal(h.taken>0,n<12)
    if(n<12){
      const before=h.taken
      step(Math.max(8,n)-n)
      assert.equal(warning().hits[0].path.locked,true)
      assert.equal(u.double.start,n<=8?.25:n/30)
      step(5)
      assert.equal(h.taken,2*before)
    }
    assert.ok(!warning())
  }
})

test('a lower-HP ally takes the shadow lock while a soldier cannot displace an eligible hero',()=>{
  const {g,h,u,step,warning}=split()
  const ally=g.makeHero(hero(166),h.team,1)
  Object.assign(ally,{x:52,y:50,hp:1500,nextShop:100})
  g.units.push(ally)
  const soldier=g.add(h.team,'minion',{x:52,y:51},1000,1,0)
  soldier.stun=5
  assert.equal(warning().hits.length,1)
  step(6)
  assert.ok(!warning())
  ally.hp=h.hp+20
  assert.equal(warning().hits[0].frame.chooseAt,8/30)
  step(2)
  assert.equal(warning().hits[0].path.source.target,h)
  ally.hp=100
  const before=h.taken
  step(5)
  assert.equal(h.taken,2*before)
  assert.ok(u.double)
})

test('the amber route avoids only the shadow and is suppressed when the opening cut stuns',()=>{
  for(const d of [2.7,3.2]){
    const {g,h,step,warning}=split(d)
    const {exit}=warning()
    assert.equal(!!exit.partial,d===2.7)
    g.input.move=exit
    step(8)
    g.input.move={x:0,y:0}
    const before=h.taken
    assert.equal(before>0,d===2.7)
    step(8)
    assert.equal(h.taken,before)
  }
  const {h,u,warning}=split(2.7)
  h.dagger={owner:u,life:u.life,heal:10,until:3}
  assert.ok(!warning().exit)
})

test('a blocked opening leaves Sling for the shadow, but late Shroud or Winds stops the follow-up',()=>{
  for(const when of [0,8]){
    const {g,h,u,step,warning}=split()
    const mark=h.dagger={owner:u,life:u.life,heal:10,until:3}
    if(when){
      h.dagger=null
      step(when)
      h.dagger=mark
    }
    assert.ok(g.cast(h,0))
    if(!when){
      assert.deepEqual(incomingHits(g,h).map(hit=>!!hit.stun),[false,true])
      assert.equal(warning().hits[0].at,12/30)
    }else assert.ok(!warning())
    step(13-when)
    assert.equal(h.stun>g.time,!when)
    assert.equal(!!mark.triggered,!when)
  }
  const yu=split(3,174)
  assert.equal(windsThreat(yu.g,yu.h).hit.at,6/30)
  assert.ok(yu.g.cast(yu.h,1))
  assert.ok(!yu.warning())
  yu.step(13)
  assert.equal(yu.h.taken,0)
})

test('Split respects fog, warning settings, death and target life across the lock',()=>{
  for(const delay of [0,8]){
    const {g,h,u,step,warning,flash}=split()
    step(delay)
    const before=h.taken
    g.settings.shotWarnings=false
    assert.ok(!warning()&&!flash(east)&&incomingHits(g,h))
    g.settings.shotWarnings=true
    u.revealed=0
    u.hiddenUntil=2
    assert.ok(!warning()&&!flash(east)&&!incomingHits(g,h))
    u.hiddenUntil=0
    u.revealed=10
    assert.ok(warning())
    if(delay)h.life++
    else u.life++
    assert.ok(!warning())
    step(13)
    assert.equal(h.taken,before)
  }
})

test('Split uses the same 3.5-unit boundary for the initial circle and shadow on diagonals',()=>{
  for(const d of [3.5,3.5001]){
    const {h,step,warning}=split()
    h.x=50+d*Math.cos(Math.PI/8)
    h.y=50+d*Math.sin(Math.PI/8)
    assert.equal(warning()?.hits.length??0,d===3.5?2:0)
    step(6)
    const first=h.taken
    assert.equal(first>0,d===3.5)
    step(7)
    assert.equal(h.taken,2*first)
  }
})

test('a retry queued exactly at the original selection time starts its own shadow clock',()=>{
  const {g,h,step,warning}=split(5)
  g.tick(.25)
  h.x=53
  const last=warning().hits.at(-1)
  assert.equal(last.frame.chooseAt,.25+1/30)
  assert.ok(Math.abs(last.at-.45)<1e-8)
  step(5)
  const before=h.taken
  assert.ok(before>0)
  step()
  assert.equal(h.taken,2*before)
})

test('bots react to a visible Split in time for a full dodge or a partial escape',()=>{
  for(const d of [3.15,3.4]){
    const {g,h,step}=split(d)
    const turns=[]
    for(let n=0;n<14;n++){
      if(evadeProjectile(g,h,1/30))turns.push(n)
      step()
    }
    assert.equal(turns[0],5)
    assert.equal(h.taken>0,d===3.15)
    assert.ok(h.x>53.5)
  }
})

test('Split keeps guard expiry and the forecast on the same tick after a partial step',()=>{
  for(const phase of [.05,.186])for(const guard of ['shroud','immune','invulnerable','untargetableUntil']){
    const {g,h,step,warning}=split(4)
    g.tick(phase)
    step()
    h.x=53.2
    h[guard]=g.time+(guard==='shroud'?1:4/30)
    const predicted=warning()?.hits.map(hit=>hit.at)??[]
    const contacts=[]
    for(let n=0;n<16;n++){
      const before=h.hp+h.shield
      step()
      if(h.hp+h.shield<before)contacts.push(g.time)
    }
    assert.deepEqual(predicted,contacts,guard+' at '+phase)
  }
})

test('Split warns the lowest surviving hero after the opener without spending defenses or changing ties',()=>{
  for(const mode of ['KO','Shroud','Winds','shield','ally shield','tie','Destiny','late','same tick','Ice Armor','burst before','burst with','burst after']){
    const {g,h,u,step,warning}=split()
    const ally=g.makeHero(hero(166),h.team,1)
    Object.assign(ally,{x:51,y:50,hp:2100,nextShop:100})
    h.hp=2000
    if(mode==='KO'||mode==='Destiny')ally.hp=10
    if(mode==='Destiny')ally.weapons=new Set([1127])
    if(mode==='Shroud')h.shroud=.22
    if(mode==='Winds')h.immune=.22
    if(mode==='shield'||mode==='tie')Object.assign(h,{shield:600,shieldUntil:.22})
    if(mode==='ally shield'||mode==='tie')Object.assign(ally,{hp:mode==='tie'?2000:1900,shield:600,shieldUntil:.22})
    if(mode==='late'||mode==='same tick')h.untargetableUntil=(mode==='late'?7:8)/30
    if(mode.startsWith('burst')){
      const n=mode==='burst before'?5:mode==='burst with'?8:9
      ally.dagger={owner:u,life:u.life,until:n/30,base:140,rate:.12,heal:10}
    }
    if(mode==='Ice Armor'){
      h.iceArmor=true
      h.dagger={owner:u,life:u.life,until:3,heal:10}
    }
    g.units.push(ally)
    const expected=['KO','ally shield','tie','late','same tick','burst after'].includes(mode)
    const state=()=>[g.seed,h.hp,h.shield,h.iceReady,h.dagger?.triggered,h.shroud,ally.hp,ally.shield,ally.curtainReady]
    for(let i=0;i<8;i++){
      const before=state()
      const hits=warning()?.hits??[]
      assert.equal(hits.some(hit=>hit.path.shadow),expected,mode+' tick '+i)
      assert.deepEqual(state(),before)
      step()
    }
    const shadow=g.queue.find(job=>job.fn.field?.kind==='shadow').fn.field
    assert.equal(shadow.target===h,expected,mode)
    assert.equal(shadow.target===ally,!expected,mode)
  }
})
