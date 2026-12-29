import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {timeGuide} from '../web/time-guide.js'
import {notePreview} from '../web/note-aim.js'
import {requestSkill} from '../web/skill-buffer.js'
import {caiYanActions} from '../web/assets/cai-yan-actions.js'
import {staffPoint} from '../web/wukong.js'
import {tickRate} from '../web/match-clock.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},south={x:0,y:1},west={x:-1,y:0}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)
function scene(id,slot,{leadAim=true,gap=6,offset=0,wait=0,dir=south}={}){
  const g=new Match(hero(slot===1?184:118),{leadAim,autoAttack:false,groupAim:false},null,heroes,null,'Standard',null,hero(id))
  g.wave=Infinity
  g.time=17/tickRate
  g.bot=g.defend=()=>{}
  const [u,v]=g.heroes
  Object.assign(u,{x:46,y:50,ranks:[1,1,1],silence:g.time+wait/tickRate,nextShop:100})
  Object.assign(v,{x:u.x+gap,y:u.y+offset,hp:10000,max:10000,revealed:100,nextShop:100})
  if(id===537)assert.ok(g.cast(v,0,dir))
  else if(id===166||id===167){
    const target=g.add(0,'minion',{x:v.x+5.5*dir.x,y:v.y+5.5*dir.y},5000,1,1)
    v[id===166?'charge':'empowered']=g.time+4
    g.attack(v,target)
    assert.ok(v.staffDash||v.chargeDash)
  }
  const step=n=>{while(n-->0)g.tick(1/tickRate)}
  const view=(hidden=e=>g.concealed(e,u.team))=>slot===1?notePreview(g,null,hidden):timeGuide(g,null,hidden)
  function hold(aim){
    const cast=g.resolveCast(u,slot,aim)
    Object.assign(g.input,{preview:cast.v,shape:shape(u.hero,slot),castTarget:cast.target})
    return view()
  }
  const hits=[],hurt=g.hurt.bind(g)
  g.hurt=(src,e,...args)=>{
    const hp=e.hp,res=hurt(src,e,...args)
    if(src===u&&e===v)hits.push({x:e.x,y:e.y,loss:hp-e.hp,at:g.time})
    return res
  }
  function verify(aim,expected){
    const start=g.time,plan=hold(aim)
    const hit=(plan.victims??plan.path).find(h=>h.target===v)
    assert.equal(!!hit,expected)
    g.input.preview=g.input.castTarget=null
    assert.ok(requestSkill(g,slot,aim))
    if(wait){
      const q=g.input.bufferedSkill
      const queued=view()
      assert.ok(queued)
      assert.ok(q&&g.input.bufferedSkill===q)
      assert.deepEqual((queued.path??queued.victims).map(h=>[h.p.x,h.p.y]),
        (plan.path??plan.victims).map(h=>[h.p.x,h.p.y]))
    }
    step(slot===0?135:45)
    assert.equal(!!hits.length,expected)
    if(hit){
      near(hits[0].x,hit.p.x)
      near(hits[0].y,hit.p.y)
      if(slot===1)near((hits[0].at-start)*tickRate,Math.ceil(hit.at*tickRate-1e-8))
      else near(hits[0].at,plan.at)
      near(hits.reduce((sum,h)=>sum+h.loss,0),hit.hpLoss??hit.hit.loss)
    }
  }
  return {g,u,v,hold,verify,step,view,hits}
}

for(const [slot,name] of ['Time Bomb','Earworm','Time Lapse'].entries()){
  test(name+' holds a drag through visible crossings with either Lead setting',()=>{
    for(const id of [166,167,537])for(const leadAim of [false,true])for(const offset of [0,-4]){
      const {g,u,v,hold,view,verify}=scene(id,slot,{leadAim,offset})
      const state=()=>[u.mana,g.seed,v.x,v.y,v.hp,v.stun,v.shield]
      const before=state()
      const plan=hold(east)
      assert.match(plan.description,offset?/Dash path/:/dashes clear/)
      if(slot!==1&&offset){
        assert.ok(plan.hint.includes(v.hero.name))
        assert.doesNotMatch(plan.hint,/Dash path/)
      }
      assert.ok(plan.trails.some(h=>h.target===v&&h.inside===!!offset))
      const hidden=view(e=>e===v)
      assert.ok(!hidden?.trails.length&&!hidden?.path?.length&&!hidden?.victims?.length)
      assert.ok(!hidden?.description?.includes(v.hero.name))
      assert.deepEqual(state(),before)
      verify(east,!!offset)
    }
  })

  test(name+' leads a queued tap and drops a cancelled dash or hidden entrant',()=>{
    for(const id of [166,167,537]){
      const aimed=scene(id,slot,{wait:3})
      aimed.verify(null,true)
      const stopped=scene(id,slot)
      stopped.v.stun=stopped.g.time+.2
      stopped.verify(east,true)
      const {g,u,v,verify}=scene(id,slot,{gap:slot===2?18.5:13,dir:west})
      const visible=g.concealed
      g.concealed=()=>true
      assert.equal(g.resolveCast(u,slot).target,null)
      g.concealed=visible
      assert.ok(g.resolveCast(u,slot).target===v)
      verify(null,true)
    }
  })
}

