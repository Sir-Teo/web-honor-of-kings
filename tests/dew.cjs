const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[844,390,true],[1280,720,false]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(10000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      const first=p.locator('.skills button').first()
      assert.equal(await first.getAttribute('aria-keyshortcuts'),'Q')
      assert.equal(await first.evaluate(el=>getComputedStyle(el,'::after').content),hasTouch?'none':'"Q"')
      const icon=await first.locator('img').getAttribute('src')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            this.time=61;this.bot=()=>{};this.wave=Infinity
            const d=this.dew[1]
            Object.assign(this.player,{x:d.x-3,y:d.y+3,hp:1800})
            window.game=this
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      assert.equal(await p.getAttribute('.spell.s0 img','src'),icon)
      assert.equal(await p.locator('.spell.s1 small').isVisible(),!hasTouch)
      const audio=p.waitForResponse(r=>r.url().endsWith('tower-heal.wav'))
      await p.evaluate(()=>{
        const d=game.dew[1]
        Object.assign(game.player,{x:d.x,y:d.y})
      })
      assert.equal((await audio).status(),200)
      await p.waitForFunction(()=>document.querySelector('#status span').textContent==='Healing Dew')
      assert.ok(await p.evaluate(()=>game.dew[1].ready>120&&game.player.hp>2000))
      assert.deepEqual(errors,[])
      console.log(width,height,'skill labels and Healing Dew pickup audio OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
