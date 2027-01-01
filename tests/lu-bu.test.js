import {castAreas} from '../web/ground-aim.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {healingForecast,startRecovery} from '../web/recovery.js'
import {healthSegments} from '../web/health.js'
import {statusList} from '../web/status-list.js'
import {projectIncoming} from '../web/team-aid.js'
import {heroes} from '../web/heroes.js'
import {readFileSync} from 'node:fs'
import {Vector3} from '../web/lib/three.module.min.js'
import {animate,instantiate} from '../web/models.js'
import {castPose} from '../web/cast-motion.js'
import {slashContact,slashPose,leapPose,leapMarkerHeight,landing,destination,soulActive,soulConversion} from '../web/lu-bu.js'
import {skillDetails,liveSkillRanks} from '../web/skill-details.js'
import {previewRanks} from '../web/skill-preview.js'
import {open} from '../web/nav.js'
import {shape} from '../web/aim.js'

const east={x:1,y:0,distance:5}
function setup(){
  const g=new Match(heroes.find(h=>h.id===123)),p=g.player,e=g.heroes[5]
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(p,{x:45,y:50,ranks:[6,6,3],level:15,bonus:{health:1000,attack:100}})
  Object.assign(e,{x:50,y:50,hp:20000,max:20000})
  const tick=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,p,e,tick}
}

test('Spell1 crosses the front of the model at contact, even when steering away',()=>{
  const read=name=>JSON.parse(readFileSync('web/assets/123'+name+'.json'))
  const {nodes,parts}=read(''),clip=read('-spell1')
  const body=instantiate(nodes,parts)
  body.clips={Spell1:clip}
  const mesh=body.children.find(m=>m.isSkinnedMesh)
  const {g,p,tick}=setup()
  p.x=50
  g.cast(p,0,east)
  g.input.move={x:-1,y:0}
  tick(19)
  const tip=frame=>{
    animate(body,clip,frame/clip.rate,false,true)
    body.updateMatrixWorld(true)
    return mesh.getVertexPosition(663,new Vector3()).applyMatrix4(mesh.matrixWorld)
  }
  const frame=Math.round(clip.rate*slashPose(slashContact))
  assert.equal(mesh.skeleton.bones[mesh.geometry.attributes.skinIndex.getX(663)].name,'Bip001 Prop1')
  assert.ok(tip(frame-1).z<0)
  const near=tip(frame),far=tip(frame+1)
  assert.ok(near.x>0&&near.z>3&&far.x<0&&far.z>2)
  tick(1)
  const pose=castPose(p,body,p.action,g.time)
  assert.equal(pose.yaw,Math.PI/2)
  assert.ok(Math.abs(pose.elapsed*clip.rate-frame)<.03)
  tick(6)
  assert.equal(castPose(p,body,p.action,g.time).base,'Run')
})

test('halberd sweep follows the APK event clock and scales from bonus attack and health',()=>{
  const {g,p,e,tick}=setup()
  assert.deepEqual(shape(p.hero,0),{kind:'sector',reach:5.25})
  const behind=g.add(1,'minion',{x:44,y:50},3000,1,1)
  p.hp=1000
  g.cast(p,0,east)
  assert.equal(g.cast(p,1),false)
  assert.equal(g.toggleRecall(p),false)
  assert.equal(p.busy,.966)
  tick(19)
  assert.equal(p.hp,1000)
  assert.equal(e.max,e.hp)
  assert.ok(!p.enchant&&!g.fx.some(f=>f.halberd==='slash'))
  tick(1)
  assert.equal(p.hp,1285)
  assert.equal(e.max-e.hp,1400)
  assert.equal(behind.hp,3000)
  assert.equal(p.enchant,g.time+8)
})

test('both forms of Impaling Thrust catch the 100-degree edges and stop at 5.25 units',()=>{
  for(const enchanted of [false,true]){
    const {g,p,tick}=setup()
    if(enchanted)p.enchant=9
    const add=(angle,r=4)=>g.add(1,'minion',{
      x:p.x+r*Math.cos(angle*Math.PI/180),y:p.y+r*Math.sin(angle*Math.PI/180)
    },3000,0,0)
    const units=[add(100),add(-100),add(100.1),add(-100.1),add(0,5.25),add(0,5.26)]
    g.cast(p,0,east)
    tick(20)
    assert.deepEqual(units.map(u=>u.hp<3000),[true,true,false,false,true,false])
    const hp=units.map(u=>u.hp)
    tick(10)
    assert.deepEqual(units.map(u=>u.hp),hp)
  }
})

