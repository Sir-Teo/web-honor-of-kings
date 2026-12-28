import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {itemClock} from '../web/item-cooldown.js'
import {useActive} from '../web/active-items.js'
import {items,indexOf,purchase,sell} from '../web/equipment.js'
import {scoreDisplay} from '../web/match-ui.js'
import {buildStats,itemTimer,liveHealth} from '../web/live-score.js'
import {scoreSignal,signalBoard} from '../web/score-signals.js'
import {reportAttributes} from '../web/report-attributes.js'
import {riverObjective} from '../web/objective-banners.js'

test('the score updates only changed fields including sub-second combat events',()=>{
  const writes=[],fps={hidden:true}
  const fields=Array.from({length:6},(_,i)=>({
    get textContent(){assert.fail('reading back score text')},
    set textContent(value){writes.push([i,String(value)])}
  }))
  let description
  const button={querySelector:()=>fps,querySelectorAll:()=>fields,
    setAttribute(name,label){assert.equal(name,'aria-description');description=label}}
  const g={time:9,score:[1,2],player:{kills:0,deaths:0,assists:0},settings:{showFps:false}}
  const update=scoreDisplay(button,g)
  update()
  assert.deepEqual(writes.splice(0),[[0,'00:09'],[1,'1'],[2,'2'],[3,'0'],[4,'0'],[5,'0']])
  for(let i=0;i<9;i++){g.time+=.1;update()}
  assert.deepEqual(writes,[])
  g.settings.showFps=true
  g.score[0]++
  g.player.assists++
  update()
  assert.equal(fps.hidden,false)
  assert.deepEqual(writes.splice(0),[[1,'2'],[5,'1']])
  assert.equal(description,'Blue 2, Red 2 at 00:09. 0 kills, 0 deaths, 1 assist.')
  g.time=10-1e-12
  update()
  assert.deepEqual(writes,[[0,'00:10']])
})

test('live panel uses the scoreboard prefab and its atlas rectangles',()=>{
  const read=name=>readFileSync(new URL('../web/assets/'+name,import.meta.url))
  const sources=JSON.parse(read('sources.json'))
  for(const [name,sprite] of Object.entries({
    'head-blue':'Bg_BoxBlue','head-red':'Bg_BoxRed',skill:'Img_TalentSkill',
    dragon:'Icon_ZhuZai2',tower:'Icon_FangYuTa',gold:'Icon_JingBi2',coin:'Icon_JingBi',
    kill:'Icon_Jian',death:'Icon_KuLou',assist:'Icon_QuanTou',mine:'Global_Frame_JianBian2'
  })){
    const file='live-'+name+'.png',image=read(file)
    const {atlas,form,rect,sprite:label}=sources[file]
    assert.equal(sources[form].key,'e3b66349d1c7aa1b')
    assert.equal(atlas,'012_Battle_GroupCommon_Atlas_LOD3')
    assert.equal(label,name==='mine'?sprite:'Battle_'+sprite)
    assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[rect[2]-rect[0],rect[3]-rect[1]])
  }
})

test('all hero comparisons show rounded build stats without leaking hidden effects or current health',()=>{
  for(const hero of heroes){
    const u=new Match(hero).player
    for(const level of [1,8,15]){
      u.level=level
      if(level===8)u.bag=[1422,1333,1136].map(indexOf)
      if(level===15)u.bag=[1724,1422,1333,1335,1341,1347].map(indexOf)
      const attrs=reportAttributes(u)
      const expected=['Max HP','Physical attack','Magic attack','Physical defense','Magic defense']
        .map(name=>Math.round(attrs.find(row=>row[0]===name)[2]))
      Object.assign(u,{hp:1,wardEnd:70,ward:1000,auraDefense:300,pitSunder:100,magic:800,atk:999})
      assert.deepEqual(buildStats(u),expected,hero.name+' at level '+level)
    }
  }
})

test('shared roaming and active item cooldowns display only on the allied side',()=>{
  const g=new Match(heroes[0]),u=g.player,v=g.heroes[5]
  g.time=20.25
  for(const h of [u,v]){
    h.moonReady=55.5
    g.roaming[h.team].ready=44
  }
  const moon=items[indexOf(1239)],roam=items[indexOf(1724)]
  assert.equal(itemTimer(g,u,moon),36)
  assert.equal(itemTimer(g,u,roam),24)
  assert.equal(itemTimer(g,v,moon),'')
  assert.equal(itemTimer(g,v,roam),'')
  g.time=55.5
  assert.equal(itemTimer(g,u,moon),'')
  assert.equal(itemTimer(g,u,roam),'')
})

