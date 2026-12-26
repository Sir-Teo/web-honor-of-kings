import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {applyLoadout,loadoutPages} from '../web/loadouts.js'
import {autoSkillDelay,autoSkills,skillDeadline,completeOrder,defaultOrder,learnHint,learnLevel,maxRank,rankLevel,nextSkill,skillOrder,xpNeeded} from '../web/skill-order.js'

test('the opening skill, upgrades and manual corrections stay within rank limits',()=>{
  for(const priority of [0,1]){
    const plan=completeOrder([],priority)
    assert.equal(plan[0],priority)
    for(let manual=1;manual<15;manual++){
      const ranks=[0,0,0]
      for(let level=1;level<=15;level++){
        const pick=nextSkill(ranks,level,plan)
        assert.ok(ranks[pick]<maxRank(level,pick))
        const alt=[1,0,2].find(i=>i!==pick&&ranks[i]<maxRank(level,i))
        ranks[level===manual&&alt!=null?alt:pick]++
      }
      assert.deepEqual(ranks,[6,6,3])
    }
  }
})

test('orders are isolated per hero and per loadout, with invalid saves ignored',()=>{
  const [hero,other]=heroes
  const settings={spells:{},builds:{},arcana:{}}
  const pages=loadoutPages(hero,settings)
  const order=completeOrder([1,0,1,0,2])
  pages[1].orders={[hero.id]:order}
  applyLoadout(hero,settings,pages,1)
  assert.deepEqual(skillOrder(hero,settings),order)
  assert.deepEqual(skillOrder(other,settings),defaultOrder)
  const restored=JSON.parse(JSON.stringify(settings))
  applyLoadout(hero,restored,loadoutPages(hero,restored),0)
  assert.deepEqual(skillOrder(hero,restored),completeOrder([],1))
  const reopened=loadoutPages(hero,restored)
  assert.deepEqual(reopened[1].orders[hero.id],order)
  restored.orders[hero.id]=[2,...order.slice(1)]
  assert.deepEqual(skillOrder(hero,restored),completeOrder([],1))
})

test('saving a loadout with a stale skill order leaves the recommendation free to follow the lane',()=>{
  const hero=heroes.find(h=>h.id===184),jungle={...hero,lane:'Jungle'}
  const settings={orders:{184:[2]},loadouts:{184:{active:0,slots:[null,{orders:{184:[0]}},null]}}}
  applyLoadout(hero,settings,loadoutPages(hero,settings),1)
  const pages=loadoutPages(jungle,JSON.parse(JSON.stringify(settings)))
  for(const page of pages){
    assert.equal(skillOrder(hero,page)[0],0)
    assert.equal(skillOrder(jungle,page)[0],1)
  }
})

test('restarting automatic upgrades spends on the intended tick even after a pause',()=>{
  const g=new Match(heroes[1],{auto:true}),p=g.player
  g.time=26/30
  p.points=1
  p.level=2
  p.autoAt=skillDeadline(g.time)
  assert.equal(p.autoAt,206/30)
  g.time=204/30
  g.tick(1/30)
  assert.equal(p.points,1)
  g.tick(1/30)
  assert.equal(p.points,0)
})

test('hero preferences override automatic spending without changing how bots level',()=>{
  const h=heroes[1]
  for(const auto of [false,true]){
    const settings={auto,autoByHero:{[h.id]:!auto}}
    const g=new Match(h,settings),p=g.player,bot=g.heroes[1]
    assert.equal(autoSkills(settings,heroes[0].id),auto)
    assert.equal(autoSkills(settings,h.id),!auto)
    p.xp=bot.xp=xpNeeded(1)
    g.tick(.01)
    assert.equal(bot.points,0)
    assert.equal(bot.level,2)
    assert.equal(p.points,1)
    g.time=p.autoAt
    g.tick(.01)
    assert.equal(p.points,Number(auto))
  }
})

test('spending one of several points gives time to choose the next rank',()=>{
  const g=new Match(heroes[0],{auto:true}),p=g.player
  p.xp=xpNeeded(1)+xpNeeded(2)+xpNeeded(3)
  g.tick(.01)
  g.time=p.autoAt-.01
  assert.ok(g.upgrade(p,2))
  g.tick(.02)
  assert.equal(p.points,2)
  assert.ok(Math.abs(p.autoAt-g.time+0.02-autoSkillDelay)<1e-6)
  g.time=p.autoAt
  g.tick(.01)
  assert.equal(p.points,0)
  assert.equal(p.ranks[2],1)
})

test('a large XP award resolves immediately and a delayed ultimate follows the plan',()=>{
  const h=heroes[1],order=completeOrder([1,0,1,0,2])
  const g=new Match(h,{orders:{[h.id]:order}}),p=g.player
  assert.deepEqual(p.ranks,[0,1,0])
  assert.equal(g.cast(p,0),false)
  assert.ok(g.cast(p,1))
  p.xp=xpNeeded(1)+xpNeeded(2)+xpNeeded(3)
  g.tick(.01)
  assert.equal(p.level,4)
  assert.equal(p.points,3)
  assert.equal(p.levelAt,g.time)
  g.time=p.autoAt
  g.tick(.01)
  assert.deepEqual(p.ranks,[2,2,0])
  p.xp=xpNeeded(4)
  g.tick(.01)
  assert.equal(g.suggestedSkill(p),2)
  assert.equal(g.upgrade(p,2),true)
})

