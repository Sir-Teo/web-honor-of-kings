import test from 'node:test'
import assert from 'node:assert/strict'

// A quota failure rolls back deletes and puts together. Chromium checks
// incoming bytes before crediting any deletes in the current transaction.
function database(t,capacity){
  const saved=new Map()
  function transaction(){
    const tx={},pending=new Map(saved)
    let usage=[...saved.values()].reduce((n,track)=>n+track.size,0)
    const store={
      put(track,id){
        pending.set(id,structuredClone(track))
        usage+=track.size
        return {result:id}
      },
      delete(id){pending.delete(id);return {}},
      get(id){return {result:pending.get(id)}},
      openCursor(){
        const key=[...pending.keys()].sort()[0]
        const query={result:key&&{key,value:pending.get(key),delete:()=>pending.delete(key)}}
        queueMicrotask(()=>query.onsuccess())
        return query
      },
      getAllKeys(){
        const query={result:[...pending.keys()].sort()}
        queueMicrotask(()=>query.onsuccess?.())
        return query
      }
    }
    tx.objectStore=()=>store
    setImmediate(()=>{
      if(usage>capacity){
        tx.error=new DOMException('Disk full','QuotaExceededError')
        return tx.onabort()
      }
      saved.clear()
      for(const [key,track] of pending)saved.set(key,track)
      tx.oncomplete?.()
    })
    return tx
  }
  globalThis.indexedDB={open(){
    const request={result:{transaction,close(){}}}
    queueMicrotask(()=>request.onsuccess())
    return request
  }}
  t.after(()=>{delete globalThis.indexedDB})
  return saved
}

test('a replay that cannot fit even on its own leaves all previous replays intact',async t=>{
  const {saveReplay,loadReplay}=await import('../web/replay-store.js?oversize')
  const saved=database(t,3)
  for(const id of ['a','b','c'])await saveReplay(id,{size:1},3)
  await saveReplay('d',{size:4},3)
  assert.deepEqual([...saved.keys()].sort(),['a','b','c'])
  assert.deepEqual(await loadReplay('a'),{size:1})
  assert.deepEqual(await loadReplay('d'),{size:4})
})

test('replays drop just enough oldest entries to fit both the count and disk limits',async t=>{
  const {saveReplay}=await import('../web/replay-store.js?capacity')
  const saved=database(t,4)
  for(const id of ['a','b','c','d'])await saveReplay(id,{size:1},3)
  assert.deepEqual([...saved.keys()],['b','c','d'])
  await saveReplay('e',{size:3},3)
  assert.deepEqual([...saved.keys()],['d','e'])
})

test('a synchronous cloning error does not evict a replay',async t=>{
  const {saveReplay}=await import('../web/replay-store.js?clone')
  const saved=database(t,1)
  await saveReplay('a',{size:1},1)
  await saveReplay('b',{size:1,invalid:()=>{}},1)
  assert.deepEqual([...saved.keys()],['a'])
})
