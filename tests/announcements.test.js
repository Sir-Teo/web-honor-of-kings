import {actorIcon,bannerFeed,objectiveBanner} from "../web/objective-banners.js"
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {notifyMotion as motion} from '../web/assets/notify-motion.js'

test('two-head battle tracks retain the visible samples of the 30 fps APK clips',()=>{
  assert.equal(motion.rate,30)
  assert.deepEqual([motion.width,motion.height,motion.diameter,motion.offset],[568,52,62,198])
  for(const track of Object.values(motion).filter(Array.isArray))assert.equal(track.length,61)
  assert.deepEqual(motion.alpha.slice(0,6),[0,.104,.352,.648,.896,1])
  assert.equal(motion.low[1],1)
  assert.equal(motion.alpha[55],.5)
  assert.equal(motion.alpha[60],0)
  assert.equal(motion.assists[5],.5)
  assert.equal(motion.assists[10],1)
  assert.deepEqual([motion.distance[7],motion.distance[13],motion.distance[60]],[60,0,40])
  assert.ok(motion.victim[58]<motion.killer[58])
  assert.equal(motion.slashAlpha.indexOf(1),18)
  assert.deepEqual(motion.slash.slice(18,24),[0,.17188,.55001,.92812,1.1,1])
})

function setup(){
  const g=new Match(heroes[0]),p=g.player,foes=g.heroes.slice(5)
  const kill=(u,v)=>{g.hurt(u,v,1e6);return g.combatLog.at(-1)}
  return {g,p,foes,kill}
}

test('Multi-kills use the match clock, take priority and snapshot assist credit',()=>{
  const {g,p,foes,kill}=setup()
  const ally=g.heroes[1]
  g.hurt(ally,foes[0],100)
  for(const [i,title] of ['First Blood','Double Kill','Triple Kill','Quadra Kill','Penta Kill'].entries()){
    g.time=i*10
    const e=kill(p,foes[i])
    assert.equal(e.title,title)
    assert.equal(e.killer,p.hero)
    assert.equal(e.victim,foes[i].hero)
    assert.deepEqual(e.assists,i?[]:[ally.hero])
  }
  assert.equal(ally.assists,1)
  assert.deepEqual(g.score,[5,0])
})
test('A slow streak triggers a spree and the next opponent can shut it down',()=>{
  const {g,p,foes,kill}=setup()
  for(const [i,title] of ['First Blood','Defeated','Killing Spree','Rampage'].entries()){
    g.time=i*11
    assert.equal(kill(p,foes[i]).title,title)
  }
  assert.equal(kill(foes[4],p).title,'Shut Down')
  assert.equal(p.streak,0)
  assert.equal(p.chainKills,0)
})
test('Unassisted monsters do not claim first blood and tower finishes use hero credit',()=>{
  const {g,p,foes,kill}=setup()
  const golem=g.camps[0]
  assert.equal(kill(golem,foes[0]).killer,undefined)
  assert.equal(g.firstBlood,false)
  g.hurt(p,foes[1],50)
  const e=kill(g.defenses.find(t=>!t.team),foes[1])
  assert.equal(e.title,'First Blood')
  assert.equal(e.killer,p.hero)
  assert.equal(p.kills,1)
})

test('an enemy tower and a boss share the banner in order while a hero kill has priority',()=>{
  const {g,p,foes,kill}=setup(),next=bannerFeed(g)
  const tower=g.defenses.find(u=>u.team&&u.tier===3&&u.lane===1)
  g.hurt(p,tower,1e6)
  assert.equal(next().title,'Enemy tower down')
  assert.match(next().detail,/Mid Lane · Outer tower/)
  g.time=.3
  const first=kill(p,foes[0])
  assert.equal(next(),first)
  g.objectives.push({name:'Dark Tyrant',by:foes[1].hero.name,time:.4,team:1})
  g.time=2.29
  assert.equal(next(),first)
  g.time=2.31
  const resumed=next()
  assert.equal(resumed.icon,'notify-tower-red')
  assert.equal(resumed.at,g.time)
  g.time=4.3
  assert.equal(next(),resumed)
  g.time=4.32
  const boss=next()
  assert.equal(boss.icon,'notify-tyrant-dark')
  assert.equal(boss.at,g.time)
  assert.match(next().detail,/Red .*Reign/)
  g.time=8.5
  assert.equal(next(),undefined)
})

test('a fight clears stale calls and never repeats a tower already displayed',()=>{
  const {g,p,foes,kill}=setup(),next=bannerFeed(g)
  const tower=g.defenses.find(u=>!u.team&&u.tier===3&&u.lane===0)
  g.hurt(foes[0],tower,1e6)
  assert.equal(next().title,'Allied tower lost')
  g.time=1
  kill(p,foes[0])
  assert.equal(next().title,'First Blood')
  g.time=3.7
  assert.equal(next(),undefined)
  g.objectives.push({name:'Tempest Dragon',time:4,team:0,by:p.hero.name})
  for(let i=1;i<=3;i++){
    g.time=2+2*i
    assert.equal(kill(p,foes[i]),next())
  }
  g.time=11
  assert.equal(next(),undefined)
})

test('executions name the actual attacker in the banner and recap',()=>{
  for(const [kind,by,icon] of [
    ['base','Crystal','notify-crystal-red'],['tower','Tower','notify-tower-red'],
    ['soldier','Minions','notify-soldier-red'],['siege','Siege minion','notify-cannon-red'],
    ['vanguard','Vanguard','notify-vanguard']
  ]){
    const {g,p,kill}=setup()
    const source=g.defenses.find(d=>d.team===1&&d.kind===kind)||
      Object.assign(g.add(1,'minion',p,500,50,6),{siege:kind!=='soldier',vanguard:kind==='vanguard'})
    const event=kill(source,p)
    assert.equal(event.title,'Executed')
    assert.equal(event.by,by)
    assert.equal(event.recap.hits.at(-1).source,by)
    assert.equal(actorIcon(event.by,event.team),icon)
  }
})

test('objective portraits use the destroyed team for towers and the actual boss form',()=>{
  const {g}=setup()
  const tower=g.defenses.find(d=>!d.team&&d.tier===3)
  const siege=Object.assign(g.add(1,'minion',tower,500,50,6),{siege:true})
  g.hurt(siege,tower,1e6)
  const event=objectiveBanner(g.objectives.at(-1))
  assert.equal(event.by,'Siege minion')
  assert.equal(event.icon,'notify-tower-blue')
  for(const [name,id] of [['Overlord','overlord'],['Shadow Overlord','overlord-dark'],
    ['Tyrant','tyrant'],['Dark Tyrant','tyrant-dark'],['Tempest Dragon','storm'],['Shadow Vanguard','vanguard']]){
    assert.equal(objectiveBanner({name,team:0,lane:1}).icon,'notify-'+id)
  }
})
