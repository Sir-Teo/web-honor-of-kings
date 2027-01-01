import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {snapshot,restoreReport} from '../web/history.js'
import {fightMetrics,fightStats} from '../web/fight-stats.js'
import {heroes,action} from '../web/heroes.js'
import {readFileSync} from 'node:fs'

for(const hero of heroes)test(hero.name+' actions, cooldowns and animation data',()=>{
  const g=new Match(hero),p=g.player,enemy=g.heroes[5]
  Object.assign(p,{x:50,y:50})
  Object.assign(enemy,{x:52,y:50})
  assert.equal(g.cast(p,2),false)
  p.level=4;p.points=3;g.autoUpgrade(p)
  for(const i of [0,1,2]){
    assert.ok(g.cast(p,i))
    assert.equal(g.cast(p,i),false)
    if(p.shotReady){
      const ticks=({109:[11,8],112:[3,6],118:[8,,8],142:[,6],152:[9,9,6],153:[,3],169:[,8,9],184:[,6],537:[,15]})[hero.id]?.[i]??9
      g.bot=()=>{};g.wave=Infinity
      for(let j=0;j<ticks-1;j++)g.tick(1/30)
      assert.ok(p.shotReady>g.time)
      if(i===1)assert.equal(g.cast(p,2),false)
      g.tick(1/30)
      assert.equal(p.shotReady,0)
    }
    if(p.hammerDash||p.quake||p.lightningDash||p.sweepDash||p.tempestDash||p.halberdSlash){
      assert.equal(g.cast(p,i+1),false)
      g.bot=()=>{};g.wave=Infinity
      for(let j=0;j<22;j++)g.tick(1/30)
      assert.ok(!p.hammerDash&&!p.quake&&!p.lightningDash&&!p.sweepDash&&!p.tempestDash&&!p.halberdSlash)
    }
    if(p.oak){
      assert.equal(g.cast(p,1),false)
      g.bot=()=>{};g.wave=Infinity
      for(let j=0;j<35;j++)g.tick(1/30)
      assert.equal(p.oak,null)
    }
    const clip=JSON.parse(readFileSync('web/assets/'+hero.id+'-'+action(hero,i).toLowerCase()+'.json'))
    const count=clip.tracks.reduce((n,[,k])=>n+(k==='quaternion'?4:3),0)
    assert.ok(clip.rows.length>1&&clip.rows.every(r=>r.length===count&&r.every(Number.isFinite)))
  }
})
test('one fully cleared lane exposes the crystal',()=>{
  const g=new Match(heroes[0]),p=g.player
  const [inner,middle,outer]=g.units.filter(u=>u.team&&u.kind==='tower'&&u.lane===1)
  g.hurt(p,inner,1e6)
  assert.equal(inner.hp,inner.max)
  g.hurt(p,outer,1e6)
  g.hurt(p,middle,1e6)
  assert.ok(g.locked(g.bases[1]))
  g.hurt(p,inner,1e6)
  g.hurt(p,g.bases[1],1e6)
  assert.equal(g.winner,0)
})
test('purchase and death preserve equipment and respawn',()=>{
  const g=new Match(heroes[0]),p=g.player
  assert.ok(g.buy(p,1));assert.ok(!g.buy(p,0))
  g.hurt(g.heroes[5],p,10000)
  assert.equal(p.hp,0)
  for(let i=0;i<242;i++)g.tick(1/30)
  assert.equal(p.hp,0)
  g.tick(1/30)
  assert.ok(p.hp>0)
  assert.deepEqual(p.bag,[1])
})
test('waves complete an unattended match',()=>{
  const g=new Match(heroes[0])
  for(let i=0;i<16*60*30&&g.winner===null;i++)g.tick(1/30)
  assert.notEqual(g.winner,null)
  assert.equal(g.bases[1-g.winner].hp,0)
  const saved=restoreReport(JSON.parse(JSON.stringify(snapshot(g))))
  for(const metric of fightMetrics){
    const sums=Array(g.heroes.length).fill(0)
    for(let start=0;start<=g.time;start+=15){
      const teams=fightStats(saved.heroes,metric,start,start+14)
      teams.flatMap(side=>side.rows).forEach(({value},i)=>sums[i]+=value)
    }
    assert.deepEqual(sums,g.heroes.map(u=>Math.floor(u[metric])))
  }
})

test('assists expire, count once and exclude shield damage and overkill',()=>{
  const g=new Match(heroes[0]),[a,b,c,,,v]=g.heroes
  v.shield=10
  g.hurt(a,v,10)
  g.hurt(b,v,10)
  g.time=9
  g.hurt(a,v,10)
  g.hurt(a,v,20)
  g.hurt(c,v,99999)
  assert.deepEqual([a.assists,b.assists,c.assists,c.kills],[1,0,0,1])
  assert.equal(a.damage,30)
  assert.equal(c.damage,v.max-40)
  assert.equal(v.attackers.size,0)
})
test('a tower finish credits the most recent hero attacker',()=>{
  const g=new Match(heroes[0]),[a,b,,,,v]=g.heroes
  g.hurt(a,v,20)
  g.time++
  g.hurt(b,v,20)
  g.hurt(g.units.find(u=>u.kind==='tower'&&!u.team),v,99999)
  assert.deepEqual([a.assists,b.kills,v.deaths],[1,1,1])
})

test('Wukong blocks a control spell and spends a mark on his leap attack',()=>{
  // Draft Xiao Qiao first so Angela is available for the opposing team.
  const pool=heroes.slice().sort((a,b)=>Number(b.id===106)-Number(a.id===106))
  const g=new Match(heroes.find(h=>h.id===167),{},null,pool),p=g.player
  const mage=g.heroes.find(u=>u.team&&u.hero.id===142)
  Object.assign(p,{x:50,y:50,level:4})
  p.points=3;g.autoUpgrade(p)
  mage.level=2;mage.points=1;g.autoUpgrade(mage)
  Object.assign(mage,{x:53,y:50})
  g.cast(p,0)
  g.cast(mage,1,{x:-1,y:0})
  g.bot=()=>{};g.wave=Infinity;g.tick(.36)
  assert.equal(p.hp,p.max)
  assert.equal(p.stun,0)
  assert.ok(p.shield>0)
  g.cast(p,2)
  g.tick(.166)
  assert.equal(mage.mark.left,3)
  g.time+=.4
  g.attack(p,mage)
  assert.equal(p.action,'Atk4_2')
  assert.equal(p.empowered,0)
  assert.equal(mage.mark.left,3)
  g.tick(.3)
  assert.equal(mage.mark.left,2)
  assert.ok(p.x>50)
})
