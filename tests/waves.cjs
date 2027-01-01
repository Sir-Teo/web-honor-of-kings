const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch,index,id,quality] of [[1280,720,false,5,538,'high'],[320,568,true,21,537,'standard'],[844,390,true,5,538,'standard']]){
      const page=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[],assets=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url());assets.push(r.url().split('/').pop())})
      page.setDefaultTimeout(15000)
      const press=selector=>hasTouch?page.tap(selector):page.click(selector)
      await page.addInitScript(quality=>localStorage.setItem('hok.preferences',JSON.stringify({quality})),quality)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child('+index+')')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            this.bot=this.defend=()=>{}
            this.time=240.9
            this.wave=241
            window.game=this
          }
          // The report fixtures set the next departure themselves. Stop the
          // live clock once the first ballistas deploy so a slow WebGL draw
          // cannot advance the report to the following 33-second wave.
          if(this.time<241)tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await page.waitForFunction(()=>window.game?.units.some(m=>m.skin==='ballista0'))
      assert.ok(assets.includes(id+'-detail.json'))
      assert.ok(assets.includes('ballista1.json'))
      assert.ok(!assets.some(file=>/^siege[01][.-]/.test(file)))
      await page.evaluate(()=>{
        const g=window.game
        g.time=590;g.wave=604
        g.defenses.find(d=>d.team&&d.tier===1&&d.lane===1).hp=0
        g.vanguards[1]=2;g.tempestWaves[1]=true
      })
      await press('#score')
      await press('[data-panel="2"]')
      const report=page.locator('.wave-report')
      assert.deepEqual(await report.locator('td span').allTextContents(),['Cannon','Tempest Vanguard','Super','Tempest Vanguard','Cannon','Tempest Vanguard'])
      assert.deepEqual(await report.locator('time').allTextContents(),['~10:24','~10:26','~10:17','~10:19','~10:23','~10:26'])
      await report.scrollIntoViewIfNeeded()
      await page.waitForFunction(()=>[...document.querySelectorAll('.wave-report img')].every(i=>i.naturalWidth>0))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/river-time'+width+'.jpg'})
      assert.ok(await report.evaluate(el=>el.getBoundingClientRect().right<=innerWidth&&el.scrollWidth<=el.clientWidth+1))
      await press('#resume')
      await page.evaluate(()=>{const g=window.game;g.time=604;g.spawnWave()})
      await page.waitForFunction(()=>window.game.units.some(u=>u.skin==='cannon0')&&window.game.units.some(u=>u.skin==='super0'))
      await page.evaluate(()=>{
        for(const d of game.defenses)if(d.team===1&&d.tier===1)d.hp=0
        game.vanguards[1]=0
      })
      await press('#score')
      await press('[data-panel="2"]')
      assert.deepEqual(await report.locator('td span').allTextContents(),['Super','Cannon','Super','Cannon','Super','Cannon'])
      assert.deepEqual(await report.locator('.waveValue').allTextContents().then(v=>v.filter((_,i)=>!(i%2))),
        Array(3).fill('308g · 336 XP'))
      await press('#resume')
      assert.deepEqual(errors,[])
      console.log(id,quality,width,'OK')
      await page.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
