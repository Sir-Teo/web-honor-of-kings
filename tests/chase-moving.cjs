const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    const layouts=process.env.WEBKIT==='1'?[[1280,720,false]]:[[1280,720,false],[320,568,true],[740,320,true]]
    for(const [width,height,hasTouch] of layouts){
      const page=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(9000)
      const press=s=>hasTouch?page.tap(s):page.click(s)
      const toggle='[name=chaseWhenMove]',distance='[name=chase]'
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      assert.equal(await page.inputValue(distance),'long')
      assert.equal(await page.isChecked(toggle),false)
      assert.match(await page.innerText('#chaseHint'),/5 units beyond attack range/)
      await page.selectOption(distance,'close')
      assert.match(await page.innerText('#chaseHint'),/2 units beyond attack range/)
      await page.selectOption(distance,'off')
      assert.equal(await page.isDisabled(toggle),true)
      await page.selectOption(distance,'long')
      await press(toggle)
      assert.match(await page.innerText('#chaseHint'),/even while steering/)
      await page.locator('#chaseHint').scrollIntoViewIfNeeded()
      assert.ok(await page.locator('.settingScroll').evaluate(s=>s.scrollWidth<=s.clientWidth+1))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/chase'+width+'.jpg'})
      await press('.settings .gold')
      await page.reload()
      await press('#play')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            this.bot=this.defend=()=>{}
            this.wave=Infinity
            Object.assign(this.player,{x:50,y:50})
            Object.assign(this.heroes[5],{x:56,y:50})
          }
          // Limit the distance before the second finger lands on slow devices.
          if(!this.input.attack&&this.player.x<49.6)return
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await page.waitForFunction(()=>window.game?.time>0)
      assert.ok(await page.evaluate(()=>game.settings.chaseWhenMove))
      const client=hasTouch&&await page.context().newCDPSession(page)
      const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
      const center=async(selector,id)=>{
        const b=await page.locator(selector).boundingBox()
        return {id,x:b.x+b.width/2,y:b.y+b.height/2}
      }
      let stick
      if(hasTouch){
        stick=await center('#stick',1)
        await touch('touchStart',stick)
        stick.x-=32
        await touch('touchMove',stick)
      }else await page.keyboard.down('a')
      await page.waitForFunction(()=>game.player.x<49.8)
      const attack=hasTouch&&await center('#attack',2)
      if(hasTouch)await touch('touchStart',stick,attack)
      else await page.keyboard.down('Space')
      await page.waitForFunction(()=>game.player.lastStrike?.target===game.heroes[5])
      assert.ok(await page.evaluate(()=>game.player.x>52&&game.input.move.x<0))
      if(hasTouch)await touch('touchEnd',attack)
      else await page.keyboard.up('Space')
      await page.waitForFunction(()=>game.player.x<51.5&&!game.input.attack)
      if(hasTouch)await touch('touchEnd')
      else await page.keyboard.up('a')
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(3)')
      await press(toggle)
      assert.match(await page.innerText('#chaseHint'),/Steering takes priority/)
      assert.equal(await page.evaluate(()=>game.settings.chaseWhenMove),false)
      await press('#resume')
      await page.reload()
      await press('#settings')
      assert.equal(await page.isChecked(toggle),false)
      assert.deepEqual(errors,[])
      await page.close()
      console.log(width,height,'simultaneous steering, attack, release and settings OK')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
