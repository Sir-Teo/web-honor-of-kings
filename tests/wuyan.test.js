import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {barAction} from '../web/bar-picker.js'
import {precisionHint} from '../web/precision.js'
import {swingGuide} from '../web/swing-preview.js'
import {attackTiming} from '../web/attack-timing.js'
import {targetMarker} from '../web/target-rings.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {spinSpeed} from '../web/wuyan.js'
import {projectSequence} from '../web/team-aid.js'
import {statusList} from '../web/status-list.js'
import {shape,areaLanding} from '../web/aim.js'
import {skillDetails} from '../web/skill-details.js'
import {warningClips} from '../web/assets/wuyan-warning.js'
import {warningFrame} from '../web/wuyan-warning.js'
import {particleFrame} from '../web/particle-frame.js'
import {dashGuide} from '../web/dash.js'
import {castAreas} from '../web/ground-aim.js'
import {requestSkill} from '../web/skill-buffer.js'
import {frameMotion} from '../web/frame-motion.js'
import {open} from '../web/nav.js'
import {castPose} from '../web/cast-motion.js'
import {playableClip} from '../web/models.js'

function scene(){
  const g=new Match(heroes.find(h=>h.id===117)),u=g.player,e=g.heroes[5]
  // Keep the dash corridor outside tower protection for base damage checks.
  g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3).hp=0
  g.wave=Infinity;g.bot=g.defend=()=>{};g.sample=()=>false
  Object.assign(u,{x:50,y:50,ranks:[6,6,3],level:15,bonus:{health:500,attack:100}})
  Object.assign(e,{x:52,y:50,hp:18000,max:18000})
  const frames=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,u,e,frames}
}

test('Hurricane Hammer rolls once for the hero and never petrifies nearby soldiers',()=>{
  const {g,u,e,frames}=scene()
  const m=g.add(1,'minion',{x:52,y:50},5000,0,1)
  let rolls=0
  g.sample=values=>{
    if(values[0]===true&&values[1]===false)rolls++
    return values[0]
  }
  assert.ok(g.cast(u,2))
  frames(24)
  assert.equal(m.hp,3600)
  assert.equal(e.hp,e.max-1400)
  assert.equal(rolls,1)
  assert.equal(e.stoneUntil,8.4)
  assert.equal(e.petrifiedUntil,1.15)
  assert.ok(!m.stoneUntil&&!m.petrifiedUntil)
})

test('Earth refills repeat across a long attack sequence, after shots on the boundary tick',()=>{
  const {g,u,e,frames}=scene()
  frames(1)
  assert.equal(u.earth,91/30)
  const hits=[{at:1},{at:91/30},{at:91/30,afterTurn:true},{at:181/30},
    {at:181/30,afterTurn:true},{at:361/30},{at:361/30,afterTurn:true}]
    .map(hit=>({u:e,pure:true,power:600,...hit}))
  const state=()=>[g.time,u.earth,u.shield,u.hp,g.seed]
  const before=state()
  const forecast=projectSequence(g,u,hits)
  assert.deepEqual(state(),before)
  assert.deepEqual(forecast.map(row=>row.hpLoss),[0,560,0,560,0,0,0])
  for(const [i,hit] of hits.entries()){
    const until=Math.round((hit.at-g.time)*30)
    let loss
    function strike(){
      const hp=u.hp
      g.hurt(e,u,hit.power,false,true)
      loss=hp-u.hp
    }
    if(hit.afterTurn)strike()
    else{
      g.later(e,until/30,strike)
      frames(until)
    }
    assert.equal(loss,forecast[i].hpLoss)
  }
})

test('the final spin shield still absorbs a shot but expires before a later monster swing on the same tick',()=>{
  const {g,u,e,frames}=scene()
  assert.ok(g.cast(u,2))
  frames(95)
  const hit={u:e,at:u.hurricane.end,pure:true,power:700}
  const events=projectSequence(g,u,[{...hit,afterTurn:true},hit])
  assert.deepEqual(events.map(row=>row.hpLoss),[0,60])
  const hp=u.hp
  g.later(e,1/30,()=>g.hurt(e,u,700,false,true))
  frames(1)
  assert.equal(u.hp,hp)
  assert.equal(u.shield,640)
  g.hurt(e,u,700,false,true)
  assert.equal(hp-u.hp,60)
})

