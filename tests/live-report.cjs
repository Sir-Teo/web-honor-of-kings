const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[740,320,true],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(10000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.stack))
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const open=()=>hasTouch?press('#score'):p.keyboard.press('Tab')
      const tab=n=>press('[data-panel="'+n+'"]')
      const text=s=>p.textContent(s)
      const second=()=>p.evaluate(()=>advance())
      const clock=()=>text('.results > header time')
      // Control only rendering timestamps and bot decisions. Movement,
      // passive income, respawns, visibility and cooldowns still run at 30 Hz.
      await p.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            g.bot=g.defend=()=>{}
            g.wave=43
            g.time=29
            Object.assign(p,{x:48,y:50,commonReady:34})
            g.order({x:55,y:50})
            window.game=g
            window.advance=()=>{for(let i=0;i<4;i++)frame(last+250)}
          }`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.confirm button')
      await p.waitForSelector('#score time')
      await open()
      const own='.board [data-player="0"]'
      assert.equal(await clock(),'00:29')
      assert.match(await text(own+' .identity'),/300 gold/)
      await p.focus(own)
      await p.evaluate(()=>{window.keep=document.activeElement;advance()})
      assert.equal(await clock(),'00:30')
      assert.match(await text(own+' .identity'),/303 gold/)
      assert.ok(await p.evaluate(()=>game.player.x>51&&document.activeElement===keep))
      await tab(1)
      await press('[data-stat="3"]')
      await second()
      assert.equal(await text(own+' .measure b'),'306')
      await tab(4)
      await press('[data-sort="damage"]')
      await p.focus('.rankings [data-player="6"] button')
      await p.evaluate(()=>{
        window.keep=document.activeElement
        game.heroes[6].damage=211
        advance()
      })
      assert.equal(await p.getAttribute('.rankings tbody tr','data-player'),'6')
      assert.ok(await p.evaluate(()=>document.activeElement===keep&&keep.isConnected))
      await tab(2)
      await press('[data-boss-guide="0"]')
      await second()
      assert.ok(await p.isVisible('[data-guide="0"]'))
      assert.match(await text('.wave-report caption'),/00:10/)
      await press('[data-jungle]')
      await second()
      await press('.campGuide [data-back]')
      assert.equal(await clock(),'00:34')
      await second()
      assert.match(await text('.wave-report caption'),/00:08/)
      await press('#scoreSignals')
      const gold='[data-sender="0"] [data-ping="gold"]'
      await p.focus(gold)
      await p.evaluate(()=>{
        window.keep=document.activeElement
        game.heroes[5].level=4
        game.heroes[5].commonReady=100
        game.spellReports=new Map([[game.heroes[5],game.time+1.5]])
        advance()
      })
      assert.equal(await text('[data-sender="5"] [data-ping="spell"]'),'~1s')
      assert.ok(await p.isVisible('[data-sender="5"] [data-ping="ult"]'))
      assert.match(await text(gold),/321/)
      await second()
      assert.equal(await text('[data-sender="5"] [data-ping="spell"]'),'Used?')
      assert.ok(await p.evaluate(()=>document.activeElement===keep))
      await press(gold)
      assert.match(await p.evaluate(()=>game.scoreMessage.text),/324 gold/)
      assert.equal(await p.locator('dialog[open]').count(),0)
      await second()
      assert.equal(await text('#score time'),'00:38')
      await open()
      await press(own)
      await p.waitForSelector('.heroReport[open]')
      await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
      await p.waitForSelector('.pauseMenu')
      assert.equal(await p.locator('.heroReport[open]').count(),0)
      await second()
      assert.equal(await text('#score time'),'00:38')
      await press('#resume')
      await second()
      assert.equal(await text('#score time'),'00:39')
      assert.deepEqual(errors,[])
      console.log(width,height,'live scoreboard, movement, economy, ranks, objectives, signals and pause OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
