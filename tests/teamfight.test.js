import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {disable} from '../web/rewards.js'
import {settleFights} from '../web/teamfight.js'
import {snapshot,restoreReport} from '../web/history.js'
import {combatReport} from '../web/announcements.js'
import {matchAwards,awardPanel} from '../web/awards.js'
import {teamGold} from '../web/economy.js'

function setup(){
  const g=new Match(heroes[0])
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  g.time=10
  for(const h of g.heroes)Object.assign(h,{x:50,y:50,shield:0})
  const [p,a,b,,,,x,y,z]=g.heroes
  const hit=(u,v,n)=>g.hurt(u,v,n,false,true,false,'Test')
  const kill=(u,v)=>hit(u,v,1e6)
  const finish=()=>{
    g.time+=5
    settleFights(g)
    return g.combatLog.flatMap(e=>e.teamAwards||[])
  }
  return {g,p,a,b,x,y,z,hit,kill,finish}
}

test('an opener, a damage dealer and a surviving tank earn their own rewards at the end of one fight',()=>{
  const {g,p,a,b,x,y,z,hit,kill}=setup()
  disable(g,p,x,11,'stun',{})
  hit(x,p,50);hit(y,a,50);hit(z,b,900)
  hit(a,z,100);hit(a,y,100)
  kill(a,x)
  const before=teamGold(g)
  g.time=14.95
  g.tick(1/30)
  assert.equal(g.teamAwardCount,undefined)
  g.tick(1/30)
  const awards=g.combatLog[0].teamAwards
  assert.deepEqual(awards.map(({id,kind,gold,share})=>[id,kind,gold,share]),[
    [p.hero.id,'initiation',60,undefined],[a.hero.id,'damage',120,100],[b.hero.id,'taken',120,90]
  ])
  assert.equal(g.teamAwardCount,3)
  assert.deepEqual(teamGold(g),[before[0]+300,before[1]])
  assert.equal(g.trend.at(-1)[1],before[0]+300)
  assert.equal(g.trend.at(-1)[0],g.time)
  assert.match(g.controlHighlight.text,/Key initiation.*60/)
  settleFights(g)
  assert.equal(g.teamAwardCount,3)
  g.winner=0
  const data=JSON.parse(JSON.stringify(snapshot(g)))
  const restored=restoreReport(data)
  assert.deepEqual(restored.combatLog[0].teamAwards,awards)
  assert.match(combatReport(restored,String),/Teamfight rewards.*Perfect damage taken · 90%.*120g/s)
  const panel={}
  awardPanel(panel,matchAwards(restored).get(restored.player),String)
  assert.match(panel.innerHTML,/Battle rewards.*Key initiation.*60g/s)
  for(const patch of [{gold:60},{at:9},{share:101},{kind:'wrong'},{id:x.hero.id}]){
    const copy=structuredClone(data)
    Object.assign(copy.combatLog[0].teamAwards[1],patch)
    assert.throws(()=>restoreReport(copy))
  }
})

test('share thresholds include the exact boundary and exclude overkill, shields and uncredited sides',()=>{
  for(const percent of [49,50,89,90]){
    const {g,p,a,b,x,y,z,hit,kill,finish}=setup()
    hit(x,p,100);hit(x,a,100);hit(x,b,100)
    x.hp=percent
    hit(b,y,Math.floor((100-percent)/2))
    hit(a,z,Math.ceil((100-percent)/2))
    kill(p,x)
    const awards=finish()
    assert.equal(awards.length,percent<50?0:1)
    if(awards.length){
      assert.equal(awards[0].share,percent)
      assert.equal(awards[0].id,p.hero.id)
      assert.equal(awards[0].gold,percent<90?60:120)
    }
    assert.equal(g.combatLog[0].payouts[0].gold,225)
  }
})

test('a failed engage, isolated duels, late control or dying before the fight ends cannot pay',()=>{
  for(const mode of ['shield','distant','expired','no kill','late','dead','unrelated']){
    const {g,p,a,b,x,y,z,hit,kill,finish}=setup()
    if(mode!=='late')disable(g,b,mode==='unrelated'?y:x,11,'stun',{})
    if(mode==='shield'){p.shield=300;p.shieldUntil=20}
    if(mode==='distant')Object.assign(p,{x:15,y:15})
    hit(x,p,50)
    if(mode==='expired'){g.time=16;settleFights(g)}
    hit(y,a,50);hit(z,b,900)
    hit(a,z,100);hit(a,y,100)
    if(mode==='late'){g.time+=1;disable(g,b,x,g.time+1,'stun',{})}
    if(mode!=='no kill')kill(a,x)
    if(mode==='dead'){kill(y,b);b.hp=b.max}
    const awards=finish()
    if(['shield','distant','expired','no kill'].includes(mode))assert.deepEqual(awards,[],mode)
    if(mode==='dead')assert.ok(!awards.some(r=>r.kind==='taken'&&r.id===b.hero.id))
    if(mode==='late'||mode==='unrelated')assert.ok(!awards.some(r=>r.kind==='initiation'))
  }
})

test('a second victim can confirm the opener without duplicating the first kill or losing the save',()=>{
  const {g,p,a,b,x,y,z,hit,kill}=setup()
  disable(g,p,y,11,'stun',{})
  hit(z,p,500);hit(z,a,100);hit(z,b,100)
  hit(a,z,50);kill(a,x);kill(a,y)
  g.winner=0
  settleFights(g)
  assert.equal(g.combatLog[0].teamAwards,undefined)
  const awards=g.combatLog[1].teamAwards
  assert.deepEqual(awards.map(r=>r.kind),['initiation','damage','taken'])
  assert.equal(awards.at(-1).gold,60)
  assert.equal(g.controlHighlight.text,'Teamfight highlights · +120 gold')
  assert.deepEqual(restoreReport(snapshot(g)).combatLog[1].teamAwards,awards)
})
