const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[390,844,true],[568,320,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(9000)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){window.game=this}
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      assert.deepEqual(await p.locator('.personalScore span').allTextContents(),['0','0','0'])
      await p.evaluate(()=>{
        game.time=754
        game.score=[25,21]
        Object.assign(game.player,{kills:10,deaths:11,assists:12})
      })
      await p.waitForFunction(()=>document.querySelector('#score time').textContent==='12:34')
      assert.deepEqual(await p.locator('#score b').allTextContents(),['25','21'])
      assert.deepEqual(await p.locator('.personalScore span').allTextContents(),['10','11','12'])
      assert.match(await p.getAttribute('#score','aria-description'),/10 kills, 11 deaths, 12 assists/)
      const bounds=await p.locator('#score').evaluate(el=>{
        const a=el.getBoundingClientRect()
        const fits=sel=>[...document.querySelectorAll(sel)].every(child=>{
          const b=child.getBoundingClientRect()
          return b.left>=a.left&&b.right<=a.right&&b.top>=a.top&&b.bottom<=a.bottom
        })
        const clear=['#pause','#allies','#mini','#expandMap','#portraits button:not([hidden])'].every(sel=>{
          const b=document.querySelector(sel)?.getBoundingClientRect()
          return !b?.width||b.right<=a.left||b.left>=a.right||b.bottom<=a.top||b.top>=a.bottom
        })
        return clear&&fits('#score b,#score time,.personalScore span')
      })
      assert.ok(bounds,width+' score layout')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/scorehud'+width+'.jpg'})
      await press('#score')
      await p.waitForSelector('.board .you')
      assert.match(await p.textContent('.board .you .kda'),/10 \/ 11 \/ 12/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/scoreboard'+width+'.jpg'})
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Live score and personal KDA passed',width,height)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
