import {lateFlight,linearFlight} from './flight-fixture.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {indexOf,refreshGear} from '../web/equipment.js'
import {dist} from '../web/kits.js'
import {castAreas} from '../web/ground-aim.js'
import {skillPath} from '../web/movement-preview.js'
import {towerDanger} from '../web/tower-danger.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {inPosition} from '../web/bot-combat.js'
import {leapPlan} from '../web/leap-plan.js'
import {leapForecast} from '../web/leap-forecast.js'
import {requestSkill} from '../web/skill-buffer.js'
import {travel} from '../web/nav.js'
const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0,distance:6},south={x:0,y:1}
function duel(id,speed=0,direction=south,enemy=167){
  const g=new Match(hero(id),{leadAim:true,autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(enemy))
  const [u,v]=g.heroes,hidden=new Set()
  g.time=20
  Object.assign(u,{x:44,y:50,ranks:[1,1,1],level:4,nextShop:100})
  Object.assign(v,{x:50,y:50,hp:5000,max:5000,shield:0,nextShop:100,revealed:40})
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  const track=(e,pace,dir)=>e.observed={life:e.life,at:g.time,x:e.x,y:e.y,dx:dir.x,dy:dir.y,speed:pace}
  track(v,speed,direction)
  Object.assign(g.input,{shape:shape(u.hero,2),preview:east,castTarget:v})
  function preview(){
    const plan=leapPlan(g,hidden)
    return {plan,...leapForecast(g,plan,hidden)}
  }
  function cast(){
    return requestSkill(g,2,east,null,{skill:2,target:v,life:v.life})
  }
  function step(){
    g.tick(1/30)
    if(speed&&!(v.stun>g.time))travel(v,direction,speed/30)
  }
  return {g,u,v,hidden,preview,track,cast,step}
}

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
for(const id of [166,129]){
  const sword=id===166,name=hero(id).name
  test(name+' requires a target within six units for tap, drag, portrait and bot casts',()=>{
    const {g,u,v,cast,preview}=duel(id)
    const mana=u.mana
    assert.equal(shape(u.hero,2).reach,6)
    v.x+=.001
    assert.equal(inPosition(u,v,dist(u,v),2),false)
    assert.equal(g.resolveCast(u,2,null,v).error,'Out of range')
    assert.equal(g.cast(u,2),false)
    assert.equal(g.cast(u,2,east),false)
    assert.equal(cast(),false)
    assert.equal(u.mana,mana)
    assert.equal(u.cd[2],0)
    v.x=50
    assert.ok(inPosition(u,v,dist(u,v),2))
    for(const args of [[],[east],[null,v]])assert.equal(g.resolveCast(u,2,...args).target,v)
    const {plan}=preview()
    close(dist(u,plan.end),sword?5:5.5)
    assert.ok(cast())
    assert.ok(u.cd[2]>g.time)
    if(sword)assert.equal(u.excalibur.target,v)
    else assert.deepEqual(u.dianMotion.end,plan.end)
  })

  test(name+' shares landing, contact and damage with the actual moving cast across queue delays',()=>{
    for(const speed of [0,1,4])for(const wait of [0,6,12]){
      const {g,u,v,preview,cast,step}=duel(id,speed)
      u.x=45
      if(wait)u.shotReady=g.time+wait/30
      const {plan,hint,splash}=preview()
      const mark=splash.get(v),hit=sword||speed<2
      assert.equal(!!mark,hit)
      assert.equal(hint.startsWith('Likely miss'),!hit)
      assert.equal(plan.frames[0].n,wait+(sword?11:18))
      const path=skillPath(g)
      close(dist(path.end,plan.end),0)
      close(dist(castAreas(g,undefined,plan)[0].point,plan.center),0)
      assert.ok(cast())
      assert.equal(!!g.input.bufferedSkill,!!wait)
      let at
      for(let n=1;n<=plan.frames.at(-1).n;n++){
        step()
        if(n>wait)close(dist(u,path.steps[n-wait-1]??path.end),0)
        if(v.taken)at??=g.time
      }
      assert.equal(at,mark?.at)
      close(v.hp,mark?.remaining??5000)
    }
  })

  test(name+' samples Nimbus before each leap step and contact, even with walking prediction off',()=>{
    for(const lead of [false,true])for(const [age,wait] of [[0,0],[.65,0],[.4,6],[.65,12]]){
      const {g,u,v,preview,cast,step}=duel(id)
      g.settings.leadAim=lead
      v.recall=g.time+5
      lateFlight(v,g.time+.65-age)
      const before=structuredClone(v.nimbus)
      u.x=45
      if(wait)u.shotReady=g.time+wait/30
      const {plan,hint,splash,trails}=preview()
      const path=skillPath(g)
      assert.deepEqual(v.nimbus,before)
      if(wait===12){
        assert.equal(hint,'Out of range at release')
        assert.ok(!path&&!castAreas(g,undefined,plan))
        assert.ok(cast())
        for(let i=0;i<=wait;i++)step()
        assert.ok(u.cd[2]<=g.time&&!g.input.bufferedSkill)
        continue
      }
      const hit=splash.get(v)
      assert.equal(!!hit,sword||age===0)
      assert.equal(trails[0].inside,!!hit)
      assert.equal(hint.startsWith('Likely miss'),!hit)
      close(dist(castAreas(g,undefined,plan)[0].point,plan.center),0)
      assert.ok(cast())
      let at
      for(let n=1;n<=plan.frames.at(-1).n;n++){
        if(n===plan.frames[0].n)close(dist(v,trails[0].p),0)
        step()
        if(n>wait)close(dist(u,path.steps[n-wait-1]??path.end),0)
        if(v.taken)at??=g.time
      }
      assert.equal(at,hit?.at)
      close(v.hp,hit?.remaining??5000)
    }
  })

  test(name+' counts a visible Nimbus rider crossing the strike and ignores a rider already past it',()=>{
    for(const inside of [true,false]){
      const {g,hidden,preview,cast,step}=duel(id)
      g.settings.leadAim=false
      const w=g.makeHero(hero(167),1,1)
      Object.assign(w,{x:46,y:54,hp:5000,max:5000,shield:0,revealed:40,recall:g.time+5})
      g.heroes.push(w)
      g.units.push(w)
      const crossingAge=sword?.5:.2
      linearFlight(w,g.time+.65-(inside?crossingAge:.65))
      hidden.add(w)
      assert.ok(!preview().splash.has(w)&&!preview().trails.length)
      hidden.clear()
      const {plan,splash,hint,trails}=preview()
      assert.equal(hint.endsWith('+1 hero'),inside)
      assert.equal(trails.length,Number(inside))
      const hit=splash.get(w)
      if(inside)close(hit.at,g.time+(sword?11:19)/30)
      assert.ok(cast())
      let at
      for(let i=0;i<plan.frames.at(-1).n;i++){
        step()
        if(w.taken)at??=g.time
      }
      assert.equal(at,hit?.at)
      close(w.hp,hit?.remaining??5000)
    }
  })

  test(name+' respects guards, Shroud, shields and lethal damage without touching live defenses',()=>{
    for(const key of ['guard','shroud','shield','lethal','recall']){
      const {g,u,v,preview,cast,step}=duel(id)
      if(key==='guard')g.practice.guard.add(v)
      if(key==='shroud')v.shroud=21
      if(key==='shield')Object.assign(v,{shield:2000,shieldUntil:21})
      if(key==='lethal')v.hp=20
      if(key==='recall')v.recall=20.2
      const {hp,shield,shroud}=v,seed=g.seed,mana=u.mana
      const {splash,plan}=preview()
      const hit=splash.get(v)
      if(key==='lethal')assert.ok(hit.lethal)
      else assert.equal(hit.protection,{guard:'Immune',shroud:'Shroud',shield:'Shielded',recall:'Recall'}[key])
      assert.deepEqual([v.hp,v.shield,v.shroud,u.mana,g.seed],[hp,shield,shroud,mana,seed])
      assert.ok(cast())
      for(let i=0;i<plan.frames[0].n;i++)step()
      if(key==='recall')assert.equal(v.taken,0)
      else close(v.hp,hit.remaining)
    }
  })

  test(name+' never reranks a held target or uses unseen motion',()=>{
    const {g,u,v,preview,hidden}=duel(id,4)
    const first=preview()
    assert.equal(first.plan.target,v)
    assert.equal(first.trails.length,1)
    g.settings.leadAim=false
    assert.equal(preview().trails.length,0)
    close(preview().plan.center.y,50)
    g.settings.leadAim=true
    v.observed.at-=.3
    assert.equal(preview().trails.length,0)
    hidden.add(v)
    assert.ok(!preview().plan)
    hidden.clear()
    for(const [o,key,value] of [[g.input,'cancel',true],[g.input,'castError','Target lost'],
      [g,'replay',true],[g,'winner',1],[u,'mana',0],[u.cd,2,25],[u.ranks,2,0],[u,'hp',0],
      [v,'hp',0],[v,'invulnerable',21],[u,'shotReady',21]]){
      if(key==='mana'&&!u.hero.cost[2])continue
      const old=o[key]
      o[key]=value
      assert.ok(!preview().plan,key)
      o[key]=old
    }
  })

  test(name+' withdraws a landing when the marked target will leave reach during recovery',()=>{
    const {g,u,v,preview,step,cast}=duel(id,6,east)
    v.x=u.x+shape(u.hero,2).reach-.3
    v.observed.x=v.x
    u.shotReady=g.time+.3
    const {plan,hint}=preview(),mana=u.mana
    assert.ok(plan.out)
    assert.equal(hint,'Out of range at release')
    assert.ok(!castAreas(g,undefined,plan)&&!skillPath(g))
    assert.ok(cast())
    for(let n=0;n<10;n++)step()
    assert.equal(u.mana,mana)
    assert.equal(v.taken,0)
    assert.ok(!g.input.bufferedSkill)
  })
}

test('Fury accounts for control breaks before damage and preserves live Rage during the preview',()=>{
  const {g,u,v,cast,preview,step}=duel(129)
  Object.assign(u,{stun:21,silence:21,slow:21,campSlow:21,campStacks:2,rage:0,rageEnd:0})
  const {plan,splash}=preview()
  const damage=320+.9*((u.bonus?.attack||0)+6*(14+u.level))
  close(splash.get(v).remaining,v.hp-damage)
  assert.deepEqual([u.stun,u.silence,u.slow,u.campSlow,u.rage],[21,21,21,21,0])
  assert.equal(plan.frames[0].n,18)
  v.immune=21
  assert.ok(cast())
  for(let n=0;n<18;n++)step()
  close(v.taken,damage)
  assert.equal(u.rage,6)
})

test('the active axe can catch a second hero on its last tick and skips the next arrival',()=>{
  for(const [tick,inside] of [[23,true],[24,false]]){
    const {g,u,v,preview,cast,track,step}=duel(129)
    const w=g.makeHero(hero(166),1,1)
    Object.assign(w,{x:51,y:50-1.25-(tick-1)*.1,hp:5000,max:5000,shield:0,revealed:40})
    g.heroes.push(w)
    g.units.push(w)
    track(w,3,south)
    const {splash,hint}=preview()
    assert.equal(splash.has(w),inside)
    assert.equal(hint.endsWith('+1 hero'),inside)
    assert.equal(splash.get(v).at,20.6)
    if(inside)close(splash.get(w).at,20+tick/30)
    assert.ok(cast())
    for(let i=0;i<24;i++){step();travel(w,south,.1)}
    assert.equal(w.taken>0,inside)
    if(inside)close(w.hp,splash.get(w).remaining)
    assert.equal(u.rage,inside?2:1)
  }
})

test('the sword follows a runner into a second hero, whose health preview includes only the burn',()=>{
  const {g,u,v,preview,cast,step}=duel(166,4)
  const w=g.makeHero(hero(129),1,1)
  Object.assign(w,{x:50,y:54,hp:5000,max:5000,shield:0,revealed:40})
  g.heroes.push(w)
  g.units.push(w)
  v.holyMark={owner:u,until:21}
  const {splash}=preview()
  assert.equal(splash.size,2)
  assert.ok(splash.get(w).remaining>splash.get(v).remaining)
  assert.ok(cast())
  for(let i=0;i<11;i++)step()
  close(v.hp,splash.get(v).remaining)
  close(w.hp,splash.get(w).remaining)
  assert.ok(w.launchedUntil>g.time)
})

test('tower preview follows the projected sword landing and reverts when lead is off',()=>{
  const {g,u,preview,cast,step}=duel(166,6)
  const tower=g.defenses.find(d=>d.team!==u.team&&d.kind==='tower')
  Object.assign(tower,{x:49,y:53,range:1.8})
  const {plan}=preview()
  assert.equal(towerDanger(g)?.move.label,'In tower range')
  g.settings.leadAim=false
  assert.ok(!towerDanger(g)?.move)
  assert.ok(cast())
  for(let i=0;i<11;i++)step()
  close(dist(u,plan.end),0)
  assert.ok(dist(tower,u)<tower.range)
})

test('Dread restores weapon attack when Fury breaks control, including a queued launch after fear ends',()=>{
  for(const wait of [0,9]){
    const {g,u,v,preview,cast,step}=duel(129)
    Object.assign(u,{bag:[indexOf(1121)],dread:22,stun:20.2,fearUntil:20.2,slow:21,shotReady:20+wait/30})
    refreshGear(u)
    const suppressed=u.bonus.attack
    const {splash,plan}=preview()
    const power=320+.9*(suppressed+75+(wait?1:3)*18)
    close(v.hp-splash.get(v).remaining,power)
    assert.deepEqual([u.dread,u.slow,u.fearUntil,u.bonus.attack],[22,21,20.2,suppressed])
    assert.ok(cast())
    for(let n=0;n<plan.frames[0].n;n++)step()
    assert.equal(u.dread,0)
    assert.equal(u.bonus.attack,suppressed+75)
    close(v.taken,power)
  }
})

test('a queued leap starts at the interrupted charge position, including a control break',()=>{
  for(const id of [166,129]){
    const {g,u,v,preview,cast,step}=duel(id)
    if(id===166){
      v.x=55
      assert.ok(g.cast(u,0,east))
      assert.ok(u.chargeDash)
    }else{
      v.x=49
      Object.assign(u,{rush:23,empowered:24})
      g.attack(u,v)
      assert.ok(u.dianMotion?.cleaveTarget)
    }
    step()
    Object.assign(v,{x:u.x,y:u.y-4,observed:null})
    const stopped={x:u.x,y:u.y}
    u.stun=g.time+.1
    const {plan}=preview()
    const wait=id===166?3:1
    close(plan.start,g.time+wait/30)
    close(dist(plan.steps[0],stopped),0)
    assert.ok(cast())
    for(let j=0;j<wait;j++)step()
    assert.ok(!g.input.bufferedSkill)
    close(dist(id===166?u.excalibur.from:u.dianMotion.start,stopped),0)
    for(const p of plan.steps){
      step()
      close(dist(u,p),0)
    }
  }
})

function tempestDuel(id,reverse,lead,enemy=193){
  const match=duel(id,0,south,enemy),{g,u,v}=match
  Object.assign(u,{x:46,y:44})
  Object.assign(v,{x:52,y:44,ranks:[1,1,1]})
  g.settings.leadAim=lead
  if(reverse)g.heroes.reverse()
  return match
}

for(const id of [166,129]){
  const sword=id===166,name=hero(id).name
  test(name+' checks queued release after Blade Tempest moves, even on the first playable tick',()=>{
    for(const lead of [false,true]){
      const {g,u,v,preview,cast,step}=tempestDuel(id,false,lead)
      v.x=u.x+g.input.shape.reach-.2
      assert.ok(g.cast(v,1,east))
      for(let n=0;n<3;n++)step()
      u.shotReady=g.time+1/30
      assert.equal(preview().hint,'Out of range at release')
      assert.ok(cast())
      step()
      assert.ok(!g.input.bufferedSkill&&u.cd[2]<=g.time)
    }
  })

  test(name+' matches feet, landing and damage through both dash steps in either hero order',()=>{
    for(const lead of [false,true])for(const reverse of [false,true])for(const wait of sword?[0,3,4]:[0,3,12]){
      const {g,u,v,preview,cast,step,hidden}=tempestDuel(id,reverse,lead)
      u.x=49
      assert.ok(g.cast(v,1,south))
      if(wait===12)for(let i=0;i<3;i++)step()
      if(wait)u.shotReady=g.time+wait/30
      hidden.add(v)
      assert.ok(!preview().plan)
      hidden.clear()
      const initial=[v.x,v.y,v.hp,v.tempestDash,u.mana,g.seed]
      const {plan,splash,trails}=preview()
      const hit=splash.get(v)
      assert.equal(!!hit,sword||wait===12)
      assert.equal(trails[0].inside,!!hit)
      assert.deepEqual([v.x,v.y,v.hp,v.tempestDash,u.mana,g.seed],initial)
      assert.ok(cast())
      let at
      for(let n=1;n<=plan.frames.at(-1).n;n++){
        step()
        if(n>wait)close(dist(u,plan.steps[n-wait-1]??plan.end),0)
        if(v.taken)at??=g.time
      }
      assert.equal(at,hit?.at)
      close(v.hp,hit?.remaining??5000)
    }
  })

  test(name+' counts a visible Kaizer entering the splash on the contact tick',()=>{
    for(const reverse of [false,true]){
      const {g,u,preview,cast,step,hidden}=tempestDuel(id,false,false,167)
      const w=g.makeHero(hero(193),1,1)
      Object.assign(w,{x:52,y:sword?50.35:49.2,ranks:[1,1,1],hp:5000,max:5000,revealed:40,nextShop:100})
      g.heroes.push(w)
      g.units.push(w)
      if(reverse)g.heroes.reverse()
      assert.ok(g.cast(w,1,{x:0,y:-1}))
      if(sword)u.shotReady=g.time+3/30
      hidden.add(w)
      assert.ok(!preview().splash.has(w)&&!preview().trails.length)
      hidden.clear()
      const {plan,splash}=preview(),hit=splash.get(w)
      assert.equal(!!hit,!sword||reverse)
      assert.ok(cast())
      for(let n=1;n<=plan.frames[0].n;n++)step()
      close(w.hp,hit?.remaining??5000)
    }
  })
}

test('a Tempest launch interrupts Arthur before landing unless he resists or the dash is canceled',()=>{
  for(const guard of ['none','indomitable','stun']){
    const {g,u,v,preview,cast,step}=tempestDuel(166,false,true)
    u.x=47
    assert.ok(g.cast(v,1,south))
    for(let n=0;n<3;n++)step()
    if(guard==='indomitable')u.indomitable=g.time+1
    if(guard==='stun')v.stun=g.time+1
    u.shotReady=g.time+4/30
    const {plan,hint,splash}=preview()
    const interrupted=guard==='none'
    assert.equal(!!plan.interrupted,interrupted)
    if(interrupted){
      assert.equal(hint,'Kaizer interrupts Excalibur')
      assert.ok(!castAreas(g,undefined,plan)&&!skillPath(g))
    }
    assert.ok(cast())
    for(let n=1;n<=15;n++)step()
    close(v.hp,interrupted?5000:splash.get(v).remaining)
    close(dist(u,interrupted?plan.interrupted.point:plan.end),0)
  }
})

test('Excalibur accounts for steering while silenced, including retreat beyond the lock radius',()=>{
  for(const dir of [-1,1]){
    const {g,u,v,preview,cast,step}=duel(166)
    g.settings.leadAim=false
    Object.assign(u,{x:46,y:44,silence:g.time+.3})
    Object.assign(v,{x:51.8,y:44})
    g.input.move.x=dir
    const {plan,hint}=preview()
    assert.equal(!!plan.out,dir<0)
    assert.ok(cast())
    for(let i=0;i<9;i++)step()
    if(dir<0){
      assert.equal(hint,'Out of range at release')
      assert.ok(!g.input.bufferedSkill&&!u.excalibur&&u.cd[2]<=g.time)
    }else{
      assert.ok(u.excalibur)
      // Isolate the leap itself from the partial walk after touchdown.
      g.input.move.x=0
      for(const p of [...plan.steps,plan.end]){
        step()
        close(dist(u,p),0)
      }
    }
  }
})

test('turning into a Tempest launch before Excalibur releases stops Arthur at the contact step',()=>{
  for(const dir of [-1,1]){
    const {g,u,v,preview,cast,step}=tempestDuel(166,false,false)
    u.x=47
    v.y=46.5
    assert.ok(g.cast(v,1,{x:-1,y:0}))
    step()
    step()
    u.silence=g.time+.5
    g.input.move.y=dir
    const {plan,splash}=preview()
    assert.equal(!!plan.interrupted,dir>0)
    assert.ok(cast())
    for(let i=0;i<15;i++)step()
    assert.equal(!!u.excalibur,dir<0)
    if(dir>0){
      assert.ok(plan.interrupted.at<g.time)
      close(u.stun,plan.interrupted.at+1)
      close(dist(u,plan.interrupted.point),0)
    }else{
      g.input.move.y=0
      for(let i=0;i<11;i++)step()
      close(v.hp,splash.get(v).remaining)
    }
  }
})

for(const id of [166,129]){
  test(hero(id).name+' follows staff, charge and Thunderblaze across a held and queued leap',()=>{
    for(const enemy of [167,166,537])for(const reverse of [true,false])for(const wait of [0,4,8]){
      const {g,u,v,preview,cast,step,hidden}=tempestDuel(id,reverse,wait===4,enemy)
      u.x=48;v.x=51
      if(enemy===537)assert.ok(g.cast(v,0,south))
      else{
        const m=g.add(0,'minion',{x:v.x,y:v.y+5.5},5000,1,1)
        v[enemy===166?'charge':'empowered']=g.time+4
        g.attack(v,m)
        assert.ok(v.staffDash||v.chargeDash)
      }
      if(wait)u.shotReady=g.time+wait/30
      const {plan,splash,trails,hint}=preview()
      const hit=splash.get(v)
      assert.equal(trails[0].inside,!!hit)
      if(enemy===167&&!wait)assert.equal(!!hit,id===166)
      assert.ok(cast())
      if(wait){
        Object.assign(g.input,{preview:null,shape:null,castTarget:null})
        hidden.add(v)
        assert.ok(!preview().plan)
        hidden.clear()
        const queued=preview()
        assert.equal(queued.hint,hint)
        assert.deepEqual(skillPath(g),{end:plan.end,steps:plan.steps})
        assert.deepEqual(castAreas(g,undefined,queued.plan)[0].point,plan.center)
      }
      let at
      for(let n=1;n<=plan.frames.at(-1).n;n++){
        const shield=v.shield
        step()
        if(n>wait)close(dist(u,plan.steps[n-wait-1]??plan.end),0)
        if(v.taken||v.shield<shield)at??=g.time
      }
      assert.equal(at,hit?.at)
      close(v.hp,hit?.remaining??5000)
      if(wait)assert.ok(!preview().plan)
    }
  })
}

test('a marked leap keeps the launch warning while the staff lunge crosses reach',()=>{
  for(const id of [166,129])for(const stopped of [false,true]){
    const {g,u,v,preview,cast,step}=tempestDuel(id,false,false,167)
    v.x=u.x+g.input.shape.reach-.5
    v.empowered=g.time+4
    g.attack(v,g.add(0,'minion',{x:v.x+5.5,y:v.y},5000,1,1))
    assert.ok(v.staffDash)
    if(stopped)v.stun=g.time+.5
    u.shotReady=g.time+4/30
    assert.equal(!!preview().plan.out,!stopped)
    assert.ok(cast())
    Object.assign(g.input,{preview:null,shape:null,castTarget:null})
    const {plan,hint}=preview()
    if(!stopped){
      assert.equal(hint,'Out of range at release')
      assert.ok(!castAreas(g,undefined,plan))
    }
    for(let i=0;i<4;i++)step()
    assert.equal(u.cd[2]>g.time,stopped)
  }
})