test('Souleater resolves a rotated box immediately, including far corners beyond eight units',()=>{
  const {g,p}=setup()
  const v={x:.6,y:-.8}
  assert.deepEqual(shape(p.hero,1),{kind:'line',offset:.5,reach:7.5,width:3.5})
  const add=(forward,side)=>g.add(1,'minion',{
    x:p.x+v.x*forward-v.y*side,y:p.y+v.y*forward+v.x*side
  },3000,0,0)
  const units=[add(.49,0),add(.5,0),add(7.5,3.5),add(7.5,-3.5),add(7.51,0),add(4,3.51)]
  g.cast(p,1,v)
  assert.equal(p.busy,.3)
  assert.deepEqual(units.map(u=>u.hp),[3000,2765,2765,2765,3000,3000])
  assert.equal(p.shield,2310)
})

test('Flash shifts the sweep without turning its bearing or changing the skill cooldown',()=>{
  const {g,p,e,tick}=setup()
  const facing={x:0,y:1}
  Object.assign(e,{x:50,y:55})
  assert.ok(g.cast(p,0,facing))
  const ready=p.cd[0]
  tick(19)
  assert.ok(g.useCommon(p,east))
  assert.equal(p.x,49)
  assert.deepEqual(p.face,{x:1,y:0})
  tick(1)
  const effect=g.fx.find(f=>f.halberd==='slash')
  assert.deepEqual(effect.p,{x:49,y:50})
  assert.deepEqual(effect.end,facing)
  assert.equal(e.max-e.hp,1400)
  tick(8)
  assert.equal(e.max-e.hp,1400)
  assert.equal(p.cd[0],ready)
})

test('a moving slash can miss an escaping hero, lose enchantment and connect with a new target',()=>{
  const {g,p,e,tick}=setup()
  const arrived=g.add(1,'minion',{x:70,y:70},3000,1,1)
  p.enchant=7
  assert.ok(g.cast(p,0,east))
  g.input.move={x:1,y:0}
  tick(19)
  assert.ok(p.x>47&&p.enchant>g.time)
  e.x=p.x-1
  Object.assign(arrived,{x:p.x+5,y:p.y})
  tick(1)
  assert.equal(p.enchant,0)
  assert.equal(e.hp,e.max)
  assert.equal(arrived.hp,1600)
})

test('control does not cancel the committed sweep, but a defeat does',()=>{
  for(const fatal of [false,true]){
    const {g,p,e,tick}=setup()
    g.cast(p,0,east)
    tick(10)
    if(fatal)g.hurt(e,p,1e6,false,true)
    else p.stun=g.time+2
    tick(10)
    assert.equal(!!p.hp,!fatal)
    assert.equal(e.max-e.hp,fatal?0:1400)
    assert.equal(p.halberdSlash,null)
  }
})

test('Lu Bu previews use the planned or live build and apply current healing penalties',()=>{
  const {g,p,tick}=setup()
  const rows=previewRanks(p.hero,{},false)
  assert.deepEqual(rows[1][0].details,['100 damage','350 shield per soul','15% slow'])
  assert.deepEqual(rows[2][2].details,['1300 damage','+300 defenses','260 HP per hero'])
  assert.deepEqual(skillDetails(p,0,g.time),['1400 damage','285 HP per enchanted hit'])
  assert.deepEqual(skillDetails(p,1,g.time),['235 damage','770 shield per soul','30% slow'])
  assert.deepEqual(skillDetails(p,2,g.time),['1540 damage','+300 defenses','285 HP per hero'])
  p.hp=1000
  p.wounded=5
  assert.equal(liveSkillRanks(g,0).at(-1).details[1],'29 HP per enchanted hit')
  assert.equal(liveSkillRanks(g,2)[0].details[2],'16 HP per hero')
  g.cast(p,0,east)
  tick(20)
  assert.equal(p.hp,1028.5)
})

