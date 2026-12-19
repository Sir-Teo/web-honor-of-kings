import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {riverPhase,riverTick} from '../web/river.js'
import {dangerGap} from '../web/river-attacks.js'
import {evadeSlam} from '../web/river-team.js'
import {monsterPose} from '../web/monster-motion.js'
import {statusList} from '../web/status-list.js'
import {adjustedDamage} from '../web/strikes.js'
import {defense} from '../web/mitigation.js'

function pit(index,dark=false,attack='special'){
  const g=new Match(heroes[0]),p=g.player,b=g.bosses[index]
  const tick=t=>{g.time=t;riverTick(g,b,0)}
  tick(dark?600:240)
  const start=g.time+4
  Object.assign(p,b.spawn,{x:b.x+3,hp:20000,max:20000})
  b.aggro=p
  if(attack)Object.assign(b,{slam:start+11,[attack]:start})
  tick(start)
  return {g,p,b,z:b.impact,tick,start}
}

test('sweep locks its facing and strikes either team and lane minions only in the front half',()=>{
  const {g,p,b,z,tick,start}=pit(0)
  assert.equal(z.kind,'sweep')
  assert.equal(z.first,start+.6)
  assert.equal(z.radius,6)
  const a=g.heroes.find(u=>u.team!==p.team),c=g.heroes.find(u=>u.team===p.team&&u!==p)
  Object.assign(a,{x:b.x,y:b.y+6})
  Object.assign(c,{x:b.x+6.01,y:b.y})
  const m=g.add(0,'minion',{x:b.x+6,y:b.y},3000,5,1)
  const before=a.hp
  p.x=b.x-.01
  assert.ok(dangerGap(p,z)>0)
  assert.equal(dangerGap(a,z),0)
  tick(z.first-.01)
  assert.equal(a.hp,before)
  tick(z.first)
  assert.ok(z.hit&&a.hp<before)
  assert.equal(a.stun,0)
  assert.equal(p.hp,p.max)
  assert.equal(c.hp,c.max)
  assert.equal(m.hp,m.max-2*b.atk)
  tick(z.first+.15)
  assert.equal(m.hp,m.max-2*b.atk)
  assert.ok(!a.pitSunder)
})

for(const dark of [false,true])test((dark?'Dark Tyrant':'Tyrant')+' samples each roar beat once, including re-entry and slow frames',()=>{
  const {p,b,z,tick,start}=pit(1,dark)
  const count=dark?6:5,step=3/count
  assert.equal(z.kind,'pulse')
  assert.equal(z.first,start+.5)
  assert.equal(z.radius,7.5)
  assert.equal(z.count,count)
  p.x=b.x+7.5
  tick(z.first)
  const hp=p.hp
  assert.ok(hp<p.max&&!p.stun)
  assert.equal(z.at,z.first+step)
  tick(z.first)
  p.x+=.01
  tick(z.at)
  assert.equal(p.hp,hp)
  assert.equal(z.index,2)
  p.x=b.x+3
  tick(z.first+3)
  assert.equal(z.index,count)
  assert.ok(z.hit&&p.hp<hp)
  assert.equal(z.last,z.first+3*(count-1)/count)
  assert.equal(!!p.pitSunder,dark)
  const after=p.hp
  tick(start+5)
  assert.equal(p.hp,after)
  assert.equal(b.next,start+5.5)
})

test('dark hits refresh both defense penalties together, independently of outgoing damage',()=>{
  const {g,p,b,z,tick,start}=pit(1,true)
  const armor=defense(p,start,false),resist=defense(p,start,true)
  tick(z.first)
  assert.equal(defense(p,g.time,false),armor*.8)
  assert.equal(defense(p,g.time,true),resist*.8)
  assert.equal(adjustedDamage(g,p,b,100),100)
  assert.equal(p.pitSunder,z.first+3)
  while(!z.hit)tick(z.at)
  const end=z.last+3
  assert.equal(p.pitSunder,end)
  const sunder=statusList(g).find(s=>s.key==='pitSunder')
  assert.ok(sunder.negative&&sunder.icon.endsWith('notify-tyrant-dark.png'))
  assert.equal(sunder.end,end)
  b.slam=start+4.5
  tick(b.slam)
  tick(b.impact.at)
  assert.equal(adjustedDamage(g,p,b,100),85)
  assert.ok(p.launchedUntil===g.time+1&&p.pitWeakness===g.time+3)
  assert.ok(statusList(g).find(s=>s.key==='pitWeakness').negative)
  tick(end)
  assert.equal(defense(p,end,false),armor)
  assert.equal(defense(p,end,true),resist)
  assert.equal(adjustedDamage(g,p,b,100),85)
  tick(p.pitWeakness)
  assert.equal(adjustedDamage(g,p,b,100),100)
  assert.ok(!statusList(g).some(s=>s.key.startsWith('pit')))
})

