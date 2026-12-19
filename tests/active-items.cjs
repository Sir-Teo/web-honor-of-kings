const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child(4)')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.time=30;this.bot=()=>{};this.defend=()=>{};this.wave=Infinity
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.time>30)
      await p.evaluate(async()=>{
        const {purchase,indexOf}=await import('./equipment.js')
        game.player.gold=20000
        purchase(game.player,indexOf(1724))
      })
      await press('#shop')
      await press('.equipment nav button:has-text("Physical")')
      const buy=id=>'.goods button[data-buy]:has(img[src$="/'+id+'.png"])'
      for(const id of [11311,1141,1156,1157]){
        await p.waitForFunction(s=>document.querySelector(s+' img')?.naturalWidth===64,buy(id))
      }
      assert.ok(await p.isDisabled(buy(1157)))
      await press(buy(11311))
      assert.match(await p.textContent(buy(1157)),/1140 gold/)
      await press(buy(1141))
      const bind=async name=>{
        await press('.inventory [aria-label="'+name+'"]')
        await press('#bindItem')
        assert.ok(await p.isDisabled('#bindItem'))
        const box=await p.locator('#sell').boundingBox()
        assert.ok(box.x+box.width<=width&&box.y+box.height<=height)
        await press('#resume')
      }
      await bind('Sunchaser')
      await p.waitForSelector('#moon.paired[aria-label=Daybreak]')
      const activate=()=>hasTouch?press('#moon'):p.keyboard.press('n')
      await activate()
      await p.waitForSelector('#moon.cool')
      await p.waitForSelector('#buffs span:has-text("Daybreak")')
      await press('#shop')
      await bind('Pure Sky')
      await p.waitForSelector('#moon[aria-label=Dispel]:not(.cool)')
      await activate()
      await p.waitForSelector('#buffs span:has-text("Dispel")')
      await press('#shop')
      await bind('Sunchaser')
      await p.waitForSelector('#moon.cool[aria-label=Daybreak]')
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      const stats=await p.innerText('.pauseMenu dl')
      for(const name of ['Dispel','Daybreak','Maim'])assert.ok(stats.includes(name))
      assert.deepEqual(errors,[])
      console.log(width,height,'Physical active selection, casts, timers OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
