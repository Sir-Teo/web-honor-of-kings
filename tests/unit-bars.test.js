import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {unitBars,unitParts,barSources} from '../web/assets/unit-bars.js'
import {unitBar,markSmiteBar,placeUnitBars,fitTowerBar,fitBossBar,campLabelX,fitCampThreats,fitCampCaptions} from '../web/unit-bars.js'

const game={time:90,player:{hp:100,team:0,x:0,y:0},settings:{},units:[],locked:()=>false}
const measure=(x,y,props={},selection=false,threat=null)=>unitBar(game,
  {kind:'minion',hp:800,max:1200,team:1,x:1,y:0,...props},x,y,.5,93,selection,threat)
test('five BloodHud prefabs retain native size and both selection states',()=>{
  assert.deepEqual(Object.values(unitBars).map(b=>[b.width,b.height]),[[68,8],[68,8],[130,8],[204,12],[336,24]])
  const png=readFileSync('web/assets/unit-bars.png')
  const w=png.readUInt32BE(16),h=png.readUInt32BE(20)
  for(const kind in unitBars){
    for(const mode of ['lock','select'])assert.ok(unitParts[kind+'-'+mode])
    if(unitBars[kind].guard)for(const team of ['self','enemy'])
      assert.deepEqual(unitParts[unitBars[kind].fill+team+'_empty'].slice(2),unitBars[kind].frame)
  }
  for(const [x,y,dx,dy] of Object.values(unitParts))assert.ok(x>0&&y>0&&x+dx<w&&y+dy<h)
  assert.deepEqual(unitParts.bl_soldier_enemy.slice(2),[2,6])
  assert.equal(Object.keys(barSources).length,8)
  for(const hash of Object.values(barSources))assert.match(hash,/^[0-9a-f]{64}$/)
})

test('minions use their own fill, frame, reward icon and range warning',()=>{
  const m=measure(145,100,{reward:{bonus:'gold'}},'Battle_bgHp_Select','Battle_MinionHatred')
  assert.equal(m.highlight,unitParts['soldier-select'])
  assert.equal(m.style.fill,'bl_soldier_')
  assert.deepEqual([m.width,m.h,m.bonus],[34,4,'gold'])
  assert.ok(m.left>=m.width/2+23&&m.right>=m.width/2+18)
  const superUnit=measure(150,100,{super:true,x:12,reward:{bonus:'xp'}})
  assert.equal(superUnit.style,unitBars.super)
  assert.ok(superUnit.missed&&!superUnit.bonus)
  assert.ok(superUnit.right>m.right)
  const v=measure(120,85,{vanguard:true},'Battle_bgHp_Select2')
  assert.equal(v.width,65)
  assert.equal(v.highlight,unitParts['vanguard-lock'])
})

test('minion and tower bars stay over their own unit and reserve their full footprint',()=>{
  const tower=measure(200,112,{kind:'tower'}),wave=[0,1,2,3].map(i=>measure(190+i*9,110+i*5))
  const locked=measure(204,116,{},'Battle_bgHp_Select2'),off=measure(-90,100)
  const units=[tower,locked,...wave,off],anchors=new Map(units.map(b=>[b,[b.x,b.y]])),boxes=[]
  placeUnitBars(units,boxes,320,300)
  assert.equal(off.bounds,null)
  assert.equal(boxes.length,6)
  for(const b of units)assert.deepEqual([b.x,b.y],anchors.get(b))
  assert.equal(tower.bounds.right,tower.x+(tower.guard[0]+tower.guard[2]/2)*tower.scale)
  // Towers paint over the wave, and a locked minion over both.
  assert.equal(units.at(-1),locked)
  assert.equal(units.at(-2),tower)
})

