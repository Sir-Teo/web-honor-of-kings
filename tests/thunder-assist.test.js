import test from 'node:test'
import assert from 'node:assert/strict'
import {dist} from '../web/kits.js'
import {shape} from '../web/aim.js'
import {dashGuide} from '../web/dash.js'
import {skillPath} from '../web/movement-preview.js'
import {enemyRanges} from '../web/tower-route.js'
import {crossesRing} from '../web/ground-route.js'
import {travel,open,clearLine} from '../web/nav.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {thunderGuide} from '../web/thunder-aim.js'
import {requestSkill} from '../web/skill-buffer.js'
const east={x:1,y:0}
function setup(d=5){
  const g=new Match(heroes.find(h=>h.id===537),{leadAim:true,autoAttack:false})
  const u=g.player,e=g.heroes[5]
  g.time=30
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  Object.assign(u,{x:50,y:48,ranks:[1,1,1],common:'flash',nextShop:100})
  Object.assign(e,{x:50+d,y:48,hp:5000,max:5000,shield:0,revealed:100,nextShop:100,hero:heroes[1],baseDefense:null,bonus:{}})
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const guide=(hidden=new Set())=>thunderGuide(g,hidden)
  const preview=aim=>{
    const {v,target}=g.resolveCast(u,0,aim)
    Object.assign(g.input,{preview:v,castTarget:target,shape:shape(u.hero,0),dashPath:dashGuide(g,u,0,v,!!aim)})
    return guide()
  }
  return {g,u,e,step,guide,preview}
}

function runner(g,e,dx,dy,speed){
  e.observed={life:e.life,x:e.x,y:e.y,at:g.time,speed,dx,dy}
}

test('Thunderblaze catches a fast sidestep and keeps contact if the runner stops',()=>{
  for(const stop of [true,false]){
    const {g,u,e,preview,step}=setup(6.4)
    runner(g,e,0,1,14)
    assert.equal(preview(east).contacts.size,0)
    const view=preview()
    assert.ok(view.plan.dash.dir.y>0)
    const b=view.contacts.get(e)
    assert.equal(b.at,30+5/30)
    g.input.preview=null
    assert.ok(requestSkill(g,0))
    for(let n=1;n<=6;n++){
      step()
      if(!stop)travel(e,{x:0,y:1},14/30)
    }
    assert.equal(e.hp,b.remaining)
    assert.ok(dist(u,view.plan.to)<1e-8)
  }
})

test('a straight hit, stale stride, manual input or added tower danger keeps the direct heading',()=>{
  for(const mode of ['enough','stale','off','move','tower','lock']){
    const {g,u,e}=setup(6.4)
    runner(g,e,0,1,mode==='enough'?7:14)
    if(mode==='stale')e.observed.at-=.2
    if(mode==='off')g.settings.leadAim=false
    if(mode==='move'){g.settings.dashAim='move';g.input.move=east}
    if(mode==='tower')g.defenses.push({x:53,y:51,team:1,hp:100,range:3})
    if(mode==='lock'){
      assert.ok(g.lockHero(e))
      assert.ok(g.resolveCast(u,0).v.y>0)
      assert.equal(g.resolveCast(u,0,null,e).v.y,0)
    }else assert.deepEqual(g.resolveCast(u,0).v,east,mode)
    assert.deepEqual(g.resolveCast(u,0,east).v,east)
  }
})

test('a grouped magic dash passes physical immunity but respects guards, visibility and locks',()=>{
  for(const mode of ['open','physical','lock','hidden','invulnerable','shroud','guard','off']){
    const {g,u,e,guide,step}=setup()
    g.settings.groupAim=mode!=='off'
    const other=g.heroes[6]
    Object.assign(other,{x:56,y:50.5,hp:5000,max:5000,revealed:100,nextShop:100})
    if(mode==='physical')other.immune=other.indomitable=31
    if(mode==='hidden')g.concealed=v=>v===other
    if(mode==='guard')other.teleportGuards=1
    if(mode==='shroud'||mode==='invulnerable')other[mode]=31
    if(mode==='lock')assert.ok(g.lockTarget(e))
    const {v,target}=g.resolveCast(u,0)
    assert.equal(target,e)
    assert.equal(v.y>0,mode==='open'||mode==='physical',mode)
    if(!v.y)continue
    assert.ok(g.cast(u,0))
    const view=guide()
    assert.match(view.hint,/\+1 hero/)
    step(6)
    for(const hero of [e,other]){
      assert.ok(hero.hp<5000)
      assert.equal(hero.hp,view.contacts.get(hero).remaining)
    }
  }
})

test('a queued tap includes the wait and updates the tower path as a runner stops',()=>{
  const {g,u,e,guide,step}=setup()
  u.silence=30.2
  runner(g,e,0,1,7)
  const {v}=g.resolveCast(u,0)
  assert.ok(v.y>0)
  assert.ok(requestSkill(g,0))
  const view=guide()
  assert.deepEqual(view.plan.dash.dir,v)
  assert.deepEqual(skillPath(g).end,view.plan.to)
  e.observed=null
  const straight=guide().plan
  assert.equal(straight.dash.dir.y,0)
  assert.deepEqual(skillPath(g).end,straight.to)
  step(6)
  assert.deepEqual(u.lightningDash.end,straight.to)
})

