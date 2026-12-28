import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {placeTargets} from '../web/practice.js'
import {requestSkill} from '../web/skill-buffer.js'
import {supportAim} from '../web/support-aim.js'
import {airSupport} from '../web/projectiles.js'
import {tickRate} from '../web/match-clock.js'

const east={x:1,y:0}
const hero=id=>heroes.find(h=>h.id===id)
function practice(formation='solo'){
  const g=new Match(hero(112),{autoAttack:false,target:'weak'},null,heroes,null,'Standard',null,hero(166))
  g.bot=g.defend=()=>{}
  placeTargets(g,formation)
  const [u,v]=g.heroes,i=g.input
  const step=n=>{while(n-->0)g.tick(1/tickRate)}
  const hold=aim=>{
    const result=g.resolveCast(u,2,aim)
    Object.assign(i,{preview:result.v,shape:airSupport,castTarget:result.target,autoAim:!aim})
  }
  const view=(hidden=new Set(g.units.filter(e=>g.concealed(e,u.team))))=>supportAim(g,hidden)
  const release=aim=>{
    i.preview=i.castTarget=null
    assert.ok(requestSkill(g,2,aim))
  }
  return {g,u,v,i,step,hold,view,release}
}

test('Triangle coverage follows the real random draw pool without choosing a bomb or changing the cast',()=>{
  const {g,u,step,hold,view,release}=practice('triangle')
  const sample=g.sample.bind(g),draws=[]
  g.sample=values=>{
    if(values[0]?.hero)draws.push([...values])
    return sample(values)
  }
  const state=()=>[g.seed,g.time,u.mana,u.x,u.y,g.airships.length,g.bombs.length,draws.length]
  hold()
  const before=state(),opening=view()
  assert.equal(opening.description,'Scan 1/14 · 1 in range · Arthur')
  assert.deepEqual(state(),before)
  hold({x:-1,y:1})
  assert.equal(view().pool.length,0)
  hold()
  release()
  const ship=g.airships[0]
  for(const tick of [1,30,60]){
    const snapshot=[ship.x,ship.y,ship.next,g.seed,draws.length]
    const shown=view()
    assert.deepEqual([ship.x,ship.y,ship.next,g.seed,draws.length],snapshot)
    if(tick===1)assert.equal(shown.description,opening.description)
    else assert.match(shown.description,/3 in range · Arthur · Hou Yi · Angela/)
    assert.equal(shown.at,tick/tickRate)
    step(tick-Math.round(g.time*tickRate))
    assert.deepEqual(shown.center,{x:ship.x,y:ship.y})
    assert.equal(draws.length,snapshot[4]+1)
    assert.deepEqual(draws.at(-1),shown.pool)
  }
})

test('Only visible candidates appear in the count, names and paths, including at the exact scan edge',()=>{
  const {g,u,v,hold,view}=practice()
  hold(east)
  const {center,radius}=view()
  Object.assign(v,{x:center.x,y:center.y+radius})
  const soldier=g.add(1,'minion',center,100,1,1)
  const monster=g.add(2,'monster',center,100,1,1)
  g.add(1,'tower',center,100,1,1)
  g.add(1,'base',center,100,1,1)
  g.add(u.team,'minion',center,100,1,1)
  const hidden=new Set([v,monster])
  assert.deepEqual(view(hidden).pool,[soldier])
  assert.equal(view(hidden).description,'Scan 1/14 · 1 in range')
  assert.deepEqual(view(hidden).trails,[])
  assert.deepEqual(view(new Set()).pool,[v,soldier,monster])
  v.y+=.001
  soldier.untargetableUntil=1
  monster.buff=monster.returning=true
  assert.deepEqual(view(new Set()).pool,[])
})

test('A queued heading starts from the last walk before release and scans one tick later',()=>{
  for(const aim of [null,east]){
    const {g,u,i,step,hold,view,release}=practice()
    i.move={x:0,y:-1}
    u.silence=6/tickRate
    hold(aim)
    const held=view()
    release(aim)
    const queued=view()
    assert.deepEqual(queued.center,held.center)
    assert.equal(queued.at,7/tickRate)
    step(6)
    assert.equal(g.bombs.length,0)
    step(1)
    const [ship]=g.airships
    assert.ok(Math.hypot(queued.center.x-ship.x,queued.center.y-ship.y)<1e-8)
  }
})

test('The next scan accounts for earlier lethal bombs and still sees a hero on an impact tie',()=>{
  for(const scenario of ['ko','tie','shroud','guard']){
    const {g,u,v,step,view,release}=practice()
    Object.assign(v,{x:u.x+4,y:u.y,hp:20})
    if(scenario==='shroud')v.shroud=2
    if(scenario==='guard')g.practice.guard.add(v)
    release(east)
    step(1)
    const [bomb]=g.bombs
    if(scenario==='tie')bomb.at=1
    const before=[v.shroud,v.hp,g.seed,bomb.at]
    const forecast=view()
    assert.equal(forecast.pool.includes(v),scenario!=='ko',scenario)
    assert.deepEqual([v.shroud,v.hp,g.seed,bomb.at],before)
    step(29)
    assert.equal(g.bombs.some(b=>b.kind==='air'&&b.at>1),scenario!=='ko',scenario)
  }
})

test('Lead uses an observed crossing only until the next scan and forgets it in fog',()=>{
  const {g,u,v,step,view,release}=practice()
  Object.assign(v,{x:u.x+3,y:u.y-6,revealed:5})
  g.practice.ai=true
  g.bot=(e,dt)=>{if(e===v)g.walk(e,{x:0,y:1},dt)}
  release(east)
  step(4)
  assert.ok(!view().pool.includes(v))
  g.settings.leadAim=true
  const guide=view()
  assert.deepEqual(guide.pool,[v])
  assert.equal(guide.trails[0].inside,true)
  const fog=view(new Set([v]))
  assert.equal(fog.pool.length,0)
  assert.deepEqual(fog.trails,[])
  assert.doesNotMatch(fog.description,/Arthur/)
  step(26)
  const p=guide.trails[0].p
  assert.ok(g.bombs.some(b=>Math.hypot(b.center.x-p.x,b.center.y-p.y)<1e-6))
})

test('Cancel, another skill, a stale reservation, replay and the final vision-only second clear the scan',()=>{
  const {g,u,i,step,hold,view,release}=practice()
  hold()
  for(const [obj,key,value] of [[i,'cancel',true],[i,'shape',{}],[g,'replay',true],[u,'mana',0],[g,'botPlayer',true]]){
    const old=obj[key]
    obj[key]=value
    assert.equal(view(),undefined)
    obj[key]=old
  }
  u.silence=3/tickRate
  release(east)
  i.bufferedSkill.life--
  assert.equal(view(),undefined)
  i.bufferedSkill.life++
  step(3+389)
  assert.match(view().hint,/Scan 14\/14/)
  step(1)
  assert.equal(view(),undefined)
  assert.equal(g.airships.length,1)
})