test('a camp swipe beside two heroes keeps the threat icon, HP and caption in separate rows',()=>{
  for(const mirror of [false,true]){
    const x=v=>mirror?740-v:v
    const box=(l,r,top,bottom)=>({left:mirror?x(r):l,right:mirror?x(l):r,top,bottom})
    const blocks=[box(304,413,91.57,123.57),box(329,411,52,74)]
    const heroes=blocks.map(bounds=>({bounds}))
    const b=unitBar(game,{kind:'wild',buff:'bear',wild:{},team:2,hp:100},x(344.43),102.24,.32,40,null,'Battle_MonsterIcon')
    Object.assign(b,{left:59,right:59,above:27,campHalf:59})
    const occupied=blocks.slice(),controls=[box(255,352,29,49)]
    placeUnitBars([b],occupied,740,320)
    fitCampThreats([b],heroes,occupied,controls,740,320)
    assert.equal(b.bounds,occupied.at(-1))
    assert.equal(b.threatLeft,!mirror)
    assert.ok(Math.abs(b.x-x(344.43))<=70)
    const edge=mirror?b.x-b.width/2:b.x+b.width/2
    assert.ok(mirror?edge>blocks[0].right:edge<blocks[0].left)
    assert.ok(b.bounds.top>=blocks[1].bottom&&b.bounds.top+16<=blocks[0].top)
    assert.ok(Math.abs(b.x-b.labelX)<=b.campHalf/2)
  }
})

test('boss bars clear top controls on short screens without detaching or moving ordinary anchors',()=>{
  const controls=[{left:110,right:220,bottom:42},{left:390,right:600,bottom:48},{left:120,right:320,bottom:275}]
  const boss=(x,y,feet)=>{
    const bar=measure(x,y,{kind:'boss',boss:true,buff:'tyrant'})
    bar.above+=16
    fitBossBar(bar,feet,740,320,controls)
    placeUnitBars([bar],[],740,320)
    return bar
  }
  assert.equal(boss(235,5,160).bounds.top,45)
  assert.equal(boss(325,-30,160).bounds.top,3)
  assert.equal(boss(520,18,160).bounds.top,51)
  assert.equal(boss(235,100,235).y,100)
  assert.ok(!boss(235,-110,-10).bounds)
  assert.ok(!boss(235,-90,30).bounds)
})

test('a narrow landscape effects row clears the boss name without moving adjacent bars',()=>{
  const strip={left:108,right:182,bottom:81}
  for(const x of [176,320]){
    const bar=measure(x,75,{kind:'boss',boss:true,buff:'tyrant'})
    bar.above+=16
    fitBossBar(bar,160,568,320,[],strip)
    if(x===176){
      assert.equal(bar.y-bar.above,81)
      assert.ok(bar.y+bar.below<=144)
    }else assert.equal(bar.y,75)
  }
})

test('camp health fits beside a team call without shifting the health bar or crossing another control',()=>{
  const b={x:201,y:366,above:3,width:64}
  const call={left:36,right:173,top:347,bottom:362}
  assert.equal(campLabelX(b,58,320,[call]),undefined)
  assert.equal(campLabelX(b,17,320,[call]),201)
  call.right=190
  assert.equal(campLabelX(b,17,320,[call]),207)
  const spell={left:220,right:250,top:358,bottom:380}
  assert.equal(campLabelX(b,17,320,[call,spell]),undefined)
  assert.equal(campLabelX(b,58,320,[{...call,bottom:346}]),201)
  assert.equal(b.x,201)
})

test('an edge camp keeps only the HP that fits over its own strip',()=>{
  for(const side of [-1,1]){
    const bar={x:160+side*141,y:325,above:3,width:35}
    assert.equal(campLabelX(bar,43,320,[]),undefined)
    assert.equal(campLabelX(bar,16,320,[]),bar.x)
    const near={...bar,x:160+side*145}
    assert.equal(campLabelX(near,16,320,[]),160+side*144)
    assert.equal(campLabelX({...bar,x:160+side*152},16,320,[]),undefined)
    assert.equal(campLabelX(bar,16,320,[{left:0,right:320,top:306,bottom:322}]),undefined)
    assert.equal(campLabelX({...bar,x:160+side*116},43,320,[]),160+side*116)
  }
})

