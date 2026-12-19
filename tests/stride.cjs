const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[740,320,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(8000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          'renderer.render(scene,camera);window.actor=models.get(player);window.rendered=game.time')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!window.game){
            window.game=this
            this.bot=()=>{}
            this.time=6
            Object.assign(this.player,{x:50,y:50})
          }
          if(window.steps>0){window.steps--;tick.call(this,dt)}
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.actor?.stride?.action==='Idle')
      const step=async n=>{
        await p.evaluate(n=>window.steps=n,n)
        await p.waitForFunction(()=>!steps&&rendered===game.time)
      }
      const cdp=await p.context().newCDPSession(p)
      const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      if(hasTouch){
        const box=await p.locator('#stick').boundingBox()
        const center={x:box.x+box.width/2,y:box.y+box.height/2}
        await touch('touchStart',center)
        await touch('touchMove',{...center,x:center.x+35})
      }else await p.keyboard.down('d')
      await p.waitForFunction(()=>game.input.move.x>.9)
      await step(1)
      assert.ok(await p.evaluate(()=>game.player.x>50&&actor.last==='Run'&&!!actor.stride.from))
      await step(4)
      assert.ok(await p.evaluate(()=>actor.last==='Run'&&!actor.stride.from))
      if(hasTouch)await touch('touchEnd')
      else await p.keyboard.up('d')
      await p.waitForFunction(()=>game.input.move.x===0)
      const stop=await p.evaluate(()=>game.player.x)
      await step(1)
      assert.ok(await p.evaluate(()=>actor.last==='Idle'&&!!actor.stride.from))
      await step(5)
      assert.equal(await p.evaluate(()=>game.player.x),stop)
      assert.ok(await p.evaluate(()=>!actor.stride.from))
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>!actor.stride)
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,height,'start, stop, reduced motion OK')
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