test('Wuyan shows the two shield pools separately through absorption, refill and spin expiry',()=>{
  const {g,u,e,frames}=scene()
  const status=key=>statusList(g).find(s=>s.key===key)
  assert.ok(g.cast(u,2))
  frames(12)
  assert.equal(status('earth').label,'Earth shield 640')
  assert.deepEqual(status('hurricane').label,['Speed +25%','Spin shield 175'])
  assert.match(status('hurricane').detail,/1 of 4 stacks/)
  g.hurt(e,u,200,false,true)
  assert.equal(status('earth').label,'Earth shield 615 · 2.7s')
  assert.equal(status('hurricane').label[1],'Spin shield 0')
  frames(78)
  assert.equal(status('earth').timer,'0.03s')
  frames(1)
  assert.equal(status('earth').label,'Earth shield 640')
  assert.equal(status('hurricane').label[1],'Spin shield 525')
  frames(5)
  assert.equal(status('hurricane'),undefined)
  assert.equal(status('earth').label,'Earth shield 640')
})

test('Hurricane Hammer runs eight revolutions, caps four stacks and keeps the passive shield independent',()=>{
  const {g,u,e,frames}=scene()
  const outer=g.add(1,'minion',{x:53.5,y:50},15000,0,1)
  const outside=g.add(1,'minion',{x:53.501,y:50},15000,0,1)
  assert.ok(g.cast(u,2))
  assert.equal(shape(u.hero,2).inner,3)
  assert.equal(shape(u.hero,2).reach,3.5)
  assert.ok(skillDetails(u,2,0).includes('1050 at edge'))
  assert.equal(g.cooldown(u,2),30)
  assert.equal(spinSpeed(u),.2)
  frames(11)
  assert.equal(e.hp,e.max)
  assert.equal(u.shield,640)
  frames(1)
  assert.equal(u.shield,815)
  assert.equal(e.max-e.hp,700)
  assert.equal(outer.max-outer.hp,1050)
  g.hurt(e,u,200)
  assert.equal(u.spinBarrier,0)
  assert.equal(u.shield,615)
  frames(36)
  assert.equal(u.hurricane.count,4)
  assert.ok(Math.abs(spinSpeed(u)-.4)<1e-6)
  assert.equal(u.shield,1140)
  frames(45)
  assert.equal(u.shield,1165)
  frames(3)
  assert.equal(u.hurricane,null)
  assert.equal(u.shield,640)
  assert.equal(e.max-e.hp,5600)
  assert.equal(outer.max-outer.hp,8400)
  assert.equal(outside.hp,outside.max)
})

test('Shock and Awe resolves after the launch and follow-up windup and can be dodged',()=>{
  const {g,u,e,frames}=scene()
  const edge=g.add(1,'minion',{x:56,y:50},5000,0,2)
  const escape=g.add(1,'minion',{x:54,y:50},5000,0,2)
  e.x=52.5
  assert.ok(g.cast(u,1,{x:1,y:0,distance:4}))
  assert.equal(g.warnings[0].at,.726)
  assert.equal(u.busy,.924)
  assert.deepEqual(skillDetails(u,1,0),['1600 damage','2400 at center'])
  frames(21)
  assert.equal(e.hp,e.max)
  escape.y=56
  frames(1)
  assert.equal(e.max-e.hp,2400)
  assert.equal(edge.max-edge.hp,1600)
  assert.equal(escape.hp,escape.max)
  assert.equal(g.warnings.length,0)
})

test('short drags and cursor casts show both damage zones at the committed landing',()=>{
  for(const aim of [{x:1,y:0,fraction:.5},{x:1,y:0,distance:2},{x:1,y:0,distance:20}]){
    const {g,u,frames}=scene()
    const spec=shape(u.hero,1),point=areaLanding(u,spec,aim)
    assert.ok(g.cast(u,1,aim))
    const [{x,y,radius,inner}]=g.warnings
    assert.deepEqual({x,y},point)
    assert.deepEqual(point,{x:52.5,y:50})
    assert.deepEqual([radius,inner],[4,1.5])
    assert.deepEqual([radius,inner],[spec.width,spec.inner])
    const targets=[inner-.001,inner+.001,radius-.001,radius+.001].map(d=>
      g.add(1,'minion',{x:x+d,y},5000,0,2))
    u.x-=3
    frames(22)
    assert.deepEqual(targets.map(t=>t.max-t.hp),[2400,1600,1600,0])
  }
})

