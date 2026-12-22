import test from 'node:test'
import {copyLayout} from '../web/layout-editor.js'
import {swapFrame} from '../web/layout-feedback.js'
import assert from 'node:assert/strict'
import {placement,layoutFor,conflictingButtons,followZone,swapSkills,keepsPortraitArc} from '../web/touch-layout.js'

test('saved centers and control sizes stay finite and unknown keys are ignored',()=>{
  assert.equal(placement({x:Infinity,y:1}),null)
  assert.equal(placement({x:1,y:'40%'}),null)
  assert.deepEqual(placement({x:-2,y:3,size:900,opacity:-1}),{x:0,y:1,size:150,opacity:40})
  assert.deepEqual(placement({x:.6,y:.5,size:NaN,opacity:'0'}),{x:.6,y:.5,size:100,opacity:100})
  assert.deepEqual(layoutFor({portrait:{all:{attack:null,typo:{x:0,y:.5}}}},'portrait',142),{})
})

test('stock opacity preserves its home slot and rejects malformed position overrides',()=>{
  const dim={slot:'lastHit',size:100,opacity:40}
  const all={lastHit:dim,attack:dim,attackTower:{...dim,slot:'attackTower',size:120},
    skill0:{...dim,slot:'skill0',opacity:100}}
  const layout=layoutFor({portrait:{all}},'portrait',142)
  assert.deepEqual(layout,{lastHit:dim})
  assert.ok(keepsPortraitArc(layout))
  const rect={x:0,y:0,width:30,height:30}
  assert.deepEqual(conflictingButtons({attack:rect,lastHit:rect},layout),[])
})

test('each hero inherits the global preset until its own orientation has a layout',()=>{
  const a={x:.25,y:.75,size:105,opacity:90}
  const plans={portrait:{all:{stick:a},142:{skill1:a}},landscape:{all:{attack:a}}}
  assert.deepEqual(layoutFor(plans,'portrait',142),{skill1:a})
  assert.deepEqual(layoutFor(plans,'portrait',153),{stick:a})
  assert.deepEqual(layoutFor(plans,'landscape',142),{attack:a})
  layoutFor(plans,'portrait',153).stick.size=130
  assert.equal(plans.portrait.all.stick.size,105)
})

test('warn about crowded circles only when the player moved or resized one',()=>{
  const buttons={common:{x:10,y:10,width:50,height:50},recall:{x:49,y:10,width:50,height:50}}
  assert.deepEqual(conflictingButtons(buttons,{}),[])
  assert.deepEqual(conflictingButtons(buttons,{recall:{}}),['common','recall'])
  buttons.recall.y=49
  assert.deepEqual(conflictingButtons(buttons,{common:{}}),[])
})

test('floating modes use the APK touch area and keep it inside the safe region after layout edits',()=>{
  const box={left:0,top:0,width:1136,height:640}
  const zone=(rect,stick)=>Object.values(followZone(rect,stick)).map(n=>+n.toFixed(3))
  assert.deepEqual(zone(box),[0,220.789,500.248,640])
  assert.deepEqual(zone(box,{left:930,top:495,width:120,height:120}),[635.752,220.789,1136,640])
  assert.deepEqual(zone(box,{left:508,top:260,width:120,height:120}),[317.876,110.395,818.124,529.605])
  assert.deepEqual(zone({...box,left:38,top:12}),[38,232.789,538.248,652])
})

test('a swap preserves button settings and exchanges responsive sockets or free positions',()=>{
  const free={x:.36,y:.64,size:120,opacity:60}
  const plan={skill0:free,skill2:{slot:'skill2',size:90,opacity:75}}
  const next=swapSkills(plan,'skill0','skill2')
  assert.deepEqual(next,{skill0:{slot:'skill2',size:120,opacity:60},skill2:{...free,size:90,opacity:75}})
  assert.deepEqual(swapSkills(next,'skill2','skill0'),plan)
  assert.deepEqual(plan.skill0,free)
  assert.equal(swapSkills(plan,'attack','skill2'),plan)
  assert.equal(swapSkills(plan,'skill0','skill0'),plan)
  const saved=layoutFor({portrait:{all:next}},'portrait',142)
  assert.deepEqual(saved,next)
  assert.equal(keepsPortraitArc(saved),false)
  assert.deepEqual(layoutFor({portrait:{all:{skill0:{slot:'attack'},skill1:{slot:'shadow'},
    skill2:{slot:'__proto__'},stick:{slot:'skill2'}}}},'portrait',142),{})
})

test('swapping back restores default positions and identical clearances keep portrait targeting',()=>{
  for(const [a,b,arc] of [['skill0','skill1',true],['common','recovery',true],['skill2','recall',false]]){
    const swap=swapSkills({},a,b)
    assert.equal(keepsPortraitArc(swap),arc)
    assert.deepEqual(swapSkills(swap,b,a),{})
  }
})

test('copy to all overwrites only compatible layouts in this orientation',()=>{
  const old={stick:{x:.27,y:.6,size:120,opacity:80}}
  const next=swapSkills({},'skill1','skill2')
  const layouts={portrait:{all:old,142:next,166:old},landscape:{all:old,166:next}}
  copyLayout(layouts,'portrait',142)
  assert.deepEqual(layouts.portrait,{all:next,153:old})
  assert.deepEqual(layouts.landscape,{all:old,166:next})
  const gao=swapSkills({},'skill1','shadow')
  layouts.portrait[153]=gao
  copyLayout(layouts,'portrait','153')
  assert.deepEqual(layouts.portrait.all,next)
  copyLayout(layouts,'portrait','166')
  assert.deepEqual(layouts.portrait[153],gao)
  assert.deepEqual(layoutFor(layouts,'portrait',153),gao)
})

test('successful swap respects burst caps, finite frame data, fading and end times',()=>{
  assert.deepEqual(swapFrame(-1),[])
  assert.equal(swapFrame(0).length,14)
  assert.equal(swapFrame(.1).filter(p=>p.cell===3).length,11)
  for(let frame=0;frame<=60;frame++){
    for(const p of swapFrame(frame/60)){
      assert.ok([p.width,p.angle,p.x,p.y,p.alpha,...p.rgb].every(Number.isFinite))
      assert.ok(p.width>=0&&p.alpha>=0&&p.alpha<=1)
      assert.ok(p.rgb.every(v=>v>=0&&v<=255))
      assert.ok(Number.isInteger(p.count)&&p.count>0)
    }
  }
  assert.ok(swapFrame(.5).every(p=>p.cell===3))
  assert.deepEqual(swapFrame(1),[])
})

test('incomplete swaps cannot stack skills on each other or break unrelated controls',()=>{
  const swap=swapSkills({},'recall','common')
  const all={...swap,skill0:{slot:'skill1'},skill1:{slot:'skill2'}}
  const read=()=>layoutFor({portrait:{all}},'portrait',142)
  assert.deepEqual(read(),swap)
  all.skill2={slot:'skill0'}
  assert.deepEqual(read(),{...swap,...swapSkills(swapSkills({},'skill0','skill1'),'skill1','skill2')})
  all.recovery={slot:'skill0'}
  const layout=read()
  const slots=['skill0','skill1','skill2','recovery'].map(k=>layout[k]?.slot??k)
  assert.equal(new Set(slots).size,slots.length)
})
