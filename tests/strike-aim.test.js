import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {rideNimbus} from '../web/wukong.js'
import {travel} from '../web/nav.js'
import {heroes} from '../web/heroes.js'
import {dist} from '../web/kits.js'
import {shape} from '../web/aim.js'
import {placeTargets} from '../web/practice.js'
import {combatAim} from '../web/bot-combat.js'
import {soulArea,soulShield,slashArea} from '../web/lu-bu.js'
import {clawArea} from '../web/mech-timing.js'
import {moonslash,sweepArea,ultimateShape} from '../web/ying-timing.js'
import {requestSkill} from '../web/skill-buffer.js'
import {coversStrike} from '../web/strike-shapes.js'
import {soulGuide} from '../web/thrust-aim.js'
import {strikeArea,strikePreview} from '../web/strike-aim.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0}
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' != '+y)
function scene(id,groupAim=true){
  const g=new Match(hero(id),{groupAim,portraits:true,target:'weak'},null,heroes,null,'Standard',null,hero(166))
  assert.ok(placeTargets(g,'arc'))
  const [u,a,b,c]=g.heroes
  const step=n=>{while(n-->0)g.tick(1/30)}
  const preview=(area,v)=>strikePreview(g,area,v,e=>g.concealed(e,u.team))
  return {g,u,a,b,c,preview,step}
}

for(const [id,slot,area,single,multi,tick] of [
  [123,0,slashArea,2,3,20],[123,1,soulArea,2,3,0],[114,1,clawArea,1,2,9],[538,0,moonslash,1,2,3]
]){
  test(hero(id).skills[slot][0]+' keeps the priority hero and hits exactly the highlighted group',()=>{
    for(const assist of [false,true]){
      const {g,u,a,step,preview}=scene(id,assist)
      assert.equal(strikeArea(u,shape(u.hero,slot)),area)
      const seed=g.seed
      const {v,target}=g.resolveCast(u,slot)
      assert.equal(target,a)
      const {targets,shield}=preview(area,v)
      assert.equal(targets.length,assist?multi:single)
      assert.ok(targets.includes(a))
      assert.equal(g.seed,seed)
      assert.ok(g.cast(u,slot))
      if(tick){
        step(tick-1)
        assert.ok(!g.practice.combo?.hits)
        step(1)
      }
      assert.deepEqual(new Set(g.practice.combo.targets.keys()),new Set(targets.map(e=>e.hero.id)))
      if(area===soulArea)assert.equal(u.shield,shield)
      if(area===clawArea||area===moonslash)assert.ok(targets.every(e=>e.stun>g.time))
      if(area===slashArea)assert.ok(u.enchant>g.time)
    }
  })
}

test('a queued Roaring Sun sweep measures from the landing and hits all three on return',()=>{
  const {g,u,a,step,preview}=scene(538)
  const spec=()=>strikeArea(u,ultimateShape(u,g.time))
  assert.ok(!spec())
  assert.ok(g.cast(u,2,{x:-1,y:0}))
  step(18)
  assert.ok(!spec(),'early spin')
  step(15)
  assert.equal(spec(),sweepArea)
  assert.ok(u.star.returning&&dist(u,a)>sweepArea.radius)
  const {v,target}=g.resolveCast(u,2)
  assert.equal(target,a)
  assert.equal(preview(sweepArea,v).targets.length,3)
  assert.ok(requestSkill(g,2))
  assert.ok(g.input.bufferedSkill)
  step(7)
  assert.equal(u.action,'Spell3_2')
  close(u.face.x,v.x)
  close(u.face.y,v.y)
  step(6)
  assert.equal(g.practice.combo.targets.size,3)
})

test('manual drag, portrait, hero lock and soldier priority preserve the requested heading',()=>{
  const {g,u,a,c}=scene(123)
  const resolve=(...args)=>g.resolveCast(u,1,...args)
  const direct=(v,e)=>close(v.x*(e.x-u.x)+v.y*(e.y-u.y),dist(u,e))
  assert.deepEqual(resolve(east).v,east)
  direct(resolve(null,c).v,c)
  assert.ok(g.lockHero(a))
  direct(resolve().v,a)
  g.input.lock=null
  g.settings.target='near'
  const m=g.add(1,'minion',{x:u.x+1,y:u.y},1000,0,0)
  assert.equal(resolve().target,m)
  direct(resolve().v,m)
  m.x=u.x+.2
  assert.equal(resolve().target,a,'Souleater cannot reach inside its half-unit gap')
  assert.equal(g.resolveCast(u,0).target,m)
})

