const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(7000)
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.click('#play')
    await p.keyboard.press('ArrowRight')
    assert.equal(await p.textContent('.bio h1'),'Angela')
    await p.keyboard.press('e')
    assert.equal(await p.textContent('#description b'),'Chaos Cinders')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      Match.prototype.tick=function(dt){
        if(!this.time){
          window.game=this
          this.bot=()=>{}
          this.wave=Infinity
          Object.assign(this.player,{x:50,y:50})
          Object.assign(this.heroes[5],{x:56,y:50})
        }
        tick.call(this,dt)
      }
    })
    await p.keyboard.press('Enter')
    await p.waitForSelector('#score b')
    assert.equal(await p.isVisible('#stick'),false)
    await p.mouse.move(810,340)
    await p.keyboard.down('q')
    await p.waitForFunction(()=>game.input.preview?.x>.9)
    await p.mouse.click(810,340,{button:'right'})
    await p.keyboard.up('q')
    assert.equal(await p.evaluate(()=>!!game.input.order||!!game.player.cd[0]),false)
    await p.mouse.click(810,340,{button:'right'})
    await p.waitForFunction(()=>game.input.order?.target===game.heroes[5]&&game.heroes[5].hp<game.heroes[5].max)
    await p.keyboard.press('x')
    assert.equal(await p.evaluate(()=>game.input.order),null)
    await p.mouse.click(500,360,{button:'right'})
    await p.waitForFunction(()=>game.player.x<49)
    await p.keyboard.down('d')
    await p.waitForFunction(()=>!game.input.order&&game.input.move.x===1)
    await p.keyboard.up('d')
    await p.mouse.move(830,360)
    await p.keyboard.down('q')
    await p.keyboard.press('Escape')
    await p.keyboard.up('q')
    assert.equal(await p.isVisible('dialog'),false)
    assert.equal(await p.evaluate(()=>game.player.cd[0]),0)
    await p.keyboard.press('q')
    await p.waitForFunction(()=>game.player.cd[0]>game.time)
    await p.keyboard.press('Escape')
    await p.click('#resume')
    for(const [width,height] of [[1920,1080],[1024,768],[640,360],[360,720],[1280,720]]){
      await p.setViewportSize({width,height})
      const box=await p.locator('#dock').boundingBox()
      assert.ok(box.x>=0&&box.x+box.width<=width&&box.y+box.height<=height)
      const rects=await p.locator('#dock button:visible').evaluateAll(elements=>elements.map(e=>e.getBoundingClientRect().toJSON()))
      assert.ok(rects.length>=6)
      for(const a of rects)for(const b of rects)if(a!==b)
        assert.ok(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top)
    }
    const cdp=await p.context().newCDPSession(p)
    await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5})
    await p.keyboard.down('q')
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:520,y:360,id:1}]})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await p.keyboard.up('q')
    await p.waitForSelector('#stick:visible')
    assert.equal(await p.evaluate(()=>game.input.preview),null)
    await p.mouse.click(510,360,{button:'right'})
    await p.waitForSelector('#vitals:visible')
    assert.equal(await p.isVisible('#stick'),false)
    assert.deepEqual(errors,[])
    console.log('Desktop draft, targeting, walking, cancellation, casting and responsive action bar OK')
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