test('camp text clears a landing ring and hero without moving the strip or tap area',()=>{
  for(const side of [-1,1]){
    const x=160,bar={x,y:175,above:19,below:12,left:50,right:50,campHalf:50,labelX:x}
    const occupied=[]
    placeUnitBars([bar],occupied,320,568)
    const bounds={...bar.bounds}
    const ring={left:x+side*45-15,right:x+side*45+15,top:149,bottom:171}
    const body={left:x+side*14-10,right:x+side*14+10,top:138,bottom:166}
    fitCampCaptions([bar],[{campBody:body}],occupied,[],320,ring)
    assert.equal(bar.labelX,x-side*48)
    assert.equal(bar.x,x)
    assert.equal(bar.y,175)
    assert.deepEqual(bar.bounds,bounds)
    assert.deepEqual(occupied[0],bounds)
    const slot=occupied[1]
    assert.equal(slot.top,156)
    assert.equal(slot.bottom,172)
    assert.equal(slot.left,bar.labelX-50)
    assert.equal(slot.right,bar.labelX+50)
  }
})

test('camp names respect both landing rings, controls, the viewport and fixed objective labels',()=>{
  const label={x:100,y:100,above:19,below:12,left:45,right:45,campHalf:45}
  const left={left:56,right:71,top:80,bottom:92}
  const right={left:147,right:170,top:80,bottom:92}
  for(const [pit,landing,hud,w,expected] of [
    [left,null,[],320,118],[null,left,[],320,118],[left,right,[],320,null],
    [left,null,[right],320,null],[left,null,[],153,null],
    [{...left,bottom:81},null,[],320,null]
  ]){
    const b={...label},occupied=[]
    placeUnitBars([b],occupied,w,568)
    fitCampCaptions([b],[],occupied,hud,w,pit,landing)
    assert.equal(b.labelX??null,expected)
    assert.equal(occupied.length,expected?2:1)
  }
  const fixed={...label,campHalf:undefined},occupied=[]
  placeUnitBars([fixed],occupied,320,568)
  fitCampCaptions([fixed],[],occupied,[],320,left)
  assert.equal(fixed.labelX,undefined)
})

test('a crystal bar clears the top score and portraits while its base stays in view',()=>{
  for(const [w,h,x,y,feet,bottom] of [[740,320,580,26,107,40],[320,568,230,70,140,92]]){
    const b=unitBar(game,{kind:'base',hp:40,max:5000,team:1,repairAt:100},x,y,.38,70)
    const signals={left:w-40,right:w,top:bottom+2,bottom:h*.62}
    fitBossBar(b,feet,w,h,[{left:x-32,right:x+64,top:0,bottom},signals])
    placeUnitBars([b],[],w,h)
    assert.ok(b.bounds.top>=bottom+3)
    assert.ok(b.bounds.bottom<=feet-16)
    assert.ok(b.bounds.right<signals.left)
    assert.ok(Math.abs(b.x-x)<b.width/2)
  }
})

test('Smite swords follow the exact damage threshold and stay clear of the projected HP strip',()=>{
  const atlas=JSON.parse(readFileSync('web/assets/bars.json','utf8'))
  for(const props of [{kind:'golem',buff:'azure'},{kind:'wild',buff:'cub',wild:{small:true}},
    {kind:'boss',buff:'tyrant',boss:true},{kind:'minion'},{kind:'minion',vanguard:true}]){
    for(const damage of [300,799,800,1200,1600]){
      const b=measure(145,100,props)
      const before=[b.x,b.y,b.width,b.h],lethal=damage>=b.u.hp
      markSmiteBar(b,{damage,lethal})
      const {x,y,width,key}=b.sword
      assert.equal(key,lethal?'Battle_punishLine_line2':'Battle_punishLine_line')
      assert.deepEqual(atlas[key].slice(2),[16,32])
      assert.ok(Math.abs(x+b.width/2-b.width*Math.min(1,damage/b.u.max))<=.5)
      assert.ok(y+2*width<=b.h)
      assert.ok(y>=-b.above&&x-width/2>=-b.left&&x+width/2<=b.right)
      assert.deepEqual([b.x,b.y,b.width,b.h],before)
      const pile=[b,measure(145,100)]
      placeUnitBars(pile,[],320,568)
      assert.equal(pile.at(-1),b)
    }
  }
})

