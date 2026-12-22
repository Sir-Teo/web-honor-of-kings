import test from 'node:test'
import assert from 'node:assert/strict'
import {onPanelClose} from '../web/dialog.js'

test('a queued close releases only the old screen when its dialog immediately reopens',()=>{
  const dialog=new EventTarget(),released=[]
  let current='old'
  dialog.contains=panel=>current===panel
  dialog.open=true
  const watch=panel=>onPanelClose(dialog,panel,()=>released.push(panel))
  watch(current)
  current='new'
  watch(current)
  dialog.dispatchEvent(new Event('close'))
  assert.deepEqual(released,['old'])
  dialog.open=false
  dialog.dispatchEvent(new Event('close'))
  dialog.dispatchEvent(new Event('close'))
  assert.deepEqual(released,['old','new'])
})

test('closing a nested editor detaches it from the parent dialog',()=>{
  const parent=new EventTarget(),editor=new AbortController()
  let calls=0
  onPanelClose(parent,{},()=>calls++,editor.signal)
  editor.abort()
  parent.dispatchEvent(new Event('close'))
  assert.equal(calls,0)
})
