const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true],[568,320,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            this.bot=this.defend=()=>{}
            this.wave=Infinity
            for(const u of this.heroes){
              u.bag=[0,1,2,3,4,5]
              u.ranks=[1,1,1];u.gold=20000
            }
            Object.assign(this.player,{x:50,y:50})
            Object.assign(this.heroes[5],{level:8,x:56,y:50,exposed:60})
            this.heroes[5].common='flash'
            this.heroes[5].commonReady=31
            this.heroes[1].commonReady=45
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      const open=async()=>{
        if(hasTouch){await press('#score');await press('#scoreSignals')}
        else{await p.keyboard.press('Tab');await p.keyboard.press('s')}
        await p.waitForSelector('.pingBoards')
      }
      const enemy='[data-sender="5"] [data-ping="spell"]'
      await open()
      assert.equal(await p.locator('[data-sender]').count(),10)
      await p.locator('.enemy [data-ping="ult"] img').evaluate(img=>img.decode())
      assert.equal(await p.locator('.enemy [data-ping="ult"]').count(),1)
      assert.equal(await p.innerText(enemy),'Used?')
      assert.ok(await p.evaluate(()=>{
        const el=document.querySelector('.report')
        return el.scrollWidth<=el.clientWidth+1&&[...document.querySelectorAll('[data-ping]')].every(b=>b.scrollWidth<=b.clientWidth+1)
      }))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/score-pings'+width+'.jpg'})
      if(width<730){
        await press('#jumpTeam')
        await p.waitForFunction(()=>document.querySelector('#jumpTeam').textContent==='Allies')
        assert.ok(await p.locator(enemy).evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
      }
      if(hasTouch)await press(enemy)
      else{
        await p.keyboard.press('ArrowUp')
        await p.keyboard.press('ArrowDown')
        for(let i=0;i<5;i++)await p.keyboard.press('ArrowDown')
        assert.ok(await p.locator(enemy).evaluate(el=>el===document.activeElement))
        await p.keyboard.press('Enter')
      }
      await p.waitForSelector('#scoreMessage')
      assert.match(await p.textContent('#scoreMessage'),/used Flash/)
      await p.locator('#scoreMessage img[data-icon=flash]').evaluate(img=>img.decode())
      const target='#portraits button:first-child.focusCall[data-timer]'
      await p.waitForSelector(target)
      await p.evaluate(()=>game.heroes[5].hiddenUntil=game.time+5)
      await p.waitForSelector(target,{state:'detached'})
      await p.evaluate(()=>game.heroes[5].hiddenUntil=0)
      await p.waitForSelector(target)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/focus-ping'+width+'.jpg'})
      await open()
      assert.match(await p.innerText(enemy),/^~1[12]\ds$/)
      const ult='[data-sender="5"] [data-ping="ult"]'
      await press(ult)
      await p.locator('#scoreMessage img[data-icon=ultimate]').evaluate(img=>img.decode())
      await p.waitForSelector(target+' span:not(:empty)')
      await p.evaluate(()=>game.heroes[5].hiddenUntil=game.time+5)
      await p.waitForSelector('#portraits button:first-child span:empty',{state:'attached'})
      await p.evaluate(()=>game.heroes[5].hiddenUntil=0)
      await p.waitForSelector(target+' span:not(:empty)')
      await open()
      assert.match(await p.innerText(ult),/^~\d+s$/)
      await press(enemy)
      await p.waitForSelector('#portraits button:first-child.focusCall:not([data-timer]) span:not(:empty)')
      await open()
      await press(ult)
      await p.waitForFunction(()=>!game.focusCall)
      await p.waitForSelector('#scoreMessage img',{state:'hidden'})
      await open()
      assert.equal(await p.innerText(enemy),'Used?')
      await press('[data-sender="1"] [data-ping="item1"]')
      await p.waitForFunction(()=>game.scoreMessage.text.includes('Iron Sword'))
      await open()
      await press('[data-sender="1"] [data-ping="ult"]')
      await p.waitForFunction(()=>game.scoreMessage.text.includes('Ultimate'))
      assert.deepEqual(errors,[])
      console.log(width,height,'Status, spell report, timer clearing, gear and ultimate OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