test('bot priorities and custom orders drive every upgrade independently of player settings',()=>{
  const pool=heroes.slice(),pick=heroes[0]
  const second=[105,112,117,129,166,167,169,193]
  const orders=Object.fromEntries(heroes.map(h=>[h.id,completeOrder([],second.includes(h.id)?0:1)]))
  for(let i=0;i<heroes.length;i++){
    pool.push(pool.shift())
    const defaults=new Match(pick,{orders},null,pool)
    const match=new Match(pick,{},null,pool,{},undefined,{orders})
    assert.deepEqual(match.player.skillOrder,completeOrder([],1))
    for(const bot of defaults.heroes.slice(1)){
      assert.equal(bot.skillOrder[0],Number(second.includes(bot.hero.id)))
      assert.equal(bot.ranks[bot.skillOrder[0]],1)
    }
    for(const bot of match.heroes.slice(1)){
      const order=orders[bot.hero.id]
      assert.notEqual(bot.skillOrder,order)
      const expected=[0,0,0]
      for(const [step,skill] of order.entries()){
        expected[skill]++
        if(step){bot.level++;bot.points++;match.autoUpgrade(bot)}
        assert.deepEqual(bot.ranks,expected)
      }
    }
  }
})

test('all 21 recommended openers agree in the editor, preview and match through both basic skills and ultimate',async()=>{
  const {levelUnit,previewRanks}=await import('../web/skill-preview.js')
  const openers={
    166:'Whirling Strike',142:'Scorching Barrage',169:'Afterglow',105:'Magma Slam',
    538:'Moonslash',174:'Oak Bolt',167:'Furious Advance',106:'Blossoming Fan',
    109:'Soul Impact',152:'Shattered Ice',123:'Impaling Thrust',112:'Shark Cannon',
    114:'Overcharge!',117:'Shock and Awe',153:'Split',129:'Outburst',184:'Healing Hymn',
    118:'Time Bomb',193:'Blade Tempest',110:'Arrows of Gold',537:'Thunderblaze'
  }
  for(const h of heroes){
    const settings={arcana:{},orders:{}},g=new Match(h,settings),p=g.player
    const plan=skillOrder(h,settings),first=plan[0],rows=previewRanks(h,settings)
    assert.equal(h.skills[first][0],openers[h.id],h.name)
    assert.equal(rows[first][0].level,1,h.name)
    assert.equal(rows[1-first][0].level,2,h.name)
    assert.deepEqual(rows[2].map(s=>s.level),[4,8,12],h.name)
    for(let level=1;level<=15;level++){
      if(level>1){p.level++;p.points++;g.autoUpgrade(p)}
      assert.deepEqual(p.ranks,levelUnit(h,settings,level).ranks,h.name+' level '+level)
      assert.equal(p.points,0)
    }
    assert.deepEqual(settings.orders,{})
  }
})

test('opening and upgrade priorities can differ and a player can replace either one',()=>{
  for(const [id,first] of [[110,0],[112,1],[193,1]]){
    const h=heroes.find(h=>h.id===id)
    assert.deepEqual(skillOrder(h).slice(0,4),[first,1-first,1-first,2])
    const override=completeOrder([],1-first)
    const g=new Match(h,{orders:{[id]:override}})
    assert.equal(g.player.ranks[1-first],1)
    assert.deepEqual(g.player.skillOrder,override)
    assert.notEqual(g.player.skillOrder,override)
  }
})

test('manual skill access uses legal rank thresholds and the next unspent point',()=>{
  for(let i=0;i<3;i++){
    for(let rank=1;rank<=maxRank(15,i);rank++){
      const level=rankLevel(i,rank)
      assert.equal(maxRank(level,i),rank)
      assert.ok(maxRank(level-1,i)<rank)
    }
    assert.equal(rankLevel(i,maxRank(15,i)+1),null)
  }
  const u={level:1,points:0,xp:39.75}
  assert.equal(learnLevel(u,0),2)
  assert.equal(learnHint(u,0),'Learn at Lv. 2 · 101 XP left')
  assert.equal(learnHint(u,2),'Learn at Lv. 4 · 671 XP left')
  Object.assign(u,{level:3,xp:399.5,points:1})
  assert.equal(learnHint(u,2),'Learn at Lv. 4 · 1 XP left')
  Object.assign(u,{level:4,xp:0})
  assert.equal(learnHint(u,2),'Available')
  u.points=0
  assert.equal(learnHint(u,2),'Learn at Lv. 5 · '+xpNeeded(4)+' XP left')
  u.level=15
  assert.equal(learnHint(u,2),'No skill points')
})
