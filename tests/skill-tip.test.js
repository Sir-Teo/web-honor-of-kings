import test from 'node:test'
import assert from 'node:assert/strict'
import {indexOf,purchase,refreshGear} from '../web/equipment.js'
import {dianDamage,outburstHeal} from '../web/dian-wei.js'
import {statusList} from '../web/status-list.js'
import {rankComparison,automaticRanks} from '../web/upgrade-preview.js'
import {completeOrder} from '../web/skill-order.js'
import {levelUnit,plannedSkills,rankInfo} from '../web/skill-preview.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {skillSummary,upgradeSummary,liveSkillRanks,skillDetails} from '../web/skill-details.js'
import {skillTags} from '../web/skill-tags.js'
import {inspectionHint} from '../web/skill-tip.js'
import {commonSkills} from '../web/common.js'

test('touch inspection identifies the pending skill and what a tap can do before the first level-up',()=>{
  const g=new Match(heroes.find(h=>h.id===166)),p=g.player
  assert.deepEqual(inspectionHint(g,1),{title:'Whirling Strike',hint:'Hold for details',close:'Lift to close without casting'})
  assert.deepEqual(inspectionHint(g,2),{title:'Might of Excalibur',hint:'Lv. 4 · Hold for details',close:'Lift to close'})
  assert.equal(inspectionHint(g,0).hint,'Lv. 2 · Hold for details')
  Object.assign(p,{level:2,points:1})
  assert.deepEqual(inspectionHint(g,0),{title:'Valiant Charge',hint:'Tap to learn · Hold for info',close:'Lift to close · Tap skill to learn'})
  assert.equal(p.points,1)
  assert.equal(p.ranks[0],0)
  assert.ok(g.upgrade(p,0))
  assert.equal(inspectionHint(g,0).hint,'Hold for details')
  Object.assign(p,{common:'smite',jungle:true})
  assert.equal(inspectionHint(g,3).title,'Smite Aura')
})

test('the held plus previews the actual automatic skill even when another upgrade is being compared',()=>{
  const h=heroes.find(h=>h.id===166)
  const g=new Match(h,{auto:false,autoByHero:{166:true}}),p=g.player
  Object.assign(p,{level:3,points:1,ranks:[1,1,0],autoAt:6})
  assert.ok(g.canUpgrade(p,0))
  assert.deepEqual(automaticRanks(g),[{name:'Whirling Strike',rank:2}])
  assert.deepEqual(p.ranks,[1,1,0])
  assert.equal(p.points,1)
  assert.equal(p.autoAt,6)
  g.settings.auto=true
  g.settings.autoByHero[166]=false
  assert.deepEqual(automaticRanks(g),[])
  g.settings.autoByHero[166]=true
  p.skillOrder=completeOrder([1,0,0])
  assert.deepEqual(automaticRanks(g),[{name:'Valiant Charge',rank:2}])
  g.autoUpgrade(p)
  assert.deepEqual(p.ranks,[2,1,0])
  assert.deepEqual(automaticRanks(g),[])
})

test('banked points show the final funded ranks in spending order after a manual choice',()=>{
  const h=heroes.find(h=>h.id===166)
  const order=completeOrder([1,0,0,2,0,1,0,2])
  const g=new Match(h,{auto:true,orders:{166:order}}),p=g.player
  Object.assign(p,{level:8,ranks:[1,2,0],points:5})
  const plan=automaticRanks(g)
  assert.deepEqual(plan,[
    {name:'Valiant Charge',rank:4},
    {name:'Might of Excalibur',rank:2}
  ])
  assert.deepEqual(p.ranks,[1,2,0])
  assert.equal(p.points,5)
  assert.deepEqual(p.skillOrder,order)
  g.autoUpgrade(p)
  assert.deepEqual(p.ranks,[4,2,2])
  assert.equal(p.points,0)
})

