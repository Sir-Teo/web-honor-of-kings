const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(13000)
      const press=s=>touch?page.tap(s):page.click(s)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      let release
      const wait=new Promise(resolve=>release=resolve)
      const requested=page.waitForRequest('**/warrior0.json')
      await page.route('**/warrior0.json',async route=>{await wait;await route.continue()})
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const cue=Match.prototype.cue
        window.entries=[]
        Match.prototype.cue=function(u,key){
          if(key==='born')entries.push([u===this.player,this.time])
          return cue.call(this,u,key)
        }
        Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
      })
      await press('.confirm button')
      await requested
      const cheering=width!==740
      if(cheering){
        if(touch)await press('.cheerButton')
        else await page.keyboard.press('j')
        await page.waitForSelector('.cheerRow.full')
        assert.equal(await page.textContent('.cheerAction output'),'5 / 5')
        if(process.env.BOW_CAPTURE)await page.screenshot({path:process.env.BOW_CAPTURE+'ready'+width+'.jpg'})
      }
      await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
      release()
      await page.waitForSelector('#resume')
      assert.equal(await page.textContent('.pauseMenu header strong'),'Paused · 00:00')
      assert.equal(await page.evaluate(()=>!!window.game),false)
      assert.deepEqual(await page.evaluate(()=>entries),[])
      await press('#resume')
      await page.waitForFunction(()=>window.game?.time>.1)
      const count=()=>page.evaluate(()=>game.teamMessages?.filter(m=>m.image==='assets/cheer-punch.png').length??0)
      assert.equal(await count(),Number(cheering))
      assert.deepEqual(await page.evaluate(()=>entries),[[true,0]])
      if(cheering){
        assert.match(await page.textContent('#scoreMessage'),/All five cheered/)
        await page.waitForFunction(()=>game.time>1.15)
        assert.equal(await page.locator('#scoreMessage b').evaluate(b=>getComputedStyle(b).opacity),'1')
        if(process.env.BOW_CAPTURE)await page.screenshot({path:process.env.BOW_CAPTURE+'start'+width+'.jpg'})
      }
      if(!touch)await page.keyboard.down('w')
      const time=await page.evaluate(()=>{
        window.currentMatch=game
        window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))
        window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))
        return game.time
      })
      await page.waitForSelector('#resume')
      if(touch)await page.setViewportSize({width:height,height:width})
      await page.waitForTimeout(180)
      assert.equal(await page.evaluate(()=>game.time),time)
      await press('#resume')
      await page.waitForFunction(t=>game.time>t+.1,time)
      assert.equal(await count(),Number(cheering))
      assert.deepEqual(await page.evaluate(()=>entries),[[true,0]])
      if(cheering){
        await page.evaluate(async()=>{
          const {shareStatus}=await import('./team-messages.js')
          shareStatus(game,{text:'Gather in Mid',image:'assets/signal-gather.png'})
        })
        await page.waitForFunction(()=>document.querySelector('#scoreMessage b').textContent==='Gather in Mid')
        assert.ok(await page.locator('#scoreMessage').evaluate(el=>
          !el.classList.contains('openingCheer')&&!el.style.getPropertyValue('--band')&&
          el.querySelector('img').src.endsWith('signal-gather.png')))
      }
      assert.ok(await page.evaluate(()=>game===currentMatch&&!game.input.move.x&&!game.input.move.y))
      if(touch){
        // Older engines send the compatibility click as a plain MouseEvent.
        const contact={pointerType:'touch',isPrimary:true,pointerId:75,bubbles:true}
        for(const interrupt of ['blur','rotate']){
          await page.dispatchEvent('#shop','pointerdown',contact)
          if(interrupt==='blur'){
            await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
            await page.locator('#resume').press('Enter')
            await page.waitForSelector('dialog[open]',{state:'hidden'})
          }else{
            await page.setViewportSize({width,height})
            await page.waitForFunction(w=>document.querySelector('#overlay').clientWidth===w,width)
          }
          await page.dispatchEvent('#shop','pointerup',contact)
          await page.locator('#shop').evaluate(el=>el.dispatchEvent(new MouseEvent('click',{
            bubbles:true,cancelable:true,detail:1
          })))
          assert.equal(await page.locator('dialog[open]').count(),0,interrupt)
        }
        await press('#shop')
        await page.waitForSelector('dialog[open] .equipment')
      }
      assert.deepEqual(errors,[])
      await page.close()
      console.log(width,height,'Loading interruption, page hide and explicit resume OK')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