test('a death during windup removes only that hammer warning',()=>{
  const {g,u,e,frames}=scene()
  const other=g.warn(e,u,2,1)
  g.cast(u,1)
  assert.equal(g.warnings.length,2)
  g.hurt(e,u,1e6,false,true)
  assert.deepEqual(g.warnings,[other])
  frames(22)
  assert.equal(e.hp,e.max)
})

test('Storm and Stress advances over time and empowers one area hit with a cleansable slow',()=>{
  const {g,u,e,frames}=scene()
  e.x=56
  const neighbor=g.add(1,'minion',{x:57,y:50},4000,0,1)
  g.cast(u,0,{x:1,y:0})
  assert.equal(u.hammerDash.end,.264)
  assert.equal(u.hammer,4)
  frames(7)
  assert.ok(Math.abs(u.x-(50+3.5*7/30/.264))<1e-6)
  frames(1)
  assert.ok(Math.abs(u.x-53.5)<1e-6)
  assert.equal(u.hammerDash,null)
  g.attack(u,e)
  assert.equal(u.action,'Atk3')
  const ticks=Math.ceil((g.shots[0].meleeAt-g.time)*30)
  frames(ticks-1)
  assert.equal(e.hp,e.max)
  assert.equal(neighbor.hp,neighbor.max)
  frames(1)
  assert.equal(e.max-e.hp,u.atk+550)
  assert.equal(neighbor.max-neighbor.hp,550)
  assert.equal(u.hammer,0)
  assert.equal(e.hammerRate,.5)
  assert.ok(neighbor.hammerSlow>g.time)
  e.common='cleanse'
  assert.ok(g.useCommon(e))
  assert.equal(e.hammerSlow,0)
})

function dashTap(g,mode='basic',hover,direct){
  Object.assign(g.input,{attack:true,attackMode:mode,attackPressed:true,tapReleased:true,hover})
  g.tick(1/30,direct)
  Object.assign(g.input,{attack:false,attackMode:null,hover:null})
}

test('Storm and Stress queues only in the tap window, then uses the landing for the empowered strike',()=>{
  for(const source of ['button','hero','portrait','bar','direct']){
    const {g,u,e,frames}=scene()
    g.settings.tapHealthBars=true
    e.x=56.8
    const other=g.add(1,'minion',{x:56.5,y:50},4000,0,1)
    g.cast(u,0,{x:1,y:0})
    frames(2)
    assert.equal(g.canTapAttack(e),false)
    dashTap(g,'basic',e)
    assert.ok(!g.input.bufferedAttack)
    assert.equal(attackTiming(g)?.phase,'tap')
    assert.ok(g.canTapAttack(e))
    assert.match(barAction(g,e,true).text,/Queue/)
    g.input.precision={target:e}
    assert.match(precisionHint(g),/Release to queue/)
    g.input.precision=null
    assert.ok(e.x-u.x>g.attackReach())
    if(source==='portrait'||source==='bar'){
      assert.ok(g.tapHero(e,source))
      frames(1)
    }else{
      const direct=source==='direct'?{target:e,life:e.life,lock:g.input.lock}:null
      dashTap(g,source==='hero'?'hero':'basic',source==='direct'?other:e,direct)
    }
    assert.equal(g.input.bufferedAttack?.target,e,source)
    assert.equal(attackTiming(g)?.phase,'queued',source)
    const marker=targetMarker(g,g.lockedTarget())
    assert.equal(marker.target,e)
    assert.equal(marker.sweep.plan.kind,'hammer')
    assert.ok(marker.sweep.targets.includes(other))
    const [guide]=swingGuide(g,marker,x=>x)
    assert.equal(guide.name,'line')
    assert.ok(guide.point.x>53.5)
    assert.ok(Math.abs(marker.sweep.plan.origin.x-53.5)<1e-7)
    assert.ok(u.x<52)
    g.input.hover=other
    frames(3)
    assert.equal(u.attackAt,undefined)
    frames(1)
    assert.equal(u.action,'Atk3')
    assert.equal(u.lastStrike.target,e)
    assert.equal(u.attackAt,8/30)
    assert.equal(u.hammer,0)
    assert.ok(!g.input.bufferedAttack)
    while(g.time+1/30<marker.sweep.at-1e-8)frames(1)
    assert.equal(e.hp,e.max)
    frames(1)
    assert.equal(g.time,marker.sweep.at)
    assert.equal(e.max-e.hp,u.atk+550)
    assert.equal(other.max-other.hp,550)
    assert.ok(e.hammerSlow>g.time&&other.hammerSlow>g.time)
    frames(40)
    assert.equal(u.attackAt,8/30)
  }
})

