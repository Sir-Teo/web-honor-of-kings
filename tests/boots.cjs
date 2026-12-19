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
        await press('.equipment nav button:has-text("Boots")')
      }
      await shop()
      const buy=id=>'.goods button[data-buy]:has(img[src$="/'+id+'.png"])'
      for(const id of [1411,1421,1422,1423,1424,1425,1426]){
        await p.waitForFunction(s=>document.querySelector(s+' img')?.naturalWidth===64,buy(id))
      }
      await press(buy(1411))
      assert.match(await p.textContent(buy(1426)),/450 gold/)
      await press(buy(1426))
      assert.match(await p.textContent(buy(1421)),/Switch in/)
      await press('#resume')
      await p.waitForSelector('#buffs span:has-text("Divine Wind")')
      await p.evaluate(()=>game.player.bootReady=game.time)
      await shop()
      assert.match(await p.textContent(buy(1421)),/Free switch/)
      await press(buy(1421))
      assert.equal(await p.evaluate(()=>game.player.boots),1421)
      assert.equal(await p.locator('.inventory button').count(),1)
      assert.ok(await p.evaluate(()=>document.querySelector('.goods').scrollWidth<=document.querySelector('.goods').clientWidth))
      assert.deepEqual(errors,[])
      console.log(width,height,'Boots, credit, cooldown and free switch OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