test('Souleater conversion follows shield damage and stops one second before expiry',()=>{
  const {g,p,e,tick}=setup()
  p.hp=1000
  g.cast(p,1,east)
  assert.equal(p.soulNext,1)
  assert.equal(soulActive(p,g.time),true)
  g.hurt(e,p,130,false,true)
  assert.deepEqual(soulConversion(p),{cost:160,heal:80})
  tick(31)
  assert.equal(p.shield,480)
  assert.equal(p.hp,1080)
  assert.equal(p.soulNext,2)
  tick(90)
  assert.equal(p.shield,202.5)
  assert.equal(p.soulNext,null)
  assert.equal(soulActive(p,g.time),true)
  tick(30)
  assert.equal(soulActive(p,g.time),false)
  assert.equal(p.hp,1218.75+98)
})

test('Souleater caps at three souls and cannot drain a replacement shield',()=>{
  const {g,p,e,tick}=setup()
  for(let i=0;i<4;i++)g.add(1,'minion',{x:46+i,y:50},3000,1,1)
  g.cast(p,1,east)
  assert.equal(e.max-e.hp,235)
  assert.equal(e.halberdRate,.3)
  assert.equal(p.shield,2310)
  assert.equal(g.cooldown(p,1),7)
  tick(31)
  assert.equal(p.shield,1732.5)
  p.shield=600;p.shieldUntil=8
  assert.equal(soulActive(p,g.time),false)
  tick(32)
  assert.equal(p.shield,600)
})

test('Tremble, Mortals moves during the flight, launches at 1.5s and hits once at 2.1s',()=>{
  const {g,p,e,tick}=setup()
  assert.equal(shape(p.hero,2).width,5.3)
  assert.ok(g.cast(p,2,east))
  g.input.move={x:-1,y:0}
  assert.equal(g.warnings[0].radius,5.3)
  tick(18)
  assert.equal(p.x,45)
  assert.equal(g.cast(p,0),false)
  assert.equal(g.toggleRecall(p),false)
  assert.equal(g.useCommon(p,east),false)
  tick(3)
  assert.ok(Math.abs(p.x-47.8)<1e-6)
  tick(23)
  assert.equal(p.x,50)
  assert.ok(p.indomitable>g.time&&!e.launchedUntil)
  tick(1)
  assert.equal(e.hp,e.max)
  assert.equal(e.launchedUntil,g.time+1)
  assert.equal(p.halberd,null)
  assert.equal(p.arena.defense,300)
  assert.equal(p.arena.until,6.5)
  assert.equal(p.busy,2.1)
  assert.ok(p.halberdSlash.sweep)
  assert.ok(!p.enchant)
  assert.equal(g.toggleRecall(p),false)
  assert.equal(g.cast(p,1),false)
  const before=p.hp
  g.hurt(e,p,300,true)
  assert.equal(before-p.hp,200)
  tick(9)
  assert.equal(p.x,50)
  g.input.move={x:0,y:0}
  tick(8)
  assert.equal(e.hp,e.max)
  tick(1)
  assert.equal(e.max-e.hp,1540)
  assert.equal(e.launchedUntil,2.5)
  assert.equal(p.halberdSlash,null)
  assert.equal(p.enchant,10.1)
  p.x=42
  assert.equal(g.hurt(e,p,300,true),300)
  e.x=57
  tick(2)
  assert.equal(e.max-e.hp,1540)
  tick(1)
  assert.equal(e.max-e.hp,1540+375)
  assert.equal(e.halberdRate,.6)
  e.x=50
  tick(3)
  assert.equal(e.max-e.hp,1540+375)
  tick(125)
  assert.ok(p.arena)
  tick(1)
  assert.equal(p.arena,null)
})