test('a queued hammer tracks a wall slide and Last Hit ignores the saved hero lock',()=>{
  const {g,u,e,frames}=scene()
  Object.assign(u,{x:44,y:41})
  g.settings.advanced=true
  const dir={x:1,y:0}
  const {end}=dashGuide(g,u,0,dir,true)
  assert.ok(Math.abs(end.x-47.5)>.1)
  const m=g.add(1,'minion',{x:end.x-3.45,y:end.y},4000,0,1)
  Object.assign(e,{x:end.x,y:end.y+1})
  assert.ok(g.lockHero(e))
  assert.ok(g.cast(u,0,dir))
  frames(3)
  dashTap(g,'minion')
  assert.equal(attackTiming(g)?.owner,'minion')
  assert.equal(g.input.bufferedAttack?.target,m)
  assert.equal(g.lockedTarget(),e)
  const marker=targetMarker(g,e)
  assert.equal(marker.engagement.target,m)
  assert.ok(Math.abs(marker.sweep.plan.origin.x-end.x)<1e-7)
  frames(4)
  assert.equal(u.action,'Atk3')
  assert.equal(u.lastStrike.target,m)
  assert.equal(g.lockedTarget(),e)
})

test('a tower tap waits for prior recovery and leaves the empowered hammer available',()=>{
  const {g,u,frames}=scene()
  const tower=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
  Object.assign(tower,{x:56.8,y:50,hp:tower.max})
  g.settings.advanced=true
  u.next=.35
  g.cast(u,0,{x:1,y:0})
  frames(5)
  dashTap(g,'tower')
  assert.equal(attackTiming(g)?.owner,'tower')
  frames(4)
  assert.ok(!u.hammerDash&&!u.attackAt)
  assert.equal(g.input.bufferedAttack?.target,tower)
  frames(1)
  assert.equal(u.attackAt,11/30)
  assert.equal(u.lastStrike.target,tower)
  assert.equal(u.hammer,4)
  frames(7)
  assert.ok(tower.hp<tower.max)
})

test('a lost dash reservation cannot switch to another target or resume on re-entry',()=>{
  for(const reason of ['stun','life','range','concealed','skill','unlock','spin','cooldown']){
    const {g,u,e,frames}=scene()
    e.x=56.5
    if(reason==='spin')g.cast(u,2)
    g.cast(u,0,{x:1,y:0})
    if(reason==='cooldown')u.next=.9
    frames(reason==='spin'?8:3)
    if(reason==='unlock')g.lockHero(e)
    dashTap(g,'basic',e)
    const blocked=reason==='spin'||reason==='cooldown'
    assert.equal(!!g.input.bufferedAttack,!blocked,reason)
    if(reason==='stun')u.stun=g.time+.1
    if(reason==='life')e.life++
    if(reason==='range')e.x=58
    if(reason==='concealed')e.hiddenUntil=1
    if(reason==='skill')assert.ok(requestSkill(g,1,{x:1,y:0}))
    if(reason==='unlock')g.lockHero(null)
    frames(1)
    assert.ok(!g.input.bufferedAttack,reason)
    Object.assign(g.heroes[6],{x:54,y:50})
    Object.assign(e,{x:55,hiddenUntil:0})
    frames(12)
    assert.equal(u.attackAt,undefined,reason)
    assert.ok(u.hammer>g.time)
    if(reason==='skill')assert.ok(u.quake)
  }
})

test('Wuyan can dash during Hurricane Hammer without replacing the spin or attacking',()=>{
  const {g,u,e,frames}=scene()
  g.cast(u,2);frames(24)
  const spin=u.hurricane
  assert.equal(g.toggleRecall(u),false)
  assert.equal(g.cast(u,1),false)
  assert.ok(g.cast(u,0,{x:1,y:0}))
  frames(11)
  assert.ok(u.x<53.5)
  frames(1)
  assert.ok(Math.abs(u.x-53.5)<1e-6)
  assert.equal(u.hurricane,spin)
  g.attack(u,e)
  assert.equal(u.attackAt,undefined)
  assert.ok(u.hammer>g.time)
  g.hurt(e,u,1e6)
  assert.equal(u.hurricane,null)
  assert.equal(u.hammer,0)
})

