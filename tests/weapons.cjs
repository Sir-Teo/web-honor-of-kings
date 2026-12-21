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
        await press('.equipment nav button:has-text("Physical")')
      }
      await shop()
      const buy=id=>'.goods button[data-buy]:has(img[src$="/'+id+'.png"])'
      for(const id of [1125,1126,1127,1133,1134,1135,1137,1138,1155,11210]){
        await p.waitForFunction(s=>document.querySelector(s+' img')?.naturalWidth===64,buy(id))
      }
      await press(buy(1121))
      assert.match(await p.textContent(buy(1133)),/1260 gold/)
      await press(buy(1133))
      await press(buy(1134))
      await press(buy(1135))
      await press(buy(1127))
      assert.equal(await p.locator('.inventory button').count(),4)
      assert.ok(await p.evaluate(()=>document.querySelector('.goods').scrollWidth<=document.querySelector('.goods').clientWidth))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/weapon-shop'+width+'.jpg'})
      await press('#resume')
      if(hasTouch)await press('.spell.s1')
      else await p.keyboard.press('e')
      await p.waitForSelector('#buffs span:has-text("Savagery")')
      await p.evaluate(()=>{
        const u=game.player,e=game.heroes[5]
        Object.assign(e,{hp:30000,max:30000,x:52,y:50,shield:0})
        u.busy=u.next=0
      })
      if(hasTouch)await press('#attack')
      else await p.keyboard.press('Space')
      await p.waitForSelector('#buffs span:has-text("Spark 1/3")')
      await p.waitForSelector('#buffs span:has-text("Savagery")',{state:'detached'})
      await p.evaluate(()=>game.hurt(game.heroes[5],game.player,1e6,false,true))
      await p.waitForSelector('#buffs span:has-text("Dark Curtain")')
      assert.ok(await p.evaluate(()=>game.player.hp>0&&!game.player.deaths))
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      assert.match(await p.innerText('.pauseMenu dl'),/Critical damage/)
      assert.match(await p.innerText('.pauseMenu dl'),/Dark Curtain/)
      assert.deepEqual(errors,[])
      console.log(width,height,'Weapons, credit, Master Sword, Spark and Destiny OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
