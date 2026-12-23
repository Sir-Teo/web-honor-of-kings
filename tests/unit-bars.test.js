import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {unitBars,unitParts,barSources} from '../web/assets/unit-bars.js'
import {unitBar,placeUnitBars,clearWave} from '../web/unit-bars.js'
import {barHistory} from '../web/health.js'

const game={time:90,player:{hp:100,team:0,x:0,y:0},settings:{},units:[],locked:()=>false}
const measure=(x,y,props={},selection=false,threat=null)=>unitBar(game,
  {kind:'minion',hp:800,max:1200,team:1,x:1,y:0,...props},x,y,.5,93,selection,threat)
function check(boxes,w,h){
  for(const [i,a] of boxes.entries()){
    assert.ok(a.left>=0&&a.right<=w&&a.top>=0&&a.bottom<=h)
    for(const b of boxes.slice(i+1))
      assert.ok(a.left>=b.right||a.right<=b.left||a.top>=b.bottom||a.bottom<=b.top)
  }
}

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

test('guard, repair and highlight fit together on the right edge of the viewport',()=>{
  const t=measure(312,112,{kind:'tower'}),c=measure(312,182,{kind:'base'},'Battle_bgHp_Select2')
  assert.deepEqual(t.guard,[145,6,54])
  assert.deepEqual(c.guard,[211,8,68])
  assert.ok(c.repair)
  const boxes=[]
  placeUnitBars([t,c],[],boxes,[],320,300)
  check(boxes,320,300)
  for(const b of [t,c]){
    assert.ok(b.x<312)
    assert.equal(b.bounds.right,b.x+(b.guard[0]+b.guard[2]/2)*b.scale)
  }
})

test('six lane units fit by their models and give the selected unit its anchor',()=>{
  const wave=Array.from({length:6},(_,i)=>measure(260+i*5,200,{},i===5?'Battle_bgHp_Select2':false))
  const selected=wave[5],hero={x:270,y:190,width:93}
  clearWave([hero],[wave[0]])
  assert.equal(hero.y,190)
  clearWave([hero],wave)
  assert.ok(hero.y<190&&hero.y>=155)
  const hud=[{left:110,right:410,top:0,bottom:66}]
  const torso={left:249,right:288,top:217,bottom:265}
  const boxes=[{left:195,right:320,top:hero.y-10,bottom:hero.y+24}]
  placeUnitBars(wave,[{body:torso}],boxes,hud,540,320)
  assert.deepEqual([selected.x,selected.y],[285,200])
  assert.equal(boxes.length,7)
  check(boxes.concat(hud,torso),540,320)
  for(const b of wave)assert.ok(Math.abs(b.y-200)<=44)
})

test('a recent minion offset yields to new obstacles and clears after a missed draw',()=>{
  const view=barHistory(),unit=measure(160,145).u
  const hud=[{left:145,right:175,top:140,bottom:155}]
  function draw(t,blocks){
    const b=measure(160,145)
    b.u=unit
    view.begin([],[b],game.player,t)
    const occupied=[]
    placeUnitBars([b],[],occupied,blocks,320,300)
    return b
  }
  const first=draw(1,hud)
  assert.notEqual(first.y,145)
  const second=draw(1.03,[...hud,first.bounds])
  assert.equal(second.tryY,first.y)
  check([...hud,first.bounds,second.bounds],320,300)
  assert.equal(draw(1.06,[{left:0,right:320,top:0,bottom:300}]).bounds,null)
  const free=draw(1.09,[])
  assert.equal(free.previous,undefined)
  assert.deepEqual([free.x,free.y],[160,145])
})

test('a moving minion stays on its side of a crowded row through a refit',()=>{
  const view=barHistory(),unit=measure(160,100).u
  const row={left:80,right:240,top:90,bottom:114}
  function draw(t,y,blocks){
    const b=measure(160,y)
    b.u=unit
    view.begin([],[b],game.player,t)
    const occupied=[]
    placeUnitBars([b],[],occupied,blocks,320,200)
    assert.ok(b.bounds)
    check([...blocks,b.bounds],320,200)
    return b
  }
  const first=draw(1,100,[row])
  assert.ok(first.bounds.bottom<row.top)
  // The quick reuse window has elapsed. A fresh search would now
  // prefer the lower opening by two pixels.
  const second=draw(1.16,101,[row])
  assert.equal(second.tryY,undefined)
  assert.ok(Math.abs(second.y-first.y)<1)
  const ceiling={left:80,right:240,top:0,bottom:79.5}
  const third=draw(1.19,102,[ceiling,row])
  assert.ok(third.bounds.bottom<row.top)
  // When the gap actually closes, moving to the other side is necessary.
  ceiling.bottom=82
  assert.ok(draw(1.22,103,[ceiling,row]).bounds.top>row.bottom)
  assert.equal(draw(1.25,104,[]).y,104)
})