test('the three effect slots cover each active hero skill and battle spell',()=>{
  const check=tags=>{
    assert.ok(tags.length>0&&tags.length<=3)
    assert.equal(tags.length,new Set(tags).size)
    assert.ok(tags.every(t=>t.trim().length))
  }
  for(const hero of heroes){
    const p={hero}
    assert.deepEqual(skillTags(p,'passive'),[])
    for(const slot of hero.skills.keys())check(skillTags(p,slot))
    if(hero.id===153)assert.deepEqual(skillTags(p,'shadow'),['Stealth','Speed'])
  }
  for(const common of Object.keys(commonSkills))check(skillTags({common},3))
})

test('previewing each available rank agrees with upgrading and never consumes a skill point',()=>{
  for(const hero of heroes){
    const g=new Match(hero),p=g.player
    p.level=15
    p.ranks=[0,0,0]
    p.points=15
    p.haste=.9
    p.magic=120
    for(const i of [0,1,2]){
      const label=hero.name+' '+hero.skills[i][0]
      while(g.canUpgrade(p,i)){
        const ranks=[...p.ranks],points=p.points
        const preview=upgradeSummary(g,i)
        assert.deepEqual(p.ranks,ranks,label)
        assert.equal(p.points,points,label)
        assert.ok(preview.startsWith('Rank '+(p.ranks[i]+1)+' · '),label)
        assert.doesNotMatch(preview,/undefined|NaN|Infinity/,label)
        assert.ok(g.upgrade(p,i),label)
        assert.ok(skillSummary(g,i).replace(' · Suggested upgrade','').startsWith(preview),label)
      }
      assert.equal(upgradeSummary(g,i),'',label)
    }
    assert.equal(p.points,0)
  }
})

test('rank comparisons keep the live build and buffs and show the earliest legal levels',()=>{
  for(const hero of heroes){
    const g=new Match(hero),p=g.player
    Object.assign(p,{level:5,ranks:[2,1,1],points:1,haste:.85,magic:165,azure:g.time+30,bonus:{attack:100,health:500}})
    for(const i of [0,1,2]){
      const rows=liveSkillRanks(g,i)
      assert.deepEqual(rows.map(r=>r.level),i===2?[4,8,12]:[1,3,5,7,9,11])
      for(const [n,row] of rows.entries()){
        assert.equal(row.rank,n+1)
        const u={...p,ranks:p.ranks.slice()}
        u.ranks[i]=row.rank
        assert.equal(row.cooldown,g.cooldown(u,i))
        assert.deepEqual(row.details,skillDetails(u,i,g.time))
        assert.ok(row.details.length,hero.name)
        assert.doesNotMatch(row.details.join(' '),/undefined|NaN|Infinity/)
      }
    }
    if(hero.id===153){
      const rows=liveSkillRanks(g,3)
      assert.deepEqual(rows.map(r=>r.level),[1,4,8,12])
      assert.deepEqual(rows.map(r=>r.cooldown),[24,24,24,24])
    }
    assert.deepEqual(p.ranks,[2,1,1])
    assert.equal(p.points,1)
  }
})

test('a delayed ultimate distinguishes manual access from the selected plan',()=>{
  const hero=heroes.find(h=>h.id===166),order=completeOrder([1,0,1,0,1,2])
  const settings={orders:{[hero.id]:order}}
  const g=new Match(hero,settings),p=g.player
  Object.assign(p,{level:3,xp:280,ranks:[1,2,0],points:0})
  assert.match(skillSummary(g,2),/^Learn at Lv. 4 · 166 XP left · Planned Lv. 6 .*Rank 1 .*max HP/)
  assert.equal(rankInfo(hero,2,plannedSkills(levelUnit(hero,settings,3))[2]),'Unlocks at Lv. 4 · Planned Lv. 6')
  Object.assign(p,{level:4,xp:0,points:1})
  assert.equal(g.suggestedSkill(p),0)
  assert.match(skillSummary(g,2),/^Available · Planned Lv. 6/)
  assert.ok(g.upgrade(p,2))
  assert.doesNotMatch(skillSummary(g,2),/Planned|XP left/)
  assert.deepEqual(p.skillOrder,order)
})