test('tower timers clear the top HUD, emitter and player while retaining the guard',()=>{
  const controls=[{left:332,right:560,top:4,bottom:32},{left:525,right:651,top:41,bottom:79}]
  const hero={left:304,right:413,top:81,bottom:113}
  for(const count of [0,1,2]){
    const b=unitBar(game,{kind:'tower',hp:800,max:1200,team:1},475,16,740/9/186,82)
    b.baseY=92
    b.core={left:469,right:489,top:25,bottom:45}
    if(count){
      b.labels=Array(count)
      b.labelHalf=41
      b.above+=14*count+3
    }
    fitTowerBar(game,b,740,320,controls,[hero])
    placeUnitBars([b],[],740,320)
    assert.ok(Math.abs(b.x-475)<b.width/2)
    assert.ok(b.bounds.top>=34&&b.bounds.bottom<=b.baseY-6)
    assert.ok(b.bounds.right<controls[1].left)
    assert.ok(b.y-b.style.top*b.scale>b.core.bottom)
    assert.ok(b.bounds.bottom<hero.top||b.x-b.width/2>hero.right)
    assert.equal(b.guard,b.style.guard)
    if(count){
      assert.ok(b.timerX+b.labelHalf<b.core.left)
      assert.ok(b.timerX-b.labelHalf>=b.bounds.left)
    }
    if(count===2)assert.equal(b.scale,.32)
  }
})

test('a timed tower clears the damage badge, signal column and hero bars on a narrow phone',()=>{
  const guard=[...unitBars.tower.guard]
  for(const mirror of [false,true])for(const count of [1,2]){
    const rect=(x1,y1,x2,y2)=>({left:mirror?320-x2:x1,right:mirror?320-x1:x2,top:y1,bottom:y2})
    const controls=[rect(100,51,232,89),rect(170,100,278,132),rect(282,54,314,162),
      rect(282,168,314,200),rect(281,209,314,242)]
    const heroes=[rect(104,199,196,227),rect(196,137,288,165)]
    const x=mirror?77:243
    const b=unitBar(game,{kind:'tower',hp:800,max:1200,team:1},x,135,.374,82)
    b.core=rect(237,144,254,161)
    b.baseY=201
    b.labels=Array(count)
    b.labelHalf=37
    b.above+=14*count+3
    fitTowerBar(game,b,320,568,controls,heroes)
    placeUnitBars([b],[],320,568)
    const a=b.bounds
    assert.equal(b.scale,.32)
    assert.deepEqual(b.guard,mirror?guard:[-guard[0],guard[1],guard[2]])
    assert.ok(Math.abs(b.x-x)<b.width/4)
    assert.ok(a.top>b.baseY&&a.bottom<b.baseY+2*(b.above+b.below))
    assert.ok(a.left<=b.x-b.labelHalf&&a.right>=b.x+b.labelHalf)
    for(const r of [...controls,...heroes,b.core])
      assert.ok(a.bottom<r.top||a.top>r.bottom||a.left>r.right||a.right<r.left)
    assert.deepEqual(unitBars.tower.guard,guard)
  }
})

test('two active tower timers can lift a full row above a hero without an overlapping control',()=>{
  const hero={left:70,right:250,top:200,bottom:228}
  const b=unitBar(game,{kind:'tower',hp:800,max:1200,team:1},160,235,.374,82)
  b.baseY=301
  b.core={left:154,right:171,top:244,bottom:261}
  b.labels=Array(2)
  b.labelHalf=37
  b.above+=31
  fitTowerBar(game,b,320,568,[],[hero])
  placeUnitBars([b],[],320,568)
  assert.ok(b.bounds.bottom<hero.top)
  assert.ok(b.bounds.top>=3)
  assert.equal(b.x,160)
  assert.equal(b.scale,.374)
})

test('a tower above a hero keeps its row as Disrupt timers expire under the score',()=>{
  const score={left:332,right:560,top:4,bottom:32}
  const hero={left:345,right:454,top:80,bottom:112}
  const scale=740/9/186
  const match={...game,locked:()=>true}
  let last
  for(const count of [2,1,0]){
    const b=unitBar(match,{kind:'tower',hp:800,max:1200,team:1},354,89,scale,82)
    b.baseY=166
    b.core={left:344,right:364,top:98,bottom:118}
    if(count){
      b.labels=Array(count)
      b.labelHalf=37
      b.above+=count*14+3
    }
    fitTowerBar(match,b,740,320,[score],[hero])
    placeUnitBars([b],[],740,320)
    assert.equal(b.x,354)
    assert.ok(b.bounds.top>score.bottom&&b.bounds.bottom<hero.top)
    assert.ok(b.scale>=.32&&b.scale<=scale)
    if(count<2)assert.equal(b.scale,scale)
    if(last)assert.ok(Math.abs(b.y+b.h/2-last)<2)
    last=b.y+b.h/2
  }
})

