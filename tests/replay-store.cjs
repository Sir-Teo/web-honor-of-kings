const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

// Hold an oversized save between eviction and rollback. A second tab
// should be able to read the evicted track, then persist its own replay.
async function check(first,second){
  for(const tab of [first,second])await tab.evaluate(async()=>{
    window.replays=await import('./replay-store.js')
    window.track=(id,size=2e6)=>{
      const data=new Uint8Array(size)
      // Compressible fixtures can fit even when the disk should be full.
      for(let i=0;i<size;i+=65536)crypto.getRandomValues(data.subarray(i,i+65536))
      return {id,data}
    }
  })
  await first.evaluate(async()=>{
    for(const id of ['a','b'])await replays.saveReplay(id,track(id),20)
    // Delay only the game's completion callback. The actual delete must
    // already be committed so an unprotected read would see a missing key.
    const remove=IDBCursor.prototype.delete
    IDBCursor.prototype.delete=function(){
      IDBCursor.prototype.delete=remove
      const request=remove.call(this),tx=request.transaction,complete=tx.oncomplete
      tx.oncomplete=e=>{window.resume=()=>complete.call(tx,e)}
      return request
    }
    window.oversized=track('c',13e6)
    window.saving=replays.saveReplay('c',oversized,20).then(()=>{window.finished=true})
  })
  await first.waitForFunction(()=>window.resume||window.finished,null,{polling:50})
  assert.equal(await first.evaluate(()=>typeof window.resume),'function','No eviction under the test quota')
  await second.evaluate(async()=>{
    window.read=replays.loadReplay('a')
    window.write=replays.saveReplay('d',track('d'),20)
    // Let the browser receive both lock requests before releasing the first tab.
    await navigator.locks.query()
  })
  assert.ok(await first.evaluate(async()=>{
    resume()
    await saving
    return await replays.loadReplay('c')===oversized
  }))
  assert.equal(await second.evaluate(async()=>{
    const replay=await read
    await write
    return replay?.id
  }),'a')
  // Reload to verify disk contents independently of the two in-memory tracks.
  await second.reload()
  const saved=await second.evaluate(async()=>{
    const {loadReplay}=await import('./replay-store.js')
    const tracks=await Promise.all(['a','b','c','d'].map(loadReplay))
    return tracks.map(track=>track?.id??null)
  })
  assert.deepEqual(saved,['a','b',null,'d'])
}

async function run(){
  const url=process.argv[2]||'http://127.0.0.1:4180/',origin=new URL(url).origin
  const browser=await launchChrome(),context=await browser.newContext()
  let session,timer
  try{
    const first=await context.newPage(),second=await context.newPage()
    await Promise.all([first.goto(url),second.goto(url)])
    session=await context.newCDPSession(first)
    await session.send('Storage.overrideQuotaForOrigin',{origin,quotaSize:12e6})
    const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Replay recovery stalled')),30000)})
    await Promise.race([check(first,second),timeout])
    console.log('Two-tab replay read, quota rollback and save after reload OK')
  }finally{
    clearTimeout(timer)
    await session?.send('Storage.overrideQuotaForOrigin',{origin}).catch(()=>{})
    await context.close()
    await browser.close()
  }
}
run().catch(error=>{console.error(error);process.exitCode=1})
