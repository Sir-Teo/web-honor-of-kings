import test from 'node:test'
import {combatAim,observeMovement} from '../web/bot-combat.js'
import {enemyRanges} from '../web/tower-route.js'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {dashGuide} from '../web/dash.js'
import {gaoGuide} from '../web/gao-aim.js'
import {requestSkill} from '../web/skill-buffer.js'
import {skillPath} from '../web/movement-preview.js'
import {travel,open,clearLine} from '../web/nav.js'

const east={x:1,y:0}
function scene(d=6){
  const g=new Match(heroes.find(h=>h.id===153),{leadAim:true,autoAttack:false})
  const u=g.player,e=g.heroes[5]
  g.time=30
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],nextShop:100})
  Object.assign(e,{x:50+d,y:50,hp:5000,max:5000,shield:0,revealed:100,nextShop:100})
  const guide=(hidden=new Set())=>gaoGuide(g,hidden)
  const hold=aim=>{
    const {v,target}=g.resolveCast(u,2,aim)
    Object.assign(g.input,{preview:v,castTarget:target,shape:shape(u.hero,2),dashPath:dashGuide(g,u,2,v,!!aim)})
    return guide()
  }
  const cast=aim=>{
    g.input.preview=null
    assert.ok(requestSkill(g,2,aim))
  }
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  return {g,u,e,hold,guide,cast,step}
}

function runner(g,e,dir,speed){
  e.observed={life:e.life,x:e.x,y:e.y,at:g.time,speed,dx:dir.x,dy:dir.y}
}

test('Strike measures the swept corners from the retreat through the overhang and hits once',()=>{
  for(const [x,y,n] of [[-1.25,-2.5,14],[-1.251,0,0],[6,0,16],[8.25,2.5,17],[8.251,0,0],[7,-2.501,0]]){
    const {u,e,hold,guide,cast,step}=scene(x)
    e.y+=y
    const view=hold(east)
    assert.equal(view.plan.dash.origin.x,48.75)
    assert.equal(view.plan.to.x,55)
    assert.equal(view.frames.at(-1).n,20)
    const hit=view.contacts.get(e)
    assert.equal(hit?.at,n?30+n/30:undefined)
    assert.equal(guide(new Set([e])).contacts.size,0)
    cast(east)
    const start={...u.strike}
    for(let i=0;i<3;i++)assert.equal(guide()?.contacts.get(e)?.at,hit?.at)
    assert.deepEqual(u.strike,start)
    assert.equal(u.strike.seen.size,0)
    if(n){
      step(n-1)
      assert.equal(e.hp,5000)
      assert.equal(guide().contacts.get(e).at,hit.at)
      step()
      assert.equal(guide(),undefined)
    }
    step(21-n)
    assert.equal(e.hp,hit?.remaining??5000)
    assert.equal(u.x,55)
  }
})

test('the last stationary scan follows a visible stride and stays at the landing after displacement',()=>{
  const {g,u,e,hold,guide,cast,step}=scene(7)
  const dir={x:0,y:-1}
  e.y=56.25
  runner(g,e,dir,6)
  const view=hold(east),hit=view.contacts.get(e)
  assert.equal(hit.at,30+20/30)
  assert.ok(view.trails[0].inside)
  cast(east)
  let latest=hit
  for(let n=1;n<=19;n++){
    step()
    travel(e,dir,.2)
    runner(g,e,dir,6)
    if(n===17){
      assert.ok(!u.strike)
      Object.assign(u,{x:53,y:46,stun:31})
    }
    const current=guide()
    latest=current.contacts.get(e)
    assert.equal(latest.at,hit.at)
    if(n>=17){
      assert.ok(latest.remaining>hit.remaining)
      assert.equal(current.frames.at(-1).area.origin.x,55)
    }
  }
  assert.equal(e.hp,5000)
  step()
  assert.equal(e.hp,latest.remaining)
  assert.equal(guide(),undefined)
})

test('Sling can stun through damage shields and Ice Armor, while a block consumes the contact',()=>{
  for(const mode of ['live','spent','indomitable','ice','shield','shroud','immune','invulnerable','untargetable']){
    const {g,u,e,hold,cast,step,guide}=scene()
    const mark=e.dagger={owner:u,life:u.life,base:140,rate:.12,until:32,heal:10}
    if(mode==='spent')mark.triggered=true
    if(mode==='ice')e.iceArmor=true
    if(mode==='shield')Object.assign(e,{shield:2000,shieldUntil:32})
    if(mode==='indomitable'||mode==='shroud'||mode==='immune'||mode==='invulnerable')e[mode]=31
    if(mode==='untargetable')e.untargetableUntil=30+17/30
    const view=hold(east),hit=view.contacts.get(e)
    const stun=['live','ice','shield','untargetable'].includes(mode)
    assert.equal(hit.stun,stun,mode)
    assert.equal(view.hint.startsWith('Stun in'),stun,mode)
    assert.equal(!!mark.triggered,mode==='spent')
    assert.equal(hit.at,30+(mode==='untargetable'?17:16)/30)
    cast(east)
    step(17)
    assert.equal(e.stun>g.time,stun,mode)
    assert.equal(e.hp,hit.remaining,mode)
    assert.equal(guide(),undefined)
  }
})