test('skill summaries show the missing whole MP through cooldown expiry and natural recovery',()=>{
  for(const hero of heroes){
    const g=new Match(hero),p=g.player
    Object.assign(p,{level:4,ranks:[1,1,1]})
    for(const [i,cost] of hero.cost.entries()){
      p.mana=0
      if(cost){
        p.cd[i]=g.time+.3
        assert.ok(skillSummary(g,i).endsWith('1s left · Need '+cost+' more MP'))
        p.cd[i]=g.time
        p.mana=cost-.01
        assert.match(skillSummary(g,i),/ · Need 1 more MP$/)
        assert.doesNotMatch(skillSummary(g,i),/Ready/)
      }
      p.mana=cost
      assert.match(skillSummary(g,i),/ · Ready$/)
      assert.doesNotMatch(skillSummary(g,i),/Need .* MP/)
    }
  }
})

test('a held skill becomes affordable on the same combat step the cast succeeds',()=>{
  const g=new Match(heroes.find(h=>h.id===142)),p=g.player
  Object.assign(p,{x:50,y:50,mana:39.75})
  for(let step=0;step<3;step++){
    assert.match(skillSummary(g,0),/Need 1 more MP/)
    assert.equal(g.cast(p,0),false)
    assert.equal(p.cd[0],0)
    g.tick(1/30)
  }
  assert.match(skillSummary(g,0),/ · Ready$/)
  assert.ok(g.cast(p,0))
  assert.ok(p.mana>=0&&p.mana<1)
})

test('Arthur lists the strike and the field separately at every rank, with the per-enemy APK caps',()=>{
  const g=new Match(heroes.find(h=>h.id===166)),p=g.player
  Object.assign(p,{level:8,ranks:[3,3,1],points:1})
  assert.match(skillSummary(g,0),/300 ms to hit after Attack/)
  assert.match(skillSummary(g,1),/per pulse · Up to 6 pulses at 0.9s intervals/)
  for(const {rank,details} of liveSkillRanks(g,2)){
    assert.deepEqual(details,[(12+4*rank)+'% max HP',(65+20*rank)+' per burn',
      '350 ms to hit','Up to 5 burns at 0.9s intervals'])
  }
  assert.match(upgradeSummary(g,2),/20% max HP · 105 per burn/)
})

test('Dian Wei previews all three skills after clearing Dread, stun and slows without spending Rage',()=>{
  for(const i of [0,1,2]){
    const g=new Match(heroes.find(h=>h.id===129)),p=g.player
    Object.assign(p,{x:50,y:50,level:8,ranks:[3,3,1],points:1,bag:[indexOf(1121)],dread:2,
      fearUntil:.5,stun:.5,dianSlow:2,rageEnd:1,rage:1})
    Object.assign(g.heroes[5],{x:54,y:50})
    refreshGear(p)
    const before=p.bonus,rows=liveSkillRanks(g,i)
    const summary=skillSummary(g,i)
    assert.match(summary,/Includes \+3 Rage/)
    assert.match(upgradeSummary(g,i),/Includes \+3 Rage/)
    assert.equal(p.bonus,before)
    assert.deepEqual([p.dread,p.fearUntil,p.dianSlow,p.rage,p.points],[2,.5,2,1,1])
    assert.ok(g.cast(p,i))
    assert.equal(p.rage,4)
    assert.equal(p.bonus.attack,75)
    for(const {rank,details} of rows){
      const u={...p,ranks:p.ranks.slice()}
      u.ranks[i]=rank
      assert.equal(parseInt(details[0]),Math.round(dianDamage(u,i,g.time)))
      if(i)assert.ok(details.includes((i===1?20+5*rank:15+15*rank)+'% slow'))
      else assert.match(details.join(' · '),/100 ms to cleave after Attack · 300 ms active · Once per enemy/)
    }
  }
})

