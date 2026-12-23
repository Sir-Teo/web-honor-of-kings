import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {unitBars,unitParts,barSources} from '../web/assets/unit-bars.js'
import {unitBar,placeUnitBars} from '../web/unit-bars.js'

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