test('the dash marker, 120 Hz display and actual wall slide agree with and without Hurricane Hammer',()=>{
  for(const spinning of [false,true]){
    const {g,u}=scene(),view=frameMotion(g)
    Object.assign(u,{x:44,y:41})
    if(spinning)assert.ok(g.cast(u,2))
    const aim={x:1,y:0}
    const {end}=dashGuide(g,u,0,aim,true)
    assert.ok(Math.abs(end.x-47.5)>.1)
    assert.ok(g.cast(u,0,aim))
    for(let i=0;i<(spinning?12:8);i++){
      view.capture()
      g.tick(1/30)
      const saved={x:u.x,y:u.y}
      for(let j=0;j<4;j++){
        view.prepare(j/120)
        const p=view.point(u)
        assert.ok(open(p.x,p.y))
        assert.deepEqual({x:u.x,y:u.y},saved)
      }
    }
    assert.ok(Math.hypot(u.x-end.x,u.y-end.y)<1e-6)
    assert.equal(u.hammerDash,null)
    if(spinning)assert.equal(u.castMotion,null)
  }
})

test('Shock and Awe keeps the same landing circle through a dash, a wall slide and an interrupted dash',()=>{
  for(const mode of ['straight','wall','interrupt']){
    const {g,u,frames}=scene()
    if(mode==='wall')Object.assign(u,{x:44,y:41})
    assert.ok(g.cast(u,0,{x:1,y:0}))
    frames(2)
    if(mode==='interrupt')u.stun=g.time+.12
    const aim={x:0,y:1}
    Object.assign(g.input,{shape:shape(u.hero,1),preview:aim})
    const center=castAreas(g)[0].point
    for(let n=0;n<3;n++){
      frames(1)
      const [outer,inner]=castAreas(g)
      for(const ring of [outer,inner])
        assert.ok(Math.hypot(ring.point.x-center.x,ring.point.y-center.y)<1e-6,mode)
    }
    g.input.preview=null
    assert.ok(requestSkill(g,1,aim))
    frames(3)
    assert.ok(Math.hypot(u.quake.center.x-center.x,u.quake.center.y-center.y)<1e-6,mode)
  }
})

test('a smart slam finds an enemy in reach of the landing point while the dash is still in progress',()=>{
  const {g,u,e,frames}=scene(),spec=shape(u.hero,1)
  g.settings.leadAim=g.settings.groupAim=true
  const dir={x:1,y:0}
  const {end}=dashGuide(g,u,0,dir,true)
  Object.assign(e,{x:end.x+2.4,y:end.y+1.55,revealed:10})
  assert.ok(g.cast(u,0,dir))
  const {target,v}=g.resolveCast(u,1)
  assert.ok(target===e)
  Object.assign(g.input,{shape:spec,preview:v})
  const center=castAreas(g)[0].point
  g.input.preview=null
  assert.ok(requestSkill(g,1))
  frames(8)
  assert.ok(Math.hypot(u.quake.center.x-center.x,u.quake.center.y-center.y)<1e-6)
})

test('the hammer follows the cast clock through recovery and yields to a subsequent slam',()=>{
  const {g,u,frames}=scene(),aim={x:1,y:0}
  const clips={}
  for(const name of ['Spell1','Spell2']){
    const raw=JSON.parse(readFileSync('web/assets/117-'+name.toLowerCase()+'.json'))
    clips[name]=playableClip(117,name,raw)
  }
  assert.ok(g.cast(u,0,aim))
  frames(10)
  const dash=castPose(u,{clips},'Idle',g.time)
  assert.equal(dash.name,'Spell1')
  assert.ok(Math.abs(dash.elapsed*30-10)<1e-6)
  assert.ok(g.cast(u,1,aim))
  frames(22)
  const slam=castPose(u,{clips},'Spell2',g.time)
  assert.ok(slam.elapsed*30>21&&slam.elapsed*30<22)
  frames(8)
  assert.equal(castPose(u,{clips},'Idle',g.time).name,'Spell2')
  g.input.move={x:-1,y:0}
  frames(2)
  assert.equal(castPose(u,{clips},'Run',g.time).base,'Run')
  frames(5)
  assert.equal(u.castMotion,null)
})

