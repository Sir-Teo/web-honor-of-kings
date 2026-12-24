const checkTerrainCancel=require('./check-terrain-cancel.cjs')
const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launch()
  try{
    for(const flat of [false,true]){
      const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true,reducedMotion:'no-preference'})
      p.setDefaultTimeout(15000)
      const errors=[]
      p.on('pageerror',error=>{errors.push(error.message);console.error(error.stack)})
      p.on('console',m=>{if(m.type()==='warning')console.log(m.text().slice(0,220))})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(flat)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:get.call(this,type,...args)}
      })
      await p.route('**/replay-stage.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('return game.heroes',`
          window.frame={id:game.input.spectator.hero.id,time:game.time,center:view.cameraCenter(),minions:game.units.filter(u=>u.skin).length}
          $&
        `).replace('view.dispose()','view.dispose();window.disposed=true')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const ids=await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        const {beginRecording,captureFrame}=await import('./map-recording.js')
        const {recordMatch}=await import('./history.js')
        const lineup=[153,152,166,142,169,174,167,106,112,114]
        const pool=lineup.map(id=>heroes.find(h=>h.id===id)).concat(heroes.filter(h=>!lineup.includes(h.id)))
        const game=new Match(pool[0],{},null,pool)
        if(game.heroes.length!==10)throw Error('Expected two teams of five')
        beginRecording(game)
        for(let i=0;i<1800;i++){
          if(i===0)game.order({x:50,y:50})
          game.tick(1/30)
          captureFrame(game)
        }
        game.winner=0
        recordMatch(game)
        return game.heroes.map(u=>u.hero.id)
      })
      await p.waitForTimeout(200)
      await p.reload()
      await p.click('#history')
      await p.tap('.matchRow')
      await p.tap('[data-panel="5"]')
      // Switch tabs with a terrain response still outstanding. Closing the
      // report must release the old field before the user opens a fresh one.
      await checkTerrainCancel(p,flat?'heights.bin':'scene.bin',
        ()=>p.tap('.trackView'),()=>p.tap('[data-panel="0"]'))
      await p.tap('[data-panel="5"]')
      const slider=p.locator('.trackTools input')
      const seek=t=>slider.evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input'))},t)
      await seek(30)
      await p.tap('.trackView')
      await p.waitForFunction(()=>window.frame?.time===30)
      assert.equal((await p.evaluate(()=>frame.id)),ids[0])
      assert.ok(await p.evaluate(()=>frame.minions>0))
      for(const [width,height,i] of [[1280,720,0],[740,320,6],[320,568,2],[390,844,8],[844,390,5],[1024,768,3],[568,320,7],[768,1024,4],[1366,768,1],[940,580,9],[812,375,0]]){
        await p.setViewportSize({width,height})
        await p.tap('[data-track="'+i+'"]')
        await p.waitForFunction(id=>frame.id===id,ids[i])
        await p.waitForTimeout(flat?400:140)
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'field-'+Number(flat)+'-'+width+'.jpg'})
        const overflow=await p.evaluate(()=>[...document.querySelectorAll('.results,.report,.mapReplay,.trackStage,.trackTools')].filter(el=>el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2).map(el=>[el.className,el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight]))
        assert.deepEqual(overflow,[],width+' '+JSON.stringify(overflow))
        const badLabels=await p.evaluate(()=>{
          const selected=document.querySelector('[data-track][aria-pressed=true]')
          const label=document.querySelector('.trackFocus')
          const audio=document.querySelector('.trackAudio')
          if([...document.querySelectorAll('[data-track] i')].some(el=>!el.offsetHeight||!el.offsetWidth))
            return ['missing health meter']
          if(!selected.querySelector('strong').offsetWidth){
            if(!label.offsetWidth||label.textContent!==selected.getAttribute('aria-label'))return ['missing focus']
            if(audio&&audio.getBoundingClientRect().left<label.getBoundingClientRect().right)return ['audio overlap']
          }
          return [...document.querySelectorAll('[data-track] strong,[data-track] small')].filter(el=>
            el.offsetWidth&&el.offsetWidth>el.parentElement.clientWidth+1).map(el=>el.textContent)
        })
        assert.deepEqual(badLabels,[],width+' '+JSON.stringify(badLabels))
      }
      await p.keyboard.press('Home')
      await p.waitForFunction(()=>frame.time===0&&!frame.minions)
      await p.keyboard.press('Space')
      await p.waitForFunction(()=>frame.time>.2)
      await p.keyboard.press('Space')
      await p.keyboard.press('f')
      await p.waitForSelector('.trackField[hidden]',{state:'attached'})
      await p.tap('.trackView')
      await p.selectOption('.trackTools select:first-of-type','16')
      await p.tap('.trackPlay')
      await p.waitForFunction(()=>frame.time>59.9)
      await p.tap('[data-panel="0"]')
      await p.waitForFunction(()=>window.disposed)
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
