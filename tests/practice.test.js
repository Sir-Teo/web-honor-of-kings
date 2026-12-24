import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {practiceCommand,practiceTeleport,comboDps} from '../web/practice.js'
import {indexOf,purchase} from '../web/equipment.js'
import {open} from '../web/nav.js'
import {recordMatch} from '../web/history.js'
import {maxRank} from '../web/skill-order.js'

function setup(pick=heroes[1],enemy=heroes[0]){
  const g=new Match(pick,{auto:false},null,heroes,null,'Standard',null,enemy)
  const [p,e]=g.heroes
  const advance=seconds=>{for(let i=0;i<seconds*30;i++)g.tick(1/30)}
  return {g,p,e,advance}
}

test('practice accepts all pairings including mirrors with legal ranks and two clear starting points',()=>{
  for(const pick of heroes)for(const enemy of heroes){

    const {g,p,e}=setup(pick,enemy)
    assert.deepEqual(g.heroes.map(u=>u.hero.id),[pick.id,enemy.id])
    assert.equal(p,g.player)
    for(const key of ['ranks','bag','cd','damageTo'])assert.notEqual(p[key],e[key])
    for(const h of [p,e]){
      assert.equal(h.level,4)
      assert.ok(open(h.x,h.y))
      assert.equal(h.lane,1)
      assert.equal(h.ranks[2],1)
      assert.equal(h.ranks.reduce((n,r)=>n+r,0),4)
      assert.equal(h.step,4)
    }
  }
})

test('training upgrades respect manual plans and recalculate health, mana and attack',()=>{
  const {g,p,e}=setup()
  const {max,atk,maxMana}=p
  practiceCommand(g,p,'level')
  assert.ok(p.max>max&&p.atk>atk&&p.maxMana>maxMana)
  assert.equal(p.level,5)
  for(let i=0;i<15;i++)practiceCommand(g,p,'level')
  practiceCommand(g,e,'max')
  for(const u of [p,e]){
    assert.equal(u.level,15)
    assert.equal(u.points,0)
    assert.deepEqual(u.ranks,[0,1,2].map(i=>maxRank(u.level,i)))
  }
})

test('no cooldown is independent per hero, preserves a live channel and can be switched off',()=>{
  const {g,p,e,advance}=setup()
  e.cd[0]=10
  p.commonReady=p.recoveryReady=25
  practiceCommand(g,p,'unlimited')
  assert.ok(g.cast(p,2))
  advance(.3)
  assert.ok(p.beam>g.time)
  assert.equal(g.canRecast(p,2),false)
  advance(.3)
  assert.ok(g.canRecast(p,2))
  assert.equal(p.cd[2],0)
  assert.equal(e.cd[0],10)
  assert.equal(p.mana,p.maxMana)
  assert.equal(p.commonReady+p.recoveryReady,0)
  assert.ok(g.cast(p,2))
  assert.equal(p.beam,0)
  practiceCommand(g,p,'unlimited')
  advance(.6)
  assert.ok(g.cast(p,0))
  advance(.2)
  assert.ok(p.cd[0]>g.time)
})

test('normal and manual revives bring a stationary practice target back within reach',()=>{
  const {g,p,e,advance}=setup()
  practiceCommand(g,e,'guard')
  g.hurt(p,e,1e6,false,true)
  assert.equal(e.hp,e.max)
  practiceCommand(g,e,'guard')
  const {x,y}=e
  for(const automatic of [true,false]){
    Object.assign(e,{x:35,y:64})
    g.hurt(p,e,1e6,false,true)
    assert.equal(e.hp,0)
    if(automatic)advance(Math.ceil(e.deadUntil-g.time)+1)
    else practiceCommand(g,e,'restore')
    assert.equal(e.hp,e.max)
    assert.deepEqual([e.x,e.y],[x,y])
  }
  assert.ok(Math.hypot(e.x-e.spawn.x,e.y-e.spawn.y)>30)
})

test('a single roaming hero can buy gear without a gold recipient, with enemy AI and waves independently switchable',()=>{
  const {g,p,e,advance}=setup()
  practiceCommand(g,p,'gold')
  assert.equal(p.gold,10300)
  assert.ok(purchase(p,indexOf(1714)))
  const enemy=[e.x,e.y]
  advance(12)
  assert.deepEqual([e.x,e.y],enemy)
  assert.ok(p.auraDefense>0)
  assert.ok(!g.units.some(u=>u.kind==='minion'))
  practiceCommand(g,p,'waves')
  advance(.2)
  assert.ok(g.units.some(u=>u.kind==='minion'))
  practiceCommand(g,p,'waves')
  assert.equal(g.wave,Infinity)
  practiceCommand(g,p,'ai')
  advance(2)
  assert.ok(e.damage||e.x!==enemy[0]||e.y!==enemy[1])
})

