import test from 'node:test'
import assert from 'node:assert/strict'
import {placement,layoutFor,conflictingButtons,followZone} from '../web/touch-layout.js'

test('saved centers and control sizes stay finite and unknown keys are ignored',()=>{
  assert.equal(placement({x:Infinity,y:1}),null)
  assert.equal(placement({x:1,y:'40%'}),null)
  assert.deepEqual(placement({x:-2,y:3,size:900,opacity:-1}),{x:0,y:1,size:150,opacity:40})
  assert.deepEqual(placement({x:.6,y:.5,size:NaN,opacity:'0'}),{x:.6,y:.5,size:100,opacity:100})
  assert.deepEqual(layoutFor({portrait:{all:{attack:null,typo:{x:0,y:.5}}}},'portrait',142),{})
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

test('follow starts in the original lower left or around the repositioned joystick',()=>{
  const box={left:0,top:0,width:1000,height:400}
  assert.deepEqual(followZone(box),{left:0,top:220,right:400,bottom:400})
  assert.deepEqual(followZone(box,{left:860,top:280,width:120,height:120}),{left:600,top:220,right:1000,bottom:400})
  assert.deepEqual(followZone(box,{left:440,top:140,width:120,height:120}),{left:300,top:110,right:700,bottom:290})
})