test('a missing or protected target cannot change a tap or leak through the shield count',()=>{
  const {g,u,a,b,preview}=scene(123)
  for(const key of ['invulnerable','untargetableUntil','shroud','hiddenUntil']){
    b[key]=10
    const {aim,target,v}=g.resolveCast(u,1)
    assert.equal(target,a)
    assert.equal(aim,null,key)
    assert.equal(preview(soulArea,v).souls,2)
    assert.equal(b[key],10)
    b[key]=0
  }
  assert.equal(preview(soulArea,g.resolveCast(u,1).v).souls,3)
  // A manual forecast must still filter its own covered targets.
  b.shroud=3
  const v={x:Math.cos(-.52),y:Math.sin(-.52)}
  assert.equal(preview(soulArea,v).souls,2)
  assert.ok(g.cast(u,1,v))
  assert.equal(b.shroud,0)
  assert.equal(u.shield,soulShield(u,2))
})

test('Souleater turns toward a wave for a larger shield, ignores structures and caps at three souls',()=>{
  const {g,u,a,b,c,preview}=scene(123)
  Object.assign(a,{x:u.x+4,y:u.y})
  b.hp=c.hp=0
  const add=(x,y,kind='minion')=>g.add(1,kind,{x:u.x+x,y:u.y+y},5000,0,0)
  add(3,0,'tower')
  add(2,0,'base')
  assert.equal(preview(soulArea,east).souls,1)
  const first=add(1,4.5)
  add(1.5,4.5)
  add(2,4.5)
  u.bonus={health:1200}
  u.ranks[1]=3
  const {v}=g.resolveCast(u,1)
  const estimate=preview(soulArea,v)
  assert.equal(estimate.targets.length,4)
  assert.ok(estimate.targets.includes(first))
  assert.equal(estimate.souls,3)
  assert.equal(estimate.shield,3*(350+140+84))
  assert.ok(g.cast(u,1))
  assert.equal(u.shield,estimate.shield)
})

test('the far corners of a box and the seam behind the caster are legal routes to a second hit',()=>{
  const {g,u,a,b,c,preview}=scene(123)
  c.hp=0
  for(const sign of [1,-1]){
    Object.assign(a,{x:u.x+sign*5,y:u.y})
    Object.assign(b,{x:u.x+sign*8,y:u.y})
    const {v}=g.resolveCast(u,1)
    assert.ok(Math.abs(v.y)>.3)
    assert.equal(preview(soulArea,v).targets.length,2)
    b.x=u.x+sign*8.4
    assert.ok(!g.resolveCast(u,1).aim)
  }
})

test('Standard and Hard bots use group turns and keep a moving primary covered if it stops',()=>{
  for(const [id,slot,area] of [[123,0,slashArea],[123,1,soulArea],[114,1,clawArea],[538,0,moonslash]]){
    const {g,u,a}=scene(id,false)
    g.player=a
    const aim=()=>combatAim(g,u,a,slot,dist(u,a))
    g.difficulty='Easy'
    const basic=aim()
    g.difficulty='Standard'
    const assisted=aim()
    const count=v=>g.heroes.filter(e=>e.team!==u.team&&coversStrike(area,u,v,e)).length
    assert.ok(count(assisted)>count(basic))
    g.difficulty='Hard'
    assert.deepEqual(aim(),assisted)
    a.observed={x:a.x,y:a.y,dx:1,dy:0,at:g.time,life:a.life,speed:1}
    const heading=aim()
    assert.ok(coversStrike(area,u,heading,a))
    if(area!==soulArea){
      const delay=area===slashArea?.666:area===clawArea?.3:.1
      assert.ok(coversStrike(area,u,heading,{x:a.x+delay,y:a.y}))
    }
  }
})

