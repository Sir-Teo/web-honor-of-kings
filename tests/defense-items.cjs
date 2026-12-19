const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(10000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            this.player.gold=10000
            Object.assign(this.player,{x:50,y:50})
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      const shop=async()=>{
        await press('#shop')
        await press('.equipment nav button:has-text("Defense")')
      }
      await shop()
      const buy=id=>'.goods button[data-buy]:has(img[src$="/'+id+'.png"])'
      for(const id of [1331,1332,1333,1334,1335,1336,1338,1347]){
        await p.waitForFunction(s=>document.querySelector(s+' img')?.naturalWidth===64,buy(id))
      }
      await press(buy(1323))
      assert.match(await p.textContent(buy(1335)),/1220 gold/)
      await press(buy(1335))
      await press(buy(1338))
      assert.equal(await p.locator('.inventory button').count(),2)
      assert.ok(await p.evaluate(()=>document.querySelector('.goods').scrollWidth<=document.querySelector('.goods').clientWidth))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/defense-shop'+width+'.jpg'})
      await press('#resume')
      await p.waitForSelector('#buffs span:has-text("Mist Veil")')
      await p.evaluate(()=>game.hurt(game.heroes[5],game.player,20,false,true))
      await p.waitForSelector('#buffs span:has-text("Fearless ×2")')
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      assert.match(await p.innerText('.pauseMenu dl'),/Mist Veil/)
      assert.match(await p.innerText('.pauseMenu dl'),/Fearless/)
      await press('#resume')
      await shop()
      await press('.inventory [aria-label="Succubus Cloak"]')
      await press('#sell')
      await press('#resume')
      await p.waitForSelector('#buffs span:has-text("Mist Veil")',{state:'detached'})
      assert.deepEqual(errors,[])
      console.log(width,height,'Defense shop, upgrade credit, passive indicators and sale OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