test('a post-landing Flash moves the sweep and its preview while the launch and arena stay put',()=>{
  const {g,p,e,tick}=setup()
  const other=g.heroes[6]
  e.x=46
  Object.assign(other,{x:59.25,y:50,hp:20000,max:20000})
  assert.ok(g.cast(p,2,east))
  tick(45)
  assert.ok(e.launchedUntil>g.time&&!other.launchedUntil)
  g.input.preview=east
  g.input.shape=shape(p.hero,3,'flash')
  const [mark]=castAreas(g)
  assert.equal(mark.name,'zone')
  assert.equal(mark.radius,5.3)
  assert.equal(mark.point.x,54)
  tick(17)
  assert.ok(g.useCommon(p,east))
  tick(1)
  assert.deepEqual(p.arena.center,{x:50,y:50})
  assert.equal(e.hp,e.max)
  assert.equal(other.max-other.hp,1540)
  assert.ok(!other.launchedUntil)
  assert.equal(g.fx.find(f=>f.halberd==='sweep').p.x,54)
  assert.equal(castAreas(g),undefined)
})

test('a step can extend the follow-up, and defeat after landing cancels it',()=>{
  for(const fatal of [true,false]){
    const {g,p,e,tick}=setup()
    e.x=56
    g.input.move={x:1,y:0}
    assert.ok(g.cast(p,2,east))
    tick(54)
    assert.ok(!e.launchedUntil)
    if(fatal)g.hurt(e,p,1e6,false,true)
    tick(10)
    assert.equal(e.max-e.hp,fatal?0:1540)
    assert.equal(!!p.arena,!fatal)
    assert.equal(p.halberdSlash,null)
  }
})

test('the landing point backs out of impassable terrain along the aim direction',()=>{
  const start={x:50,y:50}
  assert.ok(open(start.x,start.y))
  let blocked
  for(let x=43;x<=57;x++)for(let y=45;y<=55;y++)if(!open(x,y))blocked={x,y}
  assert.ok(blocked)
  const p=destination(start,blocked)
  assert.ok(open(p.x,p.y))
  assert.ok(Math.hypot(p.x-50,p.y-50)<=9)
})

test('enchanted attacks bypass physical immunity and heal only on a successful hit',()=>{
  const {g,p,e,tick}=setup()
  p.x=e.x-p.range
  p.hp=1000;p.enchant=8
  e.immune=8
  g.attack(p,e)
  tick(6)
  assert.equal(p.hp,1173)
  assert.equal(e.max-e.hp,p.atk)
  p.busy=p.next=0
  e.invulnerable=8
  g.attack(p,e)
  tick(6)
  assert.equal(p.hp,1173)
})

test('the leap dodge follows the APK root from crouch to landing without protecting the windup',()=>{
  const clip=JSON.parse(readFileSync('web/assets/123-spell3_1.json'))
  const {nodes}=JSON.parse(readFileSync('web/assets/123.json'))
  const root=clip.tracks.findIndex(([id,prop])=>nodes[id].name==='Bip001'&&prop==='position')
  assert.ok(root>=0)
  const height=1+clip.tracks.slice(0,root).reduce((n,[,key])=>n+(key==='quaternion'?4:3),0)
  const y=i=>clip.rows[i][height]
  assert.equal(clip.rate,30)
  assert.ok(y(15)>y(16)&&y(17)>y(16)&&y(32)>10)
  assert.ok(y(41)>2&&Math.abs(y(42)-y(0))<.1)
  for(let tick=0;tick<landing*120;tick++){
    const age=tick/120,frame=leapPose(age)*clip.rate,i=Math.floor(frame)
    const rootY=y(i)+(y(i+1)-y(i))*(frame-i)
    assert.ok(Math.abs(leapMarkerHeight(age)-Math.max(0,rootY-1)*.55*1.25)<.0004)
  }
  assert.equal(leapMarkerHeight(-1),0)
  assert.equal(leapMarkerHeight(landing),0)
  const {g,p,e,tick}=setup()
  assert.ok(g.cast(p,2,east))
  const damage=()=>{
    const hp=p.hp
    g.hurt(e,p,100,false,true)
    return hp-p.hp
  }
  tick(17)
  assert.equal(damage(),100)
  assert.ok(g.enemies(e,10).includes(p))
  tick(1)
  assert.equal(damage(),0)
  assert.equal(g.concealed(p,e.team),false)
  assert.equal(g.enemies(e,10).includes(p),false)
  tick(26)
  assert.equal(damage(),0)
  tick(1)
  assert.equal(damage(),100)
  assert.ok(g.enemies(e,10).includes(p))
})