test('the live preview removes enemy health in fog and distinguishes a visible revival from a return home',()=>{
  const g=new Match(heroes[0]),ally=g.heroes[1],enemy=g.heroes[5]
  g.time=17
  g.concealed=()=>true
  ally.hp=ally.max/5
  assert.equal(liveHealth(g,ally).state,'alive')
  ally.hp-=.1
  assert.deepEqual(liveHealth(g,ally),{state:'critical',hp:20,label:'20% HP'})
  enemy.hp=1
  const hidden=liveHealth(g,enemy)
  enemy.hp=enemy.max
  assert.deepEqual(liveHealth(g,enemy),hidden)
  assert.equal(hidden.hp,undefined)
  g.concealed=()=>false
  assert.equal(liveHealth(g,enemy).hp,100)
  Object.assign(ally,{hp:0,deadUntil:17.1})
  assert.deepEqual(liveHealth(g,ally),{state:'dead',seconds:1,label:'Returns in 1s'})
  ally.sanctuary={hp:2000}
  assert.equal(liveHealth(g,ally).state,'revive')
  g.time=17.1
  assert.equal(liveHealth(g,ally).seconds,1)
})

test('Protect uses the shared cooldown and the chosen living ally without replacing normal health reports',()=>{
  const g=new Match(heroes[0]),[me,ally]=g.heroes
  g.time=11
  assert.equal(scoreSignal(g,g.heroes[5],'protect'),false)
  assert.equal(scoreSignal(g,{...ally},'protect'),false)
  ally.hp=0
  assert.equal(scoreSignal(g,ally,'protect'),false)
  ally.hp=ally.max
  g.shareReady=g.time+.5
  assert.equal(scoreSignal(g,ally,'protect'),false)
  g.time=g.shareReady
  assert.ok(scoreSignal(g,ally,'protect'))
  assert.equal(g.shareReady,12.5)
  assert.equal(g.call.heroTarget,ally)
  assert.equal(g.teamMessages.length,1)
  const first=g.call
  assert.ok(scoreSignal(g,ally,'hero'))
  assert.match(g.scoreMessage.text,/100% HP/)
  assert.equal(g.call,first)
  g.shareReady=0
  assert.equal(scoreSignal(g,me,'protect'),false)
  assert.match(signalBoard(g),/Protect [^"]+ · Wait/)
  g.time+=1
  me.hp=0
  assert.equal(scoreSignal(g,ally,'protect'),false)
  assert.equal(g.call,first)
})

test('river counter excludes summoned vanguards and tower events',()=>{
  for(const name of ['Tempest Dragon','Dark Tyrant','Overlord','Shadow Overlord','Tyrant'])assert.ok(riverObjective(name))
  for(const name of ['Shadow Vanguard','Outer tower','Crystal','Surrender'])assert.ok(!riverObjective(name))
})

test('item clocks follow the effect through sale, repurchase and Pearl upgrades',()=>{
  const g=new Match(heroes[0]),u=g.player
  g.time=u.roamClock=1200
  u.gold=30000
  const left=id=>itemClock(g,u,items[indexOf(id)])
  assert.ok(purchase(u,indexOf(11311)))
  assert.ok(useActive(g,u))
  assert.equal(left(11311),75)
  assert.equal(left(1141),'')
  g.time+=.75
  assert.ok(sell(u,0))
  assert.equal(left(1157),75)
  assert.ok(purchase(u,indexOf(11311)))
  assert.ok(purchase(u,indexOf(1157)))
  g.time=1275-1/30
  assert.equal(left(1157),1)
  assert.equal(itemTimer(g,u,items[indexOf(1157)]),1)
  g.time=1275
  assert.equal(left(1157),'')
  assert.equal(itemTimer(g,u,items[indexOf(1157)]),'')
})

test('preview clocks use the prospective roaming skill and never promise a spent revive',()=>{
  const g=new Match(heroes[0]),u=g.player
  const left=id=>itemClock(g,u,items[indexOf(id)])
  g.time=40
  Object.assign(u,{roam:items[indexOf(1724)].roam,stars:0,nextStar:63.5,
    revives:1,reviveReady:160,curtainReady:121,manaShieldReady:50})
  g.roaming[u.team].ready=46
  assert.equal(left(1725),24)
  assert.equal(left(1724),6)
  u.roam=items[indexOf(1725)].roam
  assert.equal(left(1724),6)
  assert.equal(left(1725),24)
  u.stars=1
  assert.equal(left(1725),6)
  u.inactiveRoam=1725
  assert.equal(left(1725),'')
  assert.equal(left(1127),81)
  assert.equal(left(1227),10)
  assert.equal(left(1337),120)
  u.revives=2
  assert.equal(left(1337),'×')
  assert.equal(itemTimer(g,g.heroes[5],items[indexOf(1337)]),'')
})