test('a tower never moves into view from outside the camera or through a full HUD',()=>{
  for(const [y,baseY] of [[-90,-3],[22,0],[120,195],[10,80],[16,340]]){
    const b=measure(200,y,{kind:'tower'})
    b.baseY=baseY
    const controls=y===10?[{left:0,top:0,right:740,bottom:100}]:[]
    fitTowerBar(game,b,740,320,controls,[])
    assert.deepEqual([b.x,b.y,b.scale],[200,y,.5])
  }
})

test('tower guard fits beside Cancel and only borrows an empty team alert slot',()=>{
  const rect=(left,top,right,bottom)=>({left,top,right,bottom})
  const alert=rect(525,41,651,79),score=rect(564,3,680,39),cancel=rect(632,58,685,112)
  const controls=[alert,score,cancel,rect(683,3,725,39),rect(698,49,725,134)]
  const guard=[...unitBars.tower.guard]
  for(const live of [false,true]){
    const b=unitBar(game,{kind:'tower',hp:800,max:1200,team:1},644,-6,740/9/186,82)
    b.baseY=71
    b.core=rect(638,4,658,24)
    fitTowerBar(game,b,740,320,controls,[],live?null:alert)
    if(live){
      assert.deepEqual([b.x,b.y],[644,-6])
      continue
    }
    placeUnitBars([b],[],740,320)
    assert.equal(b.scale,.32)
    assert.ok(b.bounds.top>score.bottom&&b.bounds.right<cancel.left&&b.bounds.right<b.core.left)
    assert.ok(b.bounds.bottom<b.baseY&&b.x>=644-b.width)
    assert.deepEqual(b.guard,[-guard[0],guard[1],guard[2]])
    assert.equal(b.bounds.left,b.x+(b.guard[0]-b.guard[2]/2)*b.scale)
    assert.deepEqual(unitBars.tower.guard,guard)
  }
})

test('a clipped tower clears a live team alert and keeps the same empty slot through a drag',()=>{
  const alert={left:525,top:41,right:651,bottom:79}
  const cancel={left:632,top:58,right:685,bottom:112}
  const signals={left:698,top:49,right:725,bottom:134}
  const score={left:564,top:3,right:680,bottom:39}
  function fit(live,drag,occupied=[]){
    const b=measure(644,-6,{kind:'tower'})
    b.baseY=71
    b.core={left:638,top:4,right:658,bottom:24}
    const hud=[alert,signals,score]
    if(drag)hud.push(cancel)
    fitTowerBar(game,b,740,320,hud,occupied,live?null:alert)
    placeUnitBars([b],[],740,320)
    return b
  }
  const idle=fit(false,false),drag=fit(false,true),live=fit(true,false)
  assert.deepEqual(idle.bounds,drag.bounds)
  assert.deepEqual(idle.guard,drag.guard)
  assert.ok(idle.bounds.top>score.bottom&&idle.bounds.right<cancel.left)
  assert.ok(live.bounds.top>alert.bottom&&live.bounds.top>live.baseY)
  assert.ok(live.bounds.right<signals.left&&Math.abs(live.x-644)<live.width/4)
  assert.equal(fit(true,false,[live.bounds]).y,-6)
})

