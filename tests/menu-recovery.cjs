const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

// Dead ends outside combat: results closed by the browser, a draft that is
// already loading its match, and replays on a full disk.
async function run(){
  const browser=await launch(),errors=[],url=process.argv[2]||'http://127.0.0.1:4180/'
  const open=async options=>{
    const p=await browser.newPage({viewport:{width:1280,height:720},...options})
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(20000)
    return p
  }
  async function results(){
    const p=await open({reducedMotion:'reduce'})
    await p.goto(url)
    await p.click('#play')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      Match.prototype.tick=function(dt){
        tick.call(this,dt)
        if(this.time>.2&&this.winner===null)this.winner=0
      }
    })
    await p.click('.confirm button')
    await p.waitForSelector('.results')
    for(let i=0;i<8;i++){
      await p.keyboard.press('Escape')
      await p.waitForTimeout(200)
    }
    await p.waitForSelector('dialog[open] .results')
    await p.close()
  }
  async function draft(){
    const p=await open()
    let release
    const gate=new Promise(resolve=>{release=resolve})
    await p.route('**/battle.js',async route=>{await gate;await route.continue()})
    await p.goto(url)
    await p.click('#banPick')
    await p.waitForSelector('#bpGrid')
    await p.waitForFunction(()=>{
      if(document.querySelector('main').dataset.phase==='ready')return true
      document.querySelector('#bpConfirm').click()
    },null,{polling:200,timeout:60000})
    await p.click('#bpConfirm')
    await p.waitForFunction(()=>document.querySelector('#bpConfirm').textContent==='Loading…')
    assert.ok(await p.evaluate(()=>document.querySelector('main').inert))
    await p.evaluate(()=>document.querySelector('dialog').showModal())
    release()
    await p.waitForSelector('#score b')
    assert.ok(await p.evaluate(()=>!document.querySelector('main').inert&&!document.querySelector('dialog').open))
    await p.close()
  }
  async function replays(){
    const p=await open()
    await p.goto(url)
    const session=await p.context().newCDPSession(p)
    await session.send('Storage.overrideQuotaForOrigin',{origin:new URL(url).origin,quotaSize:12e6})
    const {kept,after,available,restored}=await p.evaluate(async()=>{
      const {saveReplay,loadReplay}=await import('./replay-store.js')
      function track(size){
        const data=new Uint8Array(size)
        for(let j=0;j<data.length;j+=65536)crypto.getRandomValues(data.subarray(j,j+65536))
        return {version:1,data}
      }
      for(let i=1;i<=6;i++){
        const replay=track(3e6)
        replay.data[0]=i
        await saveReplay('replay-'+i,replay,20)
      }
      const db=await new Promise(done=>{const r=indexedDB.open('hok.map-replays',1);r.onsuccess=()=>done(r.result)})
      const keys=()=>new Promise(done=>{const r=db.transaction('tracks').objectStore('tracks').getAllKeys();r.onsuccess=()=>done(r.result)})
      const kept=await keys(),oversized=track(13e6)
      await saveReplay('replay-7',oversized,20)
      const after=await keys(),available=await loadReplay('replay-7')===oversized
      const restored=await new Promise(done=>{
        const r=db.transaction('tracks').objectStore('tracks').getAll()
        r.onsuccess=()=>done(r.result.map(track=>'replay-'+track.data[0]))
      })
      db.close()
      return {kept,after,available,restored}
    })
    assert.equal(kept.at(-1),'replay-6')
    assert.ok(kept.length<6)
    assert.deepEqual(after,kept)
    assert.deepEqual(restored,kept)
    assert.ok(available)
    await p.close()
  }
  try{
    await results();await draft();await replays()
    assert.deepEqual(errors,[])
    console.log('results, loading draft and full replay storage OK')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
