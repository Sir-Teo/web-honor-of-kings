const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const atlas=require('../web/assets/bars.json')

// Seed the browser's normal replay store from a match so the same check
// can run against a production build with hashed module names.
async function fixture(){
  const {Match}=await import('../web/game.js'),{heroes}=await import('../web/heroes.js')
  const {beginRecording,captureFrame,finishRecording}=await import('../web/map-recording.js')
  const {snapshot}=await import('../web/history.js')
  const g=new Match(heroes[0]),u=g.heroes[5],ally=g.heroes[6],d=g.dew[4]
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  beginRecording(g)
  g.time=59
  Object.assign(u,{x:d.x+4,y:d.y-3,hp:500,mana:0})
  Object.assign(ally,{x:d.x+3,y:d.y+3,hp:600,mana:0,roam:{tier:1}})
  captureFrame(g)
  g.time=61
  captureFrame(g)
  Object.assign(u,{x:d.x,y:d.y})
  for(let i=0;i<180;i++){
    g.tick(1/30)
    if(i===20)g.hurt(g.player,u,1,false,true)
    captureFrame(g)
  }
  Object.assign(u,{x:d.x+4,y:d.y-3})
  g.time=134
  captureFrame(g)
  g.time=137
  captureFrame(g)
  d.tower.hp=0
  g.time=138
  g.winner=1
  const track=finishRecording(g)
  const record={...snapshot(g),replayKey:'dew-test'}
  return {record,track}
}

async function run(){
  const sample=await fixture()
  const browser=await launch()
  try{
    for(const flat of [false,true]){
      const page=await browser.newPage({viewport:flat?{width:844,height:390}:{width:1280,height:720},
        hasTouch:true,reducedMotion:flat?'reduce':'no-preference'})
      page.setDefaultTimeout(15000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      await page.addInitScript(({flat,bar})=>{
        if(flat){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.startsWith('webgl')?null:get.call(this,type,...args)
          }
        }
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,fill=proto.fillText
        window.seen=[]
        proto.drawImage=function(img,...args){
          if(this.canvas.dataset.layer==='overlay'){
            if(img.src?.endsWith('/bars.png')&&bar.every((v,i)=>args[i]===v))seen.push('heal')
            if(img.src?.endsWith('/skills/dew.png'))seen.push('flower')
          }
          if(this.canvas.parentElement?.classList.contains('trackStage')&&img.src?.endsWith('/map-supply.png'))seen.push('supply')
          return draw.call(this,img,...args)
        }
        proto.fillText=function(text,...args){
          if(this.canvas.dataset.layer==='overlay'&&String(text).startsWith('Dew · '))seen.push(text)
          return fill.call(this,text,...args)
        }
      },{flat,bar:atlas.Battle_Hp_recovery})
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.evaluate(({record,track})=>new Promise((resolve,reject)=>{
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
      await page.tap('#history')
      await page.tap('.matchRow')
      await page.tap('[data-panel="5"]')
      const jump=page.locator('.trackTools select:last-child'),slider=page.locator('.trackTools input')
      await jump.locator('option').nth(1).waitFor({state:'attached'})
      assert.match(await jump.textContent(),/Consort Yu shared Healing Dew with Wukong · Mid/)
      const seek=t=>slider.evaluate((s,t)=>{
        window.seen=[]
        s.value=t
        s.dispatchEvent(new Event('input'))
        return seen
      },t)
      for(const [t,n] of [[59,0],[60,6],[62,5],[137,6],[138,5],[61,6]])assert.equal((await seek(t)).length,n)
      await jump.selectOption('0')
      await page.tap('.trackView')
      await page.waitForSelector('.trackView[aria-pressed=true]')
      await page.waitForFunction(()=>seen.includes('heal'))
      assert.deepEqual(await seek(61.2),['heal','heal'])
      if(process.env.CAPTURE)await page.screenshot({path:'.work/dew-replay'+Number(flat)+'.jpg'})
      assert.deepEqual(await seek(62),['heal'])
      assert.deepEqual(await seek(66),[])
      assert.deepEqual(await seek(134),['Dew · 3s'])
      await seek(137)
      await page.waitForFunction(()=>seen.includes('flower'))
      assert.deepEqual(await seek(138),[])
      assert.deepEqual(await seek(61),['flower'])
      assert.deepEqual(await seek(59),['Dew · 1s'])
      assert.deepEqual(errors,[])
      console.log(flat?'Canvas':'WebGL','map, red team Dew, shared forecasts, regrowth and destruction OK')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