test('taking off breaks tower focus, dodges released bolts and restarts the chain on landing',()=>{
  const {g,p,tick}=setup()
  const d=g.defenses.find(v=>v.kind==='tower'&&v.team===1)
  Object.assign(d,{x:43,y:50,focus:p,chain:4})
  assert.ok(g.cast(p,2,east))
  tick(17)
  g.attack(d,p)
  assert.equal(g.shots.at(-1).damage,d.atk*3)
  tick(1)
  assert.equal(g.shots.length,0)
  assert.equal(p.hp,p.max)
  assert.ok(!g.fx.some(f=>f.kind==='defenseImpact'))
  const defend=()=>Match.prototype.defend.call(g,d)
  defend()
  assert.equal(d.focus,null)
  assert.equal(d.chain,0)
  d.next=g.time
  defend()
  assert.ok(!d.focus)
  const minion=g.add(0,'minion',d,5000,1,1)
  defend()
  assert.equal(d.focus,minion)
  minion.hp=0
  tick(27)
  d.next=g.time
  defend()
  assert.equal(d.focus,p)
  assert.equal(g.shots.at(-1).damage,d.atk)
})

test('a leap drops locks and homing spells while ordinary damage immunity keeps the lock',()=>{
  const hero=heroes.find(h=>h.id===123)
  const g=new Match(heroes[0],{},null,heroes,null,undefined,null,hero)
  const [p,e]=g.heroes
  Object.assign(p,{x:48,y:50})
  Object.assign(e,{x:52,y:50})
  e.invulnerable=.1
  assert.ok(g.lockHero(e))
  assert.equal(g.lockedTarget(),e)
  assert.ok(g.cast(e,2,{x:-1,y:0,distance:3}))
  for(let i=0;i<17;i++)g.tick(1/30)
  assert.equal(g.lockedTarget(),e)
  g.dajiShots.push({u:p,target:e,life:e.life,x:44,y:50,impact(){assert.fail('dodge failed')}})
  g.tick(1/30)
  assert.equal(g.lockedTarget(),null)
  assert.equal(g.dajiShots.length,0)
  assert.equal(g.lockHero(e),false)
  assert.equal(g.attackTarget(12),null)
  assert.equal(g.preciseTarget({x:e.x-p.x,y:e.y-p.y}),null)
  for(let i=0;i<27;i++)g.tick(1/30)
  assert.ok(g.lockHero(e))
})

test('the Flash circle includes steering up to the sweep tick and follows the actual hit',()=>{
  for(const n of [45,56,62])for(const dx of [-1,0,1]){
    const {g,p,e,tick}=setup()
    e.x=dx>0?59.45:59.2
    assert.ok(g.cast(p,2,east))
    tick(n)
    const pose={x:p.x,y:p.y}
    Object.assign(g.input,{move:{x:dx,y:0},preview:east,shape:shape(p.hero,3,'flash')})
    const [zone]=castAreas(g)
    assert.equal(zone.radius,5.3)
    assert.deepEqual({x:p.x,y:p.y},pose)
    assert.equal(Math.sign(zone.point.x-54),n===62?0:dx)
    const inside=Math.hypot(e.x-zone.point.x,e.y-zone.point.y)<=zone.radius
    assert.ok(g.useCommon(p,east))
    assert.equal(p.x,54)
    g.input.preview=null
    const [live]=castAreas(g)
    assert.equal(live.point.x,zone.point.x)
    tick(63-n)
    const hit=g.fx.find(f=>f.halberd==='sweep').p
    assert.ok(Math.hypot(hit.x-zone.point.x,hit.y-zone.point.y)<1e-7)
    assert.equal(e.hp<e.max,inside)
    assert.deepEqual(p.arena.center,{x:50,y:50})
    assert.equal(castAreas(g),undefined)
  }
})

test('a displaced sweep updates on turns and yields to other gestures or defeat',()=>{
  const {g,p,e,tick}=setup()
  e.x=56
  assert.ok(g.cast(p,2,east))
  tick(45)
  assert.equal(castAreas(g),undefined)
  g.input.move=east
  const [first]=castAreas(g)
  assert.ok(first.point.x>50)
  tick(59-45)
  g.input.move={x:-1,y:0}
  const [second]=castAreas(g)
  assert.ok(second.point.x<p.x&&second.point.x<first.point.x)
  for(const flag of ['cancel','aiming','bufferedSkill','castError']){
    g.input[flag]=true
    assert.equal(castAreas(g),undefined,flag)
    g.input[flag]=null
  }
  tick(3)
  assert.ok(Math.abs(p.x-second.point.x)<1e-7)
  g.hurt(e,p,1e6,false,true)
  assert.equal(castAreas(g),undefined)
})