test('crowded columns recheck earlier blockers and prefer the upper slot on ties',()=>{
  const row=(top,bottom)=>({left:100,right:220,top,bottom})
  for(const [bottom,y] of [[115,81],[114,118]]){
    const bar=measure(160,100)
    // The center blocker sends the first two attempts to 91 and 109.
    // Both land on rows already visited in the initial scan.
    const hud=[row(89,94),row(110,bottom),row(99,105)]
    const boxes=[]
    placeUnitBars([bar],[],boxes,hud,320,200)
    assert.deepEqual([bar.x,bar.y],[160,y])
    check([...hud,...boxes],320,200)
  }
})

test('a side column ignores obstacles from the previous column',()=>{
  const bar=measure(160,100)
  const hud=[{left:159,right:161,top:0,bottom:200},{left:110,right:140,top:0,bottom:200}]
  const boxes=[]
  placeUnitBars([bar],[],boxes,hud,320,200)
  assert.deepEqual([bar.x,bar.y],[182,100])
  check([...hud,...boxes],320,200)
})

test('the scoreboard displaces a tower bar without covering the core or a passing wave',()=>{
  const tower=measure(610,31,{kind:'tower',hp:1200})
  const wave=measure(606,49)
  const hud=[{left:535,right:844,top:0,bottom:41}]
  tower.core={left:597,right:621,top:44,bottom:65}
  const boxes=[]
  placeUnitBars([tower,wave],[],boxes,hud,844,390)
  assert.equal(boxes.length,2)
  check(boxes.concat(hud,tower.core),844,390)
})

test('a full-health tower can move clear of a dense fight before the first hit',()=>{
  const tower=measure(370,100,{kind:'tower',hp:1200})
  const boxes=[{left:264,right:476,top:0,bottom:172}]
  placeUnitBars([tower],[],boxes,[],740,320)
  assert.ok(tower.bounds)
  check(boxes,740,320)
})

test('two tower timers fit beside stacked heroes without shrinking their text',()=>{
  const tower=unitBar(game,{kind:'tower',hp:1200,max:1200,team:1,x:1,y:0},119,163,.374,70)
  tower.labels=['Disabled','Fortified']
  tower.labelHalf=37
  tower.above+=31
  const boxes=[
    {left:91,right:185,top:122,bottom:178},
    {left:104,right:196,top:199,bottom:227}
  ]
  const hud=[
    {left:0,right:91,top:0,bottom:147},
    {left:100,right:232,top:51,bottom:89},
    {left:281,right:314,top:54,bottom:242}
  ]
  const body={left:110,right:170,top:228,bottom:260}
  placeUnitBars([tower],[{body}],boxes,hud,320,568)
  assert.ok(tower.bounds&&tower.bounds.right<=91)
  assert.ok(tower.left>=tower.labelHalf&&tower.right>=tower.labelHalf)
  assert.ok(tower.above>=tower.style.top*tower.scale+31)
  check([...boxes,...hud,body],320,568)
})

test('a timed tower clears stacked heroes and the HUD, without inventing offscreen targets',()=>{
  const t=measure(318,46,{kind:'tower'})
  t.labels=['Disabled','Fortified']
  t.above+=31
  const hud=[{left:132,right:249,top:1,bottom:33}]
  const boxes=[{left:288,right:413,top:26,bottom:123}]
  const off=measure(-70,10),clipped=measure(3,140),free=measure(600,205)
  placeUnitBars([off,t,free,clipped],[],boxes,hud,740,320)
  assert.ok(t.bounds&&clipped.bounds&&!off.bounds)
  assert.deepEqual([free.x,free.y],[600,205])
  assert.equal(boxes.length,4)
  check(boxes.concat(hud),740,320)
  placeUnitBars([t],[],[],[],75,200)
  assert.equal(t.bounds,null)
})

for(const shield of [false,true])test('a tower leaving its compact timer slot slides over clear rows, shield='+shield,()=>{
  const u={kind:'tower',team:1,hp:1200,max:1200,x:49,y:51.9}
  const view=barHistory()
  // Projected positions when Fortified expires during a 740 × 320 pan.
  const siege={...game,locked:()=>!shield}
  const bar=()=>unitBar(siege,u,365,91,740/9/186,740/9)
  const hud=[{left:332,right:560,top:4,bottom:32}]
  const allies=[{left:304,right:413,top:93,bottom:125},{left:357,right:465,top:60,bottom:92}]
  const before=bar()
  view.begin([],[before],game.player,94)
  Object.assign(before.layout,{x:320,y:57,solved:-Infinity})
  let prev=before.layout
  for(let i=1;i<=6;i++){
    const b=bar(),x=prev.x,y=prev.y
    view.begin([],[b],game.player,94+i/30)
    const boxes=allies.slice()
    placeUnitBars([b],[],boxes,hud,740,320)
    assert.ok(b.bounds)
    check(boxes.concat(hud),740,320)
    assert.ok(Math.hypot(b.x-x,b.y-y)<17)
    assert.ok(b.x>x||x===365)
    assert.deepEqual([b.layout.x,b.layout.y],[b.x,b.y])
    prev=b.layout
  }
  assert.equal(prev.x,365)
})
