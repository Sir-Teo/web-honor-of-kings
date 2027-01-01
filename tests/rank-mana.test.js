import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {heroSkillStats} from '../web/assets/hero-skill-stats.js'
import {timeReduction} from '../web/sun-bin.js'
import {skillCost,manaHint} from '../web/skill-mana.js'
import {requestSkill,skillDelay} from '../web/skill-buffer.js'
import {skillReport} from '../web/skill-report.js'
import {liveSkillRanks,skillSummary,upgradeSummary} from '../web/skill-details.js'
import {rankComparison} from '../web/upgrade-preview.js'
import {previewRanks,rankInfo,reportSkills} from '../web/skill-preview.js'

const aim={x:1,y:0}
const pick=id=>heroes.find(h=>h.id===id)
const prices=[
  [142,1,60,10],[169,2,130,15],[174,1,80,10],[174,2,100,10],[106,1,70,10],
  [109,2,120,15],[152,1,60,5],[112,1,70,5],[114,0,50,5],[114,2,100,20],
  [153,1,60,5],[129,0,50,5],[118,2,100,15],[193,2,120,10],[110,1,40,5]
]

test('all 15 scaling abilities spend the displayed MP at every rank and reject fractional shortages',()=>{
  for(const [id,i,base,step] of prices){
    const hero=pick(id),rows=previewRanks(hero,{})[i]
    const count=i===2?3:6
    assert.equal(rows.length,count)
    for(let rank=1;rank<=count;rank++){
      const g=new Match(hero,{autoAttack:false}),u=g.player
      Object.assign(u,{x:50,y:50,level:15,ranks:[6,6,3]})
      u.ranks[i]=rank
      Object.assign(g.heroes[5],{x:53,y:50})
      const expected=base+(rank-1)*step,label=hero.skills[i][0]+' '+rank
      assert.equal(skillCost(u,i),expected,label)
      assert.equal(rows[rank-1].cost,expected,label)
      assert.ok(rankInfo(hero,i,rows[rank-1]).endsWith(expected+' MP'),label)
      assert.equal(reportSkills(u).skills[i].rows[rank-1].cost,expected,label)
      assert.equal(liveSkillRanks(g,i)[rank-1].cost,expected,label)
      u.mana=expected-.01
      assert.equal(manaHint(u,i),'Need 1 more MP',label)
      assert.equal(skillReport(g,'qer'[i]).state,'Low MP',label)
      assert.ok(skillSummary(g,i).includes(expected+' MP · Need 1 more MP'),label)
      assert.equal(g.cast(u,i,aim),false,label)
      assert.equal(u.mana,expected-.01,label)
      assert.equal(u.cd[i],0,label)
      u.mana=expected
      assert.equal(g.cast(u,i,aim),true,label)
      assert.equal(u.mana,0,label)
      assert.ok(u.cd[i]>0,label)
    }
  }
})

test('the hero table supplies all slots, including Luban and Gao’s different skill order',()=>{
  const table=heroSkillStats.heroes
  assert.equal(Object.keys(table).length,heroes.length)
  assert.deepEqual(table[112].map(x=>x.skill),[11210,11230,11220])
  assert.deepEqual(table[153].map(x=>x.skill),[15310,15320,15331,15330])
  for(const hero of heroes){
    const g=new Match(hero),u=g.player
    u.haste=1
    for(let i=0;i<3;i++){
      const row=table[hero.id][i]
      if(!prices.some(([id,slot])=>id===hero.id&&slot===i))assert.equal(row.increase,0)
      for(const rank of [1,i===2?3:6]){
        u.ranks[i]=rank
        const base=(row.cooldown+row.change*(rank-1))/1000
        assert.ok(Math.abs(g.cooldown(u,i)-base*(1-timeReduction(u)))<1e-8,hero.name)
      }
    }
  }
  const g=new Match(pick(123))
  for(const rank of [1,2,3]){
    g.player.ranks[2]=rank
    assert.equal(g.cooldown(g.player,2),50)
  }
})

test('upgrading during a queued cast checks the new price on release without spending an extra cast',()=>{
  for(const mana of [59,60,70]){
    const g=new Match(pick(142)),p=g.player
    g.bot=g.defend=()=>{}
    Object.assign(p,{level:4,ranks:[2,1,0],points:1,mana,stun:.2,x:50,y:50})
    assert.match(upgradeSummary(g,1),/70 MP/)
    assert.match(rankComparison(g,1,1),/60 MP.*70 MP/s)
    assert.equal(skillDelay(g,1).queue,mana>=60)
    assert.equal(requestSkill(g,1,aim),mana>=60)
    assert.ok(g.upgrade(p,1))
    for(let n=0;n<6;n++)g.tick(1/30)
    assert.ok(!g.input.bufferedSkill)
    assert.equal(p.cd[1]>0,mana===70)
    assert.ok(Math.abs(p.mana-(mana-(mana===70?70:0)+(16+1.1429*3)*.2/5))<1e-6)
    if(mana===60)assert.equal(g.pursuitHint?.text,'Need 10 more MP · Cast canceled')
  }
})

test('a rank increase affects the next cast and leaves a running cooldown alone',()=>{
  const g=new Match(pick(142)),p=g.player
  Object.assign(p,{level:4,ranks:[2,1,0],points:1,mana:130})
  assert.ok(g.cast(p,1,aim))
  assert.equal(p.mana,70)
  assert.equal(p.cd[1],10)
  assert.ok(g.upgrade(p,1))
  assert.equal(p.cd[1],10)
  assert.equal(skillCost(p,1),70)
  g.time=10
  assert.ok(g.cast(p,1,aim))
  assert.equal(p.mana,0)
  assert.equal(p.cdDuration[1],9.6)
})