test('a coincident enemy keeps the caster facing forward instead of collapsing both attack axes',()=>{
  for(const [id,slot] of [[123,0],[114,1],[538,0]]){
    const {g,u,a,b,c,step}=scene(id,false)
    u.face=east
    Object.assign(a,{x:u.x,y:u.y})
    Object.assign(b,{x:u.x-2,y:u.y})
    Object.assign(c,{x:u.x+2,y:u.y})
    const tap=g.resolveCast(u,slot)
    assert.equal(tap.target,a)
    assert.deepEqual(tap.v,east)
    assert.deepEqual(g.resolveCast(u,slot,{x:0,y:0}).v,east)
    assert.ok(g.cast(u,slot))
    step(22)
    assert.equal(b.hp,b.max)
    assert.ok(c.hp<c.max)
    assert.ok(a.hp<a.max)
  }
})

test('a distant enemy behind the claw cannot split a narrow three-hero aim window',()=>{
  const g=new Match(hero(114),{groupAim:true,target:'absolute'})
  const u=Object.assign(g.player,{x:50,y:50})
  const points=[[2.2365,3.4988],[-.9128,2.4583],[.3097,-.0953],[-.7876,-1.0598],[.8785,-2.828]]
  const rivals=g.heroes.slice(5)
  for(const [i,[x,y]] of points.entries()){
    Object.assign(rivals[i],{x:u.x+x,y:u.y+y,hp:500+100*i,revealed:30})
  }
  const {v,target}=g.resolveCast(u,1)
  assert.equal(target,rivals[0])
  const {targets}=strikePreview(g,clawArea,v,e=>g.concealed(e,0))
  assert.deepEqual(targets.map(e=>rivals.indexOf(e)),[0,1,2])
})

test('nearby corner grazes do not hide a stable third soul',()=>{
  const g=new Match(hero(123),{groupAim:true,target:'absolute'})
  const u=Object.assign(g.player,{x:50,y:50})
  const points=[[-.4155,.9054],[-7.7207,-2.6504],[-2.6828,5.2929],[2.303,7.8421],[2.419,7.7513]]
  const rivals=g.heroes.slice(5)
  for(const [i,[x,y]] of points.entries()){
    Object.assign(rivals[i],{x:u.x+x,y:u.y+y,hp:500+100*i,revealed:30})
  }
  const {v,target}=g.resolveCast(u,1)
  assert.equal(target,rivals[0])
  for(const turn of [-1,0,1]){
    const angle=Math.atan2(v.y,v.x)+turn*Math.PI/180
    const aim={x:Math.cos(angle),y:Math.sin(angle)}
    const plan=strikePreview(g,soulArea,aim,e=>g.concealed(e,0))
    assert.equal(plan.souls,3)
    assert.ok(plan.targets.includes(target))
  }
})

function closeFight(id,team=1,difficulty='Standard'){
  const g=new Match(hero(167),{leadAim:false,groupAim:false,autoAttack:false},null,heroes,null,difficulty)
  const index=team?5:1
  const u=Object.assign(g.heroes[index],g.makeHero(hero(id),team,index%5))
  const e=team?g.player:g.heroes[5]
  const slot=id===123?0:1,ticks=slot?9:20
  g.wave=Infinity
  g.time=30
  g.bot=g.defend=g.playerActions=()=>{}
  Object.assign(u,{x:50,y:48,ranks:[1,1,1],nextShop:99})
  Object.assign(e,{x:51.5,y:48,hp:5000,max:5000,revealed:99,nextShop:99})
  e.observed={x:e.x,y:e.y,dx:-1,dy:0,at:g.time,speed:9,life:e.life}
  const aim=()=>combatAim(g,u,e,slot,dist(u,e))
  return {g,u,e,aim,slot,ticks}
}

