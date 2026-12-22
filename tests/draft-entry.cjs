const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

// Changing a draft while the first battle import is pending must not
// start the new hero with the previous hero's spell or opponent.
async function run(){
  const browser=await launch()
  try{
    for(const mode of ['hero','opponent','spell']){
      const solo=mode!=='hero'
      const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true})
      page.setDefaultTimeout(15000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      let release
      const gate=new Promise(resolve=>release=resolve)
      await page.route('**/battle.js',async route=>{
        const response=await route.fetch()
        await gate
        await route.fulfill({response,body:await response.text()+'\nwindow.loadedBattle=true'})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.tap(solo?'#solo':'#play')
      if(solo)await page.tap('#practice')
      const start=page.locator(solo?'.practicePicker .gold':'.confirm button')
      const label=await start.textContent()
      const pending=page.waitForRequest('**/battle.js')
      await start.tap()
      await pending
      if(mode==='hero')await page.tap('.roster button:has-text("Angela")')
      if(mode==='opponent')await page.tap('.opponents [value="142"]')
      if(mode==='spell')await page.selectOption('.practicePicker select','sprint')
      release()
      await page.waitForFunction(()=>window.loadedBattle)
      assert.equal(await page.locator('.battle').count(),0,'late start after changing '+mode)
      assert.equal(await start.textContent(),label)
      assert.ok(await start.isEnabled())
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          const enemy=this.heroes.find(h=>h.team!==this.player.team)
          window.entry={hero:this.player.hero.id,opponent:enemy.hero.id,spell:this.player.common}
          Match.prototype.tick=tick
          return tick.call(this,dt)
        }
      })
      await start.tap()
      await page.waitForSelector('#score b')
      await page.waitForFunction(()=>window.entry)
      assert.equal(await page.evaluate(key=>window.entry[key],mode),mode==='spell'?'sprint':142)
      assert.deepEqual(errors,[])
      await page.close()
      console.log('Changed '+mode+', reconfirmed and entered match')
    }
    const page=await browser.newPage({viewport:{width:844,height:390}})
    page.setDefaultTimeout(15000)
    let attempts=0
    await page.route('**/battle.js',route=>++attempts===1?route.abort():route.continue())
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.click('#play')
    await page.click('.confirm button')
    await page.click('.confirm button:has-text("Retry")')
    await page.waitForSelector('#score b')
    assert.equal(attempts,2)
    console.log('Retried a failed battle download and entered match')
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
