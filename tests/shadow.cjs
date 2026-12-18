const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch,lane] of [[1280,720,false,1],[320,568,true,2],[740,320,true,0]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      page.setDefaultTimeout(9000)
      const press=selector=>hasTouch?page.tap(selector):page.click(selector)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            this.bot=()=>{}
            this.wave=Infinity
            this.time=600
            tick.call(this,dt)
            this.hurt(this.player,this.bosses[0],99999,false,true)
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await page.waitForSelector('#summon')
      for(const b of await page.locator('#summon button').all()){
        assert.ok(await b.evaluate(el=>{
          const r=el.getBoundingClientRect()
          return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        }))
      }
      if(process.env.CAPTURE)await page.screenshot({path:'.work/summon'+width+'.jpg'})
      if(hasTouch)await press('[data-lane="'+lane+'"]')
      else await page.keyboard.press(String(4+lane))
      await page.waitForSelector('#summon',{state:'hidden'})
      assert.equal(await page.evaluate(()=>game.paths[0].lane),lane)
      await page.evaluate(()=>{
        const point=game.paths[0].points[0]
        Object.assign(game.player,point)
      })
      await page.waitForFunction(()=>document.querySelector('#buffs').textContent.includes('Shadow Path'))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/path'+width+'.jpg'})
      await press('#score')
      await press('[data-panel="2"]')
      assert.match(await page.textContent('.timeline'),/Shadow Vanguard/)
      assert.match(await page.textContent('.river-report'),/Shadow Vanguard summon/)
      await press('#resume')
      assert.deepEqual(errors,[])
      console.log(width,height,'Shadow summon, lane, path and objective log OK')
      await page.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