test('a dagger expiring on the contact tick reduces projected HP before Strike, even under Shroud',()=>{
  for(const block of [true,false]){
    const {u,e,hold,cast,step}=scene()
    e.dagger={owner:u,life:u.life,base:140,rate:.12,until:30+16/30,heal:10}
    if(block)e.shroud=31
    const hit=hold(east).contacts.get(e)
    assert.equal(hit.stun,false)
    assert.equal(hit.label==='Shroud',block)
    assert.ok(hit.remaining<e.hp)
    cast(east)
    step(16)
    assert.equal(e.hp,hit.remaining)
    assert.ok(!e.stun)
  }
})

test('queued movement, auto aim and drags use the final steering step before silence ends',()=>{
  for(const mode of ['tap','drag','move']){
    const {g,u,e,hold,guide,cast,step}=scene()
    u.silence=30.2
    g.input.move={x:0,y:1}
    if(mode==='move')g.settings.dashAim='move'
    const aim=mode==='drag'?east:null
    const view=hold(aim)
    assert.ok(view.plan.origin.y>u.y)
    assert.deepEqual(skillPath(g).end,view.plan.to)
    cast(aim)
    for(let i=0;i<6;i++){
      assert.ok(dist(guide().plan.to,view.plan.to)<1e-7)
      assert.deepEqual(skillPath(g).end,guide().plan.to)
      step()
    }
    assert.ok(dist(u.strike.end,view.plan.to)<1e-7)
    assert.equal(guide()?.contacts.get(e)?.at,view.contacts.get(e)?.at)
    step(20)
    assert.equal(e.hp,view.contacts.get(e)?.remaining??5000)
  }
})

test('clipping, overlap, interruption and stale or canceled orders cannot invent contacts',()=>{
  const {g,u,e,hold,guide,cast,step}=scene()
  u.x=52
  e.x=59.25
  assert.equal(hold(east).plan.to.x,55.875)
  assert.equal(guide().contacts.size,0)
  e.x=u.x
  u.face=east
  assert.equal(hold().plan.to.x,55.875)
  g.input.cancel=true
  assert.equal(guide(),undefined)
  g.input.cancel=false
  u.silence=30.2
  cast(null)
  const q=g.input.bufferedSkill
  q.life--
  assert.equal(guide(),undefined)
  q.life++
  assert.equal(guide().plan.to.x,55.875)
  step(6)
  assert.ok(guide())
  u.stun=31
  assert.equal(guide(),undefined)
  step(20)
  assert.equal(e.hp,5000)
})

if(process.env.GAO_SWEEP==='1')test('Strike predictions agree with live casts along walls and across moving targets',()=>{
  let checked=0
  for(const [x,y] of [[50,50],[43,41],[56,46]])for(let i=0;i<12;i++){
    const dir={x:Math.cos(i*Math.PI/6),y:Math.sin(i*Math.PI/6)}
    for(const d of [-1,1,4,6.5,8,8.25,8.5])for(const speed of [0,6,-6]){
      const {g,u,e,hold,cast,step}=scene()
      Object.assign(u,{x,y})
      const side=speed<0?6:0
      Object.assign(e,{x:x+dir.x*d-dir.y*side,y:y+dir.y*d+dir.x*side})
      if(!open(e.x,e.y))continue
      const move={x:-dir.y*Math.sign(speed),y:dir.x*Math.sign(speed)}
      if(speed)runner(g,e,move,6)
      const predicted=hold(dir).contacts.get(e)
      cast(dir)
      let actual
      for(let n=1;n<=21;n++){
        step()
        if(e.hp<5000&&!actual)actual=g.time
        if(speed)travel(e,move,.2)
      }
      const name=JSON.stringify({x,y,i,d,speed})
      assert.equal(predicted?.at,actual,name)
      assert.equal(e.hp,predicted?.remaining??5000,name)
      checked++
    }
  }
  assert.ok(checked>600)
})

