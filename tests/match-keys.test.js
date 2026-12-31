import {test} from 'node:test'
import assert from 'node:assert/strict'
import {keyActions,keyOrder,typedKey,actionKey,matchKeys} from '../web/match-keys.js'

test('each configured letter activates exactly one action on both keydown and keyup',()=>{
  const original=keyOrder({})
  for(const keyboard of ['qwerty','azerty']){
    const order=keyOrder({keyboard})
    assert.equal(order.length,keyActions.length)
    for(let i=0;i<order.length;i++)for(let j=i;j<order.length;j++){
      const next=[...order]
      ;[next[i],next[j]]=[next[j],next[i]]
      const settings={keyboard,keyLayouts:{[keyboard]:next.join('')}}
      const {move,skills,common,recall,recovery,minion,tower}=matchKeys(settings)
      assert.equal(move+skills+common+recall+recovery+minion+tower,next.join(''))
      next.forEach((letter,index)=>{
        for(const key of [letter,letter.toLowerCase()])assert.equal(actionKey({key},settings),original[index].toLowerCase())
      })
      assert.equal(actionKey({key:'Escape'},settings),'escape')
      assert.equal(actionKey({key:' '},settings),' ')
      assert.equal(actionKey({key:'è',code:'Digit7'},settings),keyboard==='azerty'?'7':'è')
    }
  }
})

test('Practice menus and gameplay agree on the AZERTY number row without Shift',()=>{
  const row=['à','&','é','"',"'",'(','-','è','_','ç']
  for(const [i,key] of row.entries()){
    const event={code:'Digit'+i,key}
    for(const read of [typedKey,actionKey]){
      assert.equal(read(event,{keyboard:'azerty'}),String(i))
      assert.equal(read(event,{keyboard:'qwerty'}),key)
      assert.equal(read({...event,key:String(i),shiftKey:true},{keyboard:'azerty'}),String(i))
      assert.equal(read({code:'Numpad'+i,key:'End'},{keyboard:'azerty'}),'end')
    }
  }
  assert.equal(typedKey({code:'KeyW',key:'z'},{keyboard:'azerty'}),'z')
})

test('corrupt or conflicting saved layouts fall back to the active preset',()=>{
  for(const qwerty of [null,{},[],123,'WASD','WASDQERGFHXX','WASDQERGFHZZ','WASDQERGFHZC<']){
    const keyLayouts={qwerty,azerty:'AQSDZERGFHWC'}
    assert.equal(keyOrder({keyLayouts}),'WASDQERGFHZC')
    assert.equal(keyOrder({keyboard:'azerty',keyLayouts}),'AQSDZERGFHWC')
  }
})

test('non-Latin layouts use the letter at the same position',()=>{
  assert.equal(actionKey({key:'в',code:'KeyD'},{}),'d')
  assert.equal(actionKey({key:'Ф',code:'KeyA'},{}),'a')
  assert.equal(actionKey({key:'ф',code:'KeyA'},{keyboard:'azerty'}),actionKey({key:'q',code:'KeyA'},{keyboard:'azerty'}))
  assert.equal(actionKey({key:'é',code:'Digit2'},{}),'é')
})