test('practice cannot grant proficiency, modify normal matches or accept commands after ending',()=>{
  const {g,p}=setup()
  g.winner=0
  recordMatch(g)
  assert.equal(g.proficiency,undefined)
  assert.equal(practiceCommand(g,p,'max'),false)
  const normal=new Match(heroes[0])
  assert.equal(normal.heroes.length,10)
  assert.equal(practiceCommand(normal,normal.player,'gold'),false)
  assert.equal(normal.player.gold,300)
  assert.equal(normal.player.level,1)
  assert.ok(Number.isFinite(normal.wave))
})

test('training map cancels recall and orders, keeps spell cooldown and lands beside a wall',()=>{
  const {g,p}=setup()
  p.common='sprint'
  p.commonReady=90
  p.recall=6
  p.route=[{x:30,y:70}]
  g.input.order={goal:{x:30,y:70}}
  assert.ok(practiceTeleport(g,25,75))
  assert.deepEqual([p.x,p.y,p.route,g.input.order,p.recall],[25,75,null,null,0])
  assert.equal(p.commonReady,90)
  assert.ok(g.fx.some(f=>f.portalArrival))
  assert.equal(open(5,5),false)
  assert.ok(practiceTeleport(g,5,5))
  assert.ok(open(p.x,p.y)&&Math.hypot(p.x-5,p.y-5)<=3)
})

test('training map never bypasses casts, death, crowd control or match restrictions',()=>{
  const {g,p}=setup()
  const {x,y}=p
  for(const [key,value] of Object.entries({hp:0,beam:1,stun:1,teleport:{},staffDash:{},nimbus:{},chargingAt:0})){
    const saved=p[key]
    p[key]=value
    assert.equal(practiceTeleport(g,25,75),false,key)
    p[key]=saved
  }
  for(const target of [[-1,20],[100,100],[NaN,10],[0,0]])assert.equal(practiceTeleport(g,...target),false)
  assert.deepEqual([p.x,p.y],[x,y])
  g.winner=1
  assert.equal(practiceTeleport(g,25,75),false)
  assert.equal(practiceTeleport(new Match(heroes[0]),25,75),false)
})

test('practice measures actual HP loss by type, ignoring incoming, minion and absorbed hits',()=>{
  const {g,p,e}=setup()
  e.shield=150
  g.hurt(p,e,100,false,true)
  g.hurt(e,p,100,false,true)
  const ally=g.add(0,'minion',p,200,30,1)
  g.hurt(ally,e,10,false,true)
  g.hurt(e,ally,50)
  assert.equal(g.practice.combo,null)
  g.hurt(p,e,140,false,true)
  assert.equal(g.practice.combo.total,100)
  assert.equal(comboDps(g.practice.combo),100)
  g.time=1
  g.hurt(p,e,120)
  g.time=2.5
  g.hurt(p,e,100,true)
  const c=g.practice.combo
  assert.deepEqual(c.split,p.damageTo[e.hero.id])
  assert.ok(c.split.every(n=>n>0))
  assert.equal(c.hits,3)
  assert.equal(c.total,p.damage)
  assert.equal(comboDps(c),Math.round(p.damage/2.5))
  g.time+=5
  g.hurt(p,e,1e6,false,true)
  assert.equal(g.practice.previous,c)
  assert.equal(g.practice.combo.hits,1)
  assert.ok(Math.abs(c.total+g.practice.combo.total-e.max)<1e-6)
  assert.equal(e.hp,0)
})

test('mirror combos split after revives, reset keeps scoreboard damage intact',()=>{
  const {g,p,e}=setup(heroes[1],heroes[1])
  g.hurt(p,e,1e6,false,true)
  const first=g.practice.combo
  practiceCommand(g,e,'restore')
  g.hurt(p,e,100,false,true)
  assert.equal(g.practice.previous,first)
  assert.equal(g.practice.combo.total,100)
  const damage=p.damage
  practiceCommand(g,p,'resetDamage')
  assert.equal(p.damage,damage)
  assert.equal(g.practice.combo,null)
  assert.equal(g.practice.previous,null)
})

test('placing the training opponent scouts only the chosen ground and keeps ordinary vision rules',()=>{
  const {g,p,e}=setup()
  const order=g.input.order={goal:{x:40,y:50}}
  g.scout(p,{x:10,y:80},5,45)
  const other=g.scouts[0]
  e.recall=4;e.route=[{x:55,y:55}];e.commonReady=99
  assert.ok(practiceTeleport(g,80,52,e,true))
  assert.deepEqual([e.x,e.y,e.route,e.recall,e.commonReady],[80,52,null,0,99])
  assert.deepEqual([p.x,p.y,g.input.order],[48,52,order])
  assert.equal(g.concealed(e,p.team),false)
  assert.equal(g.practice.zone.until,30)
  e.hiddenUntil=8
  assert.equal(g.concealed(e,p.team),true)
  e.hiddenUntil=0
  e.x-=10
  assert.equal(g.concealed(e,p.team),true)
  e.x+=10
  g.time=30
  assert.equal(g.concealed(e,p.team),true)
  assert.ok(practiceTeleport(g,78,52,e,true))
  assert.deepEqual(g.scouts,[other,g.practice.zone])
  assert.ok(practiceTeleport(g,82,52,e,false))
  assert.deepEqual(g.scouts,[other])
  assert.equal(g.concealed(e,p.team),true)
})