test('a wounded minion loses the missing-HP portion of Sling before Strike on the same tick',()=>{
  const {g,u,hold,cast,step}=scene()
  const m=g.add(1-u.team,'minion',{x:56,y:50},5000,1,0)
  Object.assign(m,{hp:3600,stun:40,dagger:{owner:u,life:u.life,base:140,rate:.12,until:30+16/30,heal:10}})
  const hit=hold(east).contacts.get(m)
  assert.equal(hit.label,'−750 HP')
  assert.equal(hit.remaining,3600-140-.12*1400-750)
  cast(east)
  step(16)
  assert.equal(m.hp,hit.remaining)
})

function crossing(){
  const state=scene(),{g,u,e}=state
  Object.assign(u,{x:46,y:52})
  Object.assign(e,{x:52,y:52})
  runner(g,e,{x:0,y:1},8)
  return state
}

test('Strike can cover a visible crossing and the same hero stopping during windup',()=>{
  for(const lead of [false,true])for(const stop of [false,true]){
    const {g,u,e,hold,cast,step}=crossing()
    g.settings.leadAim=lead
    const seed=g.seed,old={...e.observed},view=hold()
    assert.equal(view.plan.to.y>u.y,lead)
    assert.deepEqual(hold().plan.to,view.plan.to)
    assert.equal(g.seed,seed)
    assert.deepEqual(e.observed,old)
    cast()
    assert.deepEqual(u.strike.end,view.plan.to)
    let first
    for(let n=1;n<=20;n++){
      step()
      if(e.hp<5000)first??=g.time
      if(!stop)travel(e,{x:0,y:1},8/30)
    }
    assert.equal(!!first,lead||stop)
    if(lead&&!stop){
      assert.equal(first,view.contacts.get(e).at)
      assert.equal(e.hp,view.contacts.get(e).remaining)
    }
  }
})

test('Strike respects drag, portrait, movement and lock choices and loses stale movement',()=>{
  const {g,u,e}=crossing()
  g.settings.portraits=true
  assert.ok(g.lockHero(e))
  const aim=()=>g.resolveCast(u,2).v
  assert.ok(aim().y>0)
  assert.equal(g.resolveCast(u,2,east).v.y,0)
  assert.equal(g.resolveCast(u,2,null,e).v.y,0)
  g.settings.dashAim='move'
  g.input.move={x:-1,y:0}
  assert.equal(aim().x,-1)
  g.settings.dashAim='target'
  e.observed.at-=.2
  assert.equal(aim().y,0)
  e.observed.at=g.time
  e.observed.life++
  assert.equal(aim().y,0)
  e.observed.life=e.life
  e.stun=g.time+.3
  assert.equal(aim().y,0)
  e.stun=0
  g.concealed=target=>target===e
  assert.equal(combatAim(g,u,e,2,6).y,0)
})

test('the queued Strike preview updates when its runner stops without changing the saved tap',()=>{
  const {g,u,e,hold,cast,guide,step}=crossing()
  e.observed.speed=6
  u.silence=g.time+.2
  const view=hold()
  assert.ok(view.plan.to.y>u.y)
  cast()
  const q=g.input.bufferedSkill
  assert.deepEqual(guide().plan.to,view.plan.to)
  assert.equal(q.aim,null)
  e.observed=null
  const stopped=guide()
  assert.equal(stopped.plan.to.y,u.y)
  assert.equal(q,g.input.bufferedSkill)
  step(6)
  assert.deepEqual(u.strike.end,stopped.plan.to)
})

test('only a visible, vulnerable second hero can turn an unlocked Strike tap',()=>{
  const {g,u,e,hold}=crossing()
  g.settings.leadAim=false
  const b=Object.assign(g.heroes[6],{x:52,y:55,revealed:100,hp:6000,max:6000})
  assert.equal(hold().contacts.size,1)
  g.settings.groupAim=true
  const view=hold()
  assert.equal(view.contacts.size,2)
  assert.equal(view.contacts.get(e).primary,true)
  assert.equal(view.contacts.get(b).primary,false)
  for(const key of ['immune','shroud','invulnerable','untargetableUntil','retired','teleportGuards']){
    const old=b[key]
    b[key]=100
    assert.equal(hold().plan.to.y,u.y,key)
    b[key]=old
  }
  g.concealed=v=>v===b
  assert.equal(hold().plan.to.y,u.y)
  g.concealed=()=>false
  assert.ok(g.lockHero(e))
  assert.equal(hold().contacts.size,1)
})

test('Strike checks tower exposure on both legs and a bot preserves its rescue link',()=>{
  const {g,u,e,hold}=crossing()
  const bot=()=>combatAim(g,u,e,2,6)
  for(const [x,y,range] of [[44.75,51.5,.47],[51,53.25,1.24]]){
    const tower={x,y,range,team:1,hp:1000,kind:'tower'}
    g.defenses.push(tower)
    assert.equal(hold().plan.to.y,u.y)
    assert.equal(bot().y,0)
    tower.hp=0
    assert.ok(bot().y>0)
  }
  const ally=Object.assign(g.heroes[1],{x:46,y:41.2,hp:100})
  u.link={ally,life:ally.life,left:3}
  assert.equal(bot().y,0)
  ally.hp=ally.max
  assert.ok(bot().y>0)
})