test('Souleater forecasts use the shield left by each hit and convert before a same-tick hit',()=>{
  for(const full of [true,false])for(const first of [0,130,770]){
    const {g,p,e,tick}=setup()
    p.hp=full?p.max:1000
    p.wounded=2
    assert.ok(g.cast(p,1,east))
    const hits=[{at:.5,u:e,power:first,pure:true},{at:1,u:e,power:100,pure:true},
      {at:2,u:e,power:500,pure:true}]
    const state=()=>[p.hp,p.shield,p.soulNext,g.healingOrder,g.queue.length,structuredClone(p.healPlans)]
    const before=state(),forecast=projectIncoming(g,p,hits)
    const plan=healingForecast(p,0,g)
    assert.equal(plan.rows[0].left,4)
    assert.equal(plan.rows[0].first,full?0:770/80)
    assert.equal(plan.rows[0].cost,770/4)
    const status=statusList(g).find(s=>s.key==='soulUntil')
    assert.deepEqual(status.label,['770 shield',full?'−193 shield in 1.0s':'+10 HP in 1.0s'])
    assert.equal(healthSegments(p,0,true,plan).pending,0)
    assert.deepEqual(state(),before)
    for(const [i,hit] of hits.entries()){
      tick(Math.round((hit.at-g.time)*30))
      g.hurt(e,p,hit.power,false,true)
      assert.equal(p.hp,forecast[i].hp)
    }
  }
})

test('Souleater absorbs a hit one tick before expiry but cannot absorb the next tick',()=>{
  for(const delay of [0,5,25]){
    const {g,p,e,tick}=setup()
    g.time=delay/30
    assert.ok(g.cast(p,1,east))
    const hp=p.hp
    assert.equal(p.soulUntil,(delay+123)/30)
    const hits=[122,123].map(frame=>({at:(delay+frame)/30,u:e,power:100,pure:true}))
    const forecast=projectIncoming(g,p,hits)
    assert.deepEqual(forecast.map(row=>row.hp),[hp,hp-100])
    tick(122)
    assert.equal(p.soulNext,null)
    assert.equal(p.shield,770*.75**4)
    g.hurt(e,p,100,false,true)
    assert.equal(p.hp,hp)
    tick(1)
    assert.equal(p.shield,0)
    g.hurt(e,p,100,false,true)
    assert.equal(p.hp,hp-100)
  }
})

test('Souleater keeps Recovery separate, expires without a fifth pulse and ignores a replacement shield',()=>{
  const {g,p,tick}=setup()
  p.hp=100
  assert.ok(g.cast(p,1,east))
  startRecovery(g,p,'recoverUntil')
  const plan=healingForecast(p,0,g)
  const other=plan.rows.find(r=>r.key==='recoverUntil')
  assert.ok(plan.hp>other.hp)
  assert.ok(Math.abs(healthSegments(p,0).pending-other.hp)<1e-8)
  tick(120)
  assert.ok(Math.abs(p.hp-100-plan.hp)<1e-8)
  assert.equal(p.soulNext,null)
  assert.equal(healingForecast(p,g.time,g),undefined)
  assert.equal(statusList(g).find(s=>s.key==='soulUntil').label[1],'Expires in 0.10s')
  tick(2)
  assert.ok(p.shield>0&&soulActive(p,g.time))
  tick(1)
  assert.equal(g.time,4.1)
  assert.equal(p.shield,0)
  assert.ok(!statusList(g).some(s=>s.key==='soulUntil'))
  const otherScene=setup()
  otherScene.p.hp=300
  assert.ok(otherScene.g.cast(otherScene.p,1,east))
  otherScene.p.shieldUntil=10
  assert.equal(healingForecast(otherScene.p,0,otherScene.g),undefined)
  assert.ok(!statusList(otherScene.g).some(s=>s.key==='soulUntil'))
})