for(const [id,skill] of [[123,'Thrust'],[114,'Smash']]){
  test(skill+' bots keep a stop and a crossing covered in either movement order',()=>{
    for(const team of [0,1])for(const level of ['Easy','Standard','Hard'])for(const stop of [true,false]){
      const {g,u,e,aim,slot,ticks}=closeFight(id,team,level)
      const walk=()=>{if(!stop){travel(e,{x:-1,y:0},9/30);e.moving=true}}
      let dir
      g.bot=h=>{
        if(h===e)walk()
        if(h!==u||dir)return
        dir=aim()
        assert.ok(g.cast(u,slot,dir))
      }
      if(team)g.playerActions=walk
      for(let n=0;n<=ticks;n++)g.tick(1/30)
      const assisted=!team||level!=='Easy'
      assert.equal(e.hp<e.max,assisted||stop,JSON.stringify({team,level,stop}))
      if(!assisted)assert.equal(dir.x,1)
    }
  })

  test(skill+' bots follow visible Nimbus and ignore local controls, lost sight and stale tracks',()=>{
    const {g,u,e,aim,slot,ticks}=closeFight(id)
    e.observed.at-=.2
    assert.equal(aim().x,1)
    Object.assign(e,{x:52,y:46,recall:g.time+6})
    assert.ok(rideNimbus(e,g.time-(slot?.55:.2)))
    const v=aim()
    assert.ok(v.y>0)
    g.settings.leadAim=g.settings.groupAim=true
    g.input.move=east
    assert.deepEqual(aim(),v)
    g.input.move={x:0,y:0}
    const concealed=g.concealed
    g.concealed=h=>h===e
    assert.ok(aim().y<0)
    g.concealed=concealed
    assert.ok(g.cast(u,slot,v))
    for(let n=0;n<ticks;n++)g.tick(1/30)
    assert.ok(e.hp<e.max)
    assert.ok(!e.nimbus)
  })
}

function delayedSoul(y=4){
  const g=new Match(hero(123),{leadAim:false,autoAttack:false,groupAim:true,portraits:true,target:'weak'})
  const u=g.player,e=g.heroes[5]
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.time=30
  Object.assign(u,{x:46,y:44,ranks:[1,1,1],nextShop:99,silence:30.4})
  Object.assign(e,{x:51,y:44+y,hp:5000,max:5000,revealed:99,nextShop:99})
  g.input.move={x:0,y:1}
  const guide=(hidden=new Set())=>soulGuide(g,hidden)
  const step=n=>{while(n-->0)g.tick(1/30)}
  const hold=(aim,portrait)=>{
    const {v,target}=g.resolveCast(u,1,aim,portrait)
    Object.assign(g.input,{preview:v,shape:shape(u.hero,1),castTarget:target})
    return guide()
  }
  const queue=(aim,portrait)=>{
    assert.ok(requestSkill(g,1,aim,portrait))
    g.input.preview=g.input.shape=g.input.castTarget=null
  }
  return {g,u,e,guide,hold,queue,step}
}

test('Souleater follows the last completed step before release, through holds and reservations',()=>{
  for(const lead of [false,true])for(const y of [-3,4]){
    const {g,u,e,guide,hold,queue,step}=delayedSoul(y)
    g.settings.leadAim=lead
    const held=hold(east)
    assert.equal(held.label,y===4?'1 soul · 350 shield':'No soul target')
    assert.ok(held.origin.y>45)
    assert.equal(guide(new Set([e])).souls,0)
    assert.deepEqual([u.y,u.shield,e.hp],[44,0,5000])
    queue(east)
    step(6)
    const view=guide()
    assert.ok(view.queued)
    assert.equal(view.label,held.label)
    close(view.origin.y,held.origin.y)
    step(6)
    close(g.fx.find(f=>f.halberd==='soul').p.y,held.origin.y)
    assert.equal(u.shield,held.shield)
    assert.equal(e.max-e.hp,held.souls*100)
    assert.equal(guide(),undefined)
  }
})

test('Souleater taps, locks and portraits preserve the release bearing, including a group turn',()=>{
  for(const mode of ['tap','lock','portrait']){
    const {g,u,e,hold,guide,queue,step}=delayedSoul(0)
    Object.assign(g.heroes[6],{x:47,y:49.7,hp:5000,max:5000,revealed:99,nextShop:99})
    e.hp=2000
    const portrait=mode==='portrait'?e:null
    if(mode==='lock')assert.ok(g.lockHero(e))
    const held=hold(null,portrait)
    assert.equal(held.target,e)
    assert.equal(held.souls,mode==='tap'?2:1)
    queue(null,portrait)
    step(5)
    const queued=guide()
    close(queued.dir.x,held.dir.x)
    close(queued.dir.y,held.dir.y)
    step(7)
    const fx=g.fx.find(f=>f.halberd==='soul')
    close(fx.end.x,held.dir.x)
    close(fx.end.y,held.dir.y)
    assert.equal(u.shield,held.shield)
  }
})