test('a portrait hold follows the last walking step before release without leading the hero',()=>{
  const {g,u,e,step,guide}=setup()
  u.silence=30.2
  g.input.move={x:0,y:1}
  runner(g,e,0,1,10)
  const {v}=g.resolveCast(u,0,null,e)
  const held=dashGuide(g,u,0,v,false)
  assert.ok(held.origin.y>u.y&&v.y<0)
  assert.ok(requestSkill(g,0,null,e))
  assert.deepEqual(guide().plan.to,held.end)
  assert.deepEqual(skillPath(g).end,held.end)
  step(6)
  assert.ok(dist(u.lightningDash.end,held.end)<1e-7)
})

test('a free second tap skips a group turn when the first dash will trigger Shroud',()=>{
  for(const d of [6.5,6.9]){
    const {g,u,e,guide,step}=setup(8)
    Object.assign(g.settings,{target:'weak',groupAim:true})
    const other=g.heroes[6]
    Object.assign(other,{x:50+d,y:49.45,hp:5000,max:5000,nextShop:100,revealed:100,shroud:30.18})
    Object.assign(e,{y:47.2,hp:1000})
    assert.ok(g.cast(u,0,east))
    u.resolve=6
    u.mana=0
    assert.ok(requestSkill(g,0))
    const view=guide()
    assert.equal(view.plan.target,e)
    assert.equal(view.plan.dash.dir.y>0,d===6.9)
    assert.equal(view.contacts.has(other),d===6.9)
    step(6)
    assert.deepEqual(u.lightningDash.end,view.plan.to)
    step(6)
    assert.equal(e.hp,view.contacts.get(e).remaining)
    assert.equal(other.hp,view.contacts.get(other)?.remaining??5000)
  }
})

if(process.env.THUNDER_SWEEP==='1')test('Thunderblaze turns gain a hit without switching banks or adding tower exposure',()=>{
  let turns=0
  for(const [x,y] of [[50,48],[43,41],[46,41],[48,52],[56,46]]){
    for(let i=0;i<36;i++)for(const side of [-1,1])for(const speed of [0,14]){
      const {g,u,e,step,preview}=setup()
      Object.assign(u,{x,y})
      g.settings.groupAim=true
      const other=g.heroes[6]
      const angle=i*Math.PI/18,dx=Math.cos(angle),dy=Math.sin(angle)
      const d=speed?6.4:5
      Object.assign(e,{x:x+dx*d,y:y+dy*d})
      Object.assign(other,{x:e.x-dy*2.5*side,y:e.y+dx*2.5*side,hp:5000,max:5000,revealed:100,nextShop:100})
      if(!open(e.x,e.y)||!open(other.x,other.y))continue
      const dir={x:-dy*side,y:dx*side}
      if(speed)runner(g,e,dir.x,dir.y,speed)
      const before=preview({x:dx,y:dy}),after=preview()
      if(after.plan.target!==e||dist(before.plan.to,after.plan.to)<1e-8)continue
      turns++
      assert.ok(after.contacts.has(e)&&after.contacts.size>before.contacts.size)
      assert.ok(clearLine(before.plan.to,after.plan.to))
      if(clearLine(u,before.plan.to))assert.ok(clearLine(u,after.plan.to))
      for(const defense of enemyRanges(g))for(let n=1;n<=6;n++){
        const {p}=after.frames[n]
        const prev=before.frames[n].p
        if(dist(p,defense)<=defense.range)assert.ok(dist(p,defense)+1e-8>=dist(prev,defense))
        if(crossesRing(n>1?after.frames[n-1].p:u,p,defense))assert.ok(crossesRing(n>1?before.frames[n-1].p:u,prev,defense))
      }
      g.input.preview=null
      assert.ok(requestSkill(g,0))
      const hits=new Map()
      for(let n=1;n<=6;n++){
        step()
        for(const v of [e,other])if(!hits.has(v)&&v.hp<5000)hits.set(v,g.time)
        if(speed&&!hits.has(e))travel(e,dir,speed/30)
      }
      assert.ok(dist(u,after.plan.to)<1e-7)
      for(const v of [e,other])assert.equal(hits.get(v),after.contacts.get(v)?.at,JSON.stringify({x,y,i,side,speed}))
    }
  }
  assert.ok(turns>100)
})

test('group aim keeps the primary and only turns for a reachable leap scan',()=>{
  for(const [tick,turn] of [[0,true],[16,false],[36,false],[39,true],[40,false]]){
    const {g,u,e,step,guide}=setup()
    g.settings.groupAim=true
    const other=g.heroes[6]
    Object.assign(other,g.makeHero(heroes.find(h=>h.id===123),1,1),{
      x:56,y:50.5,ranks:[1,1,1],hp:5000,max:5000,revealed:100,nextShop:100})
    assert.ok(g.cast(other,2,{...east,distance:3}))
    step(tick)
    const {v,target}=g.resolveCast(u,0)
    assert.equal(target,e)
    assert.equal(v.y>0,turn)
    assert.ok(g.cast(u,0))
    const forecast=guide()
    assert.equal(forecast.contacts.has(other),turn)
    step(6)
    assert.ok(e.hp<5000)
    assert.equal(other.hp<5000,turn)
    if(turn)assert.equal(other.hp,forecast.contacts.get(other).remaining)
  }
})
