const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function fixture(){
  const {Match}=await import('../web/game.js'),{heroes}=await import('../web/heroes.js')
  const {purchase,indexOf}=await import('../web/equipment.js')
  const {beginRecording,captureFrame,finishRecording}=await import('../web/map-recording.js')
  const {snapshot}=await import('../web/history.js')
  const g=new Match(heroes[0]),u=g.heroes[5]
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  beginRecording(g)
  g.time=18
  Object.assign(u,{x:49,y:50,gold:25000})
  Object.assign(g.player,{x:47,y:50})
  assert.ok(purchase(u,indexOf(1337)))
  captureFrame(g)
  g.time=19
  g.hurt(g.player,u,50000,false,true)
  assert.ok(u.sanctuary)
  captureFrame(g)
  for(let i=0;i<100;i++){
    g.tick(1/30)
    if(i===29){
      const other=g.heroes[6]
      other.gold=25000
      assert.ok(purchase(other,indexOf(1337)))
      g.hurt(g.player,other,50000,false,true)
      assert.ok(other.sanctuary&&!other.defeat.visible&&other.defeat.redVisible)
    }
    captureFrame(g)
  }
  assert.ok(u.hp&&!u.sanctuary)
  g.winner=1
  const track=finishRecording(g)
  // Playwright's argument transport omits Set values. Restore them
  // before handing the track to IndexedDB's structured clone.
  for(const a of track.field.actors){
    const rows=a.changes.defenseItems
    if(rows)a.changes.defenseItems=rows.map(v=>v instanceof Set?[...v]:v)
  }
  return {track,record:{...snapshot(g),replayKey:'revival-fixture'}}
}

async function run(){
  const sample=await fixture(),browser=await launch()
  try{
    for(const [width,height,flat] of [[1280,720,false],[390,844,true],[740,320,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:flat?'reduce':'no-preference'})
      const errors=[]
      page.setDefaultTimeout(18000)
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      await page.addInitScript(flat=>{
        if(flat){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.startsWith('webgl')?null:get.call(this,type,...args)
          }
        }
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        window.marks=0
        proto.drawImage=function(img,...args){
          if(this.canvas.parentElement?.classList.contains('trackStage')&&img.src?.endsWith('/items/1337.png'))marks++
          return draw.call(this,img,...args)
        }
      },flat)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.evaluate(({record,track})=>new Promise((resolve,reject)=>{
        for(const a of track.field.actors){
          const rows=a.changes.defenseItems
          if(rows)a.changes.defenseItems=rows.map(v=>Array.isArray(v)?new Set(v):v)
        }
        localStorage.setItem('hok.history.v1',JSON.stringify([record]))
        const open=indexedDB.open('hok.map-replays',1)
        open.onupgradeneeded=()=>open.result.createObjectStore('tracks')
        open.onerror=()=>reject(open.error)
        open.onsuccess=()=>{
          const db=open.result,tx=db.transaction('tracks','readwrite')
          tx.objectStore('tracks').put(track,record.replayKey)
          tx.oncomplete=()=>{db.close();resolve()}
          tx.onabort=()=>reject(tx.error)
        }
      }),sample)
      await page.reload()
      for(const s of ['#history','.matchRow','[data-panel="5"]'])await page.tap(s)
      const jump=page.locator('.trackTools select:last-child'),slider=page.locator('.trackTools input')
      const card=page.locator('[data-track="5"]')
      const options=jump.locator('option').filter({hasText:'Sage’s Sanctuary'})
      const option=options.first()
      await option.waitFor({state:'attached'})
      await jump.selectOption(await option.getAttribute('value'))
      assert.equal(await slider.inputValue(),'19')
      assert.equal(await card.getAttribute('aria-pressed'),'true')
      assert.equal(await card.getAttribute('data-channel'),'sanctuary')
      const seek=t=>slider.evaluate((s,t)=>{
        window.marks=0
        s.value=t
        s.dispatchEvent(new Event('input'))
        return marks
      },t)
      assert.equal(await seek(18.9),0)
      assert.equal(await seek(19.9),1)
      assert.match(await card.getAttribute('aria-label'),/Reviving · 1.1s/)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/revival-map-'+width+'.jpg'})
      const hidden=page.locator('[data-track="6"]')
      assert.equal(await seek(20.5),2)
      await page.tap('.trackVision')
      assert.equal(await seek(20.5),1)
      assert.ok(await options.last().isDisabled())
      assert.ok(await options.last().evaluate(o=>o.hidden))
      assert.equal(await hidden.getAttribute('data-channel'),null)
      assert.equal(await card.getAttribute('data-channel'),'sanctuary')
      await page.tap('.trackVision')
      assert.equal(await seek(20.5),2)
      assert.ok(await options.last().isEnabled())
      assert.equal(await hidden.getAttribute('data-channel'),'sanctuary')
      await page.tap('.trackVision')
      assert.equal(await seek(21),1)
      assert.equal(await card.getAttribute('data-channel'),null)
      await seek(20)
      await page.tap('.trackView')
      await page.waitForSelector('.trackView[aria-pressed=true]')
      assert.match(await card.getAttribute('aria-label'),/Reviving · 1.0s/)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/revival-field-'+width+'.jpg'})
      await seek(21.2)
      assert.equal(await card.getAttribute('data-channel'),null)
      await seek(19.5)
      assert.equal(await card.getAttribute('data-channel'),'sanctuary')
      assert.deepEqual(errors,[])
      console.log(width,height,'Sanctuary event, map timer, field and rewind passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
