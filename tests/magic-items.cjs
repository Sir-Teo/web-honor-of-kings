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
            this.player.gold=20000
            Object.assign(this.player,{x:50,y:50})
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      const shop=async()=>{
        await press('#shop')
        await press('.equipment nav button:has-text("Magic")')
      }
      await shop()
      const buy=id=>'.goods button[data-buy]:has(img[src$="/'+id+'.png"])'
      for(const id of [1233,1234,1235,1237,1238,1240,1244,12211,1727,1243,1227,1236,1728]){
        await p.waitForFunction(s=>document.querySelector(s+' img')?.naturalWidth===64,buy(id))
      }
      await press(buy(1243))
      assert.match(await p.textContent(buy(1236)),/1240 gold/)
      await press(buy(1236))
      await press(buy(1227))
      await press(buy(1728))
      await press(buy(1224))
      assert.match(await p.textContent(buy(1233)),/1300 gold/)
      await press(buy(1233))
      await press(buy(1727))
      await press(buy(1234))
      assert.equal(await p.locator('.inventory button').count(),6)
      assert.ok(await p.evaluate(()=>document.querySelector('.goods').scrollWidth<=document.querySelector('.goods').clientWidth))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/mage-shop'+width+'.jpg'})
      await press('#resume')
      await p.evaluate(()=>{
        const u=game.player,e=game.heroes[5]
        Object.assign(e,{hp:30000,max:30000,x:52,y:50,shield:0})
        u.hp=u.max*.29
        game.hurt(e,u,10,false,true)
        game.attack(u,e)
        game.hurt(u,e,150,true,false,false,u.hero.skills[0][0])
      })
      await p.waitForSelector('#buffs span:has-text("Purge")')
      await p.waitForSelector('#buffs span:has-text("Excalibur")')
      await p.waitForSelector('#buffs span:has-text("Mana Shield")')
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      const stats=await p.innerText('.pauseMenu dl')
      for(const name of ['Echo','Frostbite','Purge','Mana Shield','Savagery','Excalibur'])assert.ok(stats.includes(name))
      assert.deepEqual(errors,[])
      console.log(width,height,'Magic icons, credit, Purge and cooldowns OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