test('Time Lapse without Lead uses the queued tap bearing at unlock while preserving drags',()=>{
  const {g,u,verify}=scene(537,2,{leadAim:false,wait:3})
  assert.ok(g.resolveCast(u,2).v.y>0)
  assert.equal(g.resolveCast(u,2,east).v,east)
  verify(null,true)
})

test('Earworm stuns a staff lunge before landing and returns to the stopped contact',()=>{
  const {g,v,hold,step,hits}=scene(167,1,{gap:1,offset:-4})
  g.add(1,'minion',{x:50,y:50},10000,0,0)
  const point=staffPoint(v.staffDash,g.time+caiYanActions.note.release/1000)
  assert.ok(point.y<v.staffDash.to.y)
  const contacts=hold(east).path.filter(h=>h.target===v)
  assert.equal(contacts.length,2)
  g.input.preview=null
  assert.ok(requestSkill(g,1,east))
  step(90)
  assert.equal(hits.length,2)
  for(const [i,h] of contacts.entries()){
    near(h.position.y,point.y)
    near(hits[i].y,point.y)
    near(h.hpLoss,hits[i].loss)
  }
})

test('a queued preview cannot clear a lost lock, show an expired cast or change a drag',()=>{
  for(const slot of [0,1,2]){
    const {g,v,view}=scene(167,slot,{wait:6})
    assert.ok(g.lockTarget(v))
    assert.ok(requestSkill(g,slot,east))
    const {lock,bufferedSkill:q}=g.input
    const plan=view()
    assert.match(plan.description,/Wukong dashes clear/)
    assert.deepEqual(plan.queued??plan.v,east)
    v.life++
    assert.equal(view(),undefined)
    assert.ok(g.input.lock===lock&&g.input.bufferedSkill===q)
    v.life--
    q.until=g.time+1/tickRate
    assert.equal(view(),undefined)
  }
})

for(const [slot,name] of ['Time Bomb','Earworm','Time Lapse'].entries()){
  test(name+' samples the steering stick until unlock and keeps the released heading',()=>{
    for(const leadAim of [false,true])for(const aim of [east,null]){
      const {g,u,v,hold,step,view,hits}=scene(193,slot,{wait:13,leadAim})
      Object.assign(g.input.move,south)
      const before=[u.x,u.y,u.runDistance,u.mana,g.seed]
      const plan=hold(aim),bearing=g.input.preview
      assert.deepEqual([u.x,u.y,u.runDistance,u.mana,g.seed],before)
      assert.ok(plan.origin.y>u.y+1.4)
      assert.equal((plan.path??plan.victims).some(h=>h.target===v),!aim)
      if(aim)assert.equal(bearing,east)
      else assert.ok(bearing.y<-.2)
      g.input.preview=g.input.castTarget=null
      assert.ok(requestSkill(g,slot,aim))
      step(5)
      const queued=view()
      near(queued.origin.y,plan.origin.y)
      assert.equal((queued.path??queued.victims).some(h=>h.target===v),!aim)
      step(8)
      const shot=g.notes[0]??g.timeShots[0]
      near(u.y,plan.origin.y)
      near(shot.dy,bearing.y)
      Object.assign(g.input.move,west)
      step(45)
      assert.equal(!!hits.length,!aim)
    }
  })

  test(name+' rechecks a released drag after a stop or stun without replaying the walk',()=>{
    for(const mode of ['stop','stun','flick']){
      const {g,u,v,hold,step,view,hits}=scene(193,slot,{wait:13})
      if(mode==='flick')g.input.flick={...south}
      else Object.assign(g.input.move,south)
      if(mode==='stun')u.stun=u.silence
      const before=hold(east)
      if(mode==='stop')assert.equal((before.path??before.victims).length,0)
      g.input.preview=null
      assert.ok(requestSkill(g,slot,east))
      if(mode==='flick'){
        // The input sampler turns a flick into one movement step.
        g.input.move=g.input.flick
        g.input.flick=undefined
        step(1)
        g.input.move={x:0,y:0}
        step(3)
      }else step(4)
      if(mode==='stop')g.input.move={x:0,y:0}
      const queued=view()
      assert.ok((queued.path??queued.victims).some(h=>h.target===v))
      step(9)
      near(u.y,queued.origin.y)
      if(mode==='stun')near(u.y,50)
      if(mode==='flick')near(u.y,before.origin.y)
      step(45)
      assert.ok(hits.length)
    }
  })
}