test('enemy placement cannot bypass movement locks or affect another mode',()=>{
  const {g,e}=setup()
  for(const u of [g.units[0],{...e}]){
    assert.equal(practiceTeleport(g,78,52,u,true),false)
  }
  e.stun=2
  assert.equal(practiceTeleport(g,78,52,e,true),false)
  assert.deepEqual([e.x,e.y,g.scouts.length],[52,48,0])
  const normal=new Match(heroes[0])
  assert.equal(practiceTeleport(normal,78,52,normal.heroes[5],true),false)
  assert.equal(normal.scouts.length,0)
})

test('Practice pays for Boots on the exact step and preserves income after large training grants',()=>{
  for(const hz of [15,30,60]){
    const {g,p}=setup()
    p.gold=247
    const boots=indexOf(1411)
    for(let i=1;i<hz;i++)g.tick(1/hz)
    assert.equal(purchase(p,boots),false)
    assert.ok(Math.abs(p.gold-(250-3/hz))<1e-8)
    g.tick(1/hz)
    assert.equal(p.gold,250)
    assert.ok(purchase(p,boots))
    assert.equal(p.gold,0)
    practiceCommand(g,p,'gold')
    practiceCommand(g,p,'gold')
    for(let i=0;i<hz;i++)g.tick(1/hz)
    assert.equal(p.gold,20003)
  }
})

test('action totals count empowered swings, criticals and mixed damage after shields and overkill',()=>{
  const {g,p,e}=setup(heroes[0],heroes[1])
  e.shield=120
  const shot={u:p,valiant:true}
  g.hurt(p,e,100,false,true,false,undefined,true,shot)
  assert.equal(g.practice.combo,null)
  g.hurt(p,e,200,false,true,false,undefined,true,shot)
  g.hurt(p,e,120,true,false,true,p.hero.skills[0][0])
  const swing=g.practice.combo.actions.get(p.hero.skills[0][0])
  assert.equal(swing.hits,2)
  assert.equal(swing.crits,1)
  assert.ok(swing.split[1]>0)
  assert.equal(swing.split[2],180)
  const hp=e.hp
  g.hurt(p,e,1e6,false,true,false,'Execute')
  const c=g.practice.combo
  assert.equal(c.actions.size,2)
  assert.equal(c.actions.get('Execute').total,hp)
  assert.equal(swing.total+hp,c.total)
  assert.equal(c.total,e.max)
})

test('practice keeps shield-only hits, partial hits and invincibility separate from combo damage',()=>{
  const {g,p,e}=setup()
  e.shield=250
  g.hurt(p,e,200,false,true,false,'Execute')
  assert.equal(g.practice.combo,null)
  const log=g.practice.recentHits
  assert.equal(log.length,1)
  assert.deepEqual(log[0].layers,{shield:200})
  assert.equal(log[0].hp,0)
  assert.ok(log[0].dealt)
  g.hurt(p,e,150,false,true)
  assert.equal(log[1].hp,100)
  assert.deepEqual(log[1].layers,{shield:50})
  assert.equal(g.practice.combo.hits,1)
  practiceCommand(g,p,'guard')
  g.hurt(e,p,100,false,true)
  assert.equal(log[2].result,'guard')
  assert.equal(log[2].dealt,false)
  assert.equal(log[2].from,e.hero.id)
  assert.equal(log[2].to,p.hero.id)
  assert.ok(!g.protectionLog?.length)
  assert.equal(p.damage,100)
  practiceCommand(g,p,'resetDamage')
  assert.equal(g.practice.recentHits.length,0)
  assert.equal(p.damage,100)
})

test('practice keeps only the last 30 visible hero contacts, independently of the float text setting',()=>{
  const {g,p,e}=setup()
  g.settings.numbers=false
  e.shield=600
  for(let i=1;i<=31;i++)g.hurt(p,e,i,false,true)
  const log=g.practice.recentHits
  assert.equal(log.length,30)
  assert.equal(log[0].layers.shield,2)
  assert.equal(log.at(-1).layers.shield,31)
  e.hiddenUntil=10
  assert.ok(g.concealed(e,p.team))
  g.hurt(p,e,32,false,true)
  g.hurt(e,p,40,false,true)
  g.hurt(p,g.add(1,'minion',p,500,10,1),45,false,true)
  assert.equal(log.at(-1).layers.shield,31)
  assert.equal(g.practice.combo,null)
})