test('side towers fit the APK shield between team reports, signals and the screen edge',()=>{
  const buttons=[{left:282,right:314,top:54,bottom:162},{left:172,right:262,top:94,bottom:129},
    {left:282,right:314,top:168,bottom:200},{left:6,right:186,top:277,bottom:306}]
  const enemy={left:160,right:252,top:204,bottom:232}
  for(const x of [11,309]){
    const right=x>160
    const b=measure(x,right?115:266,{kind:'tower'},'Battle_bgHp_Select')
    b.baseY=right?180:332
    b.core=right?{left:303,right:320,top:124,bottom:141}:{left:-3,right:14,top:280,bottom:297}
    fitTowerBar(game,b,320,568,buttons,[enemy])
    placeUnitBars([b],[],320,568)
    const a=b.bounds
    assert.ok(a.left>=2&&a.right<=318)
    assert.ok(Math.abs(b.x-x)<=b.left+b.right)
    assert.ok(b.guard&&b.highlight)
    assert.equal(b.guard[0],right?-145:145)
    for(const r of [...buttons,b.core,enemy]){
      assert.ok(a.left>=r.right||a.right<=r.left||a.top>=r.bottom||a.bottom<=r.top)
    }
  }
})

test('a narrow tower strip clears the active effect and the entire signal column',()=>{
  const effects={left:170,right:278,top:100,bottom:132}
  const signals={left:281.6,right:314,top:54,bottom:162.4}
  const ally={left:144,right:240,top:160,bottom:184}
  const core={left:302,right:320,top:124,bottom:141}
  for(const selection of [false,'Battle_bgHp_Select']){
    const b=unitBar(game,{kind:'tower',hp:800,max:1200,team:1},308.51,114.72,.374,93,selection)
    Object.assign(b,{baseY:180.46,core})
    fitTowerBar(game,b,320,568,[effects,signals],[ally])
    placeUnitBars([b],[],320,568)
    const a=b.bounds
    assert.ok(a.right<=signals.left-3&&a.left>=3)
    assert.ok(a.top>=effects.bottom+3&&a.bottom<=ally.top-3)
    assert.equal(b.guard[0],-145)
    assert.equal(!!b.highlight,!!selection)
  }
})

test('only a tower still projecting into view can bring a side plate and its timers back onscreen',()=>{
  for(const x of [391,420]){
    const b=measure(x,201,{kind:'tower'})
    b.baseY=285
    b.body={left:x-11,right:x+15,top:211,bottom:297}
    b.core={left:x-7,right:x+15,top:211,bottom:233}
    b.labels=[{},{}]
    b.labelHalf=41
    b.above+=31
    fitTowerBar(game,b,390,844,[{left:343,right:382,top:60,bottom:238}],[])
    placeUnitBars([b],[],390,844)
    if(x===420){
      assert.equal(b.x,x)
      assert.equal(b.bounds,null)
      continue
    }
    assert.ok(b.bounds.right<=341&&b.bounds.left>=2)
    assert.ok(b.bounds.top<=b.y-31)
    assert.equal(b.timerX,b.x)
    assert.equal(b.labels.length,2)
  }
})

test('the tower beside Azure Golem clears the skill buttons in both phone projections',()=>{
  const portrait=[[198,434,243,479],[254,402,299,447],[286,446,317,477]]
  const landscape=[[706,135,734,163],[662,166,706,211],[693,211,725,242],[605,199,650,244]]
  for(const [w,x,y,baseY,scale] of [[320,273,402,468,.374],[320,309,443,512,.374],
    [740,624,199,275,.442],[740,741,221,307,.442]]){
    const h=w===320?568:320
    const hud=(w===320?portrait:landscape).map(([left,top,right,bottom])=>({left,top,right,bottom}))
    const match={...game,locked:()=>w===320}
    const b=unitBar(match,{kind:'tower',hp:800,max:1200,team:0},x,y,scale,93)
    b.baseY=baseY
    b.body={left:x-58,right:x+8,top:y+15,bottom:baseY+10}
    const hero={left:x-160,right:x-85,top:y-35,bottom:y-4}
    fitTowerBar(match,b,w,h,hud,[hero])
    placeUnitBars([b],[],w,h)
    const r=b.bounds
    assert.ok(r.left>=2&&r.right<=w-2)
    assert.ok(b.y<y&&y-b.y<baseY-y)
    assert.ok(Math.abs(x-b.x)<=b.left+b.right)
    if(w===740)assert.equal(b.guard[0],-145)
    else assert.equal(b.guard,null)
    for(const a of [...hud,hero])assert.ok(r.left>=a.right||r.right<=a.left||r.top>=a.bottom||r.bottom<=a.top)
  }
})