test('Souleater checks a visible Tempest and Shroud at release even with walking lead disabled',()=>{
  for(const lead of [false,true])for(const leave of [false,true]){
    const {g,u,e,hold,guide,queue,step}=delayedSoul(0)
    g.settings.leadAim=lead
    g.input.move={x:0,y:0}
    Object.assign(e,g.makeHero(hero(193),1,0),{x:51,y:leave?46:49,ranks:[1,1,1],revealed:99,nextShop:99})
    assert.ok(g.cast(e,1,{x:0,y:leave?1:-1}))
    e.shroud=g.time+.2
    const held=hold(east)
    assert.equal(held.souls,leave?0:1)
    assert.equal(held.trails[0].inside,!leave)
    assert.equal(guide(new Set([e])).trails.length,0)
    assert.equal(e.shroud,30.2)
    queue(east)
    step(12)
    assert.equal(u.shield,held.shield)
    close(e.y,held.trails[0].p.y)
  }
})

test('Souleater does not count a consumed flick twice or retain a canceled or expired cast',()=>{
  const {g,u,hold,guide,queue,step}=delayedSoul(3.55)
  g.input.flick=g.input.move
  g.input.move={x:0,y:0}
  const held=hold(east)
  assert.ok(held.origin.y>44&&held.origin.y<44.2)
  queue(east)
  g.input.move=g.input.flick
  delete g.input.flick
  step(1)
  g.input.move={x:0,y:0}
  close(guide().origin.y,held.origin.y)
  g.input.cancel=true
  assert.equal(guide(),undefined)
  g.input.cancel=false
  u.silence=31
  assert.equal(guide(),undefined)
})

test('a queued Souleater cannot drain units defeated by Thrust or the sweep on its release tick',()=>{
  for(const sweep of [false,true])for(const shield of [0,500]){
    const {g,u,e,hold,guide,queue,step}=delayedSoul(0)
    u.silence=0
    g.input.move={x:0,y:0}
    Object.assign(e,{x:sweep?54:50,hp:200,shield,shieldUntil:33})
    const soldier=g.add(1,'minion',{x:sweep?53:49,y:44},100,0,0)
    assert.ok(g.cast(u,sweep?2:0,{...east,distance:4}))
    step(sweep?51:8)
    const held=hold(east)
    assert.equal(held.souls,shield?1:0)
    assert.ok(!held.targets.includes(soldier))
    assert.equal(e.shield,shield)
    queue(east)
    assert.equal(guide().shield,held.shield)
    step(12)
    assert.equal(u.shield,held.shield)
    assert.ok(!soldier.hp)
  }
})

test('Souleater samples airborne targets and distinguishes queue interruption from a protected landing',()=>{
  for(const age of [13,39])for(const immune of [true,false]){
    const {g,u,e,hold,guide,queue,step}=delayedSoul(0)
    u.silence=0
    g.input.move={x:0,y:0}
    Object.assign(e,g.makeHero(hero(123),1,0),
      {x:50,y:44,ranks:[1,1,1],hp:5000,max:5000,revealed:99,nextShop:99})
    assert.ok(g.cast(e,2,{x:-1,y:0,distance:1}))
    step(age)
    u.silence=g.time+.2
    if(immune)u.indomitable=33
    const held=hold(east)
    if(age===13)assert.equal(held.label,'Lu Bu dodges')
    else if(!immune)assert.equal(held.label,'Lu Bu interrupts Souleater')
    else assert.equal(held.souls,1)
    assert.equal(guide(new Set([e])).label,'No soul target')
    queue(east)
    assert.equal(guide().label,held.label)
    step(6)
    assert.equal(u.shield,held.shield)
    assert.equal(u.cd[1]>g.time,!held.interrupted)
  }
})
