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
      await press('.roster button:has-text("Daji")')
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
        game.player.gold=30000
        Object.assign(game.player,{x:50,y:50})
        Object.assign(game.heroes[5],{x:52,y:50,exposed:500})
      })
      const buy=id=>'.goods button[data-buy]:has(img[src$="/'+id+'.png"])'
      const tab=async(category,ids)=>{
        await press('.equipment nav button:has-text("'+category+'")')
        for(const id of ids)await p.waitForFunction(s=>document.querySelector(s+' img')?.naturalWidth===64,buy(id))
      }
      await press('#shop')
      await tab('Physical',[1129,1154,1158,11211,1128,1159,1161])
      await press(buy(1154))
      assert.match(await p.textContent(buy(1161)),/1240 gold/)
      await press(buy(1161))
      await press(buy(1159))
      await tab('Defense',[1317,13211,13212,1345,1327,13310,1353,1534])
      await press(buy(1345))
      assert.match(await p.textContent(buy(1327)),/1270 gold/)
      await press(buy(1327))
      await press(buy(1353))
      await press(buy(1534))
      await press('#resume')
      await p.waitForSelector('#moon[aria-label=Traceless]')
      const activate=()=>hasTouch?press('#moon'):p.keyboard.press('n')
      await activate()
      await p.waitForSelector('#buffs span:has-text("Traceless")')
      assert.ok(await p.evaluate(()=>game.concealed(game.player,1)))
      await press('#shop')
      await press('.inventory [aria-label="Spikemail"]')
      await press('#bindItem')
      await press('#resume')
      await p.waitForSelector('#moon[aria-label=Countersiege]')
      await activate()
      await p.waitForSelector('#buffs span:has-text("Countersiege")')
      await p.evaluate(()=>game.hurt(game.player,game.heroes[5],100))
      await p.waitForSelector('#buffs span:has-text("Tempest")')
      await p.waitForSelector('#buffs span:has-text("Firstlight")')
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      const stats=await p.innerText('.pauseMenu dl')
      for(const name of ['Firstlight','Divine Power','Traceless','Countersiege','Tempest'])assert.ok(stats.includes(name))
      assert.deepEqual(errors,[])
      console.log(width,height,'Equipment artwork, credit, stealth, shield and active switching OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
