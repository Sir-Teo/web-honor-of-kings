import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {items,indexOf} from '../web/equipment.js'
import {scoreDisplay} from '../web/match-ui.js'
import {buildStats,itemTimer} from '../web/live-score.js'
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

test('river counter excludes summoned vanguards and tower events',()=>{
  for(const name of ['Tempest Dragon','Dark Tyrant','Overlord','Shadow Overlord','Tyrant'])assert.ok(riverObjective(name))
  for(const name of ['Shadow Vanguard','Outer tower','Crystal','Surrender'])assert.ok(!riverObjective(name))
})