test('shields absorb the slam while immunity, tenacity and Purify resolve control and status',()=>{
  for(const key of ['shield','immune','invulnerable','indomitable']){
    const {g,p,z,tick}=pit(0,true,'slam')
    Object.assign(p,{[key]:10000,boots:1422,common:'cleanse',commonReady:0})
    const x=p.x
    tick(z.first)
    if(key==='immune'||key==='invulnerable'){
      assert.ok(!p.pitWeakness&&!p.launchedUntil)
      assert.equal(p.hp,p.max)
      continue
    }
    assert.equal(p.pitWeakness,g.time+3)
    if(key==='shield'){
      assert.ok(p.shield<10000&&p.hp===p.max)
      assert.equal(p.launchedUntil,g.time+.75)
      assert.ok(p.x>x)
    }else{
      assert.ok(p.hp<p.max&&!p.launchedUntil)
      assert.equal(p.x,x)
    }
    assert.ok(g.useCommon(p))
    assert.ok(!p.pitWeakness&&!p.launchedUntil)
  }
  const {g,p,z,tick}=pit(1,true)
  Object.assign(p,{common:'cleanse',commonReady:0})
  tick(z.first)
  assert.ok(p.pitSunder&&g.useCommon(p))
  tick(z.at)
  assert.ok(!p.pitSunder)
})

test('killing or replacing a boss stops its remaining beats',()=>{
  for(const phase of ['kill','upgrade','storm']){
    const {g,p,b,z,tick}=pit(1,phase==='storm')
    tick(z.first)
    const hp=p.hp
    if(phase==='kill'){
      g.hurt(p,b,1e6)
      tick(z.at)
    }else if(phase==='upgrade')tick(600)
    else{g.time=1200;riverPhase(g)}
    assert.equal(p.hp,hp)
    assert.equal(b.impact,null)
    assert.equal(z.index,1)
  }
})

test('new attacks follow the basic combo, and low HP bosses skip the next launch',()=>{
  for(const index of [0,1])for(const dark of [true,false]){
    const {b,g,start,tick}=pit(index,dark,null)
    assert.equal(b.next,start+2)
    let basic
    const hit=g.monsterHit.bind(g)
    g.monsterHit=(u,v,damage,name)=>{if(!name)basic=damage;return hit(u,v,damage,name)}
    tick(b.monsterStrike.at)
    assert.equal(basic,b.atk*(!index?1.2:dark?.8:1))
    for(let i=1;i<=50;i++)tick(start+i/10)
    const z=b.impact
    assert.equal(z.kind,index?'pulse':'sweep')
    b.hp=b.max/3
    for(let i=51;i<=115;i++)tick(start+i/10)
    assert.equal(b.impact,z)
    b.hp++
    tick(start+12)
    assert.equal(b.impact.kind,'slam')
  }
})

test('APK contact frames match the sweep and both ends of the sustained roar',()=>{
  for(const i of [0,1]){
    const {b,z}=pit(i)
    const name=i?'Spell2':'Spell1'
    const clip=JSON.parse(readFileSync('web/assets/'+b.buff+'-'+name.toLowerCase()+'.json'))
    const frame=t=>{
      const [action,age]=monsterPose(b,t,{[name]:clip},false)
      assert.equal(action,name)
      return Math.round(age*clip.rate)
    }
    assert.equal(frame(b.spellAt),0)
    assert.equal(frame(z.first),i?33:18)
    if(i)assert.equal(frame(z.first+3),108)
    assert.equal(frame(b.busy-.0001),clip.rows.length-1)
  }
})

test('a bot can step through the short back edge of the sweep',()=>{
  const {b,g,z,start}=pit(0),u=g.heroes[1]
  Object.assign(u,b.spawn,{x:b.x+.4,camp:b})
  for(let i=0;i<15;i++){
    g.time=start+i/30
    evadeSlam(g,u,1/30)
  }
  assert.ok(u.x<b.x&&dangerGap(u,z)>0)
})