test('spinning bots make space, hold the outer band and dash to catch a fleeing hero',()=>{
  const {g,u,e}=scene()
  delete g.bot
  g.time=80
  g.cast(u,2)
  g.bot(u,.04)
  assert.ok(u.x<50)
  const x=u.x
  e.x=x+3.25
  g.bot(u,.04)
  assert.equal(u.x,x)
  assert.equal(u.hammerDash,undefined)
  e.x=x+6.75
  g.bot(u,.04)
  assert.equal(u.hammerDash.duration,.4)
  assert.ok(u.hurricane)
})

test('a spinning bot skips an otherwise valid dash when the landing is under an uncovered tower',()=>{
  const {g,u,e}=scene()
  delete g.bot
  const tower=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
  Object.assign(tower,{x:61,y:50,hp:tower.max})
  g.time=80
  e.x=56.75
  assert.ok(g.cast(u,2))
  g.bot(u,1/30)
  assert.ok(!u.hammerDash)
  assert.equal(u.cd[0],0)
})

test('Wuyan has eight drawable meshes with complete APK references',()=>{
  const load=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
  const parts=load('wuyan'),sources=load('sources')
  assert.equal(new Set(Object.values(parts).map(m=>m.name)).size,8)
  for(const key of ['dash','rim','warning','shock','ground','sweep','head','charge']){
    const {position,uv,index}=parts[key],count=position.length/3
    assert.equal(uv.length,2*count)
    assert.ok(position.every(Number.isFinite)&&uv.every(Number.isFinite))
    assert.ok(index.length>0&&index.length%3===0)
    assert.ok(index.every(i=>Number.isInteger(i)&&i>=0&&i<count))
    for(const type of ['prefab','Material','Mesh','Texture2D']){
      assert.match(sources['wuyan/'+key+'/'+type].sha256,/^[a-f0-9]{64}$/)
    }
  }
})

test('Storm and Stress fades a single shaded APK trail from gold to orange',()=>{
  const {dash}=JSON.parse(readFileSync('web/assets/wuyan.json'))
  const {layer,rgba,position}=dash
  assert.equal(rgba.length,position.length/3*4)
  assert.deepEqual(new Set(rgba.filter((v,i)=>i%4===3)),new Set([0,1]))
  assert.equal(layer.life,.3)
  const first=particleFrame(layer,0),mid=particleFrame(layer,.15)
  assert.equal(first.width,33)
  assert.deepEqual(first.rgb,[255,246,227])
  assert.deepEqual(particleFrame(layer,.2).rgb,[249,135,31])
  assert.equal(mid.alpha,first.alpha/2)
  assert.equal(particleFrame(layer,.3),undefined)
})

test('the hammer shell grows around the head as the glow flares then subsides',()=>{
  const {charge}=JSON.parse(readFileSync('web/assets/wuyan.json'))
  const {chuizi,glow_1:glow}=charge
  assert.equal(charge.position.length,232*3)
  assert.ok(Math.abs(charge.center[2]-1.182)<.001)
  assert.equal(chuizi.delay,.005)
  assert.equal(particleFrame(chuizi,0).width,0)
  assert.ok(particleFrame(chuizi,.032).width>1.12)
  const peak=particleFrame(glow,.15)
  assert.ok(peak.width>4.59&&peak.height>3.79)
  assert.ok(particleFrame(glow,.69).width<3)
  assert.ok(peak.rgb[0]>peak.rgb[1]&&peak.rgb[1]>peak.rgb[2])
})

test('the two warning controllers use their own 60 fps tint and fade curves',()=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  for(const [side,key] of [['ally','17fe50aae5e2c33d'],['enemy','e2f6810bb071fdab']]){
    const clip=warningClips[side]
    assert.equal(sources['wuyan/warning-'+side+'/clip'].key,key)
    assert.equal(sources[clip.file].match,'visual')
    assert.equal(clip.rate,60)
    for(const layer of [clip.rim,clip.fill]){
      assert.equal(layer.opacity.length,52)
      assert.equal(layer.opacity.at(-1),0)
    }
    const frame=t=>warningFrame(side==='enemy',t)
    assert.deepEqual(frame(1),{rim:0,fill:0})
    const mid=frame(40.5/60)
    assert.ok(Math.abs(mid.rim-(clip.rim.opacity[40]+clip.rim.opacity[41])/2)<1e-8)
  }
  assert.deepEqual(warningFrame(false,.2),{rim:.91804,fill:1})
  assert.deepEqual(warningFrame(true,.2),{rim:.528,fill:.172})
})