test('allies and Standard or Hard opponents lead Strike before and after the runner’s turn',()=>{
  for(const level of ['Easy','Standard','Hard'])for(const team of [1,0]){
    const g=new Match(heroes.find(h=>h.id===166),{leadAim:false},null,heroes,null,level)
    const index=team?5:1
    const u=Object.assign(g.heroes[index],g.makeHero(heroes.find(h=>h.id===153),team,index%5))
    const e=team?g.player:g.heroes[5]
    g.wave=Infinity
    g.time=50
    Object.assign(u,{x:46,y:52,ranks:[1,1,1],level:4,cd:[80,80,0],nextShop:90})
    Object.assign(e,{x:52,y:51.4,revealed:99,moving:true,nextShop:90})
    const walk=()=>{travel(e,{x:0,y:1},.2);e.moving=true}
    for(let n=0;n<4;n++){
      if(n)walk()
      g.time+=1/30
      observeMovement(g,1/30)
    }
    const bot=g.bot,hp=e.hp,lead=!team||level!=='Easy'
    g.bot=(hero,dt)=>{
      if(hero===u)bot.call(g,hero,dt)
      else if(hero===e)walk()
    }
    g.playerActions=()=>{if(team)walk()}
    g.tick(1/30)
    assert.equal(u.strike.v.y>.1,lead)
    for(let n=1;n<=20;n++)g.tick(1/30)
    assert.equal(e.hp<hp,lead)
  }
})

if(process.env.GAO_SWEEP==='1')test('Strike assists improve live hits across headings without crossing a bank or adding tower exposure',()=>{
  let turns=0
  for(const [x,y] of [[46,52],[43,41],[50,48],[48,52]]){
    for(let i=0;i<36;i++)for(const side of [-1,1])for(const speed of [0,8]){
      const {g,u,e,hold,cast,step}=scene()
      g.settings.groupAim=true
      const angle=i*Math.PI/18,dx=Math.cos(angle),dy=Math.sin(angle)
      const dir={x:-dy*side,y:dx*side}
      Object.assign(u,{x,y})
      Object.assign(e,{x:x+6*dx,y:y+6*dy})
      if(!open(e.x,e.y))continue
      const b=g.heroes[6]
      Object.assign(b,{x:e.x+dir.x*3,y:e.y+dir.y*3,hp:5000,max:5000,nextShop:100,revealed:100})
      if(!open(b.x,b.y))continue
      if(speed)runner(g,e,dir,speed)
      const direct=hold({x:dx,y:dy}),view=hold()
      if(g.input.castTarget!==e||dist(direct.plan.to,view.plan.to)<1e-8)continue
      turns++
      const label=[x,y,i,side,speed].join(' ')
      assert.ok(view.contacts.has(e),label)
      assert.ok(!direct.contacts.has(e)||view.contacts.size>direct.contacts.size,label)
      assert.ok(clearLine(direct.plan.to,view.plan.to),label)
      assert.ok(clearLine(direct.plan.dash.origin,view.plan.dash.origin),label)
      for(const d of enemyRanges(g)){
        function safe(a,b){
          const gap=dist(b,d)
          assert.ok(gap>d.range||gap+1e-8>=dist(a,d),label)
        }
        safe(direct.plan.dash.origin,view.plan.dash.origin)
        for(const f of view.frames)if(f)safe(direct.frames[f.n].p,f.p)
      }
      cast()
      const contacts=new Map()
      for(let n=0;n<20;n++){
        step()
        for(const target of [e,b])if(target.hp<5000&&!contacts.has(target))contacts.set(target,g.time)
        if(speed)travel(e,dir,speed/30)
      }
      for(const target of [e,b])assert.equal(contacts.get(target),view.contacts.get(target)?.at,label)
      assert.ok(dist(u,view.plan.to)<1e-7,label)
    }
  }
  assert.ok(turns>80,String(turns))
})

test('equivalent tap and drag headings sample the same wall at an exact five-unit dash',()=>{
  const {g,u,e,hold}=scene()
  u.y=48
  const angle=28*Math.PI/18,x=Math.cos(angle),y=Math.sin(angle)
  Object.assign(e,{x:u.x+6*x,y:u.y+6*y})
  g.settings.leadAim=g.settings.groupAim=false
  const drag=hold({x,y}),tap=hold()
  assert.equal(g.input.castTarget,e)
  assert.ok(dist(drag.plan.to,u)<5)
  assert.ok(dist(drag.plan.to,tap.plan.to)<1e-8)
})