test('suppressed roaming gear stays inactive throughout rank comparison and Dread removal',()=>{
  const g=new Match(heroes.find(h=>h.id===129)),[p,ally]=g.heroes
  Object.assign(p,{level:8,points:1,ranks:[3,3,1],gold:30000})
  ally.gold=5000
  assert.ok(purchase(ally,indexOf(1724)))
  for(const id of [1721,1121])assert.ok(purchase(p,indexOf(id)))
  assert.equal(p.inactiveRoam,1721)
  const original=liveSkillRanks(g,1)
  p.dread=1
  refreshGear(p)
  assert.deepEqual(liveSkillRanks(g,1),original)
  assert.equal(p.inactiveRoam,1721)
  assert.equal(ally.roam.id,1724)
  assert.equal(p.dread,1)
})

test('Outburst shows full potential in ranks and actual healing on the active buff as targets enter',()=>{
  const g=new Match(heroes.find(h=>h.id===129)),p=g.player,v=g.heroes[5]
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(p,{x:50,y:50,ranks:[1,1,1],wounded:1})
  const detail=()=>statusList(g).find(s=>s.key==='outburst')?.detail
  assert.match(skillSummary(g,1),/25% slow · 2% lifesteal · 3 HP per hit/)
  assert.ok(g.cast(p,1))
  for(let j=0;j<8;j++)g.tick(1/30)
  assert.match(detail(),/Half strength · 1% lifesteal · 2 HP per hit/)
  Object.assign(v,{x:51,y:50})
  g.tick(1/30)
  assert.match(detail(),/Full strength · 2% lifesteal · 3 HP per hit/)
  p.wounded=0
  assert.match(detail(),/Full strength · 20% lifesteal · 30 HP per hit/)
  assert.equal(outburstHeal(p,100),50)
  p.outburst=g.time
  assert.equal(detail(),undefined)
})

test('every touch upgrade shows both ranks and lists matching effects only once',()=>{
  for(const h of heroes){
    const g=new Match(h),p=g.player
    Object.assign(p,{level:15,ranks:[1,1,1]})
    for(const i of [0,1,2]){
      const rows=liveSkillRanks(g,i)
      for(const [j,next] of rows.entries()){
        const before=rows[j-1]
        const html=rankComparison(g,i,j)
        assert.ok(html.includes(j?'Rank '+j:'Not learned'))
        assert.ok(html.includes('Rank '+next.rank))
        assert.ok(html.includes(j?'class="rankValues"':'class="firstRank"'))
        assert.ok(html.includes(+next.cooldown.toFixed(2)+'s cooldown'))
        const same=next.details.filter((text,k)=>before?.details[k]===text)
        if(same.length)assert.ok(html.includes('Both ranks · '+same.join(' · ')))
        else assert.doesNotMatch(html,/Both ranks/)
        for(const text of same)assert.ok(!html.includes('<span>'+text+'</span>'))
        for(const text of [...(before?.details||[]),...next.details])assert.ok(html.includes(text))
        assert.doesNotMatch(html,/undefined|NaN|Infinity/)
      }
    }
  }
})

test('an upgrade line drops repeated effects only beside the normal learned skill summary',()=>{
  const g=new Match(heroes.find(h=>h.id===166)),p=g.player
  Object.assign(p,{level:8,ranks:[3,3,1],points:1})
  assert.match(upgradeSummary(g,2,true),/20% max HP · 105 per burn$/)
  assert.match(upgradeSummary(g,2),/350 ms to hit/)
  p.ranks[2]=0
  assert.match(upgradeSummary(g,2,true),/350 ms to hit/)
  const beam=new Match(heroes.find(h=>h.id===142))
  Object.assign(beam.player,{level:8,ranks:[3,3,1],points:1,beam:3})
  assert.equal(upgradeSummary(beam,2,true),upgradeSummary(beam,2))
})
