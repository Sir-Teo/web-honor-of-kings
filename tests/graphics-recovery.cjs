const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,touch] of [[1280,720,false],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(20000)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
      })
      await press('#play')
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.time>0)
      if(!touch)await p.keyboard.down('w')
      else await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
      await p.context().setOffline(true)
      await p.evaluate(()=>{
        const canvas=document.querySelector('#world'),gl=canvas.getContext('webgl2')
        window.ext=gl.getExtension('WEBGL_lose_context')
        window.match=game
        canvas.addEventListener('webglcontextrestored',()=>{
          const pixels=new Uint8Array(32*32*4)
          gl.readPixels(gl.drawingBufferWidth>>1,gl.drawingBufferHeight>>1,32,32,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
          window.colors=new Set(pixels).size
        },{once:true})
        ext.loseContext()
      })
      await p.waitForSelector('#resume:disabled')
      const time=await p.evaluate(()=>game.time)
      await p.keyboard.press('Escape')
      await p.waitForTimeout(250)
      assert.equal(await p.evaluate(()=>game.time),time)
      assert.ok(await p.isVisible('#resume:disabled'))
      if(touch)await p.setViewportSize({width:320,height:740})
      await p.evaluate(()=>ext.restoreContext())
      await p.waitForSelector('#resume:enabled')
      assert.ok(await p.evaluate(()=>colors>8),'restored 3D field has visible detail')
      assert.equal(await p.evaluate(()=>game.time),time)
      const checkImages=async selector=>{
        const images=p.locator(selector)
        assert.ok(await images.count()>0)
        const missing=await images.evaluateAll(async imgs=>{
          await Promise.allSettled(imgs.map(img=>img.decode()))
          return imgs.filter(img=>!img.naturalWidth).map(img=>img.src)
        })
        assert.deepEqual(missing,[])
      }
      await checkImages('.abilityList img')
      await press('#resume')
      await p.waitForFunction(t=>game.time>t+.15,time)
      assert.ok(await p.evaluate(()=>game===match&&!game.input.move.x&&!game.input.move.y))
      await press('#shop')
      await checkImages('.goods img')
      await press('.equipment #resume')
      assert.deepEqual(errors,[])
      console.log(width,height,'offline graphics recovery OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
