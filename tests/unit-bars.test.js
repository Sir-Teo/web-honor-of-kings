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
