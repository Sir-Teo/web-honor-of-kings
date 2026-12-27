import test from 'node:test'
import assert from 'node:assert/strict'
import {lianPoActions} from '../web/assets/lian-po-actions.js'
import {skillPath} from '../web/movement-preview.js'
import {dashGuide,landingWarning} from '../web/dash.js'
import {cancelCastRequest} from '../web/skill-buffer.js'
import {travel,open} from '../web/nav.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {ramGuide} from '../web/ram-aim.js'
import {shape} from '../web/aim.js'
import {requestSkill} from '../web/skill-buffer.js'
const east={x:1,y:0}
function setup(d=5){
  const g=new Match(heroes.find(h=>h.id===105),{leadAim:true,autoAttack:false})
  const u=g.player,e=g.heroes[5]
  g.time=30
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  Object.assign(u,{x:50,y:48,ranks:[1,1,1],common:'flash',nextShop:100})
  Object.assign(e,{x:50+d,y:48,hp:5000,max:5000,shield:0,revealed:100,nextShop:100,hero:heroes[1],baseDefense:null,bonus:{}})
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const hold=(aim=east)=>Object.assign(g.input,{shape:shape(u.hero,0),preview:aim})
  const release=(aim=g.input.preview)=>{
    g.input.preview=null
    return requestSkill(g,0,aim)
  }
  const guide=(hidden=new Set())=>ramGuide(g,hidden)
  return {g,u,e,step,hold,release,guide}
}

const ram=lianPoActions.ram
const ticks=ram.duration*30/1000
const width=ram.width/2000,depth=ram.depth/2000,end=ram.distance/1000
const close=(p,q)=>assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<1e-7)

test('the exported box includes both rear corners, both front corners and the final stationary tick',()=>{
  for(const [x,y,hit] of [[-depth,width,1],[-depth,-width,1],[-depth-.001,0,0],
    [end+depth,width,11],[end+depth,-width,11],[end+depth+.001,0,0],[end,width+.001,0]]){
    const {u,e,step,hold,release,guide}=setup(x)
    e.y+=y
    hold()
    const view=guide(),b=view.contacts.get(e)
    assert.equal(view.frames.at(-1).n,ticks)
    close(view.frames[ticks].p,view.frames[ticks-1].p)
    assert.equal(b?.at,hit?30+hit/30:undefined)
    assert.ok(release())
    step(hit?hit-1:ticks)
    assert.equal(e.hp,5000)
    if(!hit)continue
    assert.equal(guide().contacts.get(e).at,b.at)
    step()
    assert.equal(e.hp,b.remaining)
    assert.ok(u.sweepDash.seen.has(e))
    assert.equal(guide(),undefined)
    step(ticks-hit)
    assert.equal(e.hp,b.remaining)
  }
})

test('visible strides can enter on the last tick or leave the strip before contact',()=>{
  for(const [offset,dy,tick] of [[2.82,-1,12],[2.4,-1,8],[1.6,1,0]]){
    const {g,u,e,step,hold,release,guide}=setup()
    e.y+=offset
    const track=e.observed={x:e.x,y:e.y,life:e.life,at:g.time,speed:3,dy,dx:0}
    hold()
    const b=guide().contacts.get(e)
    assert.equal(b?.at,tick?30+tick/30:undefined)
    assert.equal(guide().trails[0].inside,!!tick)
    assert.equal(e.y,track.y)
    g.settings.leadAim=false
    assert.equal(guide().contacts.has(e),!tick)
    g.settings.leadAim=true
    assert.ok(release())
    for(let n=1;n<=ticks;n++){
      step()
      if(n===tick){
        assert.equal(e.hp,b.remaining)
        close(e,b.point)
        break
      }
      assert.equal(e.hp,5000)
      travel(e,{x:0,y:dy},.1)
    }
    assert.equal(u.sweepDash?.seen.has(e)??false,tick>0&&tick<ticks)
  }
})

test('a queued direction, tower path and collision warning share the first playable origin after silence',()=>{
  const {g,u,step,hold,release,guide}=setup()
  Object.assign(u,{x:43,y:41,silence:30.3})
  g.input.move={x:0,y:1}
  hold()
  g.input.dashPath=dashGuide(g,u,0,east,true)
  const held=guide()
  const {origin,dash}=held.plan
  close(origin,{x:43,y:42})
  close(g.input.dashPath.end,dash.to)
  close(landingWarning(u,0,g.input,true,g.time).point,{x:48,y:42})
  assert.ok(release())
  g.input.dashPath=null
  close(guide().plan.origin,origin)
  close(skillPath(g).end,dash.to)
  const q=g.input.bufferedSkill
  step(8)
  assert.equal(g.input.bufferedSkill,q)
  close(guide().plan.origin,origin)
  step()
  close(u.sweepDash.wave.p,origin)
  for(const f of held.frames.filter(Boolean)){
    step()
    close(u,f.p)
  }
})