test('tower bars stay anchored if the controls are clear or a nearby hero fills the only free row',()=>{
  const skill={left:180,right:240,top:380,bottom:440}
  const hero={left:30,right:290,top:280,bottom:380}
  for(const hud of [[],[skill]]){
    const b=measure(155,394,{kind:'tower'})
    b.baseY=460
    fitTowerBar(game,b,320,568,hud,[hero])
    assert.deepEqual([b.x,b.y,b.scale,b.guard],[155,394,.5,b.style.guard])
  }
})

test('Falcon and Sprite strips clear the hero even with no threat icon or caption',()=>{
  const hero={left:103,right:198,top:273,bottom:296}
  for(const buff of ['falcon','sprite'])for(const caption of [false,true]){
    const u={kind:'neutral',buff,wild:{},sideObjective:true,team:2,hp:100}
    const b=unitBar(game,u,174,277,.32,36,null,null)
    if(caption)Object.assign(b,{left:49,right:49,campHalf:49,above:b.above+16})
    const occupied=[hero]
    placeUnitBars([b],occupied,320,568)
    fitCampThreats([b],[{bounds:hero}],occupied,[],320,568)
    assert.ok(b.bounds.bottom<hero.top)
    assert.equal(b.x,174)
    assert.equal(b.y+b.below,b.bounds.bottom)
    assert.equal(b.bounds,occupied.at(-1))
    if(caption)assert.equal(b.labelX,b.x)
  }
})

test('Fire Beak health clears the hero stack count without moving its warning or tap area',()=>{
  for(const mirror of [false,true]){
    const x=v=>mirror?844-v:v
    const box=(a,b,top,bottom)=>({left:mirror?x(b):x(a),right:mirror?x(a):x(b),top,bottom})
    const hero=box(347,504,113.5,150.5),body=box(410,433,149.5,183.5)
    const bars=[{bounds:hero,campBody:body}]
    const b={x:x(456),y:164.5,width:46,h:6,above:27,below:17,left:mirror?49:45,right:mirror?45:49,
      labelX:x(456),campHalf:45,threat:'Battle_MonsterIcon',threatLeft:mirror}
    const occupied=[hero]
    placeUnitBars([b],occupied,844,390)
    const original={...b.bounds}
    fitCampCaptions([b],bars,occupied,[],844,null,null,390)
    assert.deepEqual(b.bounds,original)
    assert.equal(b.x,x(456))
    assert.equal(b.labelX,x(552))
    assert.equal(b.labelY,171.5)
    const slot=occupied.at(-1)
    assert.deepEqual([slot.left,slot.right,slot.top,slot.bottom],[b.labelX-45,b.labelX+45,159.5,175.5])
    assert.equal(b.threatLeft,mirror)
  }
})

test('Tempest reserves the full opening frame for control immunity without widening its tap strip',()=>{
  const props={tempest:true,vanguard:true,indomitable:92}
  const immune=measure(170,110,props)
  const ordinary=measure(170,110,{...props,indomitable:90})
  assert.equal(immune.resisting,true)
  assert.ok(immune.above>=29)
  assert.ok(ordinary.above<immune.above)
  assert.equal(immune.width,ordinary.width)
})

test('a Sprite caption trapped between the shop and hero lifts its entire selectable strip',()=>{
  const hero={left:338,right:478,top:169,bottom:208}
  const shop={left:0,right:287,top:0,bottom:280}
  const u={kind:'neutral',buff:'sprite',wild:{},sideObjective:true,team:2,hp:5385}
  const b=unitBar(game,u,359,207,.38,70,null,null)
  Object.assign(b,{left:72,right:72,campHalf:72,above:b.above+16})
  const occupied=[hero]
  placeUnitBars([b],occupied,1280,720)
  fitCampThreats([b],[{bounds:hero}],occupied,[shop],1280,720)
  const campBody={left:398,right:451,top:202,bottom:270}
  fitCampCaptions([b],[{bounds:hero,campBody}],occupied,[shop],1280,null,null,720)
  assert.ok(b.bounds.bottom<hero.top)
  assert.equal(b.y+b.below,b.bounds.bottom)
  assert.equal(b.y-b.above,b.bounds.top)
  assert.equal(b.bounds,occupied.at(-1))
})
