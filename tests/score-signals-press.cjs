const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function run(){
  const browser=await launchChrome({canvas:true})
  try{
    for(const [width,height,touch] of [[1280,720,false],[740,320,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
      page.setDefaultTimeout(15000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            ${require('./virtual-input.cjs')}
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            window.game=g
            window.enemy=g.heroes[5]
            Object.assign(enemy,{common:'flash',level:8,bag:[1],hiddenUntil:300})
            window.advance=()=>frame(last+200)
          }`)
        await route.fulfill({response,body})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const tap=s=>touch?page.tap(s):page.click(s)
      await tap('#play')
      await tap('.confirm button')
      await page.waitForFunction(()=>!!window.advance)
      await page.evaluate(()=>{
        advance()
        game.spellReports=new Map([[enemy,game.time+.1]])
      })
      await page.keyboard.press('Tab')
      await tap('#scoreSignals')
      await page.waitForSelector('.pingBoards')
      const send=touch&&await sendTouch(page)
      const button=key=>page.locator('[data-sender="5"] [data-ping="'+key+'"]')
      async function start(key){
        const b=button(key)
        await b.scrollIntoViewIfNeeded()
        const r=await b.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2
        if(touch)return send('touchStart',{x,y,id:1})
        await page.mouse.move(x,y)
        await page.mouse.down()
      }
      const release=()=>touch?send('touchEnd'):page.mouse.up()
      async function canceled(){
        await release()
        assert.ok(await page.isVisible('.pingBoards'))
        assert.ok(await page.evaluate(()=>!game.scoreMessage&&!game.focusCall&&!game.teamMessages?.length))
      }
      // The lift crosses expiry before the report has had a chance to draw.
      assert.match(await button('spell').getAttribute('title'),/^Clear/)
      await start('spell')
      await page.evaluate(()=>{window.at=4})
      await canceled()
      assert.ok(await page.evaluate(()=>game.spellReports.get(enemy)<=game.time))
      await page.evaluate(()=>{window.at=0;advance();advance()})
      assert.match(await button('spell').getAttribute('title'),/^Report/)

      // Display updates can reuse the same button with a different action.
      await start('item0')
      await page.evaluate(()=>{enemy.bag[0]=2;advance()})
      assert.match(await button('item0').getAttribute('title'),/Ruby/)
      await canceled()
      if(!touch){
        await button('spell').focus()
        await page.keyboard.down('Space')
        await page.evaluate(()=>{game.spellReports.set(enemy,game.time+10);advance()})
        await page.keyboard.up('Space')
        assert.ok(await page.evaluate(()=>game.spellReports.has(enemy)&&!game.scoreMessage))
      }
      await start('hero')
      await page.evaluate(()=>{enemy.hp=0;enemy.deadUntil=game.time+10;advance()})
      assert.match(await button('hero').getAttribute('title'),/Revive/)
      await canceled()

      // A fresh press on the replacement item is valid.
      await tap('[data-sender="5"] [data-ping="item0"]')
      assert.ok(await page.evaluate(()=>game.scoreMessage.text.endsWith('Ruby')))
      assert.deepEqual(errors,[])
      console.log(width,'scoreboard timer expiry, gear replacement and focus changes passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