test('an overlapping tap target uses facing and a queued movement tap keeps its released direction',()=>{
  const {g,u,hold,guide,release,step}=setup(0)
  u.face=east
  const cast=g.resolveCast(u,0)
  assert.deepEqual(cast.v,east)
  hold(cast.v)
  close(guide().plan.dash.to,{x:55,y:48})
  assert.ok(release(null))
  step(ticks)
  close(u,{x:55,y:48})
  const s=setup()
  s.g.settings.dashAim='move'
  s.g.input.move={x:0,y:1}
  s.u.stun=30.2
  assert.ok(s.release(null))
  s.g.input.move=east
  const planned=s.guide().plan.dash.to
  s.step(6+ticks)
  close(planned,s.u)
  assert.ok(s.u.y>52)
})

test('a single cast prices visible heroes and minions separately, without spending shields or revealing hidden targets',()=>{
  const {g,u,e,hold,step,release,guide}=setup(4)
  const second=g.heroes[6]
  Object.assign(second,{x:51,y:49,hp:5000,max:5000,shroud:31,revealed:100,nextShop:100})
  const m=Object.assign(g.add(1,'minion',{x:53,y:48},30,0,1),{speed:0,lane:1})
  e.shield=450;e.shieldUntil=31
  const seed=g.seed
  hold()
  const view=guide()
  assert.equal(view.contacts.get(second).label,'Shroud')
  assert.equal(view.contacts.get(e).absorbed,305)
  assert.equal(view.contacts.get(m).label,'KO')
  assert.equal(guide(new Set([second,e,m])).hint,'Dash only')
  assert.equal(e.shield,450)
  assert.equal(g.seed,seed)
  assert.ok(release())
  step(ticks)
  assert.equal(e.shield,145)
  assert.equal(second.shroud,0)
  assert.equal(m.hp,0)
  assert.ok(!u.sweepDash)
})

test('physical immunity and control immunity produce distinct outcomes',()=>{
  for(const [key,label] of [['immune','Launch · Immune'],['indomitable','−305 HP'],['invulnerable','Immune']]){
    const {g,e,hold,guide,release,step}=setup(4)
    e[key]=31
    hold()
    const b=guide().contacts.get(e)
    assert.equal(b.label,label)
    assert.ok(release())
    step(6)
    assert.equal(e.hp,b.remaining)
    assert.equal(e.launchedUntil>g.time,b.launch)
  }
})

test('an earlier planted slam or moving fist shares the same defensive sequence with Ram',()=>{
  for(const [slot,wait,shroud] of [[1,27,0],[2,20,0],[1,27,32],[2,20,32]]){
    const {g,u,e,hold,guide,release,step}=setup(4)
    assert.ok(g.cast(u,slot,{...east,distance:0}))
    step(wait)
    e.shroud=shroud
    hold()
    const b=guide().contacts.get(e)
    assert.equal(b.label,shroud?'Immune':'Launch · −305 HP')
    assert.ok(release())
    step(6)
    assert.equal(e.hp,b.remaining)
    assert.equal(e.launchedUntil>g.time,b.launch)
  }
})

test('cancel, stale lives and expired reservations clear both the path and hit labels',()=>{
  const {g,u,hold,guide,release}=setup()
  u.stun=30.4
  hold()
  const path=guide().plan.dash.to
  assert.ok(release())
  const q=g.input.bufferedSkill
  close(skillPath(g).end,path)
  u.life++
  assert.equal(guide(),undefined)
  u.life--
  q.until=30.2
  assert.equal(guide(),undefined)
  q.until=30.5
  assert.ok(cancelCastRequest(g,q))
  assert.equal(guide(),undefined)
  assert.equal(skillPath(g),undefined)
})

if(process.env.RAM_SWEEP==='1')test('contact times and endpoints agree across terrain, headings and moving targets',()=>{
  let tested=0
  for(const [x,y] of [[50,48],[43,41],[46,41],[55,50]]){
    for(let i=0;i<24;i++)for(const offset of [-2,-1,0,1,2]){
      const a=i*Math.PI/12,v={x:Math.cos(a),y:Math.sin(a)}
      const {g,u,e,hold,guide,release,step}=setup()
      Object.assign(u,{x,y})
      e.x=x+v.x*4-v.y*offset
      e.y=y+v.y*4+v.x*offset
      if(!open(e.x,e.y))continue
      const move={x:v.y,y:-v.x}
      e.observed={x:e.x,y:e.y,life:e.life,at:g.time,speed:3,dx:move.x,dy:move.y}
      hold(v)
      const view=guide(),b=view.contacts.get(e)
      assert.ok(release())
      let at
      for(let n=1;n<=ticks;n++){
        step()
        if(!at&&e.hp<5000)at=g.time
        if(!at)travel(e,move,.1)
      }
      close(u,view.plan.dash.to)
      assert.equal(at,b?.at,JSON.stringify({x,y,i,offset}))
      tested++
    }
  }
  assert.ok(tested>300)
})
